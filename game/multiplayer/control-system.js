export class ControlSystem {
  constructor(scene, userId) {
    this.scene = scene;
    this.userId = userId;
    this.state = null;
    this.enabled = false;
  }

  setState(state) {
    this.state = state;
  }

  getPlayer() {
    return this.state?.players?.find(player => player.id === this.userId);
  }

  getControlledSlots() {
    const player = this.getPlayer();

    if (!player) return [];

    return player.controlledSlots ?? [player.slot];
  }

  getControlledIndexes() {
    return this.getControlledSlots().map(slot => slot - 1);
  }

  controlsPlayer(index) {
    return this.getControlledIndexes().includes(index);
  }

  /* Permission */

  canControl() {
    const scene = this.scene;
    const player = this.getPlayer();
    const match = this.state?.match;

    if (!player || player.connected === false) return false;
    if (this.state?.status !== "playing") return false;
    if (match?.phase !== "playing") return false;
    if (match?.ball?.state !== "held") return false;
    if (match.ball.holderId !== this.userId) return false;
    if (!scene.networkSystem?.socket?.connected) return false;
    if (scene.networkSystem?.pendingThrow) return false;
    if (scene.finished || scene.scored) return false;
    if (!scene.ball?.body?.isStatic) return false;
    if (!this.controlsPlayer(scene.turn)) return false;

    return true;
  }

  /* Update */

  update() {
    const allowed = this.canControl();

    if (allowed === this.enabled) return;

    this.enabled = allowed;

    this.scene.aimingSystem?.setEnabled(allowed);

    if (!allowed) {
      this.scene.throwingSystem?.cancelCharge();
    }
  }

  /* Cleanup */

  destroy() {
    this.enabled = false;
    this.state = null;
  }
}