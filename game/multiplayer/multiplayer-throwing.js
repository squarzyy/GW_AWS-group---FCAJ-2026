import { ThrowingSystem } from "../systems/throwing-system.js";

export class MultiplayerThrowingSystem extends ThrowingSystem {
  constructor(scene, aimingSystem) {
    super(scene, aimingSystem);
  }

  /* Charging */

  startCharge(pointer) {
    if (!this.scene.controlSystem?.canControl()) return;

    if (pointer.button !== 0 || this.charging) return;

    this.scene.characterSystem?.update();

    if (!this.aimingSystem.lock(this.scene.ball)) return;

    super.startCharge(pointer);
  }

  /* Release */

  releaseThrow(pointer) {
    if (!this.charging || pointer.button !== 0) return;

    const scene = this.scene;

    if (!scene.controlSystem?.canControl()) {
      this.cancelCharge();
      return;
    }

    this.power = this.calculatePower();
    this.charging = false;

    this.clearPowerBar();

    const path = this.aimingSystem.getPath();
    const direction = this.aimingSystem.getDirection();
    const angle = this.aimingSystem.getAngle();

    if (path.length < 2) {
      this.aimingSystem.unlock();
      return;
    }

    const payload = {
      playerIndex: scene.turn,
      direction,
      angle,
      power: this.power,
      speed: this.getLaunchSpeed(this.power),
      curve: this.aimingSystem.curve,
      distance: this.aimingSystem.distance,
      path
    };

    this.aimingSystem.setEnabled(false);

    const sent = scene.networkSystem?.requestThrow(payload);

    if (!sent) {
      scene.controlSystem.enabled = false;
      scene.controlSystem.update();
    }
  }

  /* Cancel */

  cancelCharge() {
    this.charging = false;
    this.power = 0;
    this.lastPercent = -1;

    this.clearPowerBar();
    this.aimingSystem.unlock();
  }

  /* Update */

  update() {
    if (!this.scene.controlSystem?.canControl()) {
      if (this.charging) this.cancelCharge();

      return;
    }

    super.update();
  }
}