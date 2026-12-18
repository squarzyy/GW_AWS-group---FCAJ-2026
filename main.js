import { io } from "socket.io-client";
import { MainMenu } from "./components/MainMenu/MainMenu.js";
import { SinglePlayer } from "./components/SinglePlayer/SinglePlayer.js";
import { LevelSelect } from "./components/SinglePlayer/LevelSelect.js";
import { SingleGameplay } from "./components/SinglePlayer/SingleGameplay.js";
import { Multiplayer } from "./components/Multiplayer/Multiplayer.js";
import { WaitingLobby } from "./components/Multiplayer/WaitingLobby.js";
import { InviteFriendsModal, FriendRequestModal, RoomInviteModal } from "./components/Multiplayer/Friends.js";
import { Leaderboard } from "./components/Leaderboard/Leaderboard.js";
import { mountLeaderboard, destroyLeaderboard } from "./components/Leaderboard/LeaderboardController.js";
import { Options, OptionsModal } from "./components/Options/Options.js";
import { AccountModal, AuthPage, EditProfilePage, ProfileRankCard, RegisterPage } from "./components/Auth/Auth.js";
import { auth } from "./services/api.js";
import { destroySingleGame, mountSingleGame, restartSingleGame } from "./game/single-game.js";
import { AuthModal } from "./components/AuthModal/AuthModal.js";
import { GameplayController } from "./game/multiplayer/gameplay-controller.js";
import { getActiveMatch, renderRejoinMatch, clearRejoinMatch, setRejoinPending, setForfeitPending } from "./components/Multiplayer/RejoinMatch.js";

const app = document.getElementById("app");
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const SOCKET_URL = "http://localhost:3000";

let returnTo = "menu";
let currentPage = "menu";
let currentMode = "offline";
let currentLevel = 1;

let socket;
let roomCode;
let currentRoomState = null;
let gameplayController = null;
const MULTIPLAYER_BRO_IDS = [1, 2, 3, 4, 5, 6];
let friends = [];
let friendSearchResults = [];
let friendSearchQuery = "";
let showFriends = false;
let friendSearchTimer = null;
let pendingRoomEntry = null;
const roomInviteSentUserIds = new Set();
const roomInviteDeclinedUserIds = new Set();
const roomInviteDeclineTimers = new Map();

let pendingRoomAction = false;
let pendingLeave = false;
let pendingNavigation = null;

function openAccountModal(mode = "profile") {
  if (!auth.user) return;

  document.querySelector(".account-modal-backdrop")?.remove();
  app.insertAdjacentHTML("beforeend", AccountModal(auth.user, mode));

  if (mode === "profile") {
    auth.request("/profile/stats").then(({ stats }) => {
      document.querySelectorAll("[data-profile-stat]").forEach(node => {
        node.textContent = Number(stats?.[node.dataset.profileStat] ?? 0).toLocaleString();
      });
      document.querySelectorAll("[data-profile-rank]").forEach(node => {
        const mode = node.dataset.profileRank;
        node.innerHTML = ProfileRankCard(mode === "single" ? "SINGLE PLAYER" : "MULTIPLAYER", stats?.ranks?.[mode]);
      });
    }).catch(() => {
      // A new account has no recorded results yet, so the zero values remain.
    });
  }
}

function closeAccountModal() {
  document.querySelector(".account-modal-backdrop")?.remove();
}

function openOptionsModal() {
  document.querySelector(".options-modal-backdrop")?.remove();
  app.insertAdjacentHTML("beforeend", OptionsModal());
  loadOptions();
}

function closeOptionsModal() {
  document.querySelector(".options-modal-backdrop")?.remove();
}

function closeSocialModal(type) {
  const selector = type ? `[data-social-modal="${type}"]` : ".social-backdrop";
  document.querySelector(selector)?.remove();
}

function showRoomError(message = "Something went wrong. Please try again.") {
  document.querySelector(".mp-error-backdrop")?.remove();
  app.insertAdjacentHTML("beforeend", `
    <section class="mp-error-backdrop" role="dialog" aria-modal="true" aria-labelledby="mp-error-title">
      <div class="mp-error-popup">
        <span>ROOM NOTICE</span>
        <h2 id="mp-error-title">CHECK YOUR ROOM</h2>
        <p>${escapeHTML(message)}</p>
        <button type="button" data-action="close-room-error">GOT IT</button>
      </div>
    </section>
  `);
}

function renderInviteFriendsModal() {
  closeSocialModal("invite");

  if (!currentRoomState || currentRoomState.status !== "lobby") return;

  app.insertAdjacentHTML("beforeend", InviteFriendsModal({
    friends,
    results: friendSearchResults,
    query: friendSearchQuery,
    showFriends,
    invitedUserIds: roomInviteSentUserIds,
    declinedInviteUserIds: roomInviteDeclinedUserIds
  }));

  if (friendSearchQuery) {
    requestAnimationFrame(() => document.querySelector('#friend-search-form input')?.focus());
  }
}

async function loadFriends() {
  if (!auth.user) return [];

  const response = await auth.request("/social/friends");
  friends = response.friends ?? [];

  return friends;
}

async function openInviteFriends() {
  if (!socket?.connected || currentRoomState?.status !== "lobby") {
    setLobbyMessage("Create or join a waiting room before inviting friends.");
    return;
  }

  friendSearchQuery = "";
  friendSearchResults = [];
  showFriends = false;

  try {
    await loadFriends();
    renderInviteFriendsModal();
  } catch (error) {
    setLobbyMessage(error.message.replaceAll("_", " "));
  }
}

