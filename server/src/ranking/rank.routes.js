export function registerRankRoutes({ app, rankRepository, requireAuth, asyncRoute }) {

  /* Multiplayer Leaderboard */

  app.get("/api/leaderboard/multiplayer", requireAuth, asyncRoute(async (req, res) => {
    const requestedLimit = Number(req.query.limit ?? 100);

    const limit = Number.isInteger(requestedLimit)
      ? Math.max(1, Math.min(100, requestedLimit))
      : 100;

    const leaderboard = await rankRepository.getLeaderboard(limit);
    const me = await rankRepository.getPlayerRank(req.auth.sub);

    res.json({
      leaderboard,
      me
    });
  }));

  /* Personal Multiplayer Rank */

  app.get("/api/rank/me", requireAuth, asyncRoute(async (req, res) => {
    const player = await rankRepository.getPlayerRank(req.auth.sub);

    if (!player) {
      return res.status(404).json({
        error: "PLAYER_NOT_FOUND"
      });
    }

    res.json({ player });
  }));
}