
export function Options() {
  return `
    <main class="game-page">
      <section class="page-panel">
        <h1>Options</h1>
        <form id="options-form" class="options-form"><label>Music <input name="music" type="range" min="0" max="100"></label><label>SFX <input name="sfx" type="range" min="0" max="100"></label><label><input name="mute" type="checkbox"> Mute</label><label><input name="aimGuide" type="checkbox"> Show aim guide</label><label>Graphics <select name="quality"><option value="high">High</option><option value="low">Low</option></select></label><button class="page-back" type="submit">SAVE SETTINGS</button></form>

        <button class="page-back" data-page="menu">
          ← BACK TO MENU
        </button>
      </section>
    </main>
  `;
}