async function searchFriends(username) {
  friendSearchQuery = username.trim();
  friendSearchResults = [];
  showFriends = false;
  const query = friendSearchQuery;

  if (query) {
    const response = await auth.request(`/social/search?username=${encodeURIComponent(query)}`);
    if (query !== friendSearchQuery) return;
    friendSearchResults = response.users ?? [];
  }

  renderInviteFriendsModal();
}

const routes = { "/": "menu", "/login": "auth", "/sign-up": "register", "/profile": "profile", "/profile/edit": "editProfile", "/single-player": "single", "/single-player/offline": "levels", "/single-player/ranked": "ranked", "/levels": "levels", "/multiplayer": "multiplayer", "/leaderboard": "leaderboard", "/options": "options" };

const paths = { menu: "/", auth: "/login", register: "/sign-up", profile: "/profile", editProfile: "/profile/edit", single: "/single-player", levels: "/single-player/offline", ranked: "/single-player/ranked", multiplayer: "/multiplayer", leaderboard: "/leaderboard", options: "/options" };

const protectedPages = new Set(["profile", "editProfile", "multiplayer", "leaderboard", "ranked", "rankedGameplay"]);

const renderers = { menu: () => MainMenu(auth.user), auth: () => AuthPage(null), profile: () => AuthPage(auth.user), editProfile: () => EditProfilePage(auth.user), register: RegisterPage, single: () => SinglePlayer(auth.user), levels: () => LevelSelect("offline", auth.user), ranked: () => LevelSelect("ranked", auth.user), offlineGameplay: () => SingleGameplay(currentLevel, "offline"), rankedGameplay: () => SingleGameplay(currentLevel, "ranked"), multiplayer: () => Multiplayer(auth.user), leaderboard: () => Leaderboard(auth.user), options: Options };

function bindMenuHoverPreview() {
  const menu = document.querySelector(".menu-options");
  const items = [...document.querySelectorAll(".menu-options .menu-item")];
  if (!menu || !items.length) return;

  const setActiveItem = item => {
    items.forEach(button => button.classList.toggle("is-menu-active", button === item));
  };

  menu.addEventListener("pointermove", event => {
    const hoveredItem = event.target.closest(".menu-item");
    if (hoveredItem) return setActiveItem(hoveredItem);

    const nearestItem = items.reduce((nearest, item) => {
      const bounds = item.getBoundingClientRect();
      const distance = Math.abs(event.clientY - (bounds.top + bounds.height / 2));
      return !nearest || distance < nearest.distance ? { item, distance } : nearest;
    }, null);

    setActiveItem(nearestItem?.item ?? null);
  });

  menu.addEventListener("pointerleave", () => setActiveItem(null));
}

async function avatarFromFile(file) {
  if (!file?.size) return null;

  if (file.size > AVATAR_MAX_BYTES || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PNG, JPEG or WebP image up to 5 MB.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Cannot read avatar."));
    reader.readAsDataURL(file);
  });
}

function guard(target) {
  if (auth.user || !protectedPages.has(target)) return true;

  returnTo = target;

  document.querySelector(".pmb-auth-backdrop")?.remove();

  const modal = AuthModal(target, clearReturnPage);

  app.append(modal);
  modal.querySelector(".pmb-auth-primary")?.focus();

  return false;
}

function render(target) {
  destroySingleGame();
  destroyLeaderboard();

  currentPage = target;

  if (target === "levels" || target === "offlineGameplay") currentMode = "offline";
  if (target === "ranked" || target === "rankedGameplay") currentMode = "ranked";

  if (target === "multiplayer" && currentRoomState?.status !== "lobby" && currentRoomState?.match) {
    gameplayController?.render(currentRoomState);

    return;
  }

  app.innerHTML = renderers[target]();

  if (target === "menu") bindMenuHoverPreview();

  if (target === "offlineGameplay" || target === "rankedGameplay") {
    mountSingleGame("phaser-game", currentLevel);
  }

  if (target === "leaderboard") {
    mountLeaderboard();
  }

  if (target === "options") {
    loadOptions();
  }

  if (target === "multiplayer") {
    if (currentRoomState) {
      renderRoom(currentRoomState);
    } else {
      const connection = connectSocket();

      if (connection.connected) {
        connection.emit("match:check-active");
      }
    }
  }

  if (target === "menu" && auth.user) {
    const connection = connectSocket();

    if (connection.connected) connection.emit("match:check-active");
  }

  window.scrollTo(0, 0);
}

function pageFromLocation() {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  const gameplayMatch = pathname.match(/^\/single-player\/(offline|ranked)\/level\/(10|[1-9])$/);

  if (gameplayMatch) {
    currentMode = gameplayMatch[1];
    currentLevel = Number(gameplayMatch[2]);

    return currentMode === "ranked" ? "rankedGameplay" : "offlineGameplay";
  }

  return routes[pathname];
}

function getPagePath(target) {
  if (target === "offlineGameplay") return `/single-player/offline/level/${currentLevel}`;
  if (target === "rankedGameplay") return `/single-player/ranked/level/${currentLevel}`;

  return paths[target];
}

function navigate(target, { replace = false, fromLocation = false } = {}) {
  if (!renderers[target]) return navigate("menu", { replace: true });

  if (target === "auth" && auth.user) {
    return navigate("profile", { replace: true });
  }

  if (!auth.user && protectedPages.has(target)) {
    returnTo = target;

    if (fromLocation) {
      sessionStorage.setItem("pmb-return-page", target);
      sessionStorage.setItem("pmb-return-level", String(currentLevel));

      window.history.replaceState({ page: "auth" }, "", paths.auth);

      return render("auth");
    }

    if (!guard(target)) return;
  }


  if (currentPage === "multiplayer" && target !== "multiplayer") {
    if (currentRoomState?.status === "lobby" && socket?.connected && !fromLocation) {
      return requestLeaveRoom(target);
    }

    if (["playing", "paused"].includes(currentRoomState?.status) && !fromLocation) {
      if (!window.confirm("Leave the current match?")) return;
    }

    disconnectMultiplayer();
  }

  const destination = getPagePath(target);

  if (window.location.pathname !== destination) {
    const method = replace || fromLocation ? "replaceState" : "pushState";

    window.history[method]({ page: target }, "", destination);
  }

  render(target);
}

