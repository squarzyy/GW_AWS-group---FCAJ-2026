import Phaser from "phaser";
import { getLevel, getLevelAttempts } from "./levels/index.js";
import { preloadLevel, buildLevel } from "./systems/level-builder.js";
import { AimingSystem } from "./systems/aiming-system.js";
import { ThrowingSystem } from "./systems/throwing-system.js";
import { CatchingSystem } from "./systems/catching-system.js";
import { BallSystem } from "./systems/ball-system.js";
import { BasketSystem } from "./systems/basket-system.js";
import { MatchSystem } from "./systems/match-system.js";
import { CharacterSystem } from "./systems/character-system.js";

const DIFFICULTY_MULTIPLIERS = { easy: 1, medium: 1.5, hard: 2, insane: 2.5 };

let game;
let mountedParent = null;
let mountedLevelId = null;

/* Game Scene */

class PassMeBroScene extends Phaser.Scene {
  constructor(level) {
    super("PassMeBroScene");

    this.level = level;
  }

  preload() {
    preloadLevel(this, this.level);
  }

  create() {
    this.turn = 0;
    this.attempts = getLevelAttempts(this.level);
    this.successfulPasses = 0;
    this.passBonusRoutes = new Set();
    this.starsCollected = 0;
    this.score = 0;
    this.scored = false;
    this.finished = false;

    this.input.enabled = true;

    const map = buildLevel(this, this.level);

    this.background = map.background;
    this.ground = map.ground;
    this.platforms = map.platforms;
    this.obstacles = map.obstacles;
    this.players = map.players;
    this.hoop = map.hoop;
    this.ball = map.ball;

    /* Systems */

    this.aimingSystem = new AimingSystem(this);
    this.throwingSystem = new ThrowingSystem(this, this.aimingSystem);
    this.catchingSystem = new CatchingSystem(this);
    this.ballSystem = new BallSystem(this);
    this.basketSystem = new BasketSystem(this);
    this.matchSystem = new MatchSystem(this);
    this.characterSystem = new CharacterSystem(this);

    /* Cleanup */

    this.events.once("shutdown", () => {
      this.characterSystem?.destroy();
      this.matchSystem?.destroy();
      this.basketSystem?.destroy();
      this.catchingSystem?.destroy();
      this.throwingSystem?.destroy();
      this.aimingSystem?.destroy();
      this.ballSystem?.destroy();

      this.characterSystem = null;
      this.matchSystem = null;
      this.basketSystem = null;
      this.catchingSystem = null;
      this.throwingSystem = null;
      this.aimingSystem = null;
      this.ballSystem = null;
    });

    this.characterSystem.update();
    this.updateHud();
  }

  /* Game Loop */

  update() {
    if (this.finished || this.scored || !this.ball) return;

    // The basket sensor has priority over every other collision in the same
    // Matter tick. A bank shot that reaches the hoop is always a score.
    this.basketSystem?.update();

    if (this.finished || this.scored) {
      this.characterSystem?.update();
      return;
    }

    const interrupted = this.matchSystem?.update();

    if (interrupted) {
      if (!this.finished) {
        this.characterSystem?.update();
        this.basketSystem?.syncBall();
      }

      return;
    }

    this.catchingSystem?.update();

    if (this.finished || this.scored) {
      this.characterSystem?.update();
      return;
    }

    this.ballSystem?.update();

    if (this.finished) return;

    this.characterSystem?.update();

    if (this.ball.body.isStatic) {
      this.basketSystem?.syncBall();
    }

    this.aimingSystem?.update(this.ball);
    this.throwingSystem?.update();
  }

  /* Score */

  calculateScore() {
    const multiplier = DIFFICULTY_MULTIPLIERS[this.level.difficulty.toLowerCase()] ?? 1;

    const completionScore = 100;
    const passScore = Math.min(6, this.successfulPasses) * 100;
    const starScore = this.starsCollected * 50;
    const ballBonus = this.attempts * 50;

    return Math.round((completionScore + passScore + starScore + ballBonus) * multiplier);
  }

