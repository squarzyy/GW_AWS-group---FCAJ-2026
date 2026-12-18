import "./SinglePlayer.css";

const characterPath = "/assets/pass_me_bro/textures/character/";
const propPath = "/assets/pass_me_bro/textures/prop/";
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function ArrowIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 12H20M13 5L20 12L13 19"/>
    </svg>
  `;
}

function LockIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="5" y="10" width="14" height="11" rx="2"/>
      <path d="M8 10V7A4 4 0 0 1 16 7V10"/>
    </svg>
  `;
}

function RankedIcon() {
  return `
    <svg viewBox="0 0 100 110" fill="none" aria-hidden="true">
      <path d="M50 4L94 25V70L50 105L6 70V25Z" fill="#0c2618" stroke="#22c55e" stroke-width="3"/>
      <path d="M50 14L84 31V65L50 93L16 65V31Z" fill="#22c55e" fill-opacity=".15"/>
      <path d="M24 36L37 49L50 26L63 49L76 36L68 70H32Z" fill="#22c55e"/>
      <path d="M34 78H66" stroke="#86efac" stroke-width="4"/>
    </svg>
  `;
}

function AccountButton(user) {
  const name = user?.displayName || user?.username || "GUEST";
  const avatar = user?.avatar
    ? `<img src="${escapeHTML(user.avatar)}" alt="${escapeHTML(name)} avatar">`
    : `<span aria-hidden="true">${escapeHTML(name.slice(0, 1).toUpperCase())}</span>`;
  const action = user ? 'data-action="open-account"' : 'data-page="auth"';

  return `<button class="sport-account" type="button" ${action} aria-label="Open account"><span class="sport-account-avatar">${avatar}</span><span>${escapeHTML(name)}</span></button>`;
}

export function SinglePlayer(user = null) {
  const isLoggedIn = Boolean(user);

  return `
    <main class="sport-page">

      <div class="sport-background"></div>

      <header class="sport-header">

        <button class="sport-back" type="button" data-page="menu">
          <span class="sport-back-icon">${ArrowIcon()}</span>
          BACK
        </button>

        <div class="sport-brand">
          PASS ME BRO<span>!</span>
        </div>

        ${AccountButton(user)}

      </header>

      <section class="sport-content">

        <div class="sport-heading">
          <div class="sport-heading-main">
            <span class="sport-heading-category">PLAY / SOLO</span>
            <h1>SINGLE <span>PLAYER</span></h1>
          </div>
        </div>

        <div class="sport-mode-grid">

          <!-- OFFLINE -->

          <button type="button" class="sport-card sport-offline" data-page="levels">

            <span class="sport-art">

              <span class="sport-art-number">01</span>
              <span class="sport-art-stripes"></span>
              <span class="sport-art-cut"></span>

              <svg class="sport-court" viewBox="0 0 500 300" fill="none" aria-hidden="true">
                <rect x="20" y="20" width="460" height="260" rx="3" stroke="currentColor" stroke-width="2"/>
                <path d="M250 20V280" stroke="currentColor" stroke-width="2"/>
                <circle cx="250" cy="150" r="60" stroke="currentColor" stroke-width="2"/>
                <path d="M20 80H120V220H20M480 80H380V220H480" stroke="currentColor" stroke-width="2"/>
                <path d="M20 45C240 45 240 255 20 255M480 45C260 45 260 255 480 255" stroke="currentColor" stroke-width="2"/>
              </svg>

     

              <img class="sport-character sport-character-offline" src="${characterPath}character_1_right_throwing.png" alt="" draggable="false">

              <img class="sport-ball" src="${propPath}ball.png" alt="" draggable="false">

              <span class="sport-speed-line sport-speed-one"></span>
              <span class="sport-speed-line sport-speed-two"></span>

            </span>

            <span class="sport-card-content">

              <span class="sport-card-meta">
                <span>OFFLINE MODE</span>
               
              </span>

              <span class="sport-card-title">QUICK GAME</span>

              <span class="sport-card-description">
                Practice your shots, explore the courts and master every level at your own pace.
              </span>

              <span class="sport-card-info">
                <span>FREE PLAY</span>
                <span class="sport-info-dot"></span>
                <span>NO LOGIN</span>
              </span>

              <span class="sport-card-action">
                <span>PLAY OFFLINE</span>
                ${ArrowIcon()}
              </span>

            </span>

          </button>

          <!-- RANKED -->

          <button type="button" class="sport-card sport-ranked" data-page="ranked">

            <span class="sport-art">

              <span class="sport-art-number">02</span>
              <span class="sport-art-stripes"></span>
              <span class="sport-art-cut"></span>

              <svg class="sport-court" viewBox="0 0 500 300" fill="none" aria-hidden="true">
                <rect x="20" y="20" width="460" height="260" rx="3" stroke="currentColor" stroke-width="2"/>
                <path d="M250 20V280" stroke="currentColor" stroke-width="2"/>
                <circle cx="250" cy="150" r="60" stroke="currentColor" stroke-width="2"/>
                <path d="M20 80H120V220H20M480 80H380V220H480" stroke="currentColor" stroke-width="2"/>
                <path d="M20 45C240 45 240 255 20 255M480 45C260 45 260 255 480 255" stroke="currentColor" stroke-width="2"/>
              </svg>

             
              <span class="sport-rank-emblem">
                ${RankedIcon()}
              </span>

              <img class="sport-character sport-character-ranked" src="${characterPath}character_3_right_throwing.png" alt="" draggable="false">

              <span class="sport-speed-line sport-speed-one"></span>
              <span class="sport-speed-line sport-speed-two"></span>

            </span>

            <span class="sport-card-content">

              <span class="sport-card-meta">
                <span>COMPETITIVE MODE</span>
                
              </span>

              <span class="sport-card-title">RANKED</span>

              <span class="sport-card-description">
                Take on the challenge, earn your score and fight for your place on the leaderboard.
              </span>

              <span class="sport-card-info">
                <span>RANKED PLAY</span>
                <span class="sport-info-dot"></span>
                <span>${isLoggedIn ? "ACCOUNT CONNECTED" : "LOGIN REQUIRED"}</span>
              </span>

              <span class="sport-card-action">
                <span>${isLoggedIn ? "ENTER RANKED" : "UNLOCK RANKED"}</span>
                ${isLoggedIn ? ArrowIcon() : LockIcon()}
              </span>

            </span>

          </button>

        </div>

        <div class="sport-bottom">
          <span>THREE BROS. ONE BALL. ONE GOAL.</span>
          <span>THE COURT IS YOURS.</span>
        </div>

      </section>

      <footer class="sport-footer">
        <span>© 2026 PASS ME BRO</span>
        <span>AWS PROJECT</span>
      </footer>

    </main>
  `;
}