function saveReturnPage() {
  sessionStorage.setItem("pmb-return-page", returnTo);
  sessionStorage.setItem("pmb-return-level", String(currentLevel));
}

function clearReturnPage() {
  returnTo = "menu";

  sessionStorage.removeItem("pmb-return-page");
  sessionStorage.removeItem("pmb-return-level");
}

function redirectAfterLogin() {
  const destination = sessionStorage.getItem("pmb-return-page") || returnTo;
  const savedLevel = Number(sessionStorage.getItem("pmb-return-level"));

  if (Number.isInteger(savedLevel) && savedLevel >= 1 && savedLevel <= 10) {
    currentLevel = savedLevel;
  }

  clearReturnPage();

  navigate(destination, { replace: true });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function loadOptions() {
  const values = JSON.parse(localStorage.getItem("pmb-options") || '{"music":"70","sfx":"80","mute":false,"aimGuide":true,"quality":"high"}');
  const form = document.getElementById("options-form");

  if (!form) return;

  Object.entries(values).forEach(([key, value]) => {
    const element = form.elements[key];

    if (!element) return;

    if (element.type === "checkbox") {
      element.checked = value;
    } else {
      element.value = value;
    }

    if (element.type === "range") {
      document.querySelector(`[data-option-value="${key}"]`)?.replaceChildren(`${value}%`);
    }
  });
}

function setLobbyMessage(message) {
  void message;
}

function markRoomInviteDeclined(userId) {
  roomInviteSentUserIds.delete(userId);
  roomInviteDeclinedUserIds.add(userId);

  clearTimeout(roomInviteDeclineTimers.get(userId));

  const timer = setTimeout(() => {
    roomInviteDeclineTimers.delete(userId);
    roomInviteDeclinedUserIds.delete(userId);

    if (document.querySelector('[data-social-modal="invite"]')) {
      renderInviteFriendsModal();
    }
  }, 2_000);

  roomInviteDeclineTimers.set(userId, timer);
}

function resetRoomState() {
  pendingRoomEntry = null;
  roomInviteSentUserIds.clear();
  roomInviteDeclinedUserIds.clear();
  roomInviteDeclineTimers.forEach(timer => clearTimeout(timer));
  roomInviteDeclineTimers.clear();
  roomCode = null;
  currentRoomState = null;
  pendingRoomAction = false;
  pendingLeave = false;
  pendingNavigation = null;
}

function disconnectMultiplayer() {
  const previousSocket = socket;

  gameplayController?.destroy();
  clearRejoinMatch();

  gameplayController = null;
  socket = null;

  resetRoomState();

  if (previousSocket) {
    previousSocket.removeAllListeners();
    previousSocket.disconnect();
  }
}

function showMultiplayerHome(message = "Create a room or join your friends using a room code.", reconnect = true) {
  disconnectMultiplayer();

  if (currentPage !== "multiplayer") return;

  app.innerHTML = Multiplayer();

  setLobbyMessage(message);

  if (reconnect && auth.user) {
    connectSocket();
  }

  window.scrollTo(0, 0);
}

function setRoomButtonsDisabled(disabled) {
  const buttons = document.querySelectorAll('[data-action="toggle-ready"], [data-action="start-match"], [data-action="leave-room"], [data-action="open-invite"], [data-action="select-bro"], [data-action="random-bro"], [data-action="cycle-bro"], [data-action="create-room"], #join-room-form button');

  buttons.forEach(button => {
    if (disabled) {
      if (!button.hasAttribute("data-previous-disabled")) {
        button.dataset.previousDisabled = String(button.disabled);
      }

      button.disabled = true;

    } else if (button.hasAttribute("data-previous-disabled")) {
      button.disabled = button.dataset.previousDisabled === "true";

      delete button.dataset.previousDisabled;
    }
  });
}

function beginRoomAction() {
  if (pendingRoomAction) return false;

  pendingRoomAction = true;

  setRoomButtonsDisabled(true);

  return true;
}

function endRoomAction() {
  pendingRoomAction = false;

  setRoomButtonsDisabled(false);
}

function emitRoomAction(event, payload = {}) {
  if (!socket?.connected) {
    setLobbyMessage("Connection lost. Please reconnect.");

    return false;
  }

  if (!beginRoomAction()) return false;

  socket.emit(event, payload);

  return true;
}

function requestLeaveRoom(destination = null) {
  if (currentRoomState?.status !== "lobby") return;

  if (!socket?.connected || !roomCode) {
    disconnectMultiplayer();

    if (destination) {
      navigate(destination);
    } else {
      showMultiplayerHome("Connection closed.");
    }

    return;
  }

  if (pendingRoomAction) return;

  pendingNavigation = destination;
  pendingLeave = true;

  if (emitRoomAction("room:leave", { code: roomCode })) {
    setLobbyMessage("Leaving room...");
  } else {
    pendingLeave = false;
    pendingNavigation = null;
  }
}

function requestLeaveMatch() {
  if (pendingLeave || pendingRoomAction) return;

  if (!window.confirm("Leave the match? You have 30 seconds to rejoin.")) return;

  if (!socket?.connected || !roomCode) {
    showMultiplayerHome("Connection lost. Checking your previous match...");
    return;
  }

  pendingLeave = true;

  if (!emitRoomAction("match:exit", { code: roomCode })) {
    pendingLeave = false;
  }
}

function renderRoom(state) {
  if (currentPage !== "multiplayer" || !auth.user) return;

  const me = state?.players?.find(player => player.id === auth.user.id);

  if (!me || me.connected === false || me.abandoned) return;

  endRoomAction();
  pendingRoomEntry = null;
  clearRejoinMatch();

  roomCode = state.code;
  currentRoomState = state;


  if (state.status !== "lobby" && state.match) {
    pendingLeave = false;
    pendingNavigation = null;

    endRoomAction();

    gameplayController?.render(state);

    return;
  }


  const room = document.getElementById("room-state");

  if (!room) return;

  room.hidden = false;

  document.querySelector(".multiplayer-page")?.classList.add("wl-active");

  room.innerHTML = WaitingLobby(state, auth.user.id);

  setLobbyMessage(`Room ${state.code} — ${state.players.length}/3 players connected.`);

  if (pendingLeave) {
    setRoomButtonsDisabled(true);

    setLobbyMessage("Leaving room...");
  }

  document.getElementById("wl-copy-code")?.addEventListener("click", async event => {
    const button = event.currentTarget;

    try {
      await navigator.clipboard.writeText(state.code);

      button.textContent = "COPIED!";

      setTimeout(() => {
        if (button.isConnected) button.textContent = "COPY CODE";
      }, 1500);

    } catch {
      setLobbyMessage(`Copy this room code: ${state.code}`);
    }
  });
}

function connectSocket() {
  if (socket) return socket;

  const connection = io(SOCKET_URL, {
    auth: { token: auth.token },
    autoConnect: false,
    reconnection: false
  });

  socket = connection;

  gameplayController = new GameplayController(app, connection, auth.user.id);


  connection.on("connect", () => {
    if (socket !== connection) return;

    setLobbyMessage("Connected to multiplayer server.");

    connection.emit("match:check-active");
  });


  connection.on("connect_error", () => {
    if (socket !== connection) return;

    showMultiplayerHome("Unable to connect to multiplayer server.", false);
  });


  connection.on("disconnect", () => {
    if (socket !== connection) return;

    const wasPlaying = ["playing", "paused"].includes(currentRoomState?.status);
    const destination = pendingNavigation;

    disconnectMultiplayer();

    if (destination) {
      navigate(destination);
      return;
    }

    showMultiplayerHome(wasPlaying ? "Connection lost. Checking your previous match..." : "Disconnected from room.");
  });


  connection.on("match:active", ({ available, match }) => {
    if (socket !== connection) return;

    if (currentPage === "menu") {
      const notice = document.getElementById("home-rejoin-notice");

      if (notice && available && match?.canRejoin) {
        notice.hidden = false;
        notice.innerHTML = `
          <div><strong>MATCH READY TO REJOIN</strong><span>${escapeHTML(match.name)} is waiting for you.</span></div>
          <button type="button" data-action="open-rejoin">REJOIN</button>
        `;
      }

      return;
    }

    if (currentPage !== "multiplayer") return;
    if (currentRoomState) return;

    if (!available || !match?.canRejoin) {
      clearRejoinMatch();
      return;
    }

    renderRejoinMatch(match, auth.user.id, () => {
      setLobbyMessage("Reconnect time has expired.");

      if (socket?.connected) {
        socket.emit("match:check-active");
      }
    });

    setLobbyMessage("You have an ongoing match. Rejoin before the timer expires.");
  });

  connection.on("lobby:rejoinable", ({ available, room }) => {
    if (socket !== connection) return;

    if (currentPage === "menu") {
      const notice = document.getElementById("home-rejoin-notice");

      if (notice && available && room?.canRejoin) {
        notice.hidden = false;
        notice.innerHTML = `
          <div><strong>YOUR LOBBY IS WAITING</strong><span>${escapeHTML(room.name)} is ready when you are.</span></div>
          <button type="button" data-action="open-rejoin">REJOIN</button>
        `;
      }

      return;
    }

    if (currentPage !== "multiplayer") return;

    const notice = document.getElementById("mp-rejoin-notice");

    if (!notice) return;

    if (!available || !room?.canRejoin) {
      notice.hidden = true;
      notice.innerHTML = "";
      return;
    }

    notice.hidden = false;
    notice.innerHTML = `
      <div>
        <strong>YOUR LOBBY IS WAITING</strong>
        <span>${escapeHTML(room.name)} · Rejoin before your slot is released.</span>
      </div>
      <button type="button" class="mp-rejoin-button" data-action="rejoin-lobby" data-code="${escapeHTML(room.code)}">REJOIN LOBBY</button>
    `;
  });


  connection.on("friends:updated", ({ friends: updatedFriends }) => {
    if (socket !== connection) return;

    friends = updatedFriends ?? [];

    if (document.querySelector('[data-social-modal="invite"]')) {
      friendSearchQuery = "";
      friendSearchResults = [];
      renderInviteFriendsModal();
    }
  });

  connection.on("friend:request", ({ from }) => {
    if (socket !== connection || !from?.id) return;

    closeSocialModal("friend-request");
    app.insertAdjacentHTML("beforeend", FriendRequestModal({ from }));
  });

  connection.on("friend:request-sent", ({ userId }) => {
    if (socket !== connection) return;

    friendSearchResults = friendSearchResults.map(player =>
      player.id === userId ? { ...player, relationship: "outgoing" } : player
    );

    if (document.querySelector('[data-social-modal="invite"]')) renderInviteFriendsModal();
  });

  connection.on("friend:request-cancelled", ({ userId }) => {
    if (socket !== connection) return;

    friendSearchResults = friendSearchResults.map(player =>
      player.id === userId ? { ...player, relationship: "none" } : player
    );

    if (document.querySelector('[data-social-modal="invite"]')) renderInviteFriendsModal();
  });

  connection.on("friend:declined", ({ userId }) => {
    if (socket !== connection) return;

    friendSearchResults = friendSearchResults.map(player =>
      player.id === userId ? { ...player, relationship: "declined" } : player
    );

    if (document.querySelector('[data-social-modal="invite"]')) renderInviteFriendsModal();
  });

  connection.on("friend:accepted", async () => {
    if (socket !== connection) return;

    try {
      await loadFriends();
      if (document.querySelector('[data-social-modal="invite"]')) renderInviteFriendsModal();
    } catch {
      // The next open refreshes the pinned friend list.
    }
  });

  connection.on("room:invited", ({ code, roomName, inviter }) => {
    if (socket !== connection || !code || !inviter?.id) return;

    closeSocialModal("room-invite");
    app.insertAdjacentHTML("beforeend", RoomInviteModal({ code, roomName, inviter }));
  });

  connection.on("room:invite-declined", ({ code, userId }) => {
    if (socket !== connection || code !== roomCode || !userId) return;

    markRoomInviteDeclined(userId);

    if (document.querySelector('[data-social-modal="invite"]')) renderInviteFriendsModal();
  });

  connection.on("room:rejoined", ({ code }) => {
    if (socket !== connection) return;

    roomCode = code;
    setLobbyMessage("Rejoined your waiting lobby.");
  });

  connection.on("room:kicked", ({ code }) => {
    if (socket !== connection || roomCode !== code) return;

    disconnectMultiplayer();
    showMultiplayerHome("The host removed you from the room.");
  });


  connection.on("match:reconnected", ({ code }) => {
    if (socket !== connection) return;

    roomCode = code;

    endRoomAction();
    clearRejoinMatch();

    setLobbyMessage("Successfully rejoined your match.");

    console.log(`[Multiplayer] Rejoined ${code}`);
  });



  connection.on("match:forfeited", ({ code }) => {
    if (socket !== connection) return;

    endRoomAction();
    setForfeitPending(false);
    clearRejoinMatch();
    roomCode = null;
    currentRoomState = null;

    setLobbyMessage("You have forfeited the match. You can start a new game.");

    console.log(`[Multiplayer] Forfeited ${code}`);
  });


  connection.on("host:transferred", ({ hostId, username, displayName }) => {
    if (socket !== connection) return;

    if (hostId === auth.user?.id) {
      gameplayController?.showNetworkMessage("YOU ARE NOW THE ROOM HOST");
    } else {
      gameplayController?.showNetworkMessage(`${displayName || username} IS THE NEW HOST`);
    }
  });


  connection.on("character:claimed", ({ newOwnerId, username, displayName, slot, controlledSlots }) => {
    if (socket !== connection) return;

    if (newOwnerId === auth.user?.id) {
      if (Array.isArray(controlledSlots) && controlledSlots.length >= 3) {
        gameplayController?.showAllOnYouNow();
      } else {
        gameplayController?.showTakeoverNotice(displayName || username, slot, true);
      }
    } else {
      gameplayController?.showTakeoverNotice(displayName || username, slot, false);
    }
  });

  connection.on("room:error", ({ message }) => {
    if (socket !== connection) return;

    pendingRoomEntry = null;
    pendingLeave = false;
    pendingNavigation = null;

    endRoomAction();
    setRejoinPending(false);
    setForfeitPending(false);

    setLobbyMessage(message);

    showRoomError(message);

    document.querySelectorAll(".social-add.is-sending").forEach(button => {
      button.disabled = false;
      button.classList.remove("is-sending");
      button.textContent = "ADD FRIEND";
    });

    if (!currentRoomState) {
      connection.emit("match:check-active");
    }
  });


  connection.on("room:created", renderRoom);
  connection.on("room:state", renderRoom);


  connection.on("room:left", ({ code, temporary }) => {
    if (socket !== connection || roomCode !== code) return;

    const destination = pendingNavigation;

    disconnectMultiplayer();

    if (destination) {
      navigate(destination);
    } else {
      showMultiplayerHome(temporary ? "Your match is waiting for you." : "You have left the room.");
    }
  });


  connection.on("match:closed", ({ code }) => {
    if (socket !== connection) return;

    if (roomCode === code) {
      showMultiplayerHome("The match has ended.");
    } else {
      connection.emit("match:check-active");
    }
  });


  connection.on("match:started", () => {
    endRoomAction();

    setLobbyMessage("MATCH STARTED");
  });

  connection.connect();

  return connection;
}

function requestRoomEntry(event, payload = {}) {
  if (currentRoomState || pendingRoomAction) return;

  if (!beginRoomAction()) return;

  pendingRoomEntry = event;

  const connection = connectSocket();

  if (connection.connected) {
    connection.emit(event, payload);
  } else {
    setLobbyMessage("Connecting to multiplayer server...");

    connection.once("connect", () => {
      if (socket !== connection || currentPage !== "multiplayer") return;

      connection.emit(event, payload);
    });
  }
}

app.addEventListener("click", event => {
  if (event.target === document.querySelector(".options-modal-backdrop")) {
    closeOptionsModal();
    return;
  }

  if (event.target === document.querySelector(".mp-error-backdrop")) {
    document.querySelector(".mp-error-backdrop")?.remove();
    return;
  }

  if (event.target === document.querySelector(".account-modal-backdrop")) {
    closeAccountModal();
    return;
  }

  const socialBackdrop = event.target.closest(".social-backdrop");

  if (socialBackdrop && event.target === socialBackdrop) {
    const declineButton = socialBackdrop.querySelector('[data-accept="false"]');

    if (declineButton) declineButton.click();
    else socialBackdrop.remove();

    return;
  }

  const pageButton = event.target.closest("[data-page]");
  const levelButton = event.target.closest("[data-level]");
  const actionButton = event.target.closest("[data-action]");


  if (pageButton) {
    const target = pageButton.dataset.page;

    if (target === "register" && returnTo !== "menu") {
      saveReturnPage();
    }

    if (target === "menu" || target === "single" || target === "levels") {
      clearReturnPage();
    }

    event.target.closest(".modal-backdrop")?.remove();

    return navigate(target);
  }


  if (levelButton) {
    if (currentPage !== "levels" && currentPage !== "ranked") return;

    const levelId = Number(levelButton.dataset.level);

    if (!Number.isInteger(levelId) || levelId < 1 || levelId > 10) return;

    currentLevel = levelId;

    return navigate(currentMode === "ranked" ? "rankedGameplay" : "offlineGameplay");
  }


  if (!actionButton || actionButton.disabled) return;

  const action = actionButton.dataset.action;

  switch (action) {
    case "close-modal":
      event.target.closest(".modal-backdrop")?.remove();

      clearReturnPage();
      break;

    case "go-login":
      saveReturnPage();

      document.querySelector(".modal-backdrop")?.remove();

      navigate("auth");
      break;

    case "show-register":
      navigate("register");
      break;

    case "open-account":
      openAccountModal();
      break;

    case "open-options":
      openOptionsModal();
      break;

    case "close-options":
      closeOptionsModal();
      break;

    case "close-room-error":
      document.querySelector(".mp-error-backdrop")?.remove();
      break;

    case "edit-profile":
      if (document.querySelector(".account-modal-backdrop")) openAccountModal("edit");
      else navigate("editProfile");
      break;

    case "change-avatar":
      document.getElementById("profile-avatar-input")?.click();
      break;

    case "switch-profile-tab": {
      const tab = actionButton.dataset.profileTab;

      document.querySelectorAll("[data-profile-tab]").forEach(button => {
        button.setAttribute("aria-selected", `${button.dataset.profileTab === tab}`);
      });

      document.querySelectorAll("[data-profile-panel]").forEach(panel => {
        panel.hidden = panel.dataset.profilePanel !== tab;
      });

      break;
    }

    case "cancel-profile":
      if (document.querySelector(".account-modal-backdrop")) openAccountModal();
      else navigate("profile");
      break;

    case "logout":
      disconnectMultiplayer();

      auth.logout();

      clearReturnPage();

      navigate("menu");
      break;

    case "restart-game":
      document.getElementById("game-overlay")?.setAttribute("hidden", "");

      restartSingleGame();
      break;

    case "next-level":
      if (currentPage !== "offlineGameplay" && currentPage !== "rankedGameplay") break;
      if (currentLevel >= 3) break;

      currentLevel += 1;
      navigate(currentMode === "ranked" ? "rankedGameplay" : "offlineGameplay");
      break;


    case "open-invite":
      openInviteFriends();
      break;

    case "close-invite":
      closeSocialModal("invite");
      break;

    case "toggle-friends":
      showFriends = !showFriends;
      renderInviteFriendsModal();
      break;

    case "add-friend": {
      const userId = actionButton.dataset.userId;

      if (!userId || !socket?.connected) break;

      socket.emit("friend:request", { userId });
      actionButton.disabled = true;
      actionButton.classList.add("is-sending");
      actionButton.textContent = "SENDING...";
      break;
    }

    case "accept-friend":
    case "respond-friend": {
      const userId = actionButton.dataset.userId;
      const accept = action === "accept-friend" || actionButton.dataset.accept === "true";

      if (!userId || !socket?.connected) break;

      socket.emit("friend:respond", { userId, accept });
      closeSocialModal("friend-request");
      break;
    }

    case "invite-user": {
      const userId = actionButton.dataset.userId;

      if (!userId || !socket?.connected || !roomCode) break;

      socket.emit("room:invite", { code: roomCode, userId });
      clearTimeout(roomInviteDeclineTimers.get(userId));
      roomInviteDeclineTimers.delete(userId);
      roomInviteDeclinedUserIds.delete(userId);
      roomInviteSentUserIds.add(userId);
      renderInviteFriendsModal();
      break;
    }

    case "respond-room-invite": {
      const code = actionButton.dataset.code;
      const accept = actionButton.dataset.accept === "true";

      if (!code || !socket?.connected) break;

      socket.emit("room:invite-response", { code, accept });
      closeSocialModal("room-invite");

      if (accept && currentPage !== "multiplayer") {
        navigate("multiplayer");
      }

      break;
    }

    case "create-room":
      requestRoomEntry("room:create");
      break;

    case "rejoin-match": {
      const match = getActiveMatch();

      if (!match) {
        clearRejoinMatch();
        setLobbyMessage("Reconnect time has expired.");
        break;
      }

      if (!socket?.connected) {
        setLobbyMessage("Connection lost. Please reopen multiplayer.");
        break;
      }

      if (!beginRoomAction()) break;

      setRejoinPending(true);
      setLobbyMessage("Rejoining your match...");

      socket.emit("match:rejoin", { code: match.code });

      break;
    }

    case "rejoin-lobby": {
      const code = event.target.closest("[data-code]")?.dataset.code;

      if (!code || !socket?.connected) break;

      setLobbyMessage("Rejoining your lobby...");
      socket.emit("room:rejoin", { code });
      break;
    }

    case "transfer-host": {
      const userId = actionButton.dataset.userId;

      if (!userId || !socket?.connected || !roomCode) break;
      if (!window.confirm("Give the host crown to this teammate?")) break;

      socket.emit("room:transfer-host", { code: roomCode, userId });
      break;
    }

    case "kick-player": {
      const userId = actionButton.dataset.userId;

      if (!userId || !socket?.connected || !roomCode) break;
      socket.emit("room:kick", { code: roomCode, userId });
      break;
    }

    case "open-rejoin":
      navigate("multiplayer");
      socket?.emit("match:check-active");
      break;

    case "forfeit-match": {
      const match = getActiveMatch();

      if (!match || pendingRoomAction) break;

      if (!socket?.connected) {
        setLobbyMessage("Connection lost. Please reconnect.");
        break;
      }

      const confirmed = window.confirm(
        "Are you sure you want to forfeit?\n\n" +
        "You will permanently leave this match.\n" +
        "Your character will be assigned to another teammate."
      );

      if (!confirmed) break;

      if (!getActiveMatch()) {
        clearRejoinMatch();
        setLobbyMessage("Reconnect time has expired.");
        break;
      }

      if (!beginRoomAction()) break;

      setForfeitPending(true);
      setLobbyMessage("Forfeiting match...");

      socket.emit("match:forfeit", { code: match.code });

      break;
    }

    case "toggle-ready": {
      if (currentRoomState?.status !== "lobby") break;

      const me = currentRoomState.players.find(player => player.id === auth.user?.id);

      if (!me) break;

      emitRoomAction("player:ready", { code: roomCode, ready: !me.ready });

      break;
    }

    case "select-bro": {
      if (currentRoomState?.status !== "lobby") break;

      const bro = Number(actionButton.dataset.bro);

      if (!MULTIPLAYER_BRO_IDS.includes(bro)) break;

      emitRoomAction("player:select-bro", { code: roomCode, bro });

      break;
    }

    case "random-bro": {
      if (currentRoomState?.status !== "lobby") break;

      const mine = currentRoomState.players.find(player => player.id === auth.user?.id);
      const taken = new Set(currentRoomState.players.filter(player => player.id !== mine?.id).map(player => player.bro ?? player.slot));
      const available = MULTIPLAYER_BRO_IDS.filter(bro => !taken.has(bro));

      if (available.length < 2) break;

      const bro = available[Math.floor(Math.random() * available.length)];

      emitRoomAction("player:select-bro", { code: roomCode, bro });

      break;
    }

    case "cycle-bro": {
      if (currentRoomState?.status !== "lobby") break;

      const mine = currentRoomState.players.find(player => player.id === auth.user?.id);
      const direction = Number(actionButton.dataset.direction);

      if (!mine || ![-1, 1].includes(direction)) break;

      const taken = new Set(currentRoomState.players.filter(player => player.id !== mine.id).map(player => player.bro ?? player.slot));
      const choices = MULTIPLAYER_BRO_IDS.filter(bro => !taken.has(bro));
      const current = mine.bro ?? mine.slot;
      const index = choices.indexOf(current);

      if (choices.length < 2 || index === -1) break;

      const bro = choices[(index + direction + choices.length) % choices.length];

      emitRoomAction("player:select-bro", { code: roomCode, bro });

      break;
    }

    case "leave-room":
      requestLeaveRoom();
      break;

    case "start-match": {
      if (currentRoomState?.status !== "lobby") break;

      const isHost = currentRoomState.hostId === auth.user?.id;

      const allReady = currentRoomState.players.length === 3 && currentRoomState.players.every(player => player.ready && player.connected !== false);

      if (!isHost || !allReady) break;

      emitRoomAction("match:start-request", { code: roomCode });

      break;
    }

    case "next-map":
      gameplayController?.nextMap();
      break;

    case "leave-match":
      requestLeaveMatch();
      break;

    case "multiplayer-home":
      showMultiplayerHome();
      break;
  }
});

document.addEventListener("keydown", event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (currentPage !== "multiplayer" || currentRoomState?.status !== "lobby") return;

  const target = event.target;
  const isTyping = target instanceof HTMLElement && target.matches("input, textarea, select, [contenteditable='true']");

  if (isTyping) return;

  if (event.key === "Enter") {
    const readyButton = document.querySelector('[data-action="toggle-ready"]');

    event.preventDefault();

    if (!readyButton?.disabled) {
      readyButton.click();
    }

    return;
  }

  const direction = event.key === "ArrowLeft" ? "-1" : event.key === "ArrowRight" ? "1" : null;

  if (!direction) return;

  const broButton = document.querySelector(`[data-action="cycle-bro"][data-direction="${direction}"]`);

  if (!broButton?.disabled) {
    event.preventDefault();
    broButton.click();
  }
});

