export const RANK_TIERS = [
  { name: "Bronze", minPoints: 0, color: "#b87b50" },
  { name: "Silver", minPoints: 300, color: "#a8b6c9" },
  { name: "Gold", minPoints: 700, color: "#eab308" },
  { name: "Platinum", minPoints: 1300, color: "#2dd4bf" },
  { name: "Diamond", minPoints: 2200, color: "#60a5fa" },
  { name: "Master", minPoints: 3500, color: "#c084fc" },
  { name: "Legend", minPoints: 5000, color: "#fb7185" }
];

/* Rank Points */

export function calculateRankPoints(totalScore = 0, completedMaps = 0) {
  const score = Math.max(0, totalScore);
  const maps = Math.max(0, completedMaps);

  return Math.floor(score / 10) + maps * 10;
}

/* Rank Tier */

export function getRankTier(rankPoints = 0) {
  let currentIndex = 0;

  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (rankPoints >= RANK_TIERS[i].minPoints) {
      currentIndex = i;
    }
  }

  const current = RANK_TIERS[currentIndex];
  const next = RANK_TIERS[currentIndex + 1] ?? null;

  return {
    name: current.name,
    color: current.color,
    minPoints: current.minPoints,
    nextRank: next?.name ?? null,
    nextRankPoints: next?.minPoints ?? null
  };
}

/* Rank Progress */

export function getRankProgress(rankPoints = 0) {
  const tier = getRankTier(rankPoints);

  if (!tier.nextRank) {
    return {
      ...tier,
      rankPoints,
      progress: 100,
      pointsToNextRank: 0
    };
  }

  const range = tier.nextRankPoints - tier.minPoints;
  const earned = rankPoints - tier.minPoints;

  const progress = Math.min(100, Math.max(0, earned / range * 100));

  return {
    ...tier,
    rankPoints,
    progress: Math.round(progress),
    pointsToNextRank: Math.max(0, tier.nextRankPoints - rankPoints)
  };
}