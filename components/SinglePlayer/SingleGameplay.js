import "./SingleGameplay.css";
import { getLevel, getLevelAttempts } from "../../game/levels/index.js";

export function SingleGameplay(levelId = 1, mode = "offline") {
  const isRanked = mode === "ranked";
  const levelNumber = String(levelId).padStart(2, "0");
  const level = getLevel(levelId);
  const levelName = level?.name.toUpperCase() || "COMING SOON";
  const attempts = getLevelAttempts(level);

  return `
    <main class="game-page game-shell" data-mode="${mode}" data-current-level="${levelId}">

      <!-- HUD -->

      <header class="game-hud">

        <button type="button" class="hud-button hud-button-back" data-page="${isRanked ? "ranked" : "levels"}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20 12H4M11 5L4 12L11 19"/>
          </svg>
          BACK
        </button>

        <div class="hud-mode hud-timer">

          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8"/>
            <path d="M12 9V13L15 15M9 2H15M12 2V5M18 5L20 7"/>
          </svg>

          <div style="display: flex; flex-direction: column; gap: 3px;">
            <span class="hud-label">TIME LEFT</span>
            <strong id="match-timer" role="timer" style="font-family: 'Barlow Condensed', Impact, sans-serif; font-size: 30px; font-weight: 900; font-variant-numeric: tabular-nums; line-height: 1; color: #fff;">--:--</strong>
          </div>

        </div>

        <div class="hud-level">
          <span class="hud-label">LEVEL ${levelNumber}</span>
          <strong id="game-status">${levelName}</strong>
        </div>

        <div class="hud-score">
          <span class="hud-label">POINTS</span>
          <div class="hud-score-value">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 8.6l6.2-.9L12 2Z"/></svg>
            <strong id="live-score">0 PTS</strong>
          </div>
        </div>

        <div class="hud-attempts">
          <span class="hud-label">BALLS REMAINING</span>
          <div class="hud-attempts-value">
            <img src="/assets/pass_me_bro/textures/prop/ball.png" alt="" draggable="false">
            <strong id="attempts">ATTEMPTS: ${attempts}</strong>
          </div>
        </div>

        <button type="button" class="hud-button hud-button-restart" data-action="restart-game">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12A9 9 0 1 1 6 19M3 4V12H11"/>
          </svg>
          RESTART
        </button>

      </header>

      <!-- Game -->

      <div id="phaser-game" aria-label="Single Player game"></div>

      <!-- Result -->

      <div id="game-overlay" class="game-overlay" hidden></div>

    </main>
  `;
}
