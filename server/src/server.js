import "dotenv/config";
import { MongoClient } from "mongodb";
import { randomUUID, randomBytes } from "node:crypto";
import express from "express";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";

import { createRoomRepository } from "./database/room.repository.js";
import { createRoomManager } from "./multiplayer/room.manager.js";
import { createMatchManager } from "./multiplayer/match.manager.js";
import { createReconnectManager } from "./multiplayer/reconnect.manager.js";
import { registerMatchEvents } from "./multiplayer/match.events.js";
import { createRankRepository } from "./ranking/rank.repository.js";
import { registerRankRoutes } from "./ranking/rank.routes.js";
import { calculateRankPoints, getRankProgress } from "./ranking/rank.manager.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../data");
const DATA_FILE = path.join(DATA_DIR, "db.json");
const PORT = Number(process.env.PORT || 3000);

const ALLOWED_ORIGINS = new Set(["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"]);

const SECRET = process.env.JWT_SECRET;
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const AVATAR_MAX_DATA_URL_LENGTH = Math.ceil(AVATAR_MAX_BYTES / 3) * 4 + 64;

if (!SECRET || SECRET.length < 32 || !process.env.MONGODB_URI) {
  throw new Error("Configure MONGODB_URI and JWT_SECRET (at least 32 characters) in .env");
}

const mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });

console.log("[MongoDB] Connecting...");

await mongo.connect();

console.log("[MongoDB] Connected!");

const database = mongo.db(process.env.MONGODB_DB || "pass_me_bro");
const users = database.collection("users");

await users.createIndex({ usernameKey: 1 }, { unique: true });
await users.createIndex({ id: 1 }, { unique: true });

const roomRepository = await createRoomRepository(database);
const rankRepository = await createRankRepository(database);

console.log("[MongoDB] Connected successfully");
console.log("[MongoDB] Users collection initialized");
console.log("[MongoDB] Rooms collection initialized");
console.log("[MongoDB] Ranking Repository initialized");

const emptyDb = () => ({ users: [], progress: [], runs: [], matches: [] });

async function loadDb() {
  await mkdir(DATA_DIR, { recursive: true });

  try {
    return JSON.parse(await readFile(DATA_FILE, "utf8"));
  } catch {
    const db = emptyDb();

    await writeFile(DATA_FILE, JSON.stringify(db, null, 2));

    return db;
  }
}

let db = await loadDb();

const persist = () => writeFile(DATA_FILE, JSON.stringify(db, null, 2));
const makeId = () => randomUUID();

const publicUser = user => ({ id: user.id, username: user.username, displayName: user.displayName, birthDate: user.birthDate, avatar: user.avatar });
const publicPlayer = user => ({ id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar });

const tokenFor = user => jwt.sign({ sub: user.id, username: user.username }, SECRET, { expiresIn: "2h" });

const app = express();

app.use((req, res, next) => {
  const origin = req.headers.origin;

  res.vary("Origin");

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
  }

  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json({ limit: "8mb" }));

async function requireAuth(req, res, next) {
  const raw = req.headers.authorization?.replace("Bearer ", "");

  try {
    req.auth = jwt.verify(raw, SECRET);

    if (!await users.findOne({ id: req.auth.sub })) {
      throw new Error("Unknown user");
    }

    next();

  } catch {
    res.status(401).json({ error: "AUTH_REQUIRED" });
  }
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));

const asyncRoute = handler => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function validBirthDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(value + "T00:00:00Z");

  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value >= "1900-01-01" &&
    value <= new Date().toISOString().slice(0, 10);
}

function validAvatar(value) {
  if (value === "") return true;

  if (typeof value !== "string" || value.length > AVATAR_MAX_DATA_URL_LENGTH) return false;

  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);

  if (!match) return false;

  const bytes = Buffer.from(match[2], "base64");

  if (bytes.length > AVATAR_MAX_BYTES) return false;

  if (match[1] === "png") return bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));

  if (match[1] === "jpeg") return bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"));

  return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}

