import { MultiplayerGameplay, updateMultiplayerHud, applyPortraitTints } from "../../components/Multiplayer/MultiplayerGameplay.js";
import { LevelSummary, FinalSummary, PausedSummary } from "../../components/Multiplayer/MultiplayerResult.js";
import { mountMultiplayerGame, destroyMultiplayerGame, getMultiplayerScene } from "./multiplayer-game.js";
import { DEFAULT_ATTEMPTS, getDifficultyMeta } from "../levels/index.js";

export class GameplayController {
    constructor(app, socket, userId) {
        this.app = app;
        this.socket = socket;
        this.userId = userId;

        this.state = null;
        this.options = null;
        this.levelKey = null;
        this.overlayKey = null;
        this.hudKey = null;
        this.lastSequence = -1;

        this.swishCompleted = false;
        this.sceneReady = false;

        this.listeners = [];
        this.reconnectCountdownTimer = setInterval(() => this.updateReconnectCountdowns(), 250);

        this.registerEvents();
    }

    /* Socket Events */

    listen(event, handler) {
        this.socket.on(event, handler);

        this.listeners.push({ event, handler });
    }

    registerEvents() {
        this.listen("match:snapshot", snapshot => {
            this.applySnapshot(snapshot);
        });

        this.listen("room:error", ({ message }) => {
            const button = document.querySelector('[data-action="next-map"]');

            if (button) button.disabled = false;

            if (this.state) this.showNetworkMessage(message || "Request failed.");
        });

        this.listen("throw:rejected", ({ message }) => {
            if (this.state) this.showNetworkMessage(message || "Invalid throw.");
        });

        this.listen("ball:stuck", ({ currentLevel, x, y, duration }) => {
            const scene = getMultiplayerScene();

            if (!scene || currentLevel !== this.state?.match?.currentLevel) return;

            scene.syncSystem?.showStuckEffect(x, y, duration);
        });

        this.listen("ball:unstuck", () => {
            const scene = getMultiplayerScene();

            scene?.syncSystem?.clearStuckEffect();
        });
    }

    /* Render Gameplay */

    render(state) {
        if (!state?.match) return;

        const match = state.match;
        const key = `${state.code}:${match.id}:${match.currentLevel}`;

        const newLevel = key !== this.levelKey || !this.app.querySelector(".mg-page");

        this.state = state;

        if (newLevel) {
            this.mountLevel(key);
        } else {
            this.options.state = state;

            const scene = getMultiplayerScene();

            if (scene?.controlSystem) {
                scene.applyRoomState(state);
            }
        }

        this.updateHud();
        this.updateOverlay();
    }

    /* Mount Level */

    mountLevel(key) {
        destroyMultiplayerGame();

        this.levelKey = key;
        this.overlayKey = null;
        this.hudKey = null;
        this.lastSequence = -1;

        this.swishCompleted = false;
        this.sceneReady = false;

        const match = this.state.match;

        this.app.innerHTML = MultiplayerGameplay(this.state, this.userId, match.currentLevelId);
        applyPortraitTints(this.app);

        const turnIndicator = document.getElementById("mg-turn-indicator");

        turnIndicator?.insertAdjacentHTML("beforebegin", `
      <section class="mg-score-strip">

        <div class="mg-score-item">
          <span>LEVEL</span>
          <strong id="mg-level-number">-- / --</strong>
        </div>

        <div class="mg-score-item">
          <span>STARS</span>
          <strong id="mg-star-count">★ 0 / 3</strong>
        </div>

        <div class="mg-score-item">
          <span>DIFFICULTY:</span>
          <strong id="mg-difficulty">EASY</strong>
        </div>

        <div class="mg-score-item">
          <span>TEAM TOTAL</span>
          <strong id="mg-total-score">0 PTS</strong>
        </div>

      </section>
    `);

        const options = {
            socket: this.socket,
            userId: this.userId,
            levelId: match.currentLevelId,
            state: this.state,

            /* Scene Ready */

            onSceneReady: scene => {
                if (this.levelKey !== key || this.options !== options) return;

                this.sceneReady = true;
                this.overlayKey = null;

                this.updateOverlay();
            },

            /* Swish Completed */

            onSwishComplete: scene => {
                if (this.levelKey !== key || this.options !== options) return;

                this.swishCompleted = true;
                this.overlayKey = null;

                this.updateOverlay();
            }
        };

        this.options = options;

        mountMultiplayerGame("multiplayer-phaser-game", this.options);

        window.scrollTo(0, 0);
    }

