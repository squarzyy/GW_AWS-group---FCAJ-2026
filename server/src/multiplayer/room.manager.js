export function createRoomManager(rooms, roomRepository) {
    const queues = new Map();

    function runExclusive(code, task) {
        const previous = queues.get(code) || Promise.resolve();
        const next = previous.catch(() => { }).then(task);

        queues.set(code, next);

        return next.finally(() => {
            if (queues.get(code) === next) queues.delete(code);
        });
    }

    async function saveRoom(room) {
        const players = [...room.players.values()].map(({ socketId, ...player }) => player);

        const saved = await roomRepository.update(room.code, {
            hostId: room.hostId,
            status: room.status,
            players,
            match: room.match || null
        });

        if (!saved) throw new Error("Room not found in database.");

        return saved;
    }

    function findPlayerRoom(userId) {
        for (const room of rooms.values()) {
            if (!["lobby", "playing", "paused"].includes(room.status)) continue;

            const player = room.players.get(userId);

            if (player && !player.abandoned) {
                return room;
            }
        }

        return null;
    }

    async function joinRoom(socket, code) {
        code = String(code || "").trim().toUpperCase();

        return runExclusive(code, async () => {
            const room = rooms.get(code);

            if (!room || room.status !== "lobby") throw new Error("Room not found or match already started.");

            const existingRoom = findPlayerRoom(socket.user.id);

            if (existingRoom && existingRoom.code !== code) throw new Error("You are already in another room.");

            if (room.players.has(socket.user.id)) {
                const player = room.players.get(socket.user.id);

                if (player.socketId !== socket.id) {
                    if (player.connected) {
                        throw new Error("Your account is already connected to this room.");
                    }

                    player.socketId = socket.id;
                    player.connected = true;
                    delete player.reconnectDeadline;

                    await saveRoom(room);
                }

                await socket.join(code);
                return room;
            }

            if (room.players.size >= 3) throw new Error("This room is full.");

            const usedBros = [...room.players.values()].map(player => player.bro ?? player.slot);
            const bro = [1, 2, 3].find(number => !usedBros.includes(number));
            const joinOrder = Math.max(-1, ...[...room.players.values()].map(member => member.joinOrder ?? member.slot ?? 0)) + 1;
            const player = { id: socket.user.id, username: socket.user.username, displayName: socket.user.displayName, bro, slot: bro, joinOrder, ready: false, connected: true, controlledSlots: [bro], socketId: socket.id };

            room.players.set(player.id, player);

            try {
                await saveRoom(room);
            } catch (error) {
                room.players.delete(player.id);
                throw error;
            }

            await socket.join(code);

            console.log(`[Multiplayer] ${player.username} joined ${code} | Bro ${bro} | ${room.players.size}/3`);

            return room;
        });
    }

    async function setReady(socket, code, ready) {
        return runExclusive(code, async () => {
            const room = rooms.get(code);
            const player = room?.players.get(socket.user.id);

            if (!player || player.socketId !== socket.id || room.status !== "lobby") throw new Error("Unable to update ready status.");

            if (typeof ready !== "boolean") throw new Error("Invalid ready status.");

            const previousReady = player.ready;

            player.ready = ready;

            try {
                await saveRoom(room);
            } catch (error) {
                player.ready = previousReady;
                throw error;
            }

            console.log(`[Multiplayer] ${player.username} | ${ready ? "READY" : "NOT READY"}`);

            return room;
        });
    }

    async function selectBro(socket, code, bro) {
        return runExclusive(code, async () => {
            const room = rooms.get(code);
            const player = room?.players.get(socket.user.id);

            if (!room || room.status !== "lobby" || !player || player.socketId !== socket.id || !player.connected) {
                throw new Error("You can only choose a Bro in the waiting lobby.");
            }

            if (!Number.isInteger(bro) || bro < 1 || bro > 3) {
                throw new Error("Choose a valid Bro.");
            }

            const taken = [...room.players.values()].some(member => member.id !== player.id && (member.bro ?? member.slot) === bro);

            if (taken) throw new Error("That Bro has already been selected.");

            const previous = { bro: player.bro, slot: player.slot, ready: player.ready };

            player.bro = bro;
            // `slot` remains the public identity used by older lobby and
            // reconnect views; in an active match controlledSlots becomes
            // the randomly assigned court position instead.
            player.slot = bro;
            player.ready = false;

            try {
                await saveRoom(room);
            } catch (error) {
                Object.assign(player, previous);
                throw error;
            }

            return room;
        });
    }

    async function disconnectLobby(socket, code) {
        return runExclusive(code, async () => {
            const room = rooms.get(code);
            const player = room?.players.get(socket.user.id);

            if (!room || room.status !== "lobby" || !player || player.socketId !== socket.id) return null;

            player.connected = false;
            delete player.reconnectDeadline;

            await saveRoom(room);

            return room;
        });
    }

    async function reconnectLobby(socket, code) {
        return runExclusive(code, async () => {
            const room = rooms.get(code);
            const player = room?.players.get(socket.user.id);

            if (!room || room.status !== "lobby" || !player || player.connected) return null;

            await socket.join(code);

            player.socketId = socket.id;
            player.connected = true;
            delete player.reconnectDeadline;

            await saveRoom(room);

            return room;
        });
    }

    async function transferHost(socket, code, targetId) {
        return runExclusive(code, async () => {
            const room = rooms.get(code);
            const host = room?.players.get(socket.user.id);
            const target = room?.players.get(targetId);

            if (!room || room.status !== "lobby" || room.hostId !== socket.user.id || !host?.connected) {
                throw new Error("Only the connected host can transfer the crown.");
            }

            if (!target || !target.connected || target.id === host.id) {
                throw new Error("Choose a connected teammate to become host.");
            }

            room.hostId = target.id;
            await saveRoom(room);

            return { room, previousHostId: host.id, hostId: target.id, username: target.username, displayName: target.displayName };
        });
    }

    async function kickPlayer(socket, code, targetId) {
        return runExclusive(code, async () => {
            const room = rooms.get(code);
            const host = room?.players.get(socket.user.id);
            const target = room?.players.get(targetId);

            if (!room || room.status !== "lobby" || room.hostId !== socket.user.id || !host?.connected) {
                throw new Error("Only the connected host can remove a player.");
            }

            if (!target || target.id === host.id) throw new Error("You cannot remove yourself from the room.");

            room.players.delete(target.id);
            await saveRoom(room);

            return { room, target };
        });
    }

    async function leaveRoom(socket, code) {
        return runExclusive(code, async () => {
            const room = rooms.get(code);
            const player = room?.players.get(socket.user.id);

            if (!player || player.socketId !== socket.id) return null;

            if (room.status !== "lobby") throw new Error("Cannot leave an active match.");

            const previousPlayers = new Map(room.players);
            const previousHost = room.hostId;

            room.players.delete(player.id);

            try {
                if (room.players.size === 0) {
                    await roomRepository.update(code, { players: [], status: "closed", closedAt: new Date() });
                    room.status = "closed";
                    rooms.delete(code);
                } else {
                    if (room.hostId === player.id) {
                        const candidates = [...room.players.values()];
                        room.hostId = candidates[Math.floor(Math.random() * candidates.length)].id;
                    }

                    await saveRoom(room);
                }
            } catch (error) {
                room.players = previousPlayers;
                room.hostId = previousHost;
                throw error;
            }

            await socket.leave(code);

            console.log(`[Multiplayer] ${player.username} left ${code}`);

            return room;
        });
    }

    return { joinRoom, setReady, selectBro, leaveRoom, disconnectLobby, reconnectLobby, transferHost, kickPlayer, saveRoom, findPlayerRoom, runExclusive };
}
