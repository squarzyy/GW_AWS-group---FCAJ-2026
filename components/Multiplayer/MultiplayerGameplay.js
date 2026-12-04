import "./MultiplayerGameplay.css";
import { getLevel, getLevelAttempts } from "../../game/levels/index.js";

const characterPath = "/assets/pass_me_bro/textures/character/";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function SquadMember(player, state, userId, level) {
  const isMe = player.id === userId;
  const isHost = player.id === state.hostId;
  const isConnected = player.connected !== false;
  const playerName = isMe ? "YOU" : (player.displayName || player.username);
  // While the match is paused for an AFK teammate, the reconnect countdown is
  // the active state. Do not also mark the ball holder in orange. Once that
  // player reconnects or is removed from the match, this becomes false and
  // the holder indicator automatically returns.
  const hasAfkTeammate = (state.players || []).some(teammate =>
    !teammate.abandoned && (teammate.connected === false || state.match?.reconnect?.waiting?.some(waiting => waiting.userId === teammate.id))
  );
  const isActive = state.match?.ball?.holderId === player.id && !hasAfkTeammate;
  const controlledSlots = [...(player.controlledSlots ?? [player.slot])];
  const broPositions = state.match?.broPositions;
  const controlledBros = [...new Set(controlledSlots
    .map(slot => Number(broPositions?.[slot - 1]) || Number(player.bro ?? player.slot)))]
    .sort((a, b) => a - b);
  const broLabel = controlledBros.map(bro => `BRO ${bro}`).join(" + ");
  const reconnecting = state.match?.reconnect?.waiting?.find(waiting => waiting.userId === player.id);

  return `
    <article class="mg-player ${isMe ? "mg-player-me" : ""} ${isHost ? "mg-player-host" : ""} ${isActive ? "mg-player-active" : ""} ${!isConnected ? "mg-player-disconnected" : ""}">

      <div class="mg-player-avatars" aria-label="Bros controlled by ${escapeHTML(playerName)}">
        ${!isConnected ? '<span class="mg-disconnected-icon" aria-label="Disconnected"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12.5a10 10 0 0 1 14 0M8.2 15.7a5.7 5.7 0 0 1 7.6 0M11 19a1.5 1.5 0 0 1 2 0"/><path d="M3 3l18 18"/></svg></span>' : controlledBros.map(bro => (
          `<span class="mg-bro-portrait mg-bro-${bro}"><img src="${characterPath}character_${bro}_front_idle.png" alt="Bro ${bro}" draggable="false"></span>`
        )).join("")}
      </div>

      <div class="mg-player-info">
        <div class="mg-player-name">
          <span class="mg-player-slot">${broLabel}</span>
          <strong>${escapeHTML(playerName)}</strong>
        </div>

        <div class="mg-player-connection">
          <span class="mg-connection-dot"></span>
          ${reconnecting ? "RECONNECTING" : !isConnected ? "DISCONNECTED" : isActive ? "HOLDING BALL" : "CONNECTED"}
        </div>

      </div>

      ${isHost ? '<span class="mg-host-crown" aria-label="Host">♛</span>' : ""}

      ${reconnecting ? `<div class="mg-disconnect-countdown"><strong class="mg-reconnect-countdown" data-deadline="${reconnecting.reconnectDeadline}">15</strong><span>REJOINING</span></div>` : ""}

    </article>
  `;
}

function TurnIndicator(state, userId) {
  const holderId = state.match?.ball?.holderId;
  const activePlayer = state.players.find(player => player.id === holderId);
  const isMyTurn = holderId === userId;
  const inFlight = state.match?.ball?.state === "inFlight";
  const isPaused = state.status === "paused";

  if (isPaused) {
    return `
      <div class="mg-turn mg-turn-paused">
        <span class="mg-turn-dot"></span>
        MATCH PAUSED — WAITING FOR TEAMMATE
      </div>
    `;
  }

  if (inFlight) {
    return `
      <div class="mg-turn mg-turn-waiting">
        <span class="mg-turn-dot"></span>
        BALL IN FLIGHT
      </div>
    `;
  }

  return `
    <div class="mg-turn ${isMyTurn ? "mg-turn-active" : "mg-turn-waiting"}">
      <span class="mg-turn-dot"></span>
      ${isMyTurn ? "YOUR TURN — AIM AND THROW" : `WAITING FOR ${escapeHTML(activePlayer?.displayName || activePlayer?.username || "TEAMMATE").toUpperCase()}`}
    </div>
  `;
}