app.addEventListener("input", event => {
  const input = event.target;

  if (input instanceof HTMLInputElement && input.matches('#options-form input[type="range"]')) {
    document.querySelector(`[data-option-value="${input.name}"]`)?.replaceChildren(`${input.value}%`);
    return;
  }

  if (!(input instanceof HTMLInputElement) || input.name !== "username" || input.closest("#friend-search-form") === null) return;

  clearTimeout(friendSearchTimer);

  friendSearchTimer = setTimeout(() => {
    searchFriends(input.value).catch(error => setLobbyMessage(error.message.replaceAll("_", " ")));
  }, 180);
});

app.addEventListener("change", async event => {
  const input = event.target;

  if (input.id !== "profile-avatar-input" || !input.files?.[0] || !auth.user) return;

  try {
    const avatar = await avatarFromFile(input.files[0]);

    if (!avatar) return;

    await auth.updateProfile({
      username: auth.user.username,
      displayName: auth.user.displayName,
      birthDate: auth.user.birthDate,
      avatar
    });

    openAccountModal();
  } catch (error) {
    window.alert(error.message.replaceAll("_", " "));
  }
});

app.addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.target;

  try {

    if (form.id === "friend-search-form") {
      const username = String(new FormData(form).get("username") || "").trim();

      await searchFriends(username);
      return;
    }


    if (form.id === "auth-form") {
      await auth.login(Object.fromEntries(new FormData(form)));

      redirectAfterLogin();
    }


    if (form.id === "register-form") {
      const payload = Object.fromEntries(new FormData(form));
      const file = payload.avatar;

      payload.avatar = await avatarFromFile(file) || "";

      await auth.login(payload, true);

      redirectAfterLogin();
    }


    if (form.id === "profile-form") {
      const data = new FormData(form);

      const payload = { displayName: data.get("displayName"), username: data.get("username"), birthDate: data.get("birthDate"), avatar: data.get("removeAvatar") ? "" : (auth.user.avatar || "") };

      const avatar = await avatarFromFile(data.get("avatar"));

      if (avatar) payload.avatar = avatar;

      await auth.updateProfile(payload);

      if (document.querySelector(".account-modal-backdrop")) openAccountModal();
      else navigate("profile");
    }


    if (form.id === "join-room-form") {
      const code = String(new FormData(form).get("roomCode") || "").trim().toUpperCase();

      if (!code) {
        const message = "Please enter a valid room code.";

        setLobbyMessage(message);
        showRoomError(message);

        return;
      }

      requestRoomEntry("room:join", { code });
    }


    if (form.id === "options-form") {
      const data = Object.fromEntries(new FormData(form));

      data.mute = form.elements.mute.checked;
      data.aimGuide = form.elements.aimGuide.checked;

      localStorage.setItem("pmb-options", JSON.stringify(data));

      const saveButton = form.querySelector(".op-save");

      if (saveButton) {
        saveButton.classList.add("is-saved");

        setTimeout(() => {
          if (!saveButton.isConnected) return;
          saveButton.classList.remove("is-saved");
        }, 1100);
      }
    }

  } catch (error) {
    const message = document.getElementById("auth-message") || document.getElementById("profile-message");

    message?.replaceChildren(error.message.replaceAll("_", " "));
  }
});

