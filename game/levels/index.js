import { level01 } from "./level01.js";
import { level02 } from "./level02.js";
import { level03 } from "./level03.js";

export const levels = { 1: level01, 2: level02, 3: level03 };

// Keep gameplay defaults and difficulty presentation in one place so new
// levels only need to declare their difficulty (and optionally an override).
export const DEFAULT_ATTEMPTS = 5;

export const DIFFICULTY_META = {
  easy: { label: "EASY", color: "#38d9ff" },
  medium: { label: "MEDIUM", color: "#ffc43c" },
  hard: { label: "HARD", color: "#ff383f" },
  insane: { label: "INSANE", color: "#ff38a6" }
};

export function getLevel(levelId) {
  return levels[levelId] || null;
}

export function getLevelAttempts(level) {
  return level?.attempts ?? DEFAULT_ATTEMPTS;
}

export function getDifficultyMeta(difficulty) {
  const key = String(difficulty ?? "easy").toLowerCase();

  return DIFFICULTY_META[key] ?? DIFFICULTY_META.easy;
}
