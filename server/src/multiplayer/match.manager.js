import { randomUUID, randomInt } from "node:crypto";
import { performance } from "node:perf_hooks";
import { PhysicsManager } from "./physics.manager.js";
import { createMapRotation, createLevelConfig, getMapConfig, getNextLevel, isFinalLevel } from "./map.manager.js";
import { calculateLiveScore, calculateLevelScore, calculateMatchScore } from "./score.manager.js";

const FIXED_DELTA = 1000 / 60;
const SNAPSHOT_INTERVAL = 50;
const MAX_PHYSICS_STEPS = 15;
const LEVEL_SUMMARY_DURATION = 30_000;

export function createMatchManager({ io, rooms, roomManager, emitRoom }) {
    const runtimes = new Map();
    const busyRooms = new Set();

    let loopTimer = null;

    /* ======================================
       LEVEL INITIALIZATION
    ====================================== */

    function shuffle(values) {
        const result = [...values];

        for (let index = result.length - 1; index > 0; index--) {
            const swapIndex = randomInt(index + 1);
            [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
        }

        return result;
    }

    function createLevel(levelId, room) {
        const config = createLevelConfig(levelId);
        const level = structuredClone(getMapConfig(levelId));
        const activePlayers = [...room.players.values()]
            .filter(player => !player.abandoned)
            .sort((a, b) => (a.bro ?? a.slot) - (b.bro ?? b.slot));
        const previousBroPositions = room.match?.broPositions;
        const getControlledBros = player => {
            const slots = player.controlledSlots ?? [player.slot];

            // `controlledSlots` are court positions. Convert them back to
            // persistent Bro identities before the next court shuffle.
            return slots.map(slot => previousBroPositions?.[slot - 1] ?? player.bro ?? player.slot);
        };
        const ownedBros = activePlayers.flatMap(getControlledBros);
        const broPositions = shuffle([...new Set(ownedBros)]);

        // Ownership can change after an AFK takeover. Preserve those Bro
        // identities; only their left-to-right court positions rotate.
        level.players = level.players.map((player, index) => ({
            ...player,
            character: broPositions[index]
        }));

        for (const player of activePlayers) {
            player.controlledSlots = getControlledBros(player)
                .map(bro => broPositions.indexOf(bro) + 1)
                .filter(slot => slot > 0)
                .sort((a, b) => a - b);
        }

        const physics = new PhysicsManager(level);

        return {
            physics,
            config,
            runtime: {
                physics,
                lastTime: performance.now(),
                lastSnapshot: 0,
                accumulator: 0,
                sequence: 0,
                pendingResult: null
            },
            playerPositions: level.players.map(({ x, y }) => ({ x, y })),
            broPositions
        };
    }

    function resetLevelState(match, config) {
        Object.assign(match, {
            phase: "playing",
            currentLevelId: config.levelId,
            levelName: config.levelName,
            difficulty: config.difficulty,
            attempts: config.attempts,
            maxAttempts: config.attempts,
            timeLimit: config.timeLimit,
            remainingTime: config.remainingTime,
            turnIndex: 0,
            successfulPasses: 0,
            passBonusRoutes: [],
            starsCollected: 0,
            liveScore: 0,
            levelResult: null,
            nextLevelDeadline: null,
            ball: null,
            stars: [],
            directions: [],
            broPositions: [],
            levelStartedAt: Date.now()
        });
    }

    /* ======================================
       PLAYER PERMISSION
    ====================================== */

    function requireMember(socket, room) {
        const player = room?.players.get(socket.user.id);

        if (!player || player.abandoned || player.socketId !== socket.id || !player.connected) {
            throw new Error("You are not connected to this room.");
        }

        return player;
    }

    function requireHost(socket, room) {
        requireMember(socket, room);

        if (room.hostId !== socket.user.id) {
            throw new Error("Only the host can perform this action.");
        }
    }

    function requireTurn(socket, room, playerIndex) {
        const player = requireMember(socket, room);

        if (room.status !== "playing" || room.match?.phase !== "playing") {
            throw new Error("Match is not active.");
        }

        if (room.match.ball?.state !== "held") {
            throw new Error("Ball is already in flight.");
        }

        if (!Number.isInteger(playerIndex) || playerIndex !== room.match.turnIndex) {
            throw new Error("Invalid player turn.");
        }

        const controlledSlots = player.controlledSlots ?? [player.slot];

        if (!controlledSlots.includes(playerIndex + 1)) {
            throw new Error("You cannot control this character.");
        }

        return player;
    }

    function getSlotOwner(room, index) {
        const slot = index + 1;

        return [...room.players.values()].find(player =>
            !player.abandoned && (player.controlledSlots ?? [player.slot]).includes(slot)
        );
    }

    // Levels always contain three characters.  When a smaller party starts a
    // match, give every unoccupied character to a connected player so the
    // turn rotation can still progress through the whole level.
    function assignOpenSlots(room) {
        const players = [...room.players.values()]
            .filter(player => !player.abandoned && player.connected)
            .sort((a, b) => a.slot - b.slot);

        for (const player of players) {
            player.controlledSlots = [player.slot];
        }

        const occupiedSlots = new Set(players.map(player => player.slot));
        const openSlots = [1, 2, 3].filter(slot => !occupiedSlots.has(slot));

        for (const slot of openSlots) {
            const controller = players.reduce((leastLoaded, player) =>
                player.controlledSlots.length < leastLoaded.controlledSlots.length ? player : leastLoaded
            );

            controller.controlledSlots.push(slot);
            controller.controlledSlots.sort((a, b) => a - b);
        }
    }

    function randomizeCharacterSlots(room) {
        const characters = shuffle([1, 2, 3]);

        [...room.players.values()]
            .filter(player => !player.abandoned)
            .sort((a, b) => a.id.localeCompare(b.id))
            .forEach((player, index) => {
                player.slot = characters[index];
                player.controlledSlots = [player.slot];
            });
    }

    /* ======================================
       STATE SYNCHRONIZATION
    ====================================== */

    function syncPhysicsState(room, runtime) {
        const match = room.match;
        const physicsState = runtime.physics.getState();

        match.turnIndex = physicsState.turnIndex;
        match.stars = physicsState.stars;
        match.starsCollected = physicsState.starsCollected;
        match.directions = physicsState.players;

        match.liveScore = calculateLiveScore({
            successfulPasses: match.successfulPasses,
            starsCollected: match.starsCollected
        });

        const holder = getSlotOwner(room, match.turnIndex);

        match.ball = {
            ...physicsState.ball,
            holderId: physicsState.ball.state === "held" ? holder?.id ?? null : null
        };
    }

    function emitSnapshot(room, runtime, force = false) {
        const now = performance.now();

        if (!force && now - runtime.lastSnapshot < SNAPSHOT_INTERVAL) return;

        runtime.lastSnapshot = now;
        runtime.sequence += 1;

        const match = room.match;

        const snapshot = {
            code: room.code,
            matchId: match.id,
            sequence: runtime.sequence,
            status: room.status,
            phase: match.phase,
            currentLevel: match.currentLevel,
            currentLevelId: match.currentLevelId,
            turnIndex: match.turnIndex,
            attempts: match.attempts,
            remainingTime: match.remainingTime,
            successfulPasses: match.successfulPasses,
            starsCollected: match.starsCollected,
            liveScore: match.liveScore,
            totalScore: match.totalScore,
            nextLevelDeadline: match.nextLevelDeadline,
            ball: match.ball,
            stars: match.stars,
            directions: match.directions,
            broPositions: match.broPositions
        };

        io.to(room.code).volatile.emit("match:snapshot", snapshot);
    }

    /* ======================================
       START MATCH
    ====================================== */

    async function startMatch(socket, code) {
        return roomManager.runExclusive(code, async () => {
            const room = rooms.get(code);

            if (!room || room.status !== "lobby") {
                throw new Error("Room is unavailable.");
            }

            requireHost(socket, room);

            if (room.players.size !== 3) {
                throw new Error("Three players are required to start a match.");
            }

            const players = [...room.players.values()];

            if (players.some(player => !player.ready || !player.connected)) {
                throw new Error("All players must be connected and ready.");
            }

            const rotation = createMapRotation();
            const { physics, config, runtime, playerPositions, broPositions } = createLevel(rotation.currentLevelId, room);

            const previousMatch = room.match;

            room.match = {
                id: randomUUID(),
                startedAt: Date.now(),
                ...rotation,
                totalScore: 0,
                totalStars: 0,
                totalPasses: 0,
                levelResults: []
            };

            resetLevelState(room.match, config);
            room.match.playerPositions = playerPositions;
            room.match.broPositions = broPositions;

            room.status = "playing";

            syncPhysicsState(room, runtime);

            try {
                await roomManager.saveRoom(room);
            } catch (error) {
                physics.destroy();

                room.status = "lobby";
                room.match = previousMatch;

                throw error;
            }

            runtime.lastTime = performance.now();

            runtimes.set(code, runtime);

            io.to(code).emit("match:started", {
                code,
                matchId: room.match.id,
                mapOrder: room.match.mapOrder,
                currentLevel: room.match.currentLevel,
                currentLevelId: room.match.currentLevelId,
                totalLevels: room.match.totalLevels,
                activePlayerId: room.match.ball.holderId
            });

            emitRoom(room);
            emitSnapshot(room, runtime, true);

            console.log(`[Multiplayer] Match started: ${code} | Maps: ${room.match.mapOrder.join(" → ")}`);
        });
    }

    /* ======================================
       CHARACTER DIRECTION
    ====================================== */

    async function setDirection(socket, code, payload) {
        return roomManager.runExclusive(code, async () => {
            const room = rooms.get(code);
            const runtime = runtimes.get(code);

            if (!room || !runtime) return;

            const { playerIndex, direction } = payload;

            requireTurn(socket, room, playerIndex);

            if (!["front", "left", "right"].includes(direction)) return;

            const updated = runtime.physics.setDirection(playerIndex, direction);

            if (!updated) return;

            syncPhysicsState(room, runtime);

            socket.to(code).volatile.emit("player:direction", {
                code,
                playerIndex,
                direction
            });
        });
    }

    /* ======================================
       AIM SYNCHRONIZATION
    ====================================== */

    async function relayAim(socket, code, payload) {
        return roomManager.runExclusive(code, async () => {
            const room = rooms.get(code);
            const runtime = runtimes.get(code);

            if (!room || !runtime) return;

            const { playerIndex, angle, power, path } = payload;

            requireTurn(socket, room, playerIndex);

            if (!Array.isArray(path) || path.length > 32) return;

            const level = runtime.physics.level;

            const validPath = path.every(point =>
                point &&
                Number.isFinite(point.x) &&
                Number.isFinite(point.y) &&
                Math.abs(point.x) <= level.width * 3 &&
                Math.abs(point.y) <= level.height * 3
            );

            if (!validPath) return;

            socket.to(code).volatile.emit("player:aim", {
                code,
                playerIndex,
                angle: Number.isFinite(angle) ? angle : 0,
                power: Number.isFinite(power) ? Math.max(0, Math.min(1, power)) : 0,
                path: path.map(({ x, y }) => ({ x, y }))
            });
        });
    }

    /* ======================================
       THROW REQUEST
    ====================================== */

    async function requestThrow(socket, code, payload) {
        return roomManager.runExclusive(code, async () => {
            const room = rooms.get(code);
            const runtime = runtimes.get(code);

            if (!room || !runtime) {
                throw new Error("Match not found.");
            }

            const { playerIndex, angle, power } = payload;

            requireTurn(socket, room, playerIndex);

            const throwData = runtime.physics.throwBall({
                playerIndex,
                angle,
                power
            });

            syncPhysicsState(room, runtime);

            room.match.throws = (room.match.throws ?? 0) + 1;

            io.to(code).emit("throw:accepted", {
                code,
                matchId: room.match.id,
                currentLevel: room.match.currentLevel,
                by: socket.user.id,
                ...throwData
            });

            emitRoom(room);
            emitSnapshot(room, runtime, true);

            console.log(`[Multiplayer] ${socket.user.username} threw the ball | Level ${room.match.currentLevel}`);
        });
    }

    /* ======================================
       PHYSICS EVENTS
    ====================================== */

    function processPhysicsEvents(room, runtime, events) {
        const match = room.match;
        let changed = false;

        for (const event of events) {
            if (match.phase !== "playing") break;

            switch (event.type) {
                case "BALL_STUCK": {
                    io.to(room.code).emit("ball:stuck", {
                        code: room.code,
                        currentLevel: match.currentLevel,
                        ...event
                    });

                    changed = true;

                    break;
                }

                case "BALL_UNSTUCK": {
                    io.to(room.code).emit("ball:unstuck", {
                        code: room.code,
                        currentLevel: match.currentLevel
                    });

                    changed = true;

                    break;
                }

                case "STAR_COLLECTED": {
                    syncPhysicsState(room, runtime);

                    io.to(room.code).emit("star:collected", {
                        code: room.code,
                        currentLevel: match.currentLevel,
                        ...event,
                        liveScore: match.liveScore
                    });

                    changed = true;

                    console.log(`[Multiplayer] ${room.code} | Star ${event.id} collected | +${event.points} PTS`);

                    break;
                }

                case "PASS_COMPLETED": {
                    // Catching your own rebound only returns possession; it is
                    // not a pass and therefore cannot award pass points.
                    const isSelfCatch = event.from === event.to;
                    const route = `${event.from}->${event.to}`;
                    const routes = Array.isArray(match.passBonusRoutes) ? match.passBonusRoutes : [];
                    const scoredPass = !isSelfCatch && !routes.includes(route);

                    if (scoredPass) {
                        match.passBonusRoutes = [...routes, route];
                        match.successfulPasses = match.passBonusRoutes.length;
                    }

                    syncPhysicsState(room, runtime);

                    io.to(room.code).emit("pass:completed", {
                        code: room.code,
                        currentLevel: match.currentLevel,
                        from: event.from,
                        to: event.to,
                        points: scoredPass ? 100 : 0,
                        liveScore: match.liveScore
                    });

                    changed = true;

                    console.log(`[Multiplayer] ${room.code} | BRO ${event.from + 1} → BRO ${event.to + 1}`);

                    break;
                }

                case "BALL_LOST": {
                    match.attempts = Math.max(0, match.attempts - 1);

                    io.to(room.code).emit("ball:lost", {
                        code: room.code,
                        currentLevel: match.currentLevel,
                        reason: event.reason,
                        x: event.x,
                        y: event.y,
                        attempts: match.attempts
                    });

                    if (match.attempts <= 0) {
                        completeLevel(room, runtime, false, "OUT OF BALLS");
                    } else {
                        runtime.physics.resetBall();

                        syncPhysicsState(room, runtime);
                    }

                    changed = true;

                    break;
                }

                case "BASKET_SCORED": {
                    completeLevel(room, runtime, true, "LEVEL COMPLETE");

                    changed = true;

                    break;
                }
            }
        }

        return changed;
    }

    /* ======================================
       LEVEL COMPLETION
    ====================================== */

    function completeLevel(room, runtime, victory, reason) {
        const match = room.match;

        if (match.phase !== "playing") return;

        runtime.physics.stopBall();
        runtime.physics.pause();

        syncPhysicsState(room, runtime);

        match.ball = { ...match.ball, state: "hidden", holderId: null };

        const score = calculateLevelScore({
            victory,
            difficulty: match.difficulty,
            successfulPasses: match.successfulPasses,
            starsCollected: match.starsCollected,
            attemptsRemaining: match.attempts
        });

        const result = {
            level: match.currentLevel,
            levelId: match.currentLevelId,
            levelName: match.levelName,
            difficulty: match.difficulty,
            victory,
            reason,
            attemptsRemaining: match.attempts,
            successfulPasses: match.successfulPasses,
            starsCollected: match.starsCollected,
            timeRemaining: Math.ceil(match.remainingTime / 1000),
            score,
            completedAt: Date.now()
        };

        match.levelResults.push(result);
        match.levelResult = result;

        if (victory) {
            match.completedMaps.push(match.currentLevelId);
        }

        const summary = calculateMatchScore(match.levelResults);

        match.totalScore = summary.totalScore;
        match.totalStars = summary.totalStars;
        match.totalPasses = summary.totalPasses;

        const finalLevel = isFinalLevel(match);

        if (finalLevel) {
            match.phase = "finished";
            match.endedAt = Date.now();

            match.finalResult = {
                ...summary,
                victory: summary.completedMaps === match.totalLevels,
                players: [...room.players.values()]
                    .filter(player => !player.abandoned)
                    .map(player => ({
                        id: player.id,
                        username: player.username,
                        displayName: player.displayName,
                        slot: player.slot,
                        score: summary.totalScore
                    }))
            };

            room.status = "finished";

        } else {
            match.phase = "level_summary";
            match.nextLevelDeadline = Date.now() + LEVEL_SUMMARY_DURATION;
        }

        runtime.pendingResult = {
            result,
            finalLevel
        };
    }

    /* ======================================
       SAVE & BROADCAST RESULT
    ====================================== */

    async function publishResult(room, runtime) {
        const pending = runtime.pendingResult;

        if (!pending) return;

        await roomManager.saveRoom(room);

        runtime.pendingResult = null;

        const match = room.match;

        emitRoom(room);
        emitSnapshot(room, runtime, true);

        io.to(room.code).emit("level:ended", {
            code: room.code,
            matchId: match.id,
            result: pending.result,
            totalScore: match.totalScore,
            currentLevel: match.currentLevel,
            totalLevels: match.totalLevels,
            isFinalLevel: pending.finalLevel
        });

        console.log(`[Multiplayer] ${room.code} | Level ${match.currentLevel} completed | ${pending.result.score.totalScore} PTS`);

        if (!pending.finalLevel) return;

        io.to(room.code).emit("match:ended", {
            code: room.code,
            matchId: match.id,
            made: match.finalResult.victory,
            result: match.finalResult,
            levelResults: match.levelResults
        });

        console.log(`[Multiplayer] Match finished: ${room.code} | Total: ${match.totalScore} PTS`);

        destroyRuntime(room.code);

        for (const member of room.players.values()) {
            await io.sockets.sockets.get(member.socketId)?.leave(room.code);
        }

        rooms.delete(room.code);
    }

    /* ======================================
       NEXT LEVEL
    ====================================== */

    async function advanceLevel(room, code) {
        const previousRuntime = runtimes.get(code);

        if (!previousRuntime) {
            throw new Error("Match not found.");
        }

        if (!["playing", "paused"].includes(room.status) || room.match.phase !== "level_summary") {
            throw new Error("The current level has not ended.");
        }

        if (previousRuntime.pendingResult) {
            throw new Error("Please wait until the level result is saved.");
        }

        const activePlayers = [...room.players.values()].filter(player => !player.abandoned && player.connected);

        if (!activePlayers.length) {
            throw new Error("At least one player must be connected.");
        }

        const next = getNextLevel(room.match);

        if (!next) {
            throw new Error("No remaining maps.");
        }

        const previousMatch = structuredClone(room.match);
        const previousStatus = room.status;
        const previousPlayers = new Map([...room.players].map(([id, player]) => [
            id,
            { ...player, controlledSlots: [...(player.controlledSlots ?? [player.slot])] }
        ]));
        const transfers = [];

        // A taken-over player is no longer part of the next level. Their
        // Bro ownership stays with the remaining players, while the old
        // disconnected card disappears from the squad UI.
        for (const [playerId, player] of room.players) {
            if (player.abandoned) room.players.delete(playerId);
        }

        // Continuing to the next map is an explicit decision to continue
        // without disconnected teammates. Give their characters to the
        // connected squad now rather than leaving the room paused until
        // the reconnect timer expires.
        for (const source of room.players.values()) {
            if (source.connected || source.abandoned) continue;

            const slots = [...(source.controlledSlots ?? [source.slot])];

            for (const slot of slots) {
                const target = activePlayers.reduce((leastLoaded, player) =>
                    (player.controlledSlots ?? [player.slot]).length < (leastLoaded.controlledSlots ?? [leastLoaded.slot]).length
                        ? player
                        : leastLoaded
                );

                target.controlledSlots = [...(target.controlledSlots ?? [target.slot]), slot]
                    .sort((a, b) => a - b);

                transfers.push({
                    code,
                    slot,
                    previousOwnerId: source.id,
                    newOwnerId: target.id,
                    username: target.username,
                    displayName: target.displayName,
                    controlledSlots: [...target.controlledSlots],
                    automatic: true,
                    reason: "CONTINUED_TO_NEXT_MAP"
                });
            }

            source.connected = false;
            source.abandoned = true;
            source.abandonedAt = Date.now();
            source.controlledSlots = [];

            delete source.disconnectedAt;
            delete source.reconnectDeadline;
            delete source.claimDeadline;
        }

        room.status = "playing";
        room.match.reconnect = null;

        const { physics, config, runtime, playerPositions, broPositions } = createLevel(next.currentLevelId, room);

        runtime.sequence = previousRuntime.sequence;

        room.match.currentLevel = next.currentLevel;

        resetLevelState(room.match, config);
        room.match.playerPositions = playerPositions;
        room.match.broPositions = broPositions;

        syncPhysicsState(room, runtime);

        try {
            await roomManager.saveRoom(room);
        } catch (error) {
            physics.destroy();

            room.match = previousMatch;
            room.status = previousStatus;
            room.players = new Map([...previousPlayers].map(([id, player]) => [id, { ...player, controlledSlots: [...player.controlledSlots] }]));

            throw error;
        }

        previousRuntime.physics.destroy();

        runtime.lastTime = performance.now();

        runtimes.set(code, runtime);

        io.to(code).emit("level:started", {
            code,
            matchId: room.match.id,
            currentLevel: room.match.currentLevel,
            currentLevelId: room.match.currentLevelId,
            totalLevels: room.match.totalLevels
        });

        emitRoom(room);
        emitSnapshot(room, runtime, true);

        for (const transfer of transfers) {
            io.to(code).emit("character:claimed", transfer);
        }

        console.log(`[Multiplayer] ${code} | Level ${room.match.currentLevel}/${room.match.totalLevels} | Map ${room.match.currentLevelId}`);
    }

    async function nextLevel(socket, code) {
        return roomManager.runExclusive(code, async () => {
            const room = rooms.get(code);

            if (!room) {
                throw new Error("Match not found.");
            }

            requireHost(socket, room);

            return advanceLevel(room, code);
        });
    }

    /* ======================================
       SERVER GAME LOOP
    ====================================== */

    async function tickRoom(room, runtime) {
        if (runtime.pendingResult) {
            await publishResult(room, runtime);
            return;
        }

        const match = room.match;
        const now = performance.now();

        if (match.phase === "level_summary") {
            if (Number.isFinite(match.nextLevelDeadline) && Date.now() >= match.nextLevelDeadline) {
                await advanceLevel(room, room.code);
            }

            runtime.lastTime = now;
            runtime.accumulator = 0;

            return;
        }

        if (room.status !== "playing" || match.phase !== "playing") {
            runtime.lastTime = now;
            runtime.accumulator = 0;

            return;
        }

        const elapsed = Math.max(0, now - runtime.lastTime);

        runtime.lastTime = now;

        match.remainingTime = Math.max(0, match.remainingTime - elapsed);

        if (match.remainingTime <= 0) {
            completeLevel(room, runtime, false, "TIME UP");

            await publishResult(room, runtime);

            return;
        }

        runtime.accumulator += Math.min(elapsed, 250);

        let steps = 0;
        let changed = false;

        while (
            runtime.accumulator >= FIXED_DELTA &&
            steps < MAX_PHYSICS_STEPS &&
            match.phase === "playing"
        ) {
            const events = runtime.physics.step();

            runtime.accumulator -= FIXED_DELTA;
            steps += 1;

            if (events.length) {
                changed = processPhysicsEvents(room, runtime, events) || changed;
            }
        }

        if (runtime.pendingResult) {
            await publishResult(room, runtime);

            return;
        }

        syncPhysicsState(room, runtime);

        if (changed) {
            emitRoom(room);
        }

        emitSnapshot(room, runtime, changed);
    }

    function startLoop() {
        if (loopTimer) return;

        loopTimer = setInterval(() => {
            for (const [code, runtime] of runtimes) {
                if (busyRooms.has(code)) continue;

                busyRooms.add(code);

                roomManager.runExclusive(code, async () => {
                    const room = rooms.get(code);

                    if (!room) {
                        destroyRuntime(code);

                        return;
                    }

                    if (runtimes.get(code) !== runtime) return;

                    await tickRoom(room, runtime);

                }).catch(error => {
                    console.error(`[Multiplayer] Game loop error (${code}):`, error.message);

                }).finally(() => {
                    busyRooms.delete(code);
                });
            }
        }, FIXED_DELTA);

        console.log("[Multiplayer] Server Physics Loop initialized");
    }

    /* ======================================
       PAUSE / RESUME
    ====================================== */

    function pause(code) {
        const runtime = runtimes.get(code);

        if (!runtime) return;

        runtime.physics.pause();
        runtime.accumulator = 0;
        runtime.lastTime = performance.now();
    }

    function resume(code) {
        const runtime = runtimes.get(code);
        const room = rooms.get(code);

        if (!runtime || room?.match?.phase !== "playing") return;

        runtime.lastTime = performance.now();
        runtime.accumulator = 0;

        runtime.physics.resume();
    }

    /* ======================================
       CLEANUP
    ====================================== */

    function destroyRuntime(code) {
        const runtime = runtimes.get(code);

        if (!runtime) return;

        runtime.physics.destroy();

        runtimes.delete(code);
    }

    function destroy() {
        if (loopTimer) {
            clearInterval(loopTimer);

            loopTimer = null;
        }

        for (const code of runtimes.keys()) {
            destroyRuntime(code);
        }
    }

    return {
        startMatch,
        setDirection,
        relayAim,
        requestThrow,
        nextLevel,
        startLoop,
        pause,
        resume,
        destroyRuntime,
        destroy
    };
}
