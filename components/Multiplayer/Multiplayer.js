import "../SinglePlayer/SinglePlayer.css";
import "./Multiplayer.css";

const characterPath = "/assets/pass_me_bro/textures/character/";
const propPath = "/assets/pass_me_bro/textures/prop/";
const escapeHTML = value => String(value ?? "").replace(/[&<>\"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function ArrowIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 12H20M13 5L20 12L13 19"/>
    </svg>
  `;
}

function CourtArt() {
  return `
    <svg class="sport-court" viewBox="0 0 500 300" fill="none" aria-hidden="true">
      <rect x="20" y="20" width="460" height="260" rx="3" stroke="currentColor" stroke-width="2"/>
      <path d="M250 20V280" stroke="currentColor" stroke-width="2"/>
      <circle cx="250" cy="150" r="60" stroke="currentColor" stroke-width="2"/>
      <path d="M20 80H120V220H20M480 80H380V220H480" stroke="currentColor" stroke-width="2"/>
      <path d="M20 45C240 45 240 255 20 255M480 45C260 45 260 255 480 255" stroke="currentColor" stroke-width="2"/>
    </svg>
  `;
}

export function Multiplayer(user = null) {
  const username = escapeHTML(user?.username || "PLAYER");
  const avatar = user?.avatar
    ? `<img src="${escapeHTML(user.avatar)}" alt="${username} avatar">`
    : `<span aria-hidden="true">${escapeHTML((user?.username || "P").slice(0, 1).toUpperCase())}</span>`;

  return `
    <main class="sport-page multiplayer-page">

      <div class="sport-background"></div>

      <header class="sport-header">

        <button class="sport-back" type="button" data-page="menu">
          <span class="sport-back-icon">${ArrowIcon()}</span>
          BACK
        </button>

        <div class="sport-brand">
          PASS ME BRO<span>!</span>
        </div>

        <button class="sport-account mp-account" type="button" data-action="open-account" aria-label="Open ${username}'s profile">
          <span class="mp-account-avatar">${avatar}</span>
          <span>${username}</span>
        </button>

      </header>

      <section class="sport-content">

        <div class="sport-heading">
          <div class="sport-heading-main">
            <span class="sport-heading-category">PLAY / CO-OP</span>
            <h1>MULTI<span>PLAYER</span></h1>
          </div>
        </div>

        <div class="sport-mode-grid mp-mode-grid">

          <section id="mp-rejoin-notice" class="mp-rejoin-notice" hidden></section>

          <!-- CREATE ROOM -->

          <article class="sport-card sport-offline mp-card mp-create-card">

            <div class="sport-art">

              <span class="sport-art-number">01</span>
              <span class="sport-art-stripes"></span>
              <span class="sport-art-cut"></span>

              ${CourtArt()}

              <span class="sport-art-label">BUILD YOUR SQUAD</span>

              <div class="mp-team mp-create-team">

                <img class="mp-player mp-captain" src="${characterPath}character_1_front_idle.png" alt="" draggable="false">

                <img class="mp-captain-ball" src="${propPath}ball.png" alt="" draggable="false">

                <span class="mp-captain-tag">HOST</span>

              </div>

              <span class="sport-speed-line sport-speed-one"></span>
              <span class="sport-speed-line sport-speed-two"></span>

            </div>

            <div class="sport-card-content">

              <div class="sport-card-meta">
                <span>HOST A GAME</span>
                <span>01</span>
              </div>

              <h2 class="sport-card-title">CREATE</h2>

              <p class="sport-card-description">
                Create your own room, invite your friends and take on the court together.
              </p>

              <div class="sport-card-info">
                <span>3 PLAYERS</span>
                <span class="sport-info-dot"></span>
                <span>ONLINE CO-OP</span>
              </div>

              <div class="mp-card-extra">
                <span class="mp-extra-label">YOUR ROOM. YOUR TEAM.</span>
              </div>

              <button class="sport-card-action mp-action" type="button" data-action="create-room">
                <span>CREATE ROOM</span>
                ${ArrowIcon()}
              </button>

            </div>

          </article>

          <!-- JOIN ROOM -->

          <article class="sport-card sport-ranked mp-card mp-join-card">

            <div class="sport-art">

              <span class="sport-art-number">02</span>
              <span class="sport-art-stripes"></span>
              <span class="sport-art-cut"></span>

              ${CourtArt()}

              <span class="sport-art-label">TEAM UP</span>

              <div class="mp-team mp-join-team">

                <img class="mp-player mp-squad-left" src="${characterPath}character_1_right_idle.png" alt="" draggable="false">

                <img class="mp-player mp-squad-right" src="${characterPath}character_3_left_idle.png" alt="" draggable="false">

                <img class="mp-player mp-squad-center" src="${characterPath}character_2_front_throwing.png" alt="" draggable="false">

                <img class="mp-squad-ball" src="${propPath}ball.png" alt="" draggable="false">

                <span class="mp-squad-tag">SQUAD UP</span>

              </div>

              <span class="sport-speed-line sport-speed-one"></span>
              <span class="sport-speed-line sport-speed-two"></span>

            </div>

            <div class="sport-card-content">

              <div class="sport-card-meta">
                <span>JOIN YOUR BROS</span>
                <span>02</span>
              </div>

              <h2 class="sport-card-title">JOIN</h2>

              <p class="sport-card-description">
                Got a room code? Join your squad and show everyone what teamwork looks like.
              </p>

              <div class="sport-card-info">
                <span>ROOM CODE</span>
                <span class="sport-info-dot"></span>
                <span>REAL-TIME PLAY</span>
              </div>

              <form id="join-room-form" class="mp-join-form">

                <div class="mp-card-extra">
                  <input class="mp-room-input" name="roomCode" placeholder="ENTER ROOM CODE" aria-label="Room code" required autocomplete="off" spellcheck="false" maxlength="16">
                </div>

                <button class="sport-card-action mp-action" type="submit">
                  <span>JOIN ROOM</span>
                  ${ArrowIcon()}
                </button>

              </form>

            </div>

          </article>

        </div>

        <!-- MULTIPLAYER STATUS -->

        <div class="mp-status">
          <span class="mp-online-dot"></span>
          <p id="lobby-message" aria-live="polite">Create a room or join your friends using a room code.</p>
        </div>

        <!-- ROOM STATE -->

        <section id="room-state" class="mp-room-state" hidden></section>

        <div class="sport-bottom">
          <span>THREE BROS. ONE BALL. ONE GOAL.</span>
          <span>BETTER TOGETHER.</span>
        </div>

      </section>

      <footer class="sport-footer">
        <span>© 2026 PASS ME BRO</span>
        <span>V.0.1.0</span>
      </footer>

    </main>
  `;
}
