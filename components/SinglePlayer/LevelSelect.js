import "./LevelSelect.css";
import { getLevel } from "../../game/levels/index.js";

const propPath = "/assets/pass_me_bro/textures/prop/";
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

const levels = [
  { id: 1, name: "Level 01", difficulty: "Easy", rating: 1 },
  { id: 2, name: "Level 02", difficulty: "Easy", rating: 1 },
  { id: 3, name: "Level 03", difficulty: "Easy", rating: 2 },
  { id: 4, name: "Level 04", difficulty: "Medium", rating: 2 },
  { id: 5, name: "Level 05", difficulty: "Medium", rating: 3 },
  { id: 6, name: "Level 06", difficulty: "Medium", rating: 3 },
  { id: 7, name: "Level 07", difficulty: "Hard", rating: 4 },
  { id: 8, name: "Level 08", difficulty: "Hard", rating: 4 },
  { id: 9, name: "Level 09", difficulty: "Insane", rating: 5 },
  { id: 10, name: "Level 10", difficulty: "Insane", rating: 5 }
];

function ArrowIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 12H20M13 5L20 12L13 19"/>
    </svg>
  `;
}

function DifficultyRating(rating) {
  return Array.from({ length: 5 }, (_, index) => `
    <span class="difficulty-bar ${index < rating ? "active" : ""}"></span>
  `).join("");
}

function AccountButton(user) {
  const name = user?.displayName || user?.username || "GUEST";
  const avatar = user?.avatar
    ? `<img src="${escapeHTML(user.avatar)}" alt="${escapeHTML(name)} avatar">`
    : `<span aria-hidden="true">${escapeHTML(name.slice(0, 1).toUpperCase())}</span>`;
  const action = user ? 'data-action="open-account"' : 'data-page="auth"';

  return `<button class="level-account" type="button" ${action} aria-label="Open account"><span class="level-account-avatar">${avatar}</span><span>${escapeHTML(name)}</span></button>`;
}

function LevelCard(level) {
  const mapName = getLevel(level.id)?.name ?? level.name;

  return `
    <button type="button" class="court-card difficulty-${level.difficulty.toLowerCase()}" data-level="${level.id}">

      <span class="court-card-art">

        <span class="court-card-pattern"></span>
        <span class="court-card-number">${String(level.id).padStart(2, "0")}</span>

        <svg class="court-markings" viewBox="0 0 300 200" fill="none" aria-hidden="true">
          <rect x="12" y="12" width="276" height="176" stroke="currentColor" stroke-width="2"/>
          <path d="M150 12V188" stroke="currentColor" stroke-width="2"/>
          <circle cx="150" cy="100" r="35" stroke="currentColor" stroke-width="2"/>
          <path d="M12 55H65V145H12M288 55H235V145H288" stroke="currentColor" stroke-width="2"/>
        </svg>

        <img class="court-ball" src="${propPath}ball.png" alt="" draggable="false">

      </span>

      <span class="court-card-body">

        <span class="court-card-title">${level.name}</span>

        <span class="court-difficulty">
          <span>${level.difficulty}</span>
          <span class="difficulty-rating">${DifficultyRating(level.rating)}</span>
        </span>

        <span class="court-attempts">${escapeHTML(mapName)}</span>

        <span class="court-play">
          PLAY LEVEL
          ${ArrowIcon()}
        </span>

      </span>

    </button>
  `;
}

export function LevelSelect(mode = "offline", user = null) {
  const isRanked = mode === "ranked";
  const modeName = isRanked ? "RANKED" : "OFFLINE";
  const description = isRanked ? "Challenge yourself across 10 levels and compete for a place on the leaderboard." : "Choose your court and put your passing skills to the test.";
  const bottomLeft = isRanked ? "EVERY SHOT COUNTS." : "PLAY AT YOUR OWN PACE.";
  const bottomRight = isRanked ? "LEADERBOARD SCORING COMING SOON." : "OFFLINE SCORES DO NOT AFFECT RANKINGS.";

  return `
    <main class="level-page ${isRanked ? "level-ranked" : "level-offline"}">

      <div class="level-background"></div>

      <header class="level-header">

        <button type="button" class="level-back" data-page="single">
          <span class="level-back-icon">${ArrowIcon()}</span>
          BACK
        </button>

        <div class="level-brand">PASS ME BRO<span>!</span></div>

        ${AccountButton(user)}

      </header>

      <section class="level-content">

        <div class="level-heading">

          <div>
            <span class="level-category">SINGLE PLAYER / ${modeName}</span>
            <h1>SELECT <span>LEVEL</span></h1>
          </div>

          <div class="level-heading-info">
            <strong>${String(levels.length).padStart(2, "0")}</strong>
            <span>TOTAL LEVELS</span>
          </div>

        </div>

        <div class="level-description">
          ${description}
        </div>

        <div class="court-grid">
          ${levels.map(LevelCard).join("")}
        </div>

        <div class="level-bottom">
          <span>${bottomLeft}</span>
          <span>${bottomRight}</span>
        </div>

      </section>

      <footer class="level-footer">
        <span>© 2026 PASS ME BRO</span>
        <span>AWS PROJECT</span>
      </footer>

    </main>
  `;
}
