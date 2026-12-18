import "./Leaderboard.css";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function AccountButton(user) {
  const name = user?.displayName || user?.username || "PLAYER";
  const avatar = user?.avatar
    ? `<img src="${escapeHTML(user.avatar)}" alt="${escapeHTML(name)} avatar">`
    : `<span aria-hidden="true">${escapeHTML(name.slice(0, 1).toUpperCase())}</span>`;

  return `<button class="lb-account" type="button" data-action="open-account" aria-label="Open account"><span class="lb-account-avatar">${avatar}</span><span>${escapeHTML(name)}</span></button>`;
}

export function Leaderboard(user = null) {
  return `
    <main class="lb-page">

      <header class="lb-nav">
        <button class="lb-nav-back" type="button" data-page="menu">← <span>BACK</span></button>
        <div class="lb-brand">PASS ME BRO<span>!</span></div>
        ${AccountButton(user)}
      </header>

      <section class="lb-content">
      <header class="lb-header">
        <span class="lb-eyebrow">PASS ME BRO / RANKED</span>
        <h1>GLOBAL <span>LEADERBOARD</span></h1>
        <p>Play together. Score higher. Climb the ranks.</p>
      </header>

      <section class="lb-tabs" role="tablist">
        <button class="lb-tab active" data-lb-mode="single" role="tab" aria-selected="true">
          SINGLE PLAYER
        </button>

        <button class="lb-tab" data-lb-mode="multiplayer" role="tab" aria-selected="false">
          MULTIPLAYER
        </button>
      </section>

      <section id="lb-personal-rank" class="lb-personal-rank" hidden></section>

      <section class="lb-board">
        <header class="lb-board-header">
          <div>
            <span class="lb-eyebrow">GLOBAL RANKINGS</span>
            <h2 id="lb-board-title">SINGLE PLAYER</h2>
          </div>

          <span class="lb-online-label">● RANKED</span>
        </header>

        <div id="leaderboard-list" class="lb-list">
          <div class="lb-loading">LOADING RANKINGS...</div>
        </div>
      </section>

      </section>

    </main>
  `;
}