    /* Snapshot */

    applySnapshot(snapshot) {
        if (!this.state || !snapshot || !this.options) return;

        const match = this.state.match;

        if (snapshot.code !== this.state.code || snapshot.matchId !== match.id) return;
        if (snapshot.currentLevel !== match.currentLevel) return;
        if (!Number.isInteger(snapshot.sequence) || snapshot.sequence <= this.lastSequence) return;

        this.lastSequence = snapshot.sequence;

        const { code, matchId, sequence, status, ...fields } = snapshot;

        this.state = {
            ...this.state,
            status: status ?? this.state.status,
            match: { ...match, ...fields }
        };

        this.options.state = this.state;

        const scene = getMultiplayerScene();

        if (scene?.controlSystem) {
            scene.applyRoomState(this.state);
        }

        this.updateHud();
        this.updateOverlay();
    }

    /* Update HUD */

    updateHud() {
        if (!this.state?.match) return;

        const state = this.state;
        const match = state.match;

        const hudKey = JSON.stringify({
            status: state.status,
            hostId: state.hostId,
            players: state.players,
            reconnect: match.reconnect,
            ballState: match.ball?.state,
            holderId: match.ball?.holderId,
            attempts: match.attempts
        });

        if (hudKey !== this.hudKey) {
            this.hudKey = hudKey;

            updateMultiplayerHud(state, this.userId);
        }

        this.setText("mg-level-number", `${match.currentLevel} / ${match.totalLevels}`);
        this.setText("mg-star-count", `★ ${match.starsCollected ?? 0} / ${match.stars?.length ?? 3}`);
        const difficulty = getDifficultyMeta(match.difficulty);
        this.setText("mg-difficulty", difficulty.label);
        const difficultyNode = document.getElementById("mg-difficulty");
        if (difficultyNode) difficultyNode.style.color = difficulty.color;
        this.setText("mg-hud-live-score", `${match.liveScore ?? 0} PTS`);
        this.setText("mg-total-score", `${match.totalScore ?? 0} PTS`);
        this.setText("attempts", `ATTEMPTS: ${match.attempts ?? DEFAULT_ATTEMPTS}`);

        if (Number.isFinite(match.remainingTime)) {
            const seconds = Math.max(0, Math.ceil(match.remainingTime / 1000));
            const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
            const remaining = String(seconds % 60).padStart(2, "0");

            this.setText("match-timer", `${minutes}:${remaining}`);

            const timer = document.getElementById("match-timer");

            if (timer) {
                timer.style.color = seconds <= 10 ? "#ff5252" : seconds <= 20 ? "#ffc43c" : "#ffffff";
            }
        }

        this.updateReconnectCountdowns();
    }

    updateReconnectCountdowns() {
        document.querySelectorAll(".mg-reconnect-countdown[data-deadline]").forEach(node => {
            const deadline = Number(node.dataset.deadline);

            if (!Number.isFinite(deadline)) return;

            const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
            node.textContent = `${seconds}`;

            const card = node.closest(".mg-player");
            card?.style.setProperty("--reconnect-progress", `${Math.max(0, Math.min(1, (deadline - Date.now()) / 15000))}`);
        });

        document.querySelectorAll("[data-level-deadline]").forEach(node => {
            const deadline = Number(node.dataset.levelDeadline);
            const duration = Number(node.dataset.levelDuration) || 30_000;

            if (!Number.isFinite(deadline)) return;

            const progress = Math.max(0, Math.min(1, (deadline - Date.now()) / duration));
            node.style.setProperty("--level-progress", `${progress}`);
        });
    }

    setText(id, value) {
        const element = document.getElementById(id);

        if (element && element.textContent !== String(value)) {
            element.textContent = value;
        }
    }

    /* Swish Overlay Guard */

