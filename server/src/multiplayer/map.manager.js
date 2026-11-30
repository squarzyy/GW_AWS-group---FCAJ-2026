import { randomInt } from "node:crypto";
import { levels, getLevel, DEFAULT_ATTEMPTS } from "../../../game/levels/index.js";

const TIME_LIMITS = { easy: 60, medium: 75, hard: 90, insane: 120 };

/* Available Maps */

export function getAvailableMapIds() {
  return Object.keys(levels)
    .map(Number)
    .filter(id => Number.isInteger(id) && id > 0)
    .sort((a, b) => a - b);
}

/* Fisher-Yates Shuffle */

export function generateMapOrder() {
  const order = getAvailableMapIds();

  if (!order.length) {
    throw new Error("No multiplayer maps available.");
  }

  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);

    [order[i], order[j]] = [order[j], order[i]];
  }

  return order;
}

/* Map Configuration */

export function getMapConfig(levelId) {
  const level = getLevel(levelId);

  if (!level) {
    throw new Error(`Map ${levelId} not found.`);
  }

  return level;
}

/* Round Configuration */

export function createRoundConfig(levelId) {
  const level = getMapConfig(levelId);
  const difficulty = String(level.difficulty).toLowerCase();
  const timeLimit = level.timeLimit ?? TIME_LIMITS[difficulty] ?? 60;

  return {
    levelId,
    levelName: level.name,
    difficulty,
    attempts: level.attempts ?? DEFAULT_ATTEMPTS,
    timeLimit,
    remainingTime: timeLimit * 1000
  };
}

/* Map Rotation */

export function createMapRotation() {
  const mapOrder = generateMapOrder();
  const currentLevelId = mapOrder[0];

  return {
    mapOrder,
    currentRound: 1,
    currentLevelId,
    totalRounds: mapOrder.length,
    completedMaps: []
  };
}

/* Next Map */

export function getNextMap(match) {
  const nextRound = match.currentRound + 1;

  if (nextRound > match.totalRounds) {
    return null;
  }

  return {
    currentRound: nextRound,
    currentLevelId: match.mapOrder[nextRound - 1]
  };
}

/* Completion */

export function isFinalRound(match) {
  return match.currentRound >= match.totalRounds;
}
