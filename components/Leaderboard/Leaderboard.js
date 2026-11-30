import "./Leaderboard.css";

export function Leaderboard() {
  return `
    <main class="lb-page">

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

      <button class="lb-back" data-page="menu">
        ← BACK TO MENU
      </button>

    </main>
  `;
}