const validUsername = value => /^[A-Za-z0-9]{3,20}$/.test(value);
const validDisplayName = value => /^[A-Za-z]{1,10}$/.test(value);

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const { password, confirmPassword, birthDate, avatar = "" } = req.body;

  const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
  const displayName = typeof req.body.displayName === "string" ? req.body.displayName.trim() : "";

  if (!validUsername(username)) {
    return res.status(400).json({ error: "Username must be 3–20 English letters or numbers only (no spaces, accents or symbols)." });
  }

  if (!validDisplayName(displayName)) {
    return res.status(400).json({ error: "Display name must use 1–10 English letters only (no numbers, spaces, accents or symbols)." });
  }

  if (typeof password !== "string" || password.length < 6 || Buffer.byteLength(password) > 72 || !password.trim()) {
    return res.status(400).json({ error: "Password must contain at least 6 characters and at most 72 UTF-8 bytes." });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ error: "Passwords do not match." });
  }

  if (typeof birthDate !== "string" || !validBirthDate(birthDate)) {
    return res.status(400).json({ error: "Invalid date of birth." });
  }

  if (!validAvatar(avatar)) {
    return res.status(400).json({ error: "Avatar must be a PNG, JPEG or WebP image up to 5 MB." });
  }

  const user = {
    id: makeId(),
    username,
    usernameKey: username.toLowerCase(),
    displayName,
    passwordHash: await bcrypt.hash(password, 12),
    birthDate,
    avatar,
    friends: [],
    incomingFriendRequests: [],
    outgoingFriendRequests: [],
    createdAt: new Date()
  };

  try {
    await users.insertOne(user);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "Username already exists." });
    }

    throw error;
  }

  res.status(201).json({ token: tokenFor(user), user: publicUser(user) });
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const identity = typeof req.body.identity === "string" ? req.body.identity.trim().toLowerCase() : "";
  const password = req.body.password;

  const user = await users.findOne({ usernameKey: identity });

  if (typeof password !== "string" || Buffer.byteLength(password) > 72 || !user || !await bcrypt.compare(password, user.passwordHash)) {
    return res.status(401).json({ error: "Invalid username or password." });
  }

  res.json({ token: tokenFor(user), user: publicUser(user) });
}));

app.get("/api/auth/me", requireAuth, asyncRoute(async (req, res) => {
  const user = await users.findOne({ id: req.auth.sub });

  if (!user) return res.status(401).json({ error: "AUTH_REQUIRED" });

  res.json({ user: publicUser(user) });
}));

app.patch("/api/auth/me", requireAuth, asyncRoute(async (req, res) => {
  const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
  const displayName = typeof req.body.displayName === "string" ? req.body.displayName.trim() : undefined;
  const { birthDate, avatar } = req.body;

  if (!validUsername(username)) {
    return res.status(400).json({ error: "Username must be 3–20 English letters or numbers only (no spaces, accents or symbols)." });
  }

  if (displayName !== undefined && !validDisplayName(displayName)) {
    return res.status(400).json({ error: "Display name must use 1–10 English letters only (no numbers, spaces, accents or symbols)." });
  }

  if (typeof birthDate !== "string" || !validBirthDate(birthDate)) {
    return res.status(400).json({ error: "Invalid date of birth." });
  }

  if (!validAvatar(avatar)) {
    return res.status(400).json({ error: "Avatar must be a PNG, JPEG or WebP image up to 5 MB." });
  }

  try {
    const result = await users.findOneAndUpdate(
      { id: req.auth.sub },
      { $set: { username, usernameKey: username.toLowerCase(), ...(displayName === undefined ? {} : { displayName }), birthDate, avatar } },
      { returnDocument: "after" }
    );

    if (!result) {
      return res.status(401).json({ error: "AUTH_REQUIRED" });
    }

    if (displayName !== undefined) {
      for (const socket of io.sockets.sockets.values()) {
        if (socket.user?.id === req.auth.sub) socket.user.displayName = result.displayName;
      }

      for (const room of rooms.values()) {
        const member = room.players.get(req.auth.sub);

        if (!member) continue;

        member.displayName = result.displayName;
        await roomManager.saveRoom(room);
        emitRoom(room);
      }
    }

    res.json({ user: publicUser(result) });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "Username already exists." });
    }

    throw error;
  }
}));

function relationshipFor(user, candidateId) {
  if ((user.friends ?? []).includes(candidateId)) return "friend";
  if ((user.incomingFriendRequests ?? []).includes(candidateId)) return "incoming";
  if ((user.outgoingFriendRequests ?? []).includes(candidateId)) return "outgoing";
  return "none";
}

async function friendListFor(userId) {
  const user = await users.findOne({ id: userId }, { projection: { friends: 1 } });
  const friendIds = user?.friends ?? [];

  if (!friendIds.length) return [];

  const found = await users.find({ id: { $in: friendIds } }).toArray();
  const byId = new Map(found.map(friend => [friend.id, publicPlayer(friend)]));

  return friendIds.map(id => {
    const friend = byId.get(id);

    return friend ? { ...friend, online: socketsForUser(id).length > 0 } : null;
  }).filter(Boolean);
}

app.get("/api/social/friends", requireAuth, asyncRoute(async (req, res) => {
  res.json({ friends: await friendListFor(req.auth.sub) });
}));