window.addEventListener("pmb:game-end", ({ detail }) => {
  if (currentPage !== "offlineGameplay" && currentPage !== "rankedGameplay") return;

  const overlay = document.getElementById("game-overlay");

  if (!overlay) return;

  overlay.hidden = false;

  overlay.innerHTML = `
    <section class="sp-result-panel">
      <span class="sp-result-eyebrow">LEVEL ${String(detail.levelId).padStart(2, "0")}</span>
      <h2 class="${detail.victory ? "sp-result-victory" : "sp-result-defeat"}">${detail.victory ? "LEVEL COMPLETE!" : "LEVEL OVER"}</h2>
      <p class="sp-result-subtitle">${detail.reason}</p>

      <div class="sp-result-stars">
        ${Array.from({ length: 3 }, (_, index) => `<span class="${index < detail.starsCollected ? "sp-star-earned" : ""}">★</span>`).join("")}
      </div>

      <div class="sp-result-breakdown">
        <div><span>BONUS PASS ROUTES</span><strong>${detail.successfulPasses} / 6</strong></div>
        <div><span>STARS COLLECTED</span><strong>${detail.starsCollected} / 3</strong></div>
        <div><span>BALLS REMAINING</span><strong>${detail.attemptsRemaining}</strong></div>
      </div>

      <div class="sp-result-total"><span>TOTAL SCORE</span><strong>${detail.score.toLocaleString()} PTS</strong></div>

      <div class="sp-result-actions">
        <button type="button" class="sp-result-button" data-action="restart-game" title="Replay level">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M3 12a9 9 0 1 1 3 6.7M3 17v-5h5"/></svg>
          <span>REPLAY</span>
        </button>
        <button type="button" class="sp-result-button" data-page="${currentMode === "ranked" ? "ranked" : "levels"}" title="Level list">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>
          <span>LEVELS</span>
        </button>
        <button type="button" class="sp-result-button sp-result-next" data-action="next-level" ${detail.victory && currentLevel < 3 ? "" : "disabled"} title="Next level">
          <span>NEXT LEVEL</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </button>
      </div>
    </section>
  `;
});

document.addEventListener("dragstart", event => {
  if (event.target.closest("img")) {
    event.preventDefault();
  }
});

window.addEventListener("popstate", () => {
  const target = pageFromLocation();

  navigate(target || "menu", { fromLocation: true, replace: !target });
});

auth.restore().finally(() => {
  const target = pageFromLocation();

  navigate(target || "menu", { fromLocation: true, replace: !target });
});

function setupFavicon() {
  const image = new Image();

  image.onload = () => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    canvas.width = 64;
    canvas.height = 64;

    ctx.imageSmoothingEnabled = false;
    ctx.filter = "sepia(1) saturate(4) hue-rotate(165deg) brightness(1.1)";

    const scale = Math.min(64 / image.width, 64 / image.height);
    const width = image.width * scale;
    const height = image.height * scale;

    ctx.drawImage(image, (64 - width) / 2, (64 - height) / 2, width, height);

    const favicon = document.getElementById("pmb-favicon");

    if (favicon) favicon.href = canvas.toDataURL("image/png");
  };

  image.src = "/assets/pass_me_bro/textures/character/character_1_front_idle.png";
}

setupFavicon();
