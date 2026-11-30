const DIFFICULTY_MULTIPLIERS = { easy: 1, medium: 1.5, hard: 2, insane: 2.5 };

const SCORE_VALUES = {
  completion: 100,
  successfulPass: 100,
  star: 50,
  remainingBall: 50
};

/* Live Score */

export function calculateLiveScore({ successfulPasses = 0, starsCollected = 0 } = {}) {
  const passScore = Math.min(6, Math.max(0, successfulPasses)) * SCORE_VALUES.successfulPass;
  const starScore = Math.max(0, starsCollected) * SCORE_VALUES.star;

  return passScore + starScore;
}

/* Round Score */

export function calculateRoundScore({
  victory = false,
  difficulty = "easy",
  successfulPasses = 0,
  starsCollected = 0,
  attemptsRemaining = 0
} = {}) {
  const multiplier = DIFFICULTY_MULTIPLIERS[String(difficulty).toLowerCase()] ?? 1;

  const completionScore = victory ? SCORE_VALUES.completion : 0;
  const passScore = Math.min(6, Math.max(0, successfulPasses)) * SCORE_VALUES.successfulPass;
  const starScore = Math.max(0, starsCollected) * SCORE_VALUES.star;
  const ballBonus = victory ? Math.max(0, attemptsRemaining) * SCORE_VALUES.remainingBall : 0;

  const subtotal = completionScore + passScore + starScore + ballBonus;
  const totalScore = Math.round(subtotal * multiplier);

  return {
    victory,
    completionScore,
    passScore,
    starScore,
    ballBonus,
    multiplier,
    subtotal,
    totalScore
  };
}

/* Match Score */

export function calculateMatchScore(roundResults = []) {
  const completedMaps = roundResults.filter(round => round.victory).length;

  const totalScore = roundResults.reduce(
    (sum, round) => sum + (round.score?.totalScore ?? 0),
    0
  );

  const totalStars = roundResults.reduce(
    (sum, round) => sum + (round.starsCollected ?? 0),
    0
  );

  const totalPasses = roundResults.reduce(
    (sum, round) => sum + (round.successfulPasses ?? 0),
    0
  );

  return {
    totalScore,
    completedMaps,
    totalRounds: roundResults.length,
    totalStars,
    totalPasses
  };
}
