import "./Auth.css";

const today = () => new Date().toISOString().slice(0, 10);
const escapeHTML = (value = "") => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

function CrownIcon() { return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 7 4.4 4.1L12 3l4.6 8.1L21 7l-1.9 11H4.9L3 7Zm2.2 13h13.6v2H5.2v-2Z"/></svg>`; }
function BackIcon() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>`; }
function RankIcon(hasRank) { return `<svg viewBox="0 0 100 112" aria-hidden="true"><path d="M50 4 92 26l-8 54-34 28L16 80 8 26 50 4Z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="4"/><path d="m50 22 27 15-5 35-22 18-22-18-5-35 27-15Z" fill="currentColor" fill-opacity=".18"/>${hasRank ? '<path d="m50 30 9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3 9-19Z" fill="currentColor"/>' : ""}</svg>`; }

export function ProfileRankCard(label, rank = null) {
  const tier = rank?.tier;
  const color = tier?.color || "#64748b";
  const title = tier?.name?.toUpperCase() || "UNRANKED";
  const detail = rank ? `GLOBAL #${rank.rank} · ${Number(rank.rankPoints ?? 0).toLocaleString()} RP` : "PLAY TO EARN A RANK";

  return `<article class="profile-rank-card${rank ? "" : " is-empty"}" style="--profile-rank-color:${escapeHTML(color)}"><span class="profile-rank-mode">${label}</span><div class="profile-rank-badge">${RankIcon(Boolean(rank))}</div><div><strong>${title}</strong><small>${detail}</small></div></article>`;
}

function AuthShell({ eyebrow, title, content }) {
  return `<main class="account-page"><div class="account-page-glow"></div><div class="account-page-stars"></div><button type="button" class="account-home-link" data-page="menu">${BackIcon()} MAIN MENU</button><section class="account-card"><header class="account-card-header"><span class="account-crown">${CrownIcon()}</span><span class="account-eyebrow">${eyebrow}</span><h1>${title}</h1></header>${content}</section></main>`;
}

function UsernameField(value = "") {
  return `<label class="account-field"><span>USERNAME</span><input name="username" value="${escapeHTML(value)}" autocomplete="username" minlength="3" maxlength="20" pattern="[A-Za-z0-9]{3,20}" title="3–20 English letters or numbers only. No spaces, accents or special characters." required><small>3–20 English letters or numbers · no spaces, accents or symbols</small></label>`;
}

function DisplayNameField(value = "") {
  return `<label class="account-field"><span>DISPLAY NAME</span><input name="displayName" value="${escapeHTML(value)}" maxlength="10" pattern="[A-Za-z]{1,10}" title="Up to 10 English letters only. No numbers, spaces, accents or special characters." required><small>Up to 10 English letters · no numbers, spaces, accents or symbols</small></label>`;
}

function ProfileContent(user) {
  const publicName = user.displayName || user.username;
  const avatar = user.avatar ? `<img class="account-avatar-large" src="${escapeHTML(user.avatar)}" alt="${escapeHTML(publicName)} avatar">` : `<div class="account-avatar-large account-avatar-fallback">${escapeHTML(publicName.slice(0, 1).toUpperCase() || "B")}</div>`;

  return `<div class="profile-hero"><button class="profile-avatar-button" type="button" data-action="change-avatar" aria-label="Change avatar"><span class="profile-avatar-frame">${avatar}</span><span>CHANGE AVATAR</span></button><input id="profile-avatar-input" type="file" accept="image/png,image/jpeg,image/webp" hidden><span class="profile-online-dot">ONLINE</span><strong>${escapeHTML(publicName)}</strong><span class="profile-member">PMB PLAYER</span></div><div class="profile-tabs" role="tablist" aria-label="Profile sections"><button type="button" role="tab" aria-selected="true" data-action="switch-profile-tab" data-profile-tab="info">INFO</button><button type="button" role="tab" aria-selected="false" data-action="switch-profile-tab" data-profile-tab="stats">STATS</button></div><section class="profile-tab-panel" data-profile-panel="info"><dl class="profile-details"><div><dt>DISPLAY NAME</dt><dd>${escapeHTML(user.displayName || "—")}</dd></div><div><dt>USERNAME</dt><dd>${escapeHTML(user.username)}</dd></div><div><dt>DATE OF BIRTH</dt><dd>${escapeHTML(user.birthDate || "—")}</dd></div></dl></section><section class="profile-tab-panel profile-stats" data-profile-panel="stats" aria-label="Player statistics" hidden><div><span>LEVELS CLEARED</span><strong data-profile-stat="levelsCompleted">0</strong></div><div><span>MATCHES WON</span><strong data-profile-stat="matchesWon">0</strong></div><div><span>BEST SCORE</span><strong data-profile-stat="bestScore">0</strong></div><div><span>TOTAL SCORE</span><strong data-profile-stat="totalScore">0</strong></div></section><div class="account-actions account-profile-actions"><button class="account-button-primary" type="button" data-action="edit-profile">EDIT PROFILE</button><button class="account-button-danger" type="button" data-action="logout">LOG OUT</button></div>`;
}

function HomeProfileCard(user) {
  const publicName = user.displayName || user.username;
  const avatar = user.avatar
    ? `<img class="home-profile-avatar" src="${escapeHTML(user.avatar)}" alt="${escapeHTML(publicName)} avatar">`
    : `<div class="home-profile-avatar account-avatar-fallback">${escapeHTML(publicName.slice(0, 1).toUpperCase() || "B")}</div>`;

  return `
    <section class="home-profile-card">
      <div class="home-profile-identity">
        <span class="home-profile-avatar-wrap">${avatar}</span>
        <div><span class="profile-online-dot">ONLINE</span><strong>${escapeHTML(publicName)}</strong><small>@${escapeHTML(user.username)}</small></div>
      </div>
      <div class="home-profile-ranks"><div data-profile-rank="single">${ProfileRankCard("SINGLE PLAYER")}</div><div data-profile-rank="multiplayer">${ProfileRankCard("MULTIPLAYER")}</div></div>
      <div class="home-profile-actions"><button class="account-button-primary" type="button" data-action="edit-profile">EDIT PROFILE</button><button class="account-button-danger" type="button" data-action="logout">LOG OUT</button></div>
    </section>
  `;
}

function EditProfileContent(user) {
  return `<p id="profile-message" class="account-message" role="status">Add a display name to show it above your character in a match.</p><form id="profile-form" class="account-form" enctype="multipart/form-data">${DisplayNameField(user.displayName)}${UsernameField(user.username)}<label class="account-field"><span>DATE OF BIRTH</span><input name="birthDate" type="date" value="${escapeHTML(user.birthDate)}" min="1900-01-01" max="${today()}" required></label><label class="account-field account-file-field"><span>NEW AVATAR <em>OPTIONAL · MAX 5 MB</em></span><input name="avatar" type="file" accept="image/png,image/jpeg,image/webp"></label>${user.avatar ? '<label class="account-checkbox"><input name="removeAvatar" type="checkbox"> <span>REMOVE CURRENT AVATAR</span></label>' : ""}<div class="account-actions account-actions-split"><button class="account-button-primary" type="submit">SAVE CHANGES</button><button class="account-button-secondary" type="button" data-action="cancel-profile">CANCEL</button></div></form>`;
}

export function AccountModal(user, mode = "profile") {
  const editing = mode === "edit";
  const eyebrow = editing ? "PLAYER SETTINGS" : "PLAYER CARD";
  const title = editing ? "EDIT PROFILE" : "YOUR PROFILE";
  const content = editing ? EditProfileContent(user) : HomeProfileCard(user);

  return `<div class="account-modal-backdrop" role="presentation"><section class="account-card account-modal" role="dialog" aria-modal="true" aria-label="${title}"><header class="account-card-header"><span class="account-crown">${CrownIcon()}</span><span class="account-eyebrow">${eyebrow}</span><h1>${title}</h1></header>${content}</section></div>`;
}

export function AuthPage(user) {
  if (user) {
    return AuthShell({ eyebrow: "PLAYER CARD", title: "YOUR PROFILE", content: ProfileContent(user) });
  }

  return AuthShell({ eyebrow: "WELCOME BACK", title: "LOG IN", content: `<p id="auth-message" class="account-message" role="status">Enter your player details to continue.</p><form id="auth-form" class="account-form"><label class="account-field"><span>USERNAME</span><input name="identity" autocomplete="username" required></label><label class="account-field"><span>PASSWORD</span><input name="password" type="password" autocomplete="current-password" minlength="6" required></label><button class="account-button-primary" type="submit">LOG IN</button></form><button class="account-text-link" type="button" data-page="register">NEW HERE? <strong>CREATE ACCOUNT</strong> →</button>` });
}

export function EditProfilePage(user) {
  return AuthShell({ eyebrow: "PLAYER SETTINGS", title: "EDIT PROFILE", content: EditProfileContent(user) });
}

export function RegisterPage() {
  return AuthShell({ eyebrow: "PASS ME BRO", title: "SIGN UP", content: `<p id="auth-message" class="account-message" role="status">Enter your player details to continue.</p><form id="register-form" class="account-form" enctype="multipart/form-data">${DisplayNameField()}${UsernameField()}<label class="account-field"><span>DATE OF BIRTH</span><input name="birthDate" type="date" min="1900-01-01" max="${today()}" required></label><label class="account-field"><span>PASSWORD</span><input name="password" type="password" autocomplete="new-password" minlength="6" maxlength="72" title="Use at least 6 characters." required><small>At least 6 characters</small></label><label class="account-field"><span>CONFIRM PASSWORD</span><input name="confirmPassword" type="password" autocomplete="new-password" minlength="6" maxlength="72" required></label><label class="account-field account-file-field"><span>AVATAR <em>OPTIONAL · MAX 5 MB</em></span><input name="avatar" type="file" accept="image/png,image/jpeg,image/webp"></label><button class="account-button-primary" type="submit">CREATE ACCOUNT</button></form><button class="account-text-link" type="button" data-page="auth">ALREADY A PLAYER? <strong>LOG IN</strong> →</button>` });
}
