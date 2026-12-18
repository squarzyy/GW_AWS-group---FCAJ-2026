import "./WaitingLobby.css";

const characterPath = "/assets/pass_me_bro/textures/character/";
const BRO_IDS = [1, 2, 3, 4, 5, 6];

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function PlayerCard(player, cardIndex, state, userId) {
  const isHost = player?.id === state.hostId;
  const isMe = player?.id === userId;
  const isReady = player?.ready === true;
  const isConnected = player?.connected !== false;
  const canManage = state.hostId === userId && player && !isMe;
  const bro = player?.bro ?? player?.slot ?? cardIndex;
  const availableBros = BRO_IDS.filter(bro => !state.players.some(member => member.id !== player?.id && (member.bro ?? member.slot) === bro));
  const canCycleBro = isMe && availableBros.length > 1;

  return `
    <article class="wl-player-card ${player ? "wl-occupied" : "wl-empty"} ${isReady ? "wl-ready" : ""} ${isMe ? "wl-me" : ""} ${player && !isConnected ? "wl-disconnected" : ""}">

      <div class="wl-player-header">
        <span>BRO 0${bro}</span>
        ${isHost ? '<span class="wl-host-tag"><span aria-hidden="true">♛</span> HOST</span>' : ""}
      </div>

      <div class="wl-player-art">
        <div class="wl-player-ring"></div>
        <span class="wl-player-number">0${bro}</span>

        ${player ? `
          ${canCycleBro ? '<button class="wl-bro-arrow wl-bro-arrow-left" type="button" data-action="cycle-bro" data-direction="-1" aria-label="Previous Bro">‹</button>' : ""}
          <img class="wl-character wl-character-${bro}" src="${characterPath}character_${bro}_front_idle.png" alt="" draggable="false">
          ${canCycleBro ? '<button class="wl-bro-arrow wl-bro-arrow-right" type="button" data-action="cycle-bro" data-direction="1" aria-label="Next Bro">›</button>' : ""}
        ` : `
          <div class="wl-empty-icon">+</div>
        `}
      </div>

      <div class="wl-player-details">
        <h3>${player ? escapeHTML(player.displayName || player.username) : "EMPTY SLOT"}</h3>

        <span class="wl-player-role">
          ${player ? (isMe ? `YOU — BRO ${bro}` : isHost ? `HOST — BRO ${bro}` : `BRO ${bro}`) : "WAITING FOR BRO"}
        </span>

        <div class="wl-card-footer">
        <div class="wl-player-status">
          <span class="wl-status-dot"></span>
          ${player ? (!isConnected ? "DISCONNECTED" : isReady ? "READY" : "NOT READY") : "OPEN SLOT"}
        </div>

        ${canManage ? `
          <div class="wl-host-controls wl-host-controls-compact">
            <button type="button" title="Give crown" aria-label="Give crown" data-action="transfer-host" data-user-id="${escapeHTML(player.id)}" ${!isConnected ? "disabled" : ""}>♛</button>
            <button type="button" title="Kick player" aria-label="Kick player" data-action="kick-player" data-user-id="${escapeHTML(player.id)}">✕</button>
          </div>
        ` : ""}
        </div>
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
  const cards = [...players].sort((a, b) =>
    a.id === state.hostId ? -1 : b.id === state.hostId ? 1 : (a.joinOrder ?? a.slot) - (b.joinOrder ?? b.slot)
  );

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

        <div class="wl-room-actions">
          <button class="wl-copy-button" id="wl-copy-code" type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="8" y="8" width="12" height="12" rx="2"/>
              <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>
            </svg>
            COPY CODE
          </button>

          <button class="wl-invite-button" type="button" data-action="open-invite">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M16 11h6"/></svg>
            INVITE FRIENDS
          </button>
        </div>

      </section>

      <div class="wl-section-heading">
        <h2>SQUAD MEMBERS</h2>
        <span>${players.length} / 3 BROS</span>
      </div>

      <section class="wl-player-grid">
        ${[0, 1, 2].map(index => PlayerCard(cards[index], index + 1, state, userId)).join("")}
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

    </div>
  `;
}