app.get("/api/social/search", requireAuth, asyncRoute(async (req, res) => {
  const username = typeof req.query.username === "string" ? req.query.username.trim() : "";

  if (!username) return res.json({ users: [] });

  const escaped = username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const requester = await users.findOne({ id: req.auth.sub });
  const matches = await users.find({
    id: { $ne: req.auth.sub },
    usernameKey: { $regex: escaped, $options: "i" }
  }).limit(8).toArray();

  res.json({
    users: matches.map(user => ({
      ...publicPlayer(user),
      online: socketsForUser(user.id).length > 0,
      relationship: relationshipFor(requester ?? {}, user.id)
    }))
  });
}));

app.get("/api/progress", requireAuth, (req, res) => {
  res.json({ progress: db.progress.filter(item => item.userId === req.auth.sub) });
});

app.get("/api/profile/stats", requireAuth, asyncRoute(async (req, res) => {
  const progress = db.progress.filter(item => item.userId === req.auth.sub);
  const multiplayer = await rankRepository.getPlayerRank(req.auth.sub);
  const singleBestScore = progress.reduce((best, item) => Math.max(best, item.bestScore ?? 0), 0);
  const singleScore = progress.reduce((sum, item) => sum + (item.bestScore ?? 0), 0);
  const levelsCompleted = progress.filter(item => item.completed).length;
  const accounts = await users.find({}, { projection: { _id: 0, id: 1 } }).toArray();
  const singleRankings = accounts.map(account => {
    const accountProgress = db.progress.filter(item => item.userId === account.id);
    const totalScore = accountProgress.reduce((sum, item) => sum + (item.bestScore ?? 0), 0);
    const completedMaps = accountProgress.filter(item => item.completed).length;

    return {
      userId: account.id,
      totalScore,
      rankPoints: calculateRankPoints(totalScore, completedMaps)
    };
  }).filter(player => player.totalScore > 0)
    .sort((a, b) => b.rankPoints - a.rankPoints || b.totalScore - a.totalScore);
  const singleIndex = singleRankings.findIndex(player => player.userId === req.auth.sub);
  const singleRankPoints = singleIndex >= 0 ? singleRankings[singleIndex].rankPoints : 0;

  res.json({
    stats: {
      levelsCompleted,
      matchesWon: multiplayer?.matchesWon ?? 0,
      bestScore: Math.max(singleBestScore, multiplayer?.bestScore ?? 0),
      totalScore: singleScore + (multiplayer?.totalScore ?? 0),
      ranks: {
        single: singleIndex >= 0 ? {
          rank: singleIndex + 1,
          rankPoints: singleRankPoints,
          tier: getRankProgress(singleRankPoints)
        } : null,
        multiplayer: multiplayer?.matchesPlayed > 0 ? {
          rank: multiplayer.rank,
          rankPoints: multiplayer.rankPoints,
          tier: multiplayer.rankTier
        } : null
      }
    }
  });
}));

app.post("/api/single-player/runs", requireAuth, asyncRoute(async (req, res) => {
  const { levelId, score, attemptsUsed, completed } = req.body;

  if (
    !Number.isInteger(levelId) ||
    levelId < 1 ||
    levelId > 5 ||
    !Number.isFinite(score) ||
    score < 0 ||
    score > 5000 ||
    !Number.isInteger(attemptsUsed) ||
    attemptsUsed < 1 ||
    attemptsUsed > 3 ||
    !completed
  ) {
    return res.status(400).json({ error: "INVALID_RUN" });
  }

  const run = { id: makeId(), userId: req.auth.sub, levelId, score: Math.floor(score), attemptsUsed, completed: true, verifiedAt: Date.now() };

  db.runs.push(run);

  const prior = db.progress.find(item => item.userId === run.userId && item.levelId === levelId);

  if (prior) {
    prior.bestScore = Math.max(prior.bestScore, run.score);
  } else {
    db.progress.push({ userId: run.userId, levelId, bestScore: run.score, completed: true });
  }

  await persist();

  res.status(201).json({ run });
}));

app.get("/api/leaderboard/single", requireAuth, asyncRoute(async (_req, res) => {
  const accounts = await users.find({}, { projection: { id: 1, username: 1, displayName: 1 } }).toArray();

  const rows = accounts.map(user => {
    const progress = db.progress.filter(item => item.userId === user.id);

    return {
      username: user.username,
      displayName: user.displayName,
      totalScore: progress.reduce((sum, item) => sum + item.bestScore, 0),
      levelsCompleted: progress.filter(item => item.completed).length
    };

  }).sort((a, b) => b.totalScore - a.totalScore || b.levelsCompleted - a.levelsCompleted)
    .map((row, index) => ({ rank: index + 1, ...row }));

  res.json({ leaderboard: rows });
}));

registerRankRoutes({ app, rankRepository, requireAuth, asyncRoute });

app.use((error, req, res, next) => {
  console.error(error);

  res.status(error.status || 500).json({ error: "Request failed." });
});

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: Array.from(ALLOWED_ORIGINS),
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"]
  }
});

const rooms = new Map();
const roomManager = createRoomManager(rooms, roomRepository);
const lobbyReconnectTimers = new Map();
const roomInvites = new Map();

const roomCode = () => `PMB-${randomBytes(2).toString("hex").toUpperCase()}`;

const normalizeCode = code => String(code || "").trim().toUpperCase();

const stateFor = room => ({
  code: room.code,
  name: room.name,
  hostId: room.hostId,
  status: room.status,
  maxPlayers: room.maxPlayers || 3,
  match: room.match || null,
  players: [...room.players.values()]
    .sort((a, b) => a.slot - b.slot)
    .map(({ socketId, ...player }) => player)
});

function emitRoom(room) {
  io.to(room.code).emit("room:state", stateFor(room));
}

function clearLobbyReconnectTimer(code, userId) {
  const key = `${code}:${userId}`;
  const timer = lobbyReconnectTimers.get(key);

  if (timer) clearTimeout(timer);

  lobbyReconnectTimers.delete(key);
}

function emitRoomError(socket, error) {
  console.error("[Multiplayer]", error.message);

  socket.emit("room:error", { message: error.message || "Multiplayer request failed." });
}

function socketsForUser(userId) {
  return [...io.sockets.sockets.values()].filter(socket => socket.user?.id === userId);
}

async function emitFriendsUpdated(...userIds) {
  await Promise.all([...new Set(userIds)].map(async userId => {
    const friends = await friendListFor(userId);

    for (const socket of socketsForUser(userId)) {
      socket.emit("friends:updated", { friends });
    }
  }));
}

async function refreshFriendPresence(userId) {
  const user = await users.findOne({ id: userId }, { projection: { friends: 1 } });

  await emitFriendsUpdated(userId, ...(user?.friends ?? []));
}

async function cancelPendingFriendRequests(userId) {
  const user = await users.findOne({ id: userId }, { projection: { incomingFriendRequests: 1, outgoingFriendRequests: 1 } });
  const incoming = user?.incomingFriendRequests ?? [];
  const outgoing = user?.outgoingFriendRequests ?? [];

  if (!incoming.length && !outgoing.length) return;

  await Promise.all([
    users.updateOne({ id: userId }, { $set: { incomingFriendRequests: [], outgoingFriendRequests: [] } }),
    ...incoming.map(senderId => users.updateOne({ id: senderId }, { $pull: { outgoingFriendRequests: userId } })),
    ...outgoing.map(recipientId => users.updateOne({ id: recipientId }, { $pull: { incomingFriendRequests: userId } }))
  ]);

  for (const senderId of incoming) {
    for (const senderSocket of socketsForUser(senderId)) {
      senderSocket.emit("friend:request-cancelled", { userId });
    }
  }
}

function rememberRoomInvite(invite) {
  const expiresAt = Date.now() + 5 * 60_000;
  const invites = roomInvites.get(invite.targetId) ?? new Map();

  invites.set(invite.code, { ...invite, expiresAt });
  roomInvites.set(invite.targetId, invites);
}

function takeRoomInvite(targetId, code) {
  const invites = roomInvites.get(targetId);
  const invite = invites?.get(code);

  if (!invite || invite.expiresAt < Date.now()) {
    invites?.delete(code);
    if (invites?.size === 0) roomInvites.delete(targetId);
    return null;
  }

  invites.delete(code);
  if (invites.size === 0) roomInvites.delete(targetId);

  return invite;
}

function emitPendingRoomInvites(socket) {
  const invites = roomInvites.get(socket.user.id);

  if (!invites) return;

  const now = Date.now();

  for (const [code, invite] of invites) {
    const room = rooms.get(code);
    const maxPlayers = room?.maxPlayers || 3;
    const isAvailable = invite.expiresAt >= now
      && room?.status === "lobby"
      && room.players.has(invite.inviterId)
      && !room.players.has(socket.user.id)
      && room.players.size < maxPlayers;

    if (!isAvailable) {
      invites.delete(code);
      continue;
    }

    socket.emit("room:invited", {
      code,
      roomName: invite.roomName,
      inviter: invite.inviter
    });
  }

  if (invites.size === 0) roomInvites.delete(socket.user.id);
}

async function generateRoomCode() {
  for (let attempt = 0; attempt < 20; attempt++) {
    const code = roomCode();

    if (!rooms.has(code) && !await roomRepository.findByCode(code)) {
      return code;
    }
  }

  throw new Error("Unable to generate room code.");
}

const matchManager = createMatchManager({ io, rooms, roomManager, emitRoom });

const reconnectManager = createReconnectManager({ io, rooms, roomManager, matchManager, emitRoom });

