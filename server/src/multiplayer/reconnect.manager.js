import { randomInt } from "node:crypto";

const RECONNECT_DURATION = 15_000;
const CLAIM_DURATION = 0;

export function createReconnectManager({ io, rooms, roomManager, matchManager, emitRoom }) {
  const timers = new Map();

  /* ROOM HELPERS */

  function getConnectedPlayers(room) {
    return [...room.players.values()]
      .filter(player => player.connected && !player.abandoned)
      .sort((a, b) => a.slot - b.slot);
  }

  function getMissingPlayers(room) {
    return [...room.players.values()].filter(player => !player.connected && !player.abandoned);
  }

  function getMissingSlots(room) {
    return getMissingPlayers(room).flatMap(player => player.controlledSlots ?? [player.slot]);
  }

  function getEligibleSlots(room) {
    const now = Date.now();

    return getMissingPlayers(room)
      .filter(player => now >= player.reconnectDeadline)
      .flatMap(player => player.controlledSlots ?? [player.slot]);
  }

  function getActiveRoom(code) {
    const room = rooms.get(code);

    if (!room || !room.match || !["playing", "paused"].includes(room.status)) return null;

    return room;
  }

  /* RANDOM HOST TRANSFER */

  function transferHost(room) {
    const host = room.players.get(room.hostId);

    if (host && !host.abandoned) return;

    const candidates = getConnectedPlayers(room);

    if (!candidates.length) return;

    const previousHostId = room.hostId;
    const nextHost = candidates[randomInt(candidates.length)];

    room.hostId = nextHost.id;

    console.log(`[Multiplayer] ${room.code} | New host: ${nextHost.username}`);

    return { code: room.code, previousHostId, hostId: nextHost.id, username: nextHost.username, displayName: nextHost.displayName };
  }

  /* BALL OWNERSHIP */

  function syncBallHolder(room) {
    const match = room.match;

    if (match.ball?.state !== "held") return;

    const activeSlot = match.turnIndex + 1;

    const owner = [...room.players.values()].find(player =>
      !player.abandoned && (player.controlledSlots ?? [player.slot]).includes(activeSlot)
    );

    match.ball.holderId = owner?.id ?? null;
  }

  /* RECONNECT STATE */

  function syncReconnectState(room) {
    const now = Date.now();
    const missing = getMissingPlayers(room);

    const waiting = missing.map(player => ({
      userId: player.id,
      username: player.username,
      displayName: player.displayName,
      slot: player.slot,
      controlledSlots: player.controlledSlots ?? [player.slot],
      reconnectDeadline: player.reconnectDeadline,
      claimDeadline: player.claimDeadline,
      canClaim: now >= player.reconnectDeadline
    }));

    room.match.reconnect = { waiting, missingSlots: getMissingSlots(room), eligibleSlots: getEligibleSlots(room), serverTime: now };
  }

  /* TIMER MANAGEMENT */

  function clearTimer(code) {
    const timer = timers.get(code);

    if (timer) {
      clearTimeout(timer);
      timers.delete(code);
    }
  }

  function scheduleTimer(room) {
    clearTimer(room.code);

    if (room.status !== "paused") return;

    const now = Date.now();
    const deadlines = [];

    for (const player of getMissingPlayers(room)) {
      if (now < player.reconnectDeadline) {
        deadlines.push(player.reconnectDeadline);
      } else {
        deadlines.push(player.claimDeadline);
      }
    }

    if (!deadlines.length) return;

    const delay = Math.max(50, Math.min(...deadlines) - now);

    const timer = setTimeout(() => {
      timers.delete(room.code);

      processTimeout(room.code).catch(error => {
        console.error(`[Multiplayer] Reconnect timer error (${room.code}):`, error.message);

        const currentRoom = rooms.get(room.code);

        if (currentRoom?.status === "paused") {
          const retry = setTimeout(() => {
            timers.delete(room.code);
            scheduleTimer(currentRoom);
          }, 1000);

          timers.set(room.code, retry);
        }
      });
    }, delay);

    timers.set(room.code, timer);
  }

  /* CLOSE MATCH */

  async function closeMatch(room, reason) {
    const previousStatus = room.status;

    room.status = "closed";

    try {
      await roomManager.saveRoom(room);
    } catch (error) {
      room.status = previousStatus;
      throw error;
    }

    clearTimer(room.code);

    matchManager.destroyRuntime(room.code);

    io.to(room.code).emit("match:closed", { code: room.code, reason });

    for (const player of room.players.values()) {
      await io.sockets.sockets.get(player.socketId)?.leave(room.code);
    }

    rooms.delete(room.code);

    console.log(`[Multiplayer] Match closed: ${room.code} | ${reason}`);
  }

  /* REFRESH MATCH */

  async function refreshRoom(room) {
    const connected = getConnectedPlayers(room);

    if (!connected.length) {
      await closeMatch(room, "ALL_PLAYERS_DISCONNECTED");
      return;
    }

    const missing = getMissingPlayers(room);
    const hostTransfer = transferHost(room);

    syncBallHolder(room);

    if (!missing.length) {
      room.status = "playing";
      room.match.reconnect = null;

      await roomManager.saveRoom(room);

      clearTimer(room.code);

      if (room.match.phase === "playing") {
        matchManager.resume(room.code);
      }

      emitRoom(room);

      if (hostTransfer) {
        io.to(room.code).emit("host:transferred", hostTransfer);
      }

      io.to(room.code).emit("match:resumed", { code: room.code, hostId: room.hostId });

      console.log(`[Multiplayer] Match resumed: ${room.code}`);

      return;
    }

    room.status = "paused";

    syncReconnectState(room);

    await roomManager.saveRoom(room);

    emitRoom(room);

    if (hostTransfer) {
      io.to(room.code).emit("host:transferred", hostTransfer);
    }

    scheduleTimer(room);
  }

  /* PLAYER DISCONNECT */

  async function disconnectPlayer(socket, code) {
    return roomManager.runExclusive(code, async () => {
      const room = getActiveRoom(code);
      const player = room?.players.get(socket.user.id);

      if (!room || !player) return;
      if (player.socketId !== socket.id || !player.connected || player.abandoned) return;

      const now = Date.now();

      player.connected = false;
      player.disconnectedAt = now;
      player.reconnectDeadline = now + RECONNECT_DURATION;
      player.claimDeadline = player.reconnectDeadline + CLAIM_DURATION;

      room.status = "paused";

      matchManager.pause(code);

      syncReconnectState(room);

      await roomManager.saveRoom(room);

      emitRoom(room);

      io.to(code).emit("player:disconnected", { code, userId: player.id, username: player.username, displayName: player.displayName, slot: player.slot, reconnectDeadline: player.reconnectDeadline });

      io.to(code).emit("match:paused", { code, reason: "PLAYER_DISCONNECTED", userId: player.id, reconnectDeadline: player.reconnectDeadline });

      scheduleTimer(room);

      console.log(`[Multiplayer] ${code} | ${player.username} disconnected | Reconnect: 30s`);
    });
  }

  /* PLAYER RECONNECT */

  async function reconnectPlayer(socket, code) {
    return roomManager.runExclusive(code, async () => {
      const room = getActiveRoom(code);
      const player = room?.players.get(socket.user.id);

      if (!room || !player) {
        throw new Error("Your previous match is no longer available.");
      }

      if (player.abandoned) {
        throw new Error("Your character has already been taken over.");
      }

      if (player.connected) {
        if (player.socketId !== socket.id) {
          throw new Error("Your account is already connected.");
        }

        await socket.join(code);

        emitRoom(room);

        return;
      }

      const noOneConnected = !getConnectedPlayers(room).length;

      if ((!player.reconnectDeadline || Date.now() >= player.reconnectDeadline) && !noOneConnected) {
        throw new Error("Reconnect time has expired.");
      }

      const previousPlayer = { ...player };
      const previousStatus = room.status;
      const previousReconnect = room.match.reconnect;

      await socket.join(code);

      if (!socket.connected) {
        await socket.leave(code);
        throw new Error("Connection lost during reconnect.");
      }

      player.socketId = socket.id;
      player.connected = true;

      delete player.disconnectedAt;
      delete player.reconnectDeadline;
      delete player.claimDeadline;

      try {
        await refreshRoom(room);
      } catch (error) {
        Object.assign(player, previousPlayer);

        room.status = previousStatus;
        room.match.reconnect = previousReconnect;

        await socket.leave(code);

        scheduleTimer(room);

        throw error;
      }

      socket.emit("match:reconnected", { code, matchId: room.match.id, controlledSlots: player.controlledSlots });

      io.to(code).emit("player:reconnected", { code, userId: player.id, username: player.username, displayName: player.displayName });

      console.log(`[Multiplayer] ${code} | ${player.username} reconnected`);
    });
  }

  /* CHARACTER TRANSFER */

  function transferCharacter(room, source, target, slot) {
    const sourceSlots = source.controlledSlots ?? [source.slot];
    const targetSlots = target.controlledSlots ?? [target.slot];

    if (!sourceSlots.includes(slot) || targetSlots.includes(slot)) return false;

    source.controlledSlots = sourceSlots.filter(value => value !== slot);
    target.controlledSlots = [...targetSlots, slot].sort((a, b) => a - b);

    if (!source.controlledSlots.length) {
      source.abandoned = true;
      source.abandonedAt = Date.now();

      delete source.reconnectDeadline;
      delete source.claimDeadline;
    }

    syncBallHolder(room);

    return true;
  }

  /* CLAIM CHARACTER */

  async function claimCharacter(socket, code, slot) {
    return roomManager.runExclusive(code, async () => {
      const room = getActiveRoom(code);
      const target = room?.players.get(socket.user.id);

      if (!room || room.status !== "paused") {
        throw new Error("No character is available to claim.");
      }

      if (!target || !target.connected || target.abandoned || target.socketId !== socket.id) {
        throw new Error("You cannot claim a character.");
      }

      if (!Number.isInteger(slot) || slot < 1 || slot > 3) {
        throw new Error("Invalid character slot.");
      }

      const now = Date.now();

      const source = getMissingPlayers(room).find(player =>
        now >= player.reconnectDeadline &&
        now < player.claimDeadline &&
        (player.controlledSlots ?? [player.slot]).includes(slot)
      );

      if (!source) {
        throw new Error("This character is not available.");
      }

      if (!transferCharacter(room, source, target, slot)) {
        throw new Error("Unable to claim character.");
      }

      await refreshRoom(room);

      io.to(code).emit("character:claimed", { code, slot, previousOwnerId: source.id, newOwnerId: target.id, username: target.username, displayName: target.displayName, controlledSlots: target.controlledSlots, automatic: false });

      console.log(`[Multiplayer] ${code} | ${target.username} claimed BRO ${slot}`);
    });
  }

  /* RANDOM AUTO TAKEOVER */

  function selectAutoOwner(room) {
    const connected = getConnectedPlayers(room);

    if (!connected.length) return null;

    return connected[randomInt(connected.length)];
  }

  /* FORFEIT MATCH */

  async function forfeitMatch(socket, code) {
    return roomManager.runExclusive(code, async () => {
      const room = getActiveRoom(code);
      const player = room?.players.get(socket.user.id);

      if (!room || !player || player.abandoned) {
        throw new Error("This match is no longer available.");
      }

      if (player.connected) {
        throw new Error("Leave the match before forfeiting.");
      }

      if (!player.reconnectDeadline || Date.now() >= player.reconnectDeadline) {
        throw new Error("Reconnect time has expired.");
      }

      if (!getConnectedPlayers(room).length) {
        await closeMatch(room, "ALL_PLAYERS_DISCONNECTED");

        return { code, transfers: [], hostId: null };
      }

      const previousPlayers = new Map([...room.players].map(([id, member]) => [
        id, { ...member, controlledSlots: [...(member.controlledSlots ?? [member.slot])] }
      ]));

      const previousStatus = room.status;
      const previousHostId = room.hostId;
      const previousReconnect = room.match.reconnect;
      const previousHolderId = room.match.ball?.holderId;

      const slots = [...(player.controlledSlots ?? [player.slot])];
      const transfers = [];

      room.status = "paused";

      matchManager.pause(code);

      try {
        for (const slot of slots) {
          const target = selectAutoOwner(room);

          if (!target || !transferCharacter(room, player, target, slot)) {
            throw new Error("Unable to transfer character.");
          }

          transfers.push({
            code,
            slot,
            previousOwnerId: player.id,
            newOwnerId: target.id,
            username: target.username,
            displayName: target.displayName,
            controlledSlots: [...target.controlledSlots],
            automatic: true,
            reason: "PLAYER_FORFEITED"
          });
        }

        player.connected = false;
        player.abandoned = true;
        player.forfeited = true;
        player.forfeitedAt = Date.now();
        player.abandonedAt = Date.now();
        player.controlledSlots = [];

        delete player.disconnectedAt;
        delete player.reconnectDeadline;
        delete player.claimDeadline;

        await socket.leave(code);

        await refreshRoom(room);

      } catch (error) {
        for (const [id, previous] of previousPlayers) {
          const member = room.players.get(id);

          if (!member) continue;

          for (const key of Object.keys(member)) {
            if (!(key in previous)) delete member[key];
          }

          Object.assign(member, previous);
        }

        room.status = previousStatus;
        room.hostId = previousHostId;
        room.match.reconnect = previousReconnect;

        if (room.match.ball) {
          room.match.ball.holderId = previousHolderId;
        }

        scheduleTimer(room);

        throw error;
      }

      for (const transfer of transfers) {
        io.to(code).emit("character:claimed", transfer);

        console.log(`[Multiplayer] ${code} | Forfeit takeover: ${transfer.username} → BRO ${transfer.slot}`);
      }

      io.to(code).emit("player:forfeited", { code, userId: player.id, username: player.username, transfers });

      console.log(`[Multiplayer] ${code} | ${player.username} forfeited the match`);

      return { code, transfers, hostId: room.hostId };
    });
  }

  /* AUTO TAKEOVER AFTER TIMEOUT */

  async function processTimeout(code) {
    return roomManager.runExclusive(code, async () => {
      const room = getActiveRoom(code);

      if (!room || room.status !== "paused") return;

      // Keep an all-offline match intact: the last player can still return
      // and resume it instead of losing the room on a refresh/tab close.
      if (!getConnectedPlayers(room).length) return;

      const now = Date.now();
      const missingPlayers = getMissingPlayers(room);
      const transfers = [];

      for (const source of missingPlayers) {
        if (now < source.claimDeadline) continue;

        const slots = [...(source.controlledSlots ?? [source.slot])];

        for (const slot of slots) {
          const target = selectAutoOwner(room);

          if (!target) break;
          if (!transferCharacter(room, source, target, slot)) continue;

          transfers.push({ code, slot, previousOwnerId: source.id, newOwnerId: target.id, username: target.username, displayName: target.displayName, controlledSlots: [...target.controlledSlots], automatic: true });

          console.log(`[Multiplayer] ${code} | Auto takeover: ${target.username} → BRO ${slot}`);
        }
      }

      await refreshRoom(room);

      for (const transfer of transfers) {
        io.to(code).emit("character:claimed", transfer);
      }
    });
  }

  /* CLEANUP */

  function destroy() {
    for (const code of timers.keys()) {
      clearTimer(code);
    }

    timers.clear();
  }

  return { disconnectPlayer, reconnectPlayer, claimCharacter, forfeitMatch, clearTimer, destroy };
}
