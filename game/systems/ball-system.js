import { getHoldingPosition } from "./level-builder.js";

export class BallSystem {
  constructor(scene) {
    this.scene = scene;
    this.inFlight = false;
    this.hasRebounded = false;

    this.turnText = scene.add.text(0, 0, "", { fontFamily: "Arial", fontSize: "15px", fontStyle: "bold", color: "#ffc43c", stroke: "#08091d", strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(15);

    this.holdBall(0);
  }

  /* Holding */

  holdBall(playerIndex) {
    const scene = this.scene;
    const player = scene.players[playerIndex];
    const ball = scene.ball;

    if (!player || !ball || scene.finished) return;

    const position = getHoldingPosition(player);

    ball.setVelocity(0, 0);
    ball.setAngularVelocity(0);
    ball.setStatic(true);
    ball.setPosition(position.x, position.y);
    ball.setRotation(0);
    ball.setVisible(true);

    scene.turn = playerIndex;

    this.inFlight = false;
    this.hasRebounded = false;

    this.turnText.setPosition(player.x, player.y - player.displayHeight - 12);
    this.turnText.setText(scene.getDisplayNameForPosition?.(playerIndex) ?? `BRO ${player.characterId ?? playerIndex + 1}`);
    this.turnText.setVisible(true);

    scene.aimingSystem?.setEnabled(true);

    scene.updateHud();
  }

  /* Flight */

  startFlight() {
    this.inFlight = true;
    this.hasRebounded = false;
    this.turnText.setVisible(false);
  }

  update() {
    const scene = this.scene;
    const ball = scene.ball;

    if (scene.finished || scene.scored || !ball?.body) return;

    if (ball.body.isStatic) return;

    if (!this.inFlight) {
      this.startFlight();
    }
  }

  /* Failed Attempt */

  loseBall() {
    const scene = this.scene;

    if (scene.finished || !this.inFlight) return;

    this.inFlight = false;

    scene.attempts = Math.max(0, scene.attempts - 1);

    scene.ball.setVelocity(0, 0);
    scene.ball.setAngularVelocity(0);
    scene.ball.setStatic(true);
    scene.ball.setVisible(false);

    this.turnText.setVisible(false);

    scene.aimingSystem?.setEnabled(false);
    scene.catchingSystem?.reset();

    scene.updateHud();

    if (scene.attempts <= 0) {
      scene.finishGame(false);
      return;
    }

    this.holdBall(0);
  }

  /* Cleanup */

  destroy() {
    if (this.turnText?.scene) this.turnText.destroy();

    this.inFlight = false;
  }
}
