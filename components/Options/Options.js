import "./Options.css";

function BackIcon() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`; }
function SpeakerIcon() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/></svg>`; }
function AimIcon() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`; }

function RangeControl(name, title, description, value) {
  return `<label class="op-range-row"><span class="op-control-copy"><strong>${title}</strong><small>${description}</small></span><span class="op-range-control"><input name="${name}" type="range" min="0" max="100" value="${value}" aria-label="${title}"><output data-option-value="${name}">${value}%</output></span></label>`;
}

function ToggleControl(name, title, description, icon, checked = false) {
  return `<label class="op-toggle-row"><span class="op-toggle-icon">${icon}</span><span class="op-control-copy"><strong>${title}</strong><small>${description}</small></span><span class="op-switch"><input name="${name}" type="checkbox" ${checked ? "checked" : ""}><i></i></span></label>`;
}

function SettingsForm() {
  return `
    <form id="options-form" class="options-form">
      <section class="op-panel op-audio-panel"><div class="op-panel-heading"><span class="op-panel-number">01</span><div><strong>AUDIO MIX</strong><small>SET THE ENERGY</small></div></div>${RangeControl("music", "MUSIC", "Background tracks", 70)}${RangeControl("sfx", "SOUND EFFECTS", "Passes, swishes and impacts", 80)}${ToggleControl("mute", "MUTE ALL AUDIO", "Silence music and effects", SpeakerIcon())}</section>
      <section class="op-panel op-gameplay-panel"><div class="op-panel-heading"><span class="op-panel-number">02</span><div><strong>GAMEPLAY</strong><small>ON-COURT ASSISTS</small></div></div>${ToggleControl("aimGuide", "AIM GUIDE", "Show the projected throw path", AimIcon(), true)}<label class="op-quality-row"><span class="op-control-copy"><strong>GRAPHICS QUALITY</strong><small>Choose your visual preset</small></span><span class="op-select-wrap"><select name="quality" aria-label="Graphics quality"><option value="high">HIGH / FULL EFFECTS</option><option value="low">LOW / PERFORMANCE</option></select></span></label></section>
      <footer class="options-actions"><button class="op-save" type="submit"><span>SAVE SETTINGS</span> ✓</button><button class="op-cancel" type="button" data-action="close-options">CANCEL</button></footer>
    </form>
  `;
}

export function Options() {
  return `
    <main class="options-page">
      <div class="options-backdrop"></div>
      <header class="options-header"><button class="options-back" type="button" data-page="menu">${BackIcon()} BACK TO MENU</button><div class="options-brand">PASS ME <span>BRO</span></div><span class="options-version">SYSTEM SETTINGS</span></header>
      <section class="options-shell">
        <div class="options-title"><span>PLAYER CONFIGURATION</span><h1>GAME <b class="options-title-accent">OPTIONS</b></h1><p>Tune your court setup before stepping into the next match.</p></div>
        ${SettingsForm()}
      </section>
    </main>
  `;
}

export function OptionsModal() {
  return `
    <section class="options-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="options-modal-title">
      <div class="options-modal">
        <button type="button" class="options-modal-close" data-action="close-options" aria-label="Close options">×</button>
        <div class="options-title"><span>PLAYER CONFIGURATION</span><h1 id="options-modal-title">GAME <b class="options-title-accent">OPTIONS</b></h1><p>Tune your court setup before stepping into the next match.</p></div>
        ${SettingsForm()}
      </div>
    </section>
  `;
}
