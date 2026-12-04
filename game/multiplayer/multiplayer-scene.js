import Phaser from "phaser";
import { preloadLevel, buildLevel } from "../systems/level-builder.js";
import { AimingSystem } from "../systems/aiming-system.js";
import { BallSystem } from "../systems/ball-system.js";
import { BasketSystem } from "../systems/basket-system.js";
import { MultiplayerCharacterSystem } from "./multiplayer-character.js";
import { MultiplayerThrowingSystem } from "./multiplayer-throwing.js";
import { ControlSystem } from "./control-system.js";
import { NetworkSystem } from "./network-system.js";
import { SyncSystem } from "./sync-system.js";
import { StarSystem } from "./star-system.js";
import { getLevelAttempts } from "../levels/index.js";

export class MultiplayerScene extends Phaser.Scene {
  constructor(level, options) {
    super("MultiplayerScene");

    this.level = level;
    this.options = options;
  }

  /* Create */

  preload() {
    preloadLevel(this, this.level);
  }

  create() {
    this.turn = 0;
    this.attempts = getLevelAttempts(this.level);
    this.successfulPasses = 0;
    this.starsCollected = 0;
    this.score = 0;
    this.scored = false;
    this.finished = false;

    this.swishPlayed = false;
    this.swishPlaying = false;
    this.swishTimer = null;

    const map = buildLevel(this, this.level);

    this.background = map.background;
    this.ground = map.ground;
    this.platforms = map.platforms;
    this.obstacles = map.obstacles;
    this.players = map.players;
    this.hoop = map.hoop;
    this.ball = map.ball;

    /* Systems */

    this.controlSystem = new ControlSystem(this, this.options.userId);
    this.aimingSystem = new AimingSystem(this);
    this.throwingSystem = new MultiplayerThrowingSystem(this, this.aimingSystem);
    this.ballSystem = new BallSystem(this);
    this.basketSystem = new BasketSystem(this);
    this.characterSystem = new MultiplayerCharacterSystem(this);
    this.syncSystem = new SyncSystem(this);
    this.starSystem = new StarSystem(this);

    this.networkSystem = new NetworkSystem(this, this.options.socket, this.options.state.code);

    this.aimingSystem.setEnabled(false);

    this.applyRoomState(this.options.state);

    /* Cleanup */

    this.events.once("shutdown", () => {
      this.swishTimer?.remove(false);

      this.swishTimer = null;
      this.swishPlaying = false;

      this.networkSystem?.destroy();
      this.controlSystem?.destroy();
      this.syncSystem?.destroy();
      this.starSystem?.destroy();
      this.characterSystem?.destroy();
      this.basketSystem?.destroy();
      this.throwingSystem?.destroy();
      this.aimingSystem?.destroy();
      this.ballSystem?.destroy();

      this.controlSystem = null;
    });

    this.options.onSceneReady?.(this);
  }

  /* Apply Server State */

  applyRoomState(state) {
    if (!state?.match || !this.controlSystem) return;

    const previous = this.controlSystem.state;
    const match = state.match;

    const turnChanged = previous?.match?.turnIndex !== match.turnIndex;
    const ballChanged = previous?.match?.ball?.state !== match.ball?.state;

    this.controlSystem.setState(state);

    if (Number.isInteger(match.turnIndex) && match.turnIndex >= 0 && match.turnIndex < this.players.length) {
      this.turn = match.turnIndex;
    }

    this.attempts = match.attempts ?? this.attempts;
    this.successfulPasses = match.successfulPasses ?? 0;
    this.starsCollected = match.starsCollected ?? 0;
    this.score = match.liveScore ?? 0;

    /* Direction Sync */

    for (const data of match.directions || []) {
      this.characterSystem.setRemoteDirection(data.playerIndex, data.direction);
    }

    /* Ball State */

    if (match.ball?.state === "held" && (turnChanged || ballChanged)) {
      this.ballSystem.holdBall(this.turn);

      this.aimingSystem.setEnabled(false);
      this.controlSystem.enabled = false;
      this.networkSystem.pendingThrow = false;

      this.syncSystem.clearRemoteAim();
    }

    if (match.ball) {
      this.syncSystem.applyBall(match.ball);
    }

    if (match.ball?.state === "held") {
      this.ballSystem.turnText.setText(this.getDisplayNameForPosition(this.turn));
    }

    /* Stars */

    this.starSystem.setState(match.stars || []);

    /* Timer */

    if (Number.isFinite(match.remainingTime)) {
      this.syncSystem.updateTimer(match.remainingTime);
    }

    /* Match Status */

    const isPlaying = state.status === "playing" && match.phase === "playing";

    this.finished = match.phase === "finished" || match.phase === "level_summary";
    this.scored = Boolean(match.levelResult?.victory);

    if (!isPlaying) {
      this.throwingSystem.cancelCharge();
      this.aimingSystem.setEnabled(false);
      this.controlSystem.enabled = false;

      this.syncSystem.clearRemoteAim();
    }

    if (match.ball?.state !== "held") {
      this.characterSystem.holdingBall.setVisible(false);
      this.ballSystem.turnText.setVisible(false);

      this.syncSystem.clearRemoteAim();
    }

    if (match.ball?.state === "hidden") {
      this.ball.setVisible(false);
    }

    /* Server-confirmed Swish */

    if (this.finished && this.scored && !this.swishPlayed) {
      const levelScore = match.levelResult?.score?.totalScore ?? 0;

      this.playServerSwish(levelScore);
    }

    this.controlSystem.update();
    this.updateHud();
  }