function findRejoinableMatch(userId) {
  const now = Date.now();

  for (const room of rooms.values()) {
    if (!room.match || !["playing", "paused"].includes(room.status)) continue;

    if (room.match.phase === "finished") continue;

    const player = room.players.get(userId);

    if (!player || player.abandoned || player.connected) continue;

    const connectedPlayers = [...room.players.values()].filter(member => member.connected && !member.abandoned);
    const everyoneOffline = !connectedPlayers.length;

    if (!everyoneOffline && (!Number.isFinite(player.reconnectDeadline) || now >= player.reconnectDeadline)) continue;

    return {
      code: room.code,
      name: room.name,
      matchId: room.match.id,
      status: room.status,
      phase: room.match.phase,
      hostId: room.hostId,
      currentLevel: room.match.currentLevel,
      totalLevels: room.match.totalLevels,
      currentLevelId: room.match.currentLevelId,
      levelName: room.match.levelName,
      totalScore: room.match.totalScore ?? 0,
      liveScore: room.match.liveScore ?? 0,
      remainingTime: room.match.remainingTime ?? 0,
      connectedPlayers: connectedPlayers.length,
      maxPlayers: room.maxPlayers ?? 3,
      slot: player.slot,
      controlledSlots: player.controlledSlots ?? [player.slot],
      reconnectDeadline: player.reconnectDeadline,
      remainingReconnectTime: everyoneOffline ? null : Math.max(0, player.reconnectDeadline - now),
      persistentRejoin: everyoneOffline,
      serverTime: now,
      canRejoin: true,
      players: [...room.players.values()].map(member => ({
        id: member.id,
        username: member.username,
        displayName: member.displayName,
        bro: member.bro ?? member.slot,
        slot: member.slot,
        connected: member.connected,
        abandoned: Boolean(member.abandoned)
      }))
    };
  }

  return null;
}

function findRejoinableLobby(userId) {
  for (const room of rooms.values()) {
    if (room.status !== "lobby") continue;

    const player = room.players.get(userId);

    if (!player || player.connected) continue;

    return {
      code: room.code,
      name: room.name,
      hostId: room.hostId,
      canRejoin: true
    };
  }

  return null;
}

function emitActiveMatch(socket) {
  const match = findRejoinableMatch(socket.user.id);

  const lobby = findRejoinableLobby(socket.user.id);

  socket.emit("lobby:rejoinable", { available: Boolean(lobby), room: lobby });

  socket.emit("match:active", {
    available: Boolean(match),
    match
  });
}

async function replacePreviousRoom(socket) {
  const previousRoom = roomManager.findPlayerRoom(socket.user.id);

  if (!previousRoom) return;

  const player = previousRoom.players.get(socket.user.id);

  if (!player) return;

  if (["playing", "paused"].includes(previousRoom.status)) {
    if (player.connected) {
      if (player.socketId !== socket.id) {
        throw new Error("Your account is already connected to another room.");
      }

      await socket.leave(previousRoom.code);
      await reconnectManager.disconnectPlayer(socket, previousRoom.code);
    }

    await reconnectManager.forfeitMatch(socket, previousRoom.code);
    return;
  }

  if (previousRoom.status !== "lobby") return;

  if (!player.connected) {
    const rejoinedRoom = await roomManager.reconnectLobby(socket, previousRoom.code);

    if (!rejoinedRoom) {
      throw new Error("Unable to leave your previous room.");
    }
  } else if (player.socketId !== socket.id) {
    throw new Error("Your account is already connected to another room.");
  }

  const previousHostId = previousRoom.hostId;
  const updatedRoom = await roomManager.leaveRoom(socket, previousRoom.code);

  if (!updatedRoom || updatedRoom.status === "closed") return;

  emitRoom(updatedRoom);

  if (previousHostId !== updatedRoom.hostId) {
    const nextHost = updatedRoom.players.get(updatedRoom.hostId);

    io.to(updatedRoom.code).emit("host:transferred", {
      code: updatedRoom.code,
      previousHostId,
      hostId: updatedRoom.hostId,
      username: nextHost?.username || "A teammate",
      displayName: nextHost?.displayName
    });
  }
}

io.use(async (socket, next) => {
  try {
    const auth = jwt.verify(socket.handshake.auth?.token, SECRET);
    const user = await users.findOne({ id: auth.sub });

    if (!user) throw new Error("Missing user");

    socket.user = publicUser(user);

    next();

  } catch {
    next(new Error("AUTH_REQUIRED"));
  }
});