    shouldWaitForSwish(match) {
        if (!match) return false;

        const levelEnded = match.phase === "level_summary" || match.phase === "finished";

        if (!levelEnded) return false;

        /* Wait for authoritative level result */

        if (!match.levelResult) return true;

        /* Losing a level does not require Swish */

        if (!match.levelResult.victory) return false;

        /* Winning a level must wait for animation */

        return !this.sceneReady || !this.swishCompleted;
    }

    hideOverlay() {
        const overlay = document.getElementById("mg-overlay");

        if (!overlay) return;

        overlay.hidden = true;
        overlay.innerHTML = "";

        this.overlayKey = null;
    }

    /* Result Overlay */

    updateOverlay() {
        const overlay = document.getElementById("mg-overlay");
        const state = this.state;
        const match = state?.match;

        if (!overlay || !match) return;

        /* Block Popup Until Swish Completes */

        if (state.status !== "paused" && this.shouldWaitForSwish(match)) {
            this.hideOverlay();
            return;
        }

        const key = `${state.status}:${match.phase}:${match.currentLevel}:${state.hostId}:${match.nextLevelDeadline ?? ""}:${Boolean(match.levelResult)}:${Boolean(match.finalResult)}`;

        if (key === this.overlayKey) return;

        this.overlayKey = key;

        let content = "";

        if (match.phase === "finished" && match.finalResult) {
            content = FinalSummary(state);
        } else if (state.status === "paused") {
            content = PausedSummary(state);
        } else if (match.phase === "level_summary" && match.levelResult) {
            content = LevelSummary(state, this.userId);
        }

        overlay.innerHTML = content;
        overlay.hidden = !content;
    }

    /* Next Map */

    /* Next Map */

    nextMap() {
        const match = this.state?.match;

        if (!this.socket.connected || !this.state) return;
        if (this.state.hostId !== this.userId) return;
        if (this.state.status !== "playing" || match?.phase !== "level_summary") return;

        /* Prevent Early Level Transition */

        if (this.shouldWaitForSwish(match)) return;

        const button = document.querySelector('[data-action="next-map"]');

        if (button?.disabled) return;

        if (button) button.disabled = true;

        this.socket.emit("level:next-request", {
            code: this.state.code
        });
    }

    /* Network Message */

    showNetworkMessage(message) {
        const node = document.getElementById("mg-network-status");

        if (!node) return;

        node.textContent = message;
        node.classList.add("mg-network-alert");

        clearTimeout(this.networkMessageTimer);
        this.networkMessageTimer = setTimeout(() => node.classList.remove("mg-network-alert"), 4000);
    }

    showTakeoverNotice(username, slot, isMe) {
        const modal = document.getElementById("mg-takeover-modal");

        if (!modal) return;

        modal.querySelector("strong").textContent = isMe ? `YOU GOT BRO ${slot}` : `${username} GOT BRO ${slot}`;
        modal.querySelector("p").textContent = isMe
            ? `BRO ${slot} is now under your control.`
            : `${username} now controls an additional character.`;

        modal.hidden = false;

        clearTimeout(this.takeoverNoticeTimer);
        this.takeoverNoticeTimer = setTimeout(() => { modal.hidden = true; }, 3500);
    }

    showAllOnYouNow() {
        const modal = document.getElementById("mg-takeover-modal");

        if (!modal) return;

        modal.querySelector("strong").textContent = "IT'S ALL ON YOU NOW";
        modal.querySelector("p").textContent = "You control every Bro. Bring the team home.";
        modal.hidden = false;

        clearTimeout(this.takeoverNoticeTimer);
        this.takeoverNoticeTimer = setTimeout(() => { modal.hidden = true; }, 4000);
    }

    /* Cleanup */

    destroy() {
        clearInterval(this.reconnectCountdownTimer);
        this.reconnectCountdownTimer = null;
        clearTimeout(this.networkMessageTimer);
        clearTimeout(this.takeoverNoticeTimer);
        for (const { event, handler } of this.listeners) {
            this.socket.off(event, handler);
        }

        this.listeners = [];

        this.state = null;
        this.options = null;
        this.levelKey = null;
        this.overlayKey = null;
        this.hudKey = null;
        this.lastSequence = -1;

        this.swishCompleted = false;
        this.sceneReady = false;

        destroyMultiplayerGame();
    }
}
