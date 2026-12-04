
export function MainMenu(user = null) {
  const characterPath =
    "/assets/pass_me_bro/textures/character/";

  const propPath =
    "/assets/pass_me_bro/textures/prop/";

  return `
    <main class="main-menu">
      <nav class="account-nav" aria-label="Account">
        ${user ? `
          <button class="account-button" data-action="open-account">
            ${user.avatar ? `<img class="account-avatar" src="${user.avatar}" alt="">` : `<span class="account-avatar account-avatar-initial" aria-hidden="true">${(user.displayName || user.username).slice(0, 1).toUpperCase()}</span>`}
            ${user.displayName || user.username}
          </button>
          <button class="account-button" data-action="logout">Log out</button>
        ` : `
          <button class="account-button" data-page="auth">Log in</button>
          <button class="account-button account-primary" data-page="register">Sign up</button>
        `}
      </nav>

      <div class="menu-background"></div>
      <div class="menu-vignette"></div>
      <section id="home-rejoin-notice" class="home-rejoin-notice" hidden></section>

      <!-- DECORATIONS -->
      <div class="menu-stars"></div>
      <div class="moon"></div>

      <!-- LEFT: CHARACTERS -->
      <section class="menu-visual">

        <div class="visual-glow"></div>

        <div class="floating-character player-one">
          <img
            class="character-idle"
            src="${characterPath}character_1_front_idle.png"
            alt="Player One"
            draggable="false"
          >
          <img
            class="character-throw"
            src="${characterPath}character_1_right_throwing.png"
            alt=""
            aria-hidden="true"
            draggable="false"
          >
        </div>

        <div class="floating-character player-two">
          <img
            class="character-idle"
            src="${characterPath}character_2_front_idle.png"
            alt="Player Two"
            draggable="false"
          >
          <img
            class="character-throw"
            src="${characterPath}character_2_right_throwing.png"
            alt=""
            aria-hidden="true"
            draggable="false"
          >
        </div>

        <div class="floating-character player-three">
          <img
            class="character-idle"
            src="${characterPath}character_3_front_idle.png"
            alt="Player Three"
            draggable="false"
          >
          <img
            class="character-throw"
            src="${characterPath}character_3_right_throwing.png"
            alt=""
            aria-hidden="true"
            draggable="false"
          >
        </div>

        <img
          class="menu-basket"
          src="${propPath}basket_v2.png"
          alt="Basket"
          draggable="false"
        >

        <img
          class="menu-ball pass-ball"
          src="${propPath}ball.png"
          alt="Basketball"
          draggable="false"
        >

        <div class="character-floor"></div>

        <div class="visual-caption">
          THREE BROS · ONE BALL · ONE GOAL
        </div>

      </section>

      <!-- RIGHT: LOGO AND BUTTONS -->
      <section class="menu-content">

        <div class="menu-logo">
          <span class="logo-top">PASS</span>
          <span class="logo-bottom">
            ME BRO<span class="logo-exclamation">!</span>
          </span>
        </div>

        <p class="menu-subtitle">
          PASS TOGETHER. WIN TOGETHER.
        </p>

        <nav class="menu-options">

          <button
            class="menu-item selected"
            data-page="single"
          >
            <span>Single Player</span>
          </button>

          <button
            class="menu-item"
            data-page="multiplayer"
          >
            <span>Multiplayer</span>
          </button>

          <button
            class="menu-item"
            data-page="leaderboard"
          >
            <span>Leaderboard</span>
          </button>

          <button
            class="menu-item"
            data-page="options"
          >
            <span>Options</span>
          </button>

        </nav>

        <div class="menu-bottom">
          <span>© 2026 PASS ME BRO</span>
          <span>VERSION 0.1.0</span>
        </div>

      </section>

    </main>
  `;
}
