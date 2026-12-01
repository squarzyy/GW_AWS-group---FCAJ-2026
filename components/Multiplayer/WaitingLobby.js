import "./WaitingLobby.css";

const characterPath = "/assets/pass_me_bro/textures/character/";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function PlayerCard(player, slot, state, userId) {
  const isHost = player?.id === state.hostId;
  const isMe = player?.id === userId;
  const isReady = player?.ready === true;
  const isConnected = player?.connected !== false;
  const canManage = state.hostId === userId && player && !isMe;

  return `
    <article class="wl-player-card ${player ? "wl-occupied" : "wl-empty"} ${isReady ? "wl-ready" : ""} ${isMe ? "wl-me" : ""} ${player && !isConnected ? "wl-disconnected" : ""}">

      <div class="wl-player-header">
        <span>BRO 0${slot}</span>
        ${isHost ? '<span class="wl-host-tag"><span aria-hidden="true">♛</span> HOST</span>' : ""}
      </div>

      <div class="wl-player-art">
        <div class="wl-player-ring"></div>
        <span class="wl-player-number">0${slot}</span>

        ${player ? `
          <img class="wl-character wl-character-${slot}" src="${characterPath}character_${slot}_front_idle.png" alt="" draggable="false">
        ` : `
          <div class="wl-empty-icon">+</div>
        `}
      </div>

      <div class="wl-player-details">
        <h3>${player ? escapeHTML(player.username) : "EMPTY SLOT"}</h3>

        <span class="wl-player-role">
          ${player ? (isMe ? `YOU — BRO ${slot}` : isHost ? `HOST — BRO ${slot}` : `BRO ${slot}`) : "WAITING FOR BRO"}
        </span>

        <div class="wl-player-status">
          <span class="wl-status-dot"></span>
          ${player ? (!isConnected ? "DISCONNECTED" : isReady ? "READY" : "NOT READY") : "OPEN SLOT"}
        </div>

        ${canManage ? `
          <div class="wl-host-controls">
            <button type="button" data-action="transfer-host" data-user-id="${escapeHTML(player.id)}" ${!isConnected ? "disabled" : ""}>♛ GIVE CROWN</button>
            <button type="button" data-action="kick-player" data-user-id="${escapeHTML(player.id)}">REMOVE</button>
          </div>
        ` : ""}
      </div>

    </article>
  `;
}

export function WaitingLobby(state, userId) {
  const players = state.players || [];
  const me = players.find(player => player.id === userId);
  const isHost = state.hostId === userId;
  const readyCount = players.filter(player => player.ready && player.connected !== false).length;
  const canStart = players.length === 3 && readyCount === 3;
  const slots = [null, null, null];

  players.forEach(player => {
    const index = Number(player.slot) - 1;

    if (Number.isInteger(index) && index >= 0 && index < 3 && !slots[index]) {
      slots[index] = player;
    } else {
      const freeIndex = slots.indexOf(null);

      if (freeIndex !== -1) slots[freeIndex] = player;
    }
  });

  return `
    <div class="waiting-lobby">

      <div class="wl-heading">
        <div>
          <span class="wl-eyebrow">MULTIPLAYER / WAITING LOBBY</span>
          <h1>ASSEMBLE YOUR <span>SQUAD</span></h1>
        </div>
      </div>

      <section class="wl-room-info">

        <div class="wl-room-code">
          <span>ROOM CODE</span>
          <strong id="wl-room-code">${escapeHTML(state.code)}</strong>
        </div>

        <button class="wl-copy-button" id="wl-copy-code" type="button">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="8" y="8" width="12" height="12" rx="2"/>
            <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>
          </svg>
          COPY CODE
        </button>

      </section>

      <div class="wl-section-heading">
        <h2>SQUAD MEMBERS</h2>
        <span>${players.length} / 3 BROS</span>
      </div>

      <section class="wl-player-grid">
        ${slots.map((player, index) => PlayerCard(player, index + 1, state, userId)).join("")}
      </section>

      <section class="wl-progress">

        <div class="wl-progress-header">
          <span>READY STATUS</span>
          <strong>${readyCount} / 3</strong>
        </div>

        <div class="wl-progress-track">
          <div class="wl-progress-fill" style="width: ${readyCount / 3 * 100}%"></div>
        </div>

        <p>
          ${canStart ? "Your squad is ready. Let's hit the court!" : players.length < 3 ? "Waiting for more bros to join..." : "Waiting for all bros to get ready..."}
        </p>

      </section>

      <div class="wl-actions">

        <button class="wl-button wl-ready-button ${me?.ready ? "wl-confirmed" : ""}" type="button" data-action="toggle-ready" ${!me || me.connected === false ? "disabled" : ""}>
          ${me?.ready ? "✓ READY — CLICK TO CANCEL" : "I'M READY"}
        </button>

        ${isHost ? `
          <button class="wl-button wl-start-button" type="button" data-action="start-match" ${canStart ? "" : "disabled"}>
            ${canStart ? "START MATCH →" : "WAITING FOR SQUAD"}
          </button>
        ` : `
          <div class="wl-waiting-host">
            WAITING FOR HOST TO START
          </div>
        `}

        <button class="wl-button wl-leave-button" type="button" data-action="leave-room">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 17L15 12L10 7M15 12H3M14 3H19A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H14"/>
          </svg>
          LEAVE ROOM
        </button>

      </div>

      <div class="wl-bottom">
        <span>ONE TO THREE BROS. ONE BALL. ONE GOAL.</span>
        <span>ONLINE CO-OP / 1–3 PLAYERS</span>
      </div>

    </div>
  `;
}
