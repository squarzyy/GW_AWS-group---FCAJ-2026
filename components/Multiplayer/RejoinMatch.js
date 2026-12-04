import "./RejoinMatch.css";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

const characterPath = "/assets/pass_me_bro/textures/character/";

let activeMatch = null;
let expiresAt = 0;
let countdown = null;
let pending = false;
let forfeiting = false;

export function getActiveMatch() {
    return activeMatch && (activeMatch.persistentRejoin || performance.now() < expiresAt) ? activeMatch : null;
}

/* REJOIN CARD */

export function RejoinMatch(match, userId) {
    return `
    <article class="rj-card">

      <header class="rj-header">
        <span class="rj-label"><i></i> ONGOING MATCH</span>
        <span class="rj-status">${match.status === "paused" ? "MATCH PAUSED" : "IN PROGRESS"}</span>
      </header>

      <div class="rj-main">

        <div class="rj-room">
          <span class="rj-caption">YOUR PREVIOUS ROOM</span>
          <h2>${escapeHTML(match.name)}</h2>
          <span class="rj-code">${escapeHTML(match.code)}</span>
          <p>Your bros are waiting for you. Get back on the court!</p>
        </div>

        <div class="rj-timer">
          <span class="rj-caption">${match.persistentRejoin ? "MATCH SAVED" : "TIME TO REJOIN"}</span>
          <strong id="rj-countdown">${match.persistentRejoin ? "READY" : "00:15"}</strong>
        </div>

      </div>

      <div class="rj-progress">
        <div id="rj-progress-fill"></div>
      </div>

      <div class="rj-stats">

        <div>
          <span>CONNECTED</span>
          <strong>${match.connectedPlayers} / ${match.maxPlayers}</strong>
        </div>

        <div>
          <span>LEVEL</span>
          <strong>${match.currentLevel} / ${match.totalLevels}</strong>
        </div>

        <div>
          <span>TEAM SCORE</span>
          <strong>${match.totalScore ?? 0} PTS</strong>
        </div>

      </div>

      <div class="rj-squad">

        ${(match.players || []).map(player => `
          <div class="rj-player ${player.connected ? "" : "rj-player-offline"}">

            <img src="${characterPath}character_${Number(player.slot)}_front_idle.png" alt="" draggable="false">

            <div>
              <strong>${escapeHTML(player.displayName || player.username)} ${player.id === userId ? "<small>YOU</small>" : ""}</strong>
              <span class="rj-player-status">${player.abandoned ? "● ABANDONED" : player.connected ? "● CONNECTED" : "● OFFLINE"}</span>
            </div>

          </div>
        `).join("")}

      </div>

      <!-- MATCH ACTIONS -->

      <div class="rj-actions">

        <button class="rj-forfeit-button" type="button" data-action="forfeit-match">

          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 15V3M4 3H18L15 8L18 13H4M4 15V21"/>
          </svg>

          <span>FORFEIT</span>

        </button>

        <button class="rj-button" type="button" data-action="rejoin-match">

          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12A9 9 0 1 1 12 21M3 5V12H10"/>
          </svg>

          <span>REJOIN MATCH</span>

          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 12H20M13 5L20 12L13 19"/>
          </svg>

        </button>

      </div>

      <p class="rj-warning">
        Forfeiting permanently removes your access to this match. Your character will be assigned to a teammate.
      </p>

    </article>
  `;
}

/* COUNTDOWN */

function stopCountdown() {
    if (countdown !== null) clearInterval(countdown);

    countdown = null;
}

/* BUTTON STATES */

function updateButtons() {
    // Creating or joining another room explicitly forfeits the old match.
    const locked = pending || forfeiting;

    document.querySelectorAll('[data-action="create-room"], #join-room-form button, #join-room-form input').forEach(element => {
        if (locked) {
            if (!element.hasAttribute("data-rejoin-disabled")) {
                element.dataset.rejoinDisabled = String(element.disabled);
            }

            element.disabled = true;

        } else if (element.hasAttribute("data-rejoin-disabled")) {
            element.disabled = element.dataset.rejoinDisabled === "true";

            delete element.dataset.rejoinDisabled;
        }
    });

    const rejoinButton = document.querySelector('[data-action="rejoin-match"]');
    const forfeitButton = document.querySelector('[data-action="forfeit-match"]');

    if (rejoinButton) {
        rejoinButton.disabled = pending || forfeiting || !getActiveMatch();

        rejoinButton.querySelector("span").textContent = pending ? "REJOINING..." : "REJOIN MATCH";
    }

    if (forfeitButton) {
        forfeitButton.disabled = pending || forfeiting || !getActiveMatch();

        forfeitButton.querySelector("span").textContent = forfeiting ? "FORFEITING..." : "FORFEIT";
    }
}

/* REJOIN PENDING */

export function setRejoinPending(value) {
    pending = Boolean(value);

    updateButtons();
}

/* FORFEIT PENDING */

export function setForfeitPending(value) {
    forfeiting = Boolean(value);

    updateButtons();
}

/* CLEAR MATCH */

export function clearRejoinMatch() {
    stopCountdown();

    activeMatch = null;
    expiresAt = 0;
    pending = false;
    forfeiting = false;

    document.getElementById("rejoin-match-section")?.remove();

    updateButtons();
}

/* RENDER MATCH */

export function renderRejoinMatch(match, userId, onExpire) {
    stopCountdown();

    if (!match?.canRejoin || (!match.persistentRejoin && (!Number.isFinite(match.remainingReconnectTime) || match.remainingReconnectTime <= 0))) {
        clearRejoinMatch();
        return;
    }

    activeMatch = match;
    expiresAt = match.persistentRejoin ? Infinity : performance.now() + match.remainingReconnectTime;

    const grid = document.querySelector(".mp-mode-grid");

    if (!grid) {
        clearRejoinMatch();
        return;
    }

    let section = document.getElementById("rejoin-match-section");

    if (!section) {
        section = document.createElement("section");
        section.id = "rejoin-match-section";

        grid.before(section);
    }

    section.innerHTML = RejoinMatch(match, userId);

    updateButtons();

    /* LIVE COUNTDOWN */

    function tick() {
        const remaining = Math.max(0, expiresAt - performance.now());
        const seconds = Math.ceil(remaining / 1000);

        const timer = document.getElementById("rj-countdown");
        const progress = document.getElementById("rj-progress-fill");

        if (timer) {
            timer.textContent = `00:${String(seconds).padStart(2, "0")}`;

            timer.classList.toggle("rj-urgent", seconds <= 10);
        }

        if (progress) {
            progress.style.width = `${Math.min(100, remaining / 15000 * 100)}%`;
            progress.classList.toggle("rj-urgent", seconds <= 10);
        }

        if (remaining <= 0) {
            if (pending || forfeiting) {
                updateButtons();
                return;
            }

            clearRejoinMatch();

            onExpire?.();
        }
    }

    if (match.persistentRejoin) return;

    tick();

    if (activeMatch) {
        countdown = setInterval(tick, 100);
    }
}
