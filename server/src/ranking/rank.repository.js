import { getRankProgress } from "./rank.manager.js";

export async function createRankRepository(database) {
  const rooms = database.collection("rooms");
  const users = database.collection("users");

  await rooms.createIndex({ status: 1, "match.phase": 1 });
  await rooms.createIndex({ "match.finalResult.players.id": 1 });

  /* Multiplayer Statistics */

  async function getStatistics() {
    return rooms.aggregate([
      {
        $match: {
          status: "finished",
          "match.phase": "finished",
          "match.finalResult.players.id": { $exists: true }
        }
      },

      {
        $unwind: "$match.finalResult.players"
      },

      {
        $project: {
          _id: 0,
          matchId: "$match.id",
          userId: "$match.finalResult.players.id",
          totalScore: { $ifNull: ["$match.finalResult.totalScore", 0] },
          completedMaps: { $ifNull: ["$match.finalResult.completedMaps", 0] },
          totalLevels: { $ifNull: ["$match.finalResult.totalLevels", 0] },
          totalStars: { $ifNull: ["$match.finalResult.totalStars", 0] },
          totalPasses: { $ifNull: ["$match.finalResult.totalPasses", 0] },
          victory: { $ifNull: ["$match.finalResult.victory", false] }
        }
      },

      /* Prevent Duplicate Match Points */

      {
        $group: {
          _id: { matchId: "$matchId", userId: "$userId" },
          result: { $first: "$$ROOT" }
        }
      },

      {
        $replaceRoot: {
          newRoot: "$result"
        }
      },

      /* Rank Points Per Match */

      {
        $addFields: {
          earnedRP: {
            $add: [
              { $floor: { $divide: ["$totalScore", 10] } },
              { $multiply: ["$completedMaps", 10] }
            ]
          }
        }
      },

      /* Aggregate Player Statistics */

      {
        $group: {
          _id: "$userId",

          matchesPlayed: { $sum: 1 },

          matchesWon: {
            $sum: {
              $cond: ["$victory", 1, 0]
            }
          },

          totalScore: { $sum: "$totalScore" },
          rankPoints: { $sum: "$earnedRP" },
          bestScore: { $max: "$totalScore" },
          completedMaps: { $sum: "$completedMaps" },
          totalMapsPlayed: { $sum: "$totalLevels" },
          starsCollected: { $sum: "$totalStars" },
          successfulPasses: { $sum: "$totalPasses" }
        }
      }

    ]).toArray();
  }

  /* Player Ranking */

  async function getRankings() {
    const statistics = await getStatistics();

    const accounts = await users.find(
      {},
      { projection: { _id: 0, id: 1, username: 1, displayName: 1 } }
    ).toArray();

    const statsByUser = new Map(
      statistics.map(item => [item._id, item])
    );

    const rows = accounts.map(user => {
      const stats = statsByUser.get(user.id);

      const matchesPlayed = stats?.matchesPlayed ?? 0;
      const matchesWon = stats?.matchesWon ?? 0;
      const rankPoints = stats?.rankPoints ?? 0;

      const winRate = matchesPlayed > 0
        ? Math.round(matchesWon / matchesPlayed * 100)
        : 0;

      return {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,

        rankPoints,
        rankTier: getRankProgress(rankPoints),

        matchesPlayed,
        matchesWon,
        matchesLost: matchesPlayed - matchesWon,
        winRate,

        totalScore: stats?.totalScore ?? 0,
        bestScore: stats?.bestScore ?? 0,
        completedMaps: stats?.completedMaps ?? 0,
        totalMapsPlayed: stats?.totalMapsPlayed ?? 0,
        starsCollected: stats?.starsCollected ?? 0,
        successfulPasses: stats?.successfulPasses ?? 0
      };
    });

    return rows.sort((a, b) =>
      b.rankPoints - a.rankPoints ||
      b.bestScore - a.bestScore ||
      b.matchesWon - a.matchesWon ||
      a.username.localeCompare(b.username)
    );
  }

  /* Leaderboard */

  async function getLeaderboard(limit = 100) {
    const rows = await getRankings();

    return rows
      .filter(player => player.matchesPlayed > 0)
      .slice(0, limit)
      .map((player, index) => ({
        ...player,
        rank: index + 1
      }));
  }

  /* Individual Player Statistics */

  async function getPlayerRank(userId) {
    const rows = await getRankings();

    const player = rows.find(row => row.userId === userId);

    if (!player) return null;

    const rankedPlayers = rows.filter(row => row.matchesPlayed > 0);

    const index = rankedPlayers.findIndex(row => row.userId === userId);

    return {
      ...player,
      rank: index >= 0 ? index + 1 : null
    };
  }

  return {
    getLeaderboard,
    getPlayerRank
  };
}
