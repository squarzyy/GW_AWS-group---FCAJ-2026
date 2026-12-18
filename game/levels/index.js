import { level01 } from "./level01.js";
import { level02 } from "./level02.js";
import { level03 } from "./level03.js";
import { level04 } from "./level04.js";
import { level05 } from "./level05.js";
import { level06 } from "./level06.js";
import { level07 } from "./level07.js";
import { level08 } from "./level08.js";
import { level09 } from "./level09.js";
import { level10 } from "./level10.js";


export const levels = {
  1: level01,
  2: level02,
  3: level03,
  4: level04,
  5: level05,
  6: level06,
  7: level07,
  8: level08,
  9: level09,
  10: level10
};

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