  /* Display name for the player currently assigned to a court position. */

  getDisplayNameForPosition(playerIndex) {
    const players = this.controlSystem?.state?.players ?? this.options.state?.players ?? [];
    const owner = players.find(player =>
      !player.abandoned && (player.controlledSlots ?? [player.slot]).includes(playerIndex + 1)
    );

    // A legacy room may not yet have displayName on every saved player. Use
    // that player's username as the transitional fallback, never a fixed Bro
    // label, so the label still follows ownership after a takeover.
    if (owner?.id === this.options.userId) return "YOU";

    return owner?.displayName || owner?.username || `BRO ${this.players[playerIndex]?.characterId ?? playerIndex + 1}`;
  }

  /* Multiplayer Swish Effect */

  playServerSwish(score) {
    if (this.swishPlayed || !this.basketSystem) return;

    this.syncSystem?.clearStuckEffect();

    this.swishPlayed = true;
    this.swishPlaying = true;
    this.scored = true;

    /* Disable Controls */

    this.aimingSystem.setEnabled(false);

    this.throwingSystem.cancelCharge();

    this.controlSystem.enabled = false;
    this.networkSystem.pendingThrow = false;

    this.syncSystem.clearRemoteAim();

    /* Hide Original Ball */

    this.characterSystem.holdingBall.setVisible(false);

    this.ballSystem.inFlight = false;
    this.ballSystem.turnText.setVisible(false);

    this.ball.setVelocity(0, 0);
    this.ball.setAngularVelocity(0);
    this.ball.setStatic(true);
    this.ball.setVisible(false);

    /* Play Original Single Player Effect */

    this.basketSystem.completed = true;
    this.basketSystem.playSwishEffect(score);

    /* Wait Before Showing Level Result */

    this.swishTimer = this.time.delayedCall(1500, () => {
      this.swishPlaying = false;
      this.swishTimer = null;

      this.options.onSwishComplete?.(this);
    });
  }

  /* Game Loop */

  update(time, delta) {
    if (this.finished || !this.ball) return;

    this.controlSystem?.update();

    const state = this.controlSystem?.state;

    if (state?.status !== "playing" || state.match?.phase !== "playing") return;

    this.syncSystem?.update(delta);

    this.characterSystem?.update();

    if (this.controlSystem?.canControl()) {
      this.aimingSystem?.update(this.ball);
      this.throwingSystem?.update();
      this.networkSystem?.sendAim();
    }
  }

  /* Miss Effect */

  showMissEffect(x, y, reason = "MISSED") {
    const safeX = Math.max(120, Math.min(this.level.width - 120, x));
    const safeY = Math.max(65, y - 30);

    const text = this.add.text(safeX, safeY, `${reason}\n-1 BALL`, {
      fontFamily: "Barlow Condensed, Arial",
      fontSize: "28px",
      fontStyle: "bold italic",
      color: "#ff5252",
      stroke: "#08091d",
      strokeThickness: 5,
      align: "center"
    }).setOrigin(0.5).setDepth(30);

    this.tweens.add({
      targets: text,
      y: safeY - 65,
      alpha: 0,
      duration: 1000,
      ease: "Quad.easeOut",
      onComplete: () => text.destroy()
    });
  }

  showPassEffect(x, y, points = 0) {
    const label = points ? `PASS!\n+${points} PTS` : "PASS!";
    const text = this.add.text(x, y - 105, label, {
      fontFamily: "Barlow Condensed, Impact, Arial",
      fontSize: points ? "30px" : "26px",
      fontStyle: "bold italic",
      color: points ? "#4ade80" : "#ffffff",
      stroke: "#08091d",
      strokeThickness: 5,
      align: "center"
    }).setOrigin(.5).setDepth(30);

    this.tweens.add({ targets: text, y: y - 160, alpha: 0, duration: 850, ease: "Quad.easeOut", onComplete: () => text.destroy() });
  }

  /* HUD */

  updateHud() {
    const attempts = document.getElementById("attempts");
    const status = document.getElementById("game-status");

    if (attempts) {
      const value = `ATTEMPTS: ${this.attempts}`;

      if (attempts.textContent !== value) attempts.textContent = value;
    }

    if (status) {
      const value = this.level.name.toUpperCase();

      if (status.textContent !== value) status.textContent = value;
    }
  }
}