io.on("connection", socket => {
  console.log(`[Socket.IO] Connected: ${socket.user.username}`);

  const userQueue = `user:${socket.user.id}`;

  refreshFriendPresence(socket.user.id).catch(error => {
    console.error("[Social] Presence update failed:", error);
  });

  function handleEvent(event, handler) {
    socket.on(event, payload => {
      roomManager.runExclusive(userQueue, async () => {
        if (!socket.connected) return;

        const data = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};

        await handler(data);

      }).catch(error => emitRoomError(socket, error));
    });
  }

  roomManager.runExclusive(userQueue, async () => {
    if (!socket.connected) return;

    emitActiveMatch(socket);
    emitPendingRoomInvites(socket);

  }).catch(error => emitRoomError(socket, error));

  handleEvent("friend:request", async ({ userId }) => {
    if (typeof userId !== "string" || userId === socket.user.id) {
      throw new Error("Choose another player to add.");
    }

    const [sender, recipient] = await Promise.all([
      users.findOne({ id: socket.user.id }),
      users.findOne({ id: userId })
    ]);

    if (!sender || !recipient) throw new Error("Player not found.");
    if (!socketsForUser(recipient.id).length) throw new Error("This player is offline. Try again when they return.");
    if ((sender.friends ?? []).includes(userId)) throw new Error("You are already friends.");
    if ((sender.outgoingFriendRequests ?? []).includes(userId)) throw new Error("Friend request already sent.");

    if ((sender.incomingFriendRequests ?? []).includes(userId)) {
      throw new Error("This player has already sent you a friend request.");
    }

    await Promise.all([
      users.updateOne({ id: sender.id }, { $addToSet: { outgoingFriendRequests: recipient.id } }),
      users.updateOne({ id: recipient.id }, { $addToSet: { incomingFriendRequests: sender.id } })
    ]);

    socket.emit("friend:request-sent", { userId: recipient.id });

    for (const targetSocket of socketsForUser(recipient.id)) {
      targetSocket.emit("friend:request", { from: publicPlayer(sender) });
    }
  });

  handleEvent("friend:respond", async ({ userId, accept }) => {
    if (typeof userId !== "string" || typeof accept !== "boolean") {
      throw new Error("Invalid friend request.");
    }

    const [recipient, sender] = await Promise.all([
      users.findOne({ id: socket.user.id }),
      users.findOne({ id: userId })
    ]);

    if (!recipient || !sender || !(recipient.incomingFriendRequests ?? []).includes(sender.id)) {
      throw new Error("This friend request is no longer available.");
    }

    const clearRequest = { $pull: { incomingFriendRequests: sender.id, outgoingFriendRequests: recipient.id } };

    if (accept) {
      await Promise.all([
        users.updateOne({ id: recipient.id }, { $addToSet: { friends: sender.id }, ...clearRequest }),
        users.updateOne({ id: sender.id }, { $addToSet: { friends: recipient.id }, ...clearRequest })
      ]);

      await emitFriendsUpdated(recipient.id, sender.id);

      for (const sourceSocket of socketsForUser(sender.id)) {
        sourceSocket.emit("friend:accepted", { user: publicPlayer(recipient) });
      }
      return;
    }

    await Promise.all([
      users.updateOne({ id: recipient.id }, { $pull: { incomingFriendRequests: sender.id } }),
      users.updateOne({ id: sender.id }, { $pull: { outgoingFriendRequests: recipient.id } })
    ]);

    for (const sourceSocket of socketsForUser(sender.id)) {
      sourceSocket.emit("friend:declined", { userId: recipient.id });
    }
  });

  handleEvent("room:invite", async ({ code, userId }) => {
    code = normalizeCode(code);

    if (typeof userId !== "string" || userId === socket.user.id) {
      throw new Error("Choose another player to invite.");
    }

    const room = rooms.get(code);
    const inviter = room?.players.get(socket.user.id);
    const invitee = await users.findOne({ id: userId });

    if (!room || room.status !== "lobby" || !inviter?.connected || inviter.socketId !== socket.id) {
      throw new Error("You can only invite friends from an active waiting room.");
    }

    if (!invitee) throw new Error("Player not found.");
    if (room.players.has(userId)) throw new Error("This player is already in your room.");
    if (room.players.size >= room.maxPlayers) throw new Error("Your room is full.");

    rememberRoomInvite({ code, targetId: userId, inviterId: socket.user.id, roomName: room.name, inviter: publicPlayer(socket.user) });

    const targets = socketsForUser(userId);

    for (const targetSocket of targets) {
      targetSocket.emit("room:invited", { code, roomName: room.name, inviter: publicPlayer(socket.user) });
    }

    socket.emit("room:invite-sent", { code, userId });
  });

  handleEvent("room:invite-response", async ({ code, accept }) => {
    code = normalizeCode(code);

    if (typeof accept !== "boolean") throw new Error("Invalid room invite.");

    const invite = takeRoomInvite(socket.user.id, code);

    if (!invite) throw new Error("This room invite has expired.");

    if (!accept) {
      for (const inviterSocket of socketsForUser(invite.inviterId)) {
        inviterSocket.emit("room:invite-declined", { code, userId: socket.user.id });
      }
      return;
    }

    const room = rooms.get(code);

    if (!room || room.status !== "lobby" || room.players.size >= room.maxPlayers) {
      throw new Error("This room is no longer available.");
    }

    const previousRoom = roomManager.findPlayerRoom(socket.user.id);

    if (previousRoom?.code !== code) {
      await replacePreviousRoom(socket);
    }

    const joinedRoom = await roomManager.joinRoom(socket, code);

    clearLobbyReconnectTimer(joinedRoom.code, socket.user.id);
    emitRoom(joinedRoom);
  });

  handleEvent("room:create", async () => {
    await replacePreviousRoom(socket);

    let savedRoom;

    const player = { id: socket.user.id, username: socket.user.username, displayName: socket.user.displayName, bro: 1, slot: 1, ready: false, connected: true, controlledSlots: [1] };

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = await generateRoomCode();

      try {
        savedRoom = await roomRepository.create({
          code,
          name: `${socket.user.displayName || socket.user.username}'s Room`,
          hostId: socket.user.id,
          players: [player]
        });

        break;

      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }

    if (!savedRoom) {
      throw new Error("Unable to create room.");
    }

    const room = { ...savedRoom, players: new Map([[player.id, { ...player, socketId: socket.id }]]) };

    rooms.set(room.code, room);

    if (!socket.connected) {
      await roomManager.leaveRoom(socket, room.code);

      return;
    }

    await socket.join(room.code);

    console.log(`[Multiplayer] Room created: ${room.code} | Host: ${player.username}`);

    socket.emit("room:created", stateFor(room));

    emitRoom(room);
  });

  handleEvent("room:join", async ({ code }) => {
    code = normalizeCode(code);

    const rejoinableMatch = findRejoinableMatch(socket.user.id);

    if (rejoinableMatch?.code === code) {
      await reconnectManager.reconnectPlayer(socket, code);
      emitActiveMatch(socket);
      return;
    }

    const targetRoom = rooms.get(code);

    if (!targetRoom || targetRoom.status !== "lobby") {
      throw new Error("Room not found or match already started.");
    }

    if (!targetRoom.players.has(socket.user.id) && targetRoom.players.size >= 3) {
      throw new Error("This room is full.");
    }

    const previousRoom = roomManager.findPlayerRoom(socket.user.id);

    if (previousRoom?.code !== code) {
      await replacePreviousRoom(socket);
    }

    const room = await roomManager.joinRoom(socket, code);

    clearLobbyReconnectTimer(room.code, socket.user.id);

    emitRoom(room);
  });

  handleEvent("player:ready", async ({ code, ready }) => {
    code = normalizeCode(code);

    const room = await roomManager.setReady(socket, code, ready);

    emitRoom(room);
  });

  handleEvent("player:select-bro", async ({ code, bro }) => {
    code = normalizeCode(code);

    const room = await roomManager.selectBro(socket, code, Number(bro));

    emitRoom(room);
  });

  async function exitActiveMatch(code) {
    const room = rooms.get(code);
    const player = room?.players.get(socket.user.id);

    if (!room || !room.match || !["playing", "paused"].includes(room.status)) {
      throw new Error("This match is no longer available.");
    }

    if (!player || player.socketId !== socket.id || player.abandoned) {
      throw new Error("You are not a member of this match.");
    }

    if (player.connected) {
      await socket.leave(code);

      try {
        await reconnectManager.disconnectPlayer(socket, code);
      } catch (error) {
        const currentRoom = rooms.get(code);
        const currentPlayer = currentRoom?.players.get(socket.user.id);

        if (socket.connected && currentPlayer?.connected && currentPlayer.socketId === socket.id) {
          await socket.join(code);
        }

        throw error;
      }
    }

    const activeMatch = findRejoinableMatch(socket.user.id);

    socket.emit("match:exited", {
      code,
      canRejoin: Boolean(activeMatch),
      match: activeMatch
    });

    socket.emit("room:left", { code, temporary: Boolean(activeMatch) });

    emitActiveMatch(socket);
  }

  handleEvent("room:leave", async ({ code }) => {
    code = normalizeCode(code);

    const currentRoom = rooms.get(code);


    if (currentRoom?.match && ["playing", "paused"].includes(currentRoom.status)) {
      await exitActiveMatch(code);

      return;
    }


    const previousHostId = currentRoom?.hostId;
    const room = await roomManager.leaveRoom(socket, code);

    if (!room) return;

    socket.emit("room:left", { code, temporary: false });

    if (room.status !== "closed") {
      emitRoom(room);

      if (previousHostId && previousHostId !== room.hostId) {
        const nextHost = room.players.get(room.hostId);

        io.to(code).emit("host:transferred", {
          code,
          previousHostId,
          hostId: room.hostId,
          username: nextHost?.username || "A teammate",
          displayName: nextHost?.displayName
        });
      }
    }

    emitActiveMatch(socket);
  });

  handleEvent("room:rejoin", async ({ code }) => {
    code = normalizeCode(code);

    const room = await roomManager.reconnectLobby(socket, code);

    if (!room) throw new Error("This lobby is no longer available.");

    clearLobbyReconnectTimer(room.code, socket.user.id);
    socket.emit("room:rejoined", { code: room.code });
    emitRoom(room);
  });

  handleEvent("room:transfer-host", async ({ code, userId }) => {
    code = normalizeCode(code);

    const result = await roomManager.transferHost(socket, code, String(userId || ""));

    emitRoom(result.room);
    io.to(code).emit("host:transferred", {
      code,
      previousHostId: result.previousHostId,
      hostId: result.hostId,
      username: result.username,
      displayName: result.displayName
    });
  });

  handleEvent("room:kick", async ({ code, userId }) => {
    code = normalizeCode(code);

    const result = await roomManager.kickPlayer(socket, code, String(userId || ""));
    const kickedSocket = io.sockets.sockets.get(result.target.socketId);

    await kickedSocket?.leave(code);
    kickedSocket?.emit("room:kicked", { code });

    emitRoom(result.room);
  });

  handleEvent("match:check-active", async () => {
    emitActiveMatch(socket);
  });

  handleEvent("match:exit", async ({ code }) => {
    code = normalizeCode(code);

    await exitActiveMatch(code);
  });

  handleEvent("match:rejoin", async ({ code }) => {
    const activeMatch = findRejoinableMatch(socket.user.id);

    if (!activeMatch) {
      emitActiveMatch(socket);

      throw new Error("Your previous match is no longer available.");
    }

    const requestedCode = normalizeCode(code || activeMatch.code);

    if (requestedCode !== activeMatch.code) {
      throw new Error("You cannot rejoin this room.");
    }

    try {
      await reconnectManager.reconnectPlayer(socket, requestedCode);

      emitActiveMatch(socket);

    } catch (error) {
      emitActiveMatch(socket);

      throw error;
    }
  });


  handleEvent("match:forfeit", async ({ code }) => {
    code = normalizeCode(code);

    if (!code) {
      throw new Error("Invalid room code.");
    }

    try {
      await reconnectManager.forfeitMatch(socket, code);

      socket.emit("match:forfeited", { code, success: true });

      emitActiveMatch(socket);

    } catch (error) {
      emitActiveMatch(socket);

      throw error;
    }
  });

  registerMatchEvents({ socket, matchManager, handleEvent });

  socket.on("disconnect", reason => {
    console.log(`[Socket.IO] Disconnected: ${socket.user.username} | ${reason}`);

    refreshFriendPresence(socket.user.id).catch(error => {
      console.error("[Social] Presence update failed:", error);
    });

    if (!socketsForUser(socket.user.id).some(activeSocket => activeSocket.id !== socket.id)) {
      cancelPendingFriendRequests(socket.user.id).catch(error => {
        console.error("[Social] Friend request cleanup failed:", error);
      });
    }

    if (shuttingDown) return;

    roomManager.runExclusive(userQueue, async () => {
      const room = roomManager.findPlayerRoom(socket.user.id);

      if (!room) return;

      const player = room.players.get(socket.user.id);

      if (!player || player.socketId !== socket.id || player.abandoned) return;


      if (room.status === "lobby") {
        const updatedRoom = await roomManager.disconnectLobby(socket, room.code);

        if (updatedRoom) {
          emitRoom(updatedRoom);
        }

        return;
      }


      if (!["playing", "paused"].includes(room.status)) return;

      await reconnectManager.disconnectPlayer(socket, room.code);

    }).catch(error => {
      console.error("[Multiplayer] Disconnect handling failed:", error);
    });
  });
});

let shuttingDown = false;

const roomCount = await roomRepository.count();

httpServer.listen(PORT, () => {
  console.log(`Pass Me Bro API on http://localhost:${PORT}`);
  console.log(`[Multiplayer] Rooms in database: ${roomCount}`);
  console.log("[Multiplayer] Room Manager initialized");
  console.log("[Multiplayer] Match Manager initialized");
  console.log("[Multiplayer] Reconnect Manager initialized");
  console.log("[Multiplayer] Rejoin Match enabled");
  console.log("[Multiplayer] Ranking API initialized");

  matchManager.startLoop();
});

async function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`[Server] Shutting down: ${signal}`);

  reconnectManager.destroy();
  matchManager.destroy();

  await new Promise(resolve => {
    io.close(resolve);
  });

  await mongo.close();

  process.exit(0);
}

process.on("SIGINT", () => {
  shutdown("SIGINT").catch(error => {
    console.error(error);
    process.exit(1);
  });
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM").catch(error => {
    console.error(error);
    process.exit(1);
  });
});