export function MultiplayerGameplay(state, userId, levelId = 1) {
  const level = getLevel(levelId);
  const levelNumber = String(levelId).padStart(2, "0");
  const levelName = level?.name.toUpperCase() || "UNKNOWN LEVEL";
  const attempts = state.match?.attempts ?? getLevelAttempts(level);
  const players = (state.players || [])
    .filter(player => !player.abandoned)
    .sort((a, b) => (a.bro ?? a.slot) - (b.bro ?? b.slot));

  return `
    <main class="mg-page" data-mode="multiplayer" data-current-level="${levelId}">

      <!-- TOP BAR -->

      <header class="mg-topbar">

        <div class="mg-brand">
          PASS ME <span>BRO</span>
        </div>

        <div class="mg-room">
          <span class="mg-online-dot"></span>
          <span>ONLINE CO-OP</span>
          <strong>${escapeHTML(state.code)}</strong>
        </div>

        <button class="mg-leave-button" type="button" data-action="leave-match">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 17L15 12L10 7M15 12H3M14 3H19A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H14"/>
          </svg>
          LEAVE MATCH
        </button>

      </header>

      <!-- HUD -->

      <section class="mg-hud">

        <div class="mg-hud-item">

          <svg class="mg-timer-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8"/>
            <path d="M12 9V13L15 15M9 2H15M12 2V5M18 5L20 7"/>
          </svg>

          <div>
            <span class="mg-hud-label">TIME LEFT</span>
            <strong id="match-timer" class="mg-hud-value" role="timer">--:--</strong>
          </div>

        </div>

        <div class="mg-hud-item mg-hud-level">
          <div>
            <span class="mg-hud-label">LEVEL ${levelNumber}</span>
            <strong id="game-status" class="mg-level-name">${escapeHTML(levelName)}</strong>
          </div>
        </div>

        <div class="mg-hud-item mg-hud-score">

          <div>
            <span class="mg-hud-label">POINTS</span>
            <div class="mg-hud-score-value">
              <svg class="mg-score-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 8.6l6.2-.9L12 2Z"/></svg>
              <strong id="mg-hud-live-score" class="mg-hud-value">${state.match?.liveScore ?? 0} PTS</strong>
            </div>
          </div>

        </div>

        <div class="mg-hud-item mg-hud-attempts">

          <div>
            <span class="mg-hud-label">BALLS REMAINING</span>
            <div class="mg-hud-attempts-value">
              <img class="mg-ball-icon" src="/assets/pass_me_bro/textures/prop/ball.png" alt="" draggable="false">
              <strong id="attempts" class="mg-hud-value">ATTEMPTS: ${attempts}</strong>
            </div>
          </div>

        </div>

      </section>

      <!-- SQUAD -->

      <section id="mg-squad" class="mg-squad">
        ${players.map(player => SquadMember(player, state, userId, level)).join("")}
      </section>

      <section id="mg-takeover-modal" class="mg-takeover-modal" aria-live="assertive" hidden>
        <div class="mg-takeover-card">
          <span class="mg-takeover-kicker">BRO TAKEOVER</span>
          <strong></strong>
          <p></p>
        </div>
      </section>

      <!-- TURN INDICATOR -->

      <div id="mg-turn-indicator" aria-live="polite">
        ${TurnIndicator(state, userId)}
      </div>

      <!-- PHASER GAME -->

      <section class="mg-game-container">

        <div id="multiplayer-phaser-game" aria-label="Multiplayer basketball game"></div>

        <div id="mg-overlay" class="mg-overlay" hidden></div>

      </section>

      <!-- FOOTER -->

      <footer class="mg-footer">
        <span>THREE BROS. ONE BALL. ONE GOAL.</span>

        <span id="mg-network-status" class="mg-network-status">
      </footer>

    </main>
  `;
}

/* UPDATE ROOM HUD WITHOUT RECREATING PHASER CANVAS */

export function updateMultiplayerHud(state, userId) {
  const squad = document.getElementById("mg-squad");
  const turnIndicator = document.getElementById("mg-turn-indicator");
  const attempts = document.getElementById("attempts");

  const players = (state.players || [])
    .filter(player => !player.abandoned)
    .sort((a, b) => (a.bro ?? a.slot) - (b.bro ?? b.slot));

  if (squad) {
    const level = getLevel(state.match?.currentLevelId);
    squad.innerHTML = players.map(player => SquadMember(player, state, userId, level)).join("");
    applyPortraitTints(squad);
  }

  if (turnIndicator) {
    turnIndicator.innerHTML = TurnIndicator(state, userId);
  }

  if (attempts && Number.isFinite(state.match?.attempts)) {
    attempts.textContent = `ATTEMPTS: ${state.match.attempts}`;
  }
}

export function applyPortraitTints(root = document) {
  root.querySelectorAll("img[data-tint]").forEach(image => {
    if (image.dataset.tintApplied === "true") return;

    const tint = image.dataset.tint;
    const paint = () => {
      const source = document.createElement("canvas");
      source.width = image.naturalWidth;
      source.height = image.naturalHeight;

      if (!source.width || !source.height) return;

      const context = source.getContext("2d");
      context.drawImage(image, 0, 0);

      const pixels = context.getImageData(0, 0, source.width, source.height);
      const hex = tint.replace("#", "");
      const factors = [parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255];

      for (let index = 0; index < pixels.data.length; index += 4) {
        pixels.data[index] *= factors[0];
        pixels.data[index + 1] *= factors[1];
        pixels.data[index + 2] *= factors[2];
      }

      context.putImageData(pixels, 0, 0);
      image.src = source.toDataURL();
      image.dataset.tintApplied = "true";
    };

    if (image.complete) paint();
    else image.addEventListener("load", paint, { once: true });
  });
}
