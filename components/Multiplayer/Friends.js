import "./Friends.css";

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function Avatar(player) {
  const name = player.displayName || player.username || "P";

  return player.avatar
    ? `<img src="${escapeHTML(player.avatar)}" alt="${escapeHTML(name)} avatar">`
    : `<span aria-hidden="true">${escapeHTML(name.slice(0, 1).toUpperCase())}</span>`;
}

function PlayerRow(player, mode = "friend", invitedUserIds = new Set(), declinedInviteUserIds = new Set()) {
  const name = escapeHTML(player.displayName || player.username);
  const relationship = player.relationship ?? mode;
  let action = "";

  if (relationship === "friend" && declinedInviteUserIds.has(player.id)) {
    action = `<span class="social-pending social-declined">DECLINED</span>`;
  } else if (relationship === "friend" && invitedUserIds.has(player.id)) {
    action = `<span class="social-pending social-room-pending">INVITE SENT</span>`;
  } else if (relationship === "friend") {
    action = `<button type="button" data-action="invite-user" data-user-id="${escapeHTML(player.id)}">INVITE</button>`;
  } else if (relationship === "incoming") {
    action = `<button type="button" class="social-subtle" data-action="accept-friend" data-user-id="${escapeHTML(player.id)}">ACCEPT</button>`;
  } else if (relationship === "outgoing") {
    action = `<span class="social-pending">REQUEST SENT</span>`;
  } else if (relationship === "declined") {
    action = `<span class="social-pending social-declined">DECLINED</span>`;
  } else {
    action = `<button type="button" class="social-add" data-action="add-friend" data-user-id="${escapeHTML(player.id)}">ADD FRIEND</button>`;
  }

  return `
    <article class="social-player-row">
      <span class="social-avatar">${Avatar(player)}</span>
      <span class="social-player-copy"><strong>@${name}</strong><small><i class="social-presence ${player.online ? "is-online" : "is-offline"}"></i>${player.online ? "ONLINE" : "OFFLINE"}</small></span>
      ${action}
    </article>
  `;
}

export function InviteFriendsModal({ friends = [], results = [], query = "", showFriends = false, invitedUserIds = new Set(), declinedInviteUserIds = new Set() } = {}) {
  const hasResults = query.trim().length > 0;

  return `
    <section class="social-backdrop" data-social-modal="invite" role="dialog" aria-modal="true" aria-labelledby="social-invite-title">
      <div class="social-modal">
        <button class="social-close" type="button" data-action="close-invite" aria-label="Close invite friends">×</button>
        <span class="social-kicker">MULTIPLAYER / SQUAD LINK</span>
        <h2 id="social-invite-title">INVITE <em>FRIENDS</em></h2>
        <p>Search for a player, add them as a friend, or send your crew a room invite.</p>

        <div class="social-controls ${friends.length ? "has-friends" : ""}">
          <form id="friend-search-form" class="social-search-form">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
            <input name="username" value="${escapeHTML(query)}" placeholder="SEARCH USERNAME" autocomplete="off" maxlength="20" autofocus>
          </form>
          ${friends.length ? `<button type="button" class="social-friends-tab ${showFriends ? "is-active" : ""}" data-action="toggle-friends"><span>✦</span> FRIENDS <strong>${friends.length}</strong></button>` : ""}
        </div>

        ${showFriends ? `
          <div class="social-list-wrap">
            <div class="social-list-heading"><span>FRIENDS</span><strong>${friends.length}</strong></div>
            <div class="social-player-list">
              ${friends.map(player => PlayerRow(player, "friend", invitedUserIds, declinedInviteUserIds)).join("")}
            </div>
          </div>
        ` : ""}

        ${hasResults ? `
          <div class="social-list-wrap social-search-results">
            <div class="social-list-heading"><span>SEARCH RESULTS</span><strong>${results.length}</strong></div>
            <div class="social-player-list">
              ${results.map(player => PlayerRow(player, "friend", invitedUserIds, declinedInviteUserIds)).join("") || '<div class="social-empty">No player found with that username.</div>'}
            </div>
          </div>
        ` : ""}
      </div>
    </section>
  `;
}

export function FriendRequestModal({ from }) {
  const name = escapeHTML(from.displayName || from.username);

  return `
    <section class="social-backdrop social-alert-backdrop" data-social-modal="friend-request" role="dialog" aria-modal="true">
      <div class="social-modal social-alert social-room-alert social-friend-alert">
        <span class="social-kicker">NEW SQUAD CONNECTION</span>
        <span class="social-alert-icon">✦</span>
        <h2><span class="social-inviter-name">@${name}</span><span class="social-invite-copy">WANTS TO BE <em>FRIENDS</em></span></h2>
        <div class="social-actions"><button type="button" class="social-reject" data-action="respond-friend" data-user-id="${escapeHTML(from.id)}" data-accept="false">NOT NOW</button><button type="button" data-action="respond-friend" data-user-id="${escapeHTML(from.id)}" data-accept="true">ADD FRIEND</button></div>
      </div>
    </section>
  `;
}

export function RoomInviteModal({ code, roomName, inviter }) {
  const name = escapeHTML(inviter.displayName || inviter.username);

  return `
    <section class="social-backdrop social-alert-backdrop" data-social-modal="room-invite" role="dialog" aria-modal="true">
      <div class="social-modal social-alert social-room-alert">
        <span class="social-kicker">ROOM INVITATION</span>
        <span class="social-alert-icon social-game-ball"><img src="/assets/pass_me_bro/textures/prop/ball.png" alt="" draggable="false"></span>
        <h2><span class="social-inviter-name">@${name}</span><span class="social-invite-copy">INVITED YOU TO <em>PLAY</em></span></h2>
        <div class="social-actions"><button type="button" class="social-reject" data-action="respond-room-invite" data-code="${escapeHTML(code)}" data-accept="false">DECLINE</button><button type="button" data-action="respond-room-invite" data-code="${escapeHTML(code)}" data-accept="true">JOIN ROOM →</button></div>
      </div>
    </section>
  `;
}
