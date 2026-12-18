
export function MainMenu(user = null) {
  return `
    <main class="main-menu">
      <nav class="account-nav" aria-label="Account">
        ${user ? `
          <button class="account-button" data-action="open-account">
            ${user.avatar ? `<img class="account-avatar" src="${user.avatar}" alt="">` : `<span class="account-avatar account-avatar-initial" aria-hidden="true">${(user.displayName || user.username).slice(0, 1).toUpperCase()}</span>`}
            ${user.displayName || user.username}
          </button>
          <button class="account-button account-logout" data-action="logout">Log out</button>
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

      <!-- LEFT: HOME POSTER -->
      <section class="menu-visual">
        <div class="character-floor" aria-hidden="true"></div>
        <img
          class="menu-home-poster"
          src="/assets/pass_me_bro/textures/prop/poster_home_transparent.png"
          alt="Pass Me Bro players poster"
          draggable="false"
        >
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
            data-action="open-options"
          >
            <span>Options</span>
          </button>

        </nav>

        <div class="menu-bottom">
          <span>© 2026 PASS ME BRO</span>
          <span>AWS PROJECT</span>
        </div>

      </section>

    </main>
  `;
}
