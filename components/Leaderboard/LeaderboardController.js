import { auth } from "../../services/api.js";

const RANK_COLORS = {
  Bronze: "#b87b50",
  Silver: "#a8b6c9",
  Gold: "#eab308",
  Platinum: "#2dd4bf",
  Diamond: "#60a5fa",
  Master: "#c084fc",
  Legend: "#fb7185"
};

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

const formatNumber = value => Number(value ?? 0).toLocaleString("en-US");

let activeController = null;

/* ========================================
   RANK BADGE
======================================== */

function RankBadge(tier, large = false) {
  const name = tier?.name ?? "Bronze";
  const color = RANK_COLORS[name] ?? RANK_COLORS.Bronze;

  return `
    <div class="lb-rank-badge ${large ? "lb-rank-badge-large" : ""}" style="--rank-color: ${color}">
      <svg viewBox="0 0 80 90" aria-hidden="true">
        <path class="lb-badge-outer" d="M40 4 L73 21 L68 58 L40 85 L12 58 L7 21 Z"/>
        <path class="lb-badge-inner" d="M40 13 L63 27 L59 53 L40 72 L21 53 L17 27 Z"/>
        <path class="lb-badge-star" d="M40 20 L48 34 L63 37 L52 48 L55 64 L40 56 L25 64 L28 48 L17 37 L32 34 Z"/>
      </svg>
      <span>${escapeHTML(name.toUpperCase())}</span>
    </div>
  `;
}

/* ========================================
   PERSONAL RANK
======================================== */

function StatItem(label, value) {
  return `
    <div class="lb-stat">
      <strong>${value}</strong>
      <span>${label}</span>
    </div>
  `;
}