  /* HUD */

  updateHud() {
    document.getElementById("attempts")?.replaceChildren(`ATTEMPTS: ${this.attempts}`);
    document.getElementById("game-status")?.replaceChildren(this.level.name.toUpperCase());
    const liveScore = this.successfulPasses * 100 + this.starsCollected * 50;
    document.getElementById("live-score")?.replaceChildren(`${liveScore} PTS`);
  }

  showPassEffect(x, y, points = 0) {
    const label = points ? `PASS!\n+${points} PTS` : "PASS!";
    const text = this.add.text(x, y - 120, label, {
      fontFamily: "Barlow Condensed, Impact, Arial",
      fontSize: points ? "30px" : "26px",
      fontStyle: "bold italic",
      color: points ? "#4ade80" : "#ffffff",
      stroke: "#08091d",
      strokeThickness: 5,
      align: "center"
    }).setOrigin(.5).setDepth(30);

    this.tweens.add({ targets: text, y: y - 175, alpha: 0, duration: 850, ease: "Quad.easeOut", onComplete: () => text.destroy() });
  }

  /* Result */

  finishGame(victory, reason = "", score = 0) {
    if (this.finished) return;

    this.finished = true;
    this.scored = victory;
    this.score = victory ? score : 0;

    this.aimingSystem?.setEnabled(false);

    this.throwingSystem.charging = false;
    this.throwingSystem.clearPowerBar();

    this.ballSystem.inFlight = false;
    this.ballSystem.turnText.setVisible(false);

    this.characterSystem?.holdingBall.setVisible(false);

    this.ball.setVelocity(0, 0);
    this.ball.setAngularVelocity(0);
    this.ball.setStatic(true);
    this.ball.setVisible(false);

    this.input.enabled = false;

    const detail = { victory, reason: reason || (victory ? "LEVEL COMPLETE" : "OUT OF BALLS"), levelId: this.level.id, score: this.score, attemptsUsed: this.level.attempts - this.attempts + (victory ? 1 : 0), attemptsRemaining: this.attempts, successfulPasses: this.successfulPasses, starsCollected: this.starsCollected, timeRemaining: Math.ceil((this.matchSystem?.remainingTime ?? 0) / 1000) };

    window.dispatchEvent(new CustomEvent("pmb:game-end", { detail }));
  }
}

/* Mount Game */

export function mountSingleGame(parent, levelId = 1) {
  destroySingleGame();

  mountedParent = parent;
  mountedLevelId = levelId;

  const level = getLevel(levelId);

  if (!level) {
    const container = typeof parent === "string" ? document.getElementById(parent) : parent;

    if (container) {
      container.innerHTML = `
        <div style="padding: 60px 20px; text-align: center; color: #fff;">
          <h2>LEVEL ${String(levelId).padStart(2, "0")}</h2>
          <p>COMING SOON</p>
        </div>
      `;
    }

    return;
  }

  const config = {
    type: Phaser.AUTO,
    parent,
    width: level.width,
    height: level.height,
    backgroundColor: "#08091d",
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    physics: { default: "matter", matter: { gravity: { y: 1.05 }, debug: false } },
    scene: [new PassMeBroScene(level)],
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }
  };

  game = new Phaser.Game(config);
}

/* Restart Game */

export function restartSingleGame() {
  const overlay = document.getElementById("game-overlay");

  if (overlay) {
    overlay.hidden = true;
    overlay.innerHTML = "";
  }

  // Recreate the Phaser instance instead of restarting its existing scene.
  // Matter collision listeners can otherwise survive a scene restart and
  // leave the replayed offline game stuck.
  const parent = mountedParent;
  const levelId = mountedLevelId;

  if (!parent || !levelId) return;

  destroySingleGame();

  requestAnimationFrame(() => mountSingleGame(parent, levelId));
}

/* Destroy Game */

export function destroySingleGame() {
  if (game) {
    game.destroy(true);
    game = undefined;
  }
}
