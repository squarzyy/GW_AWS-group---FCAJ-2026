import "./MultiplayerResult.css";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function ScoreRow(label, value) {
  return `
    <div class="mr-score-row">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `;
}

export function LevelSummary(state, userId) {
  const match = state.match;
  const result = match.levelResult;
  const score = result.score;
  const isHost = state.hostId === userId;
  const nextLevelDeadline = Number(match.nextLevelDeadline);
  const countdownData = `data-level-deadline="${nextLevelDeadline}" data-level-duration="30000"`;

  return `
    <section class="mr-panel">

      <span class="mr-eyebrow">LEVEL ${match.currentLevel} / ${match.totalLevels}</span>

      <h2 class="${result.victory ? "mr-victory" : "mr-defeat"}">
        ${result.victory ? "LEVEL COMPLETE!" : "LEVEL OVER"}
      </h2>

      <p class="mr-subtitle">${escapeHTML(result.levelName)} — ${escapeHTML(result.reason)}</p>

      <div class="mr-stars">
        ${Array.from({ length: 3 }, (_, index) => `
          <span class="${index < result.starsCollected ? "mr-star-earned" : ""}">★</span>
        `).join("")}
      </div>

      <div class="mr-breakdown">
        ${ScoreRow("LEVEL COMPLETION", `+${score.completionScore}`)}
        ${ScoreRow("SUCCESSFUL PASSES", `+${score.passScore}`)}
        ${ScoreRow("STARS COLLECTED", `+${score.starScore}`)}
        ${ScoreRow("BALL BONUS", `+${score.ballBonus}`)}
        ${ScoreRow("DIFFICULTY MULTIPLIER", `×${score.multiplier}`)}
      </div>

      <div class="mr-total">
        <span>LEVEL SCORE</span>
        <strong>${score.totalScore.toLocaleString()} PTS</strong>
      </div>

      <p class="mr-team-total">TEAM TOTAL: ${match.totalScore.toLocaleString()} PTS</p>

      ${isHost ? `
        <button type="button" class="mr-button mr-next-button" data-action="next-map" ${countdownData}>
          <span>NEXT LEVEL →</span>
          <i class="mr-countdown-progress" aria-hidden="true"></i>
        </button>
      ` : `
        <div class="mr-waiting mr-next-waiting" ${countdownData}>
          <span>WAITING FOR NEXT LEVEL</span>
          <i class="mr-countdown-progress" aria-hidden="true"></i>
        </div>
      `}

    </section>
  `;
}

export function FinalSummary(state) {
  const match = state.match;
  const result = match.finalResult;

  return `
    <section class="mr-panel mr-final">

      <span class="mr-eyebrow">MULTIPLAYER / FINAL RESULT</span>

      <div class="mr-trophy">🏆</div>

      <h2 class="${result.victory ? "mr-victory" : "mr-defeat"}">
        ${result.victory ? "SQUAD VICTORY!" : "MATCH COMPLETE"}
      </h2>

      <p class="mr-subtitle">${result.completedMaps} / ${match.totalLevels} MAPS COMPLETED</p>

      <div class="mr-final-body">
      <div class="mr-breakdown">
        ${match.levelResults.map(level => `
          <div class="mr-map-result">
            <div>
              <span>LEVEL ${level.level}</span>
              <strong>${escapeHTML(level.levelName)}</strong>
            </div>

            <span class="${level.victory ? "mr-success" : "mr-failed"}">
              ${level.victory ? "CLEARED" : "FAILED"}
            </span>

            <strong>${level.score.totalScore} PTS</strong>
          </div>
        `).join("")}
      </div>

      <div class="mr-total">
        <span>TOTAL TEAM SCORE</span>
        <strong>${result.totalScore.toLocaleString()} PTS</strong>
      </div>

      <div class="mr-players">
        ${result.players.map(player => `
          <div class="mr-player-result">
            <span>${escapeHTML(player.displayName || player.username)}</span>
            <strong>+${player.score.toLocaleString()} PTS</strong>
          </div>
        `).join("")}
      </div>
      </div>

      <button type="button" class="mr-button" data-action="multiplayer-home">
        BACK TO MULTIPLAYER →
      </button>

    </section>
  `;
}

export function PausedSummary(state) {
  const disconnected = state.players.filter(player => player.connected === false);

  return `
    <section class="mr-panel">

      <span class="mr-eyebrow">CONNECTION INTERRUPTED</span>

      <h2 class="mr-defeat">MATCH PAUSED</h2>

      <p class="mr-subtitle">
        ${escapeHTML(disconnected.map(player => player.displayName || player.username).join(", ") || "A teammate")} disconnected.
      </p>

      <div class="mr-waiting">WAITING FOR TEAMMATE...</div>

      <button type="button" class="mr-button mr-button-danger" data-action="leave-match">
        LEAVE MATCH
      </button>

    </section>
  `;
}
