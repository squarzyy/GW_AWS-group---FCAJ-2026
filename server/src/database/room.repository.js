
export async function createRoomRepository(database) {
    const rooms = database.collection("rooms");

    await rooms.createIndex({ code: 1 }, { unique: true });
    await rooms.createIndex({ status: 1, createdAt: -1 });
    await rooms.createIndex({ "players.id": 1 });
    await rooms.createIndex({ hostId: 1 });

    async function create(room) {
        const now = new Date();

        const document = {
            code: room.code,
            name: room.name,
            hostId: room.hostId,
            status: "lobby",
            maxPlayers: 3,
            players: room.players,
            match: null,
            createdAt: now,
            updatedAt: now,
            closedAt: null
        };

        await rooms.insertOne(document);
        return document;
    }

    async function findByCode(code) {
        return rooms.findOne({ code });
    }

    async function findByPlayer(userId) {
        return rooms.findOne({ "players.id": userId, status: { $in: ["lobby", "playing", "paused"] } });
    }

    async function listAvailable() {
        return rooms.find({
            status: "lobby",
            $expr: { $lt: [{ $size: "$players" }, "$maxPlayers"] }
        }).sort({ createdAt: -1 }).limit(100).toArray();
    }

    async function update(code, changes) {
        const { _id, code: ignoredCode, createdAt, ...fields } = changes;

        return rooms.findOneAndUpdate(
            { code },
            { $set: { ...fields, updatedAt: new Date() } },
            { returnDocument: "after" }
        );
    }

    async function close(code) {
        const now = new Date();

        return rooms.findOneAndUpdate(
            { code },
            { $set: { status: "closed", closedAt: now, updatedAt: now } },
            { returnDocument: "after" }
        );
    }

    async function count() {
        return rooms.countDocuments();
    }

    return { create, findByCode, findByPlayer, listAvailable, update, close, count };
}