function PersonalRank(player) {
  if (!player) return "";

  const tier = player.rankTier;
  const color = RANK_COLORS[tier?.name] ?? RANK_COLORS.Bronze;

  const progress = Math.max(0, Math.min(100, Number(tier?.progress) || 0));

  return `
    <div class="lb-profile-card" style="--rank-color: ${color}">

      <div class="lb-profile-top">

        ${RankBadge(tier, true)}

        <div class="lb-profile-info">
          <span class="lb-eyebrow">YOUR CURRENT RANK</span>
          <h2>${escapeHTML(player.displayName || player.username)}</h2>

          <div class="lb-profile-points">
            ${formatNumber(player.rankPoints)} <small>RP</small>
          </div>

          <span class="lb-global-position">
            ${player.rank ? `GLOBAL POSITION #${player.rank}` : "UNRANKED"}
          </span>
        </div>

      </div>

      <div class="lb-progress-section">

        <div class="lb-progress-label">
          <span>${escapeHTML(tier.name.toUpperCase())}</span>
          <span>${tier.nextRank ? escapeHTML(tier.nextRank.toUpperCase()) : "MAX RANK"}</span>
        </div>

        <div class="lb-progress-track">
          <div class="lb-progress-fill" style="width: ${progress}%"></div>
        </div>

        <p>
          ${tier.nextRank
            ? `${formatNumber(tier.pointsToNextRank)} RP TO ${escapeHTML(tier.nextRank.toUpperCase())}`
            : "HIGHEST RANK ACHIEVED"}
        </p>

      </div>

      <div class="lb-stats-grid">

        ${StatItem("MATCHES", formatNumber(player.matchesPlayed))}
        ${StatItem("WINS", formatNumber(player.matchesWon))}
        ${StatItem("WIN RATE", `${player.winRate ?? 0}%`)}
        ${StatItem("BEST SCORE", formatNumber(player.bestScore))}
        ${StatItem("STARS", formatNumber(player.starsCollected))}
        ${StatItem("MAPS CLEARED", formatNumber(player.completedMaps))}

      </div>

    </div>
  `;
}

/* ========================================
   SINGLE PLAYER ROWS
======================================== */

function SinglePlayerRows(rows) {
  if (!rows.length) {
    return EmptyState("NO SCORES YET", "Complete ranked levels to appear on the leaderboard.");
  }

  return `
    <div class="lb-table-wrap">

      <table class="lb-table">

        <thead>
          <tr>
            <th>POS</th>
            <th>PLAYER</th>
            <th>LEVELS CLEARED</th>
            <th>TOTAL SCORE</th>
          </tr>
        </thead>

        <tbody>
          ${rows.map(row => `
            <tr>
              <td class="lb-position lb-position-${row.rank}">
                #${row.rank}
              </td>

              <td>
                <div class="lb-player-name">
                  ${escapeHTML(row.displayName || row.username)}
                </div>
              </td>

              <td>${formatNumber(row.levelsCompleted)}</td>

              <td class="lb-points">
                ${formatNumber(row.totalScore)} <small>PTS</small>
              </td>
            </tr>
          `).join("")}
        </tbody>

      </table>

    </div>
  `;
}

/* ========================================
   MULTIPLAYER ROWS
======================================== */

function MultiplayerRows(rows, userId) {
  if (!rows.length) {
    return EmptyState("NO RANKED PLAYERS YET", "Complete your first multiplayer match to start climbing the ranks.");
  }

  return `
    <div class="lb-table-wrap">

      <table class="lb-table lb-multiplayer-table">

        <thead>
          <tr>
            <th>POS</th>
            <th>PLAYER</th>
            <th>RANK</th>
            <th>MATCHES</th>
            <th>WIN RATE</th>
            <th>BEST SCORE</th>
            <th>RP</th>
          </tr>
        </thead>

        <tbody>

          ${rows.map(row => {
            const isMe = row.userId === userId;

            return `
              <tr class="${isMe ? "lb-me-row" : ""}">

                <td class="lb-position lb-position-${row.rank}">
                  #${row.rank}
                </td>

                <td>
                  <div class="lb-player-name">
                    ${escapeHTML(row.displayName || row.username)}
                    ${isMe ? '<span class="lb-you">YOU</span>' : ""}
                  </div>
                </td>

                <td>${RankBadge(row.rankTier)}</td>

                <td>${formatNumber(row.matchesPlayed)}</td>

                <td class="lb-win-rate">${row.winRate ?? 0}%</td>

                <td>${formatNumber(row.bestScore)}</td>

                <td class="lb-points">
                  ${formatNumber(row.rankPoints)} <small>RP</small>
                </td>

              </tr>
            `;
          }).join("")}

        </tbody>

      </table>

    </div>
  `;
}

/* ========================================
   EMPTY / ERROR STATES
======================================== */

function EmptyState(title, message) {
  return `
    <div class="lb-empty">

      <div class="lb-empty-icon">🏆</div>

      <h3>${escapeHTML(title)}</h3>
      <p>${escapeHTML(message)}</p>

    </div>
  `;
}

/* ========================================
   LEADERBOARD CONTROLLER
======================================== */

export class LeaderboardController {
  constructor(root) {
    this.root = root;
    this.mode = "single";
    this.requestId = 0;
    this.destroyed = false;

    this.list = root.querySelector("#leaderboard-list");
    this.personalRank = root.querySelector("#lb-personal-rank");
    this.boardTitle = root.querySelector("#lb-board-title");

    this.onClick = this.handleClick.bind(this);

    this.root.addEventListener("click", this.onClick);

    this.load();
  }

  /* Tab Selection */

  handleClick(event) {
    const button = event.target.closest("[data-lb-mode]");

    if (!button || !this.root.contains(button)) return;

    this.setMode(button.dataset.lbMode);
  }

  setMode(mode) {
    if (!["single", "multiplayer"].includes(mode)) return;
    if (mode === this.mode) return;

    this.mode = mode;

    this.root.querySelectorAll("[data-lb-mode]").forEach(button => {
      const active = button.dataset.lbMode === mode;

      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });

    this.load();
  }

  /* API Request */

  async load() {
    const mode = this.mode;
    const requestId = ++this.requestId;

    this.boardTitle.textContent = mode === "single" ? "SINGLE PLAYER" : "MULTIPLAYER";

    this.list.innerHTML = `
      <div class="lb-loading">LOADING RANKINGS...</div>
    `;

    this.personalRank.hidden = true;
    this.personalRank.innerHTML = "";

    try {
      const endpoint = mode === "single"
        ? "/leaderboard/single"
        : "/leaderboard/multiplayer";

      const data = await auth.request(endpoint);

      if (this.destroyed || requestId !== this.requestId || !this.root.isConnected) return;

      const rows = Array.isArray(data.leaderboard) ? data.leaderboard : [];

      if (mode === "single") {
        this.list.innerHTML = SinglePlayerRows(rows);
      } else {
        this.list.innerHTML = MultiplayerRows(rows, auth.user?.id);

        if (data.me) {
          this.personalRank.innerHTML = PersonalRank(data.me);
          this.personalRank.hidden = false;
        }
      }

    } catch {
      if (this.destroyed || requestId !== this.requestId || !this.root.isConnected) return;

      this.list.innerHTML = EmptyState(
        "UNABLE TO LOAD RANKINGS",
        "Leaderboard data is currently unavailable."
      );
    }
  }

  /* Cleanup */

  destroy() {
    this.destroyed = true;
    this.requestId += 1;

    this.root.removeEventListener("click", this.onClick);
  }
}

/* ========================================
   CONTROLLER LIFECYCLE
======================================== */

export function mountLeaderboard() {
  destroyLeaderboard();

  const root = document.querySelector(".lb-page");

  if (!root) return;

  activeController = new LeaderboardController(root);
}

export function destroyLeaderboard() {
  activeController?.destroy();

  activeController = null;
}
