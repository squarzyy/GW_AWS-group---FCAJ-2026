import { getHoldingPosition } from "../systems/level-builder.js";

export class SyncSystem {
  constructor(scene) {
    this.scene = scene;

    this.targetBall = null;
    this.lastSequence = -1;
    this.remoteAim = [];

    this.graphics = scene.add.graphics().setDepth(10);
  }

  /* Server Snapshot */

  applySnapshot(snapshot) {
    const scene = this.scene;

    if (scene.finished) return;

    if (!Number.isInteger(snapshot.sequence)) return;
    if (snapshot.sequence <= this.lastSequence) return;

    this.lastSequence = snapshot.sequence;

    if (Number.isInteger(snapshot.turnIndex) && snapshot.turnIndex >= 0 && snapshot.turnIndex < scene.players.length) {
      scene.turn = snapshot.turnIndex;
    }

    if (Number.isFinite(snapshot.attempts)) {
      scene.attempts = snapshot.attempts;
    }

    if (Number.isFinite(snapshot.remainingTime)) {
      this.updateTimer(snapshot.remainingTime);
    }

    if (snapshot.ball) {
      this.applyBall(snapshot.ball);
    }

    scene.controlSystem?.update();

    scene.updateHud();
  }

  /* Ball State */

  applyBall(data) {
    const scene = this.scene;
    const ball = scene.ball;

    if (!ball?.body) return;

    if (data.state === "held") {
      this.clearStuckEffect();
      this.targetBall = null;

      const player = scene.players[scene.turn];

      if (!player) return;

      const position = getHoldingPosition(player);

      ball.setStatic(true);
      ball.setVelocity(0, 0);
      ball.setPosition(position.x, position.y);
      ball.setRotation(0);

      scene.ballSystem.inFlight = false;

      scene.ballSystem.turnText
        .setPosition(player.x, player.y - player.displayHeight - 12)
        .setText(scene.getDisplayNameForPosition?.(scene.turn) ?? `BRO ${player.characterId ?? scene.turn + 1}`)
        .setVisible(true);

      return;
    }

    if (data.state === "inFlight") {
      if (!Number.isFinite(data.x) || !Number.isFinite(data.y)) return;

      ball.setStatic(true);
      ball.setVisible(true);

      scene.ballSystem.inFlight = true;
      scene.ballSystem.turnText.setVisible(false);

      this.targetBall = {
        x: data.x,
        y: data.y,
        rotation: Number.isFinite(data.rotation) ? data.rotation : 0
      };

      scene.characterSystem?.holdingBall.setVisible(false);

      this.clearRemoteAim();

      return;
    }

    if (data.state === "hidden") {
      this.clearStuckEffect();
      this.targetBall = null;

      ball.setVisible(false);

      scene.characterSystem?.holdingBall.setVisible(false);
    }
  }

  /* Interpolation */

  update(delta) {
    if (!this.targetBall) return;

    const ball = this.scene.ball;
    const target = this.targetBall;
    const alpha = 1 - Math.exp(-delta / 35);

    const x = ball.x + (target.x - ball.x) * alpha;
    const y = ball.y + (target.y - ball.y) * alpha;

    ball.setPosition(x, y);
    ball.setRotation(target.rotation);
  }

  /* Remote Aim */

  setRemoteAim(data) {
    const scene = this.scene;

    if (scene.controlSystem?.canControl()) {
      this.clearRemoteAim();
      return;
    }

    if (scene.controlSystem?.state?.status !== "playing") return;
    if (scene.controlSystem?.state?.match?.ball?.state !== "held") return;
    if (data.playerIndex !== scene.turn) return;

    this.remoteAim = Array.isArray(data.path) ? data.path.filter(point => Number.isFinite(point.x) && Number.isFinite(point.y)) : [];

    this.drawRemoteAim();
  }

  drawRemoteAim() {
    this.graphics.clear();

    if (this.remoteAim.length < 2) return;

    let accumulated = 0;
    let nextDot = 14;

    for (let i = 1; i < this.remoteAim.length; i++) {
      const previous = this.remoteAim[i - 1];
      const current = this.remoteAim[i];
      const distance = Math.hypot(current.x - previous.x, current.y - previous.y);

      if (distance <= 0) continue;

      while (nextDot <= accumulated + distance) {
        const ratio = (nextDot - accumulated) / distance;

        const x = previous.x + (current.x - previous.x) * ratio;
        const y = previous.y + (current.y - previous.y) * ratio;

        this.graphics.fillStyle(0xffffff, .65);
        this.graphics.fillCircle(x, y, 3);

        nextDot += 14;
      }

      accumulated += distance;
    }
  }

  clearRemoteAim() {
    this.remoteAim = [];

    this.graphics.clear();
  }

  /* Clear Stuck Effect */

  clearStuckEffect() {
    this.stuckTimers?.forEach(timer => timer.remove(false));
    this.stuckTimers = [];

    if (this.stuckLabel) {
      this.scene.tweens.killTweensOf(this.stuckLabel);
      this.stuckLabel.destroy();
      this.stuckLabel = null;
    }
  }

  showStuckEffect(x, y, duration = 3000) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;

    const scene = this.scene;
    this.stuckLabel?.destroy();
    this.stuckTimers?.forEach(timer => timer.remove(false));
    this.stuckTimers = [];

    const label = scene.add.text(x, y - 48, "3", {
      fontFamily: "Barlow Condensed, Impact, sans-serif",
      fontSize: "48px",
      fontStyle: "bold",
      color: "#ffffff",
      stroke: "#17101c",
      strokeThickness: 6
    }).setOrigin(.5).setDepth(13);
    this.stuckLabel = label;

    [3, 2, 1].forEach((number, index) => {
      const timer = scene.time.delayedCall(index * 1000, () => {
        if (!label.active) return;

        label.setText(String(number));
        label.setAlpha(1).setScale(.65);

        scene.tweens.add({ targets: label, alpha: 0, scale: 1.25, duration: 420, ease: "Quad.out" });
      });

      this.stuckTimers.push(timer);
    });

    this.stuckTimers.push(scene.time.delayedCall(duration, () => {
      label.destroy();
      if (this.stuckLabel === label) this.stuckLabel = null;
    }));
  }

  /* Timer */

  updateTimer(remainingTime) {
    const timer = document.getElementById("match-timer");

    if (!timer) return;

    const seconds = Math.max(0, Math.ceil(remainingTime / 1000));
    const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
    const remaining = String(seconds % 60).padStart(2, "0");

    timer.textContent = `${minutes}:${remaining}`;
    timer.style.color = seconds <= 10 ? "#ff5252" : seconds <= 20 ? "#ffc43c" : "#ffffff";
  }

  /* Cleanup */

  destroy() {
    this.clearStuckEffect();

    if (this.graphics?.scene) this.graphics.destroy();

    this.remoteAim = [];
    this.targetBall = null;
  }
}
