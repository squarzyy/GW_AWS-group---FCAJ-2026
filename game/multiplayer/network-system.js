const AIM_INTERVAL = 80;
import { playGameSound } from "../systems/game-sound.js";

export class NetworkSystem {
  constructor(scene, socket, roomCode) {
    this.scene = scene;
    this.socket = socket;
    this.roomCode = roomCode;

    this.listeners = [];
    this.pendingThrow = false;
    this.lastAimSent = 0;

    this.registerEvents();
  }


  listen(event, handler) {
    this.socket.on(event, handler);

    this.listeners.push({ event, handler });
  }

  registerEvents() {
    this.listen("player:direction", data => {
      if (data.code !== this.roomCode) return;

      this.scene.characterSystem?.setRemoteDirection(data.playerIndex, data.direction);
    });

    this.listen("player:aim", data => {
      if (data.code !== this.roomCode) return;

      this.scene.syncSystem?.setRemoteAim(data);
    });

    this.listen("throw:accepted", data => {
      const scene = this.scene;
      const match = scene.controlSystem?.state?.match;

      if (data.code !== this.roomCode || data.matchId !== match?.id || data.currentLevel !== match?.currentLevel) return;

      const player = scene.players[data.playerIndex];

      if (player) {
        scene.turn = data.playerIndex;

        scene.characterSystem.setState(player, "holding", data.facing);
        scene.characterSystem.setRemoteDirection(data.playerIndex, data.facing);
        scene.characterSystem.playThrow();
      }

      scene.aimingSystem?.setEnabled(false);
      scene.throwingSystem?.cancelCharge();
      scene.syncSystem?.clearRemoteAim();

      this.pendingThrow = false;
    });

    this.listen("throw:rejected", data => {
      if (data.code !== this.roomCode) return;

      this.resetPendingThrow();
    });

    this.listen("room:error", () => {
      if (this.pendingThrow) this.resetPendingThrow();
    });

    this.listen("star:collected", data => {
      const match = this.scene.controlSystem?.state?.match;

      if (data.code !== this.roomCode || data.currentLevel !== match?.currentLevel) return;

      this.scene.starSystem?.collect(data.id, data.points);
    });

    this.listen("ball:lost", data => {
      const match = this.scene.controlSystem?.state?.match;

      if (data.code !== this.roomCode || data.currentLevel !== match?.currentLevel) return;

      this.scene.showMissEffect(data.x, data.y, data.reason);

      if (data.reason === "GROUND HIT" || data.reason === "AIRBALL") {
        playGameSound(this.scene, "bounce", .78);
      }
    });

    this.listen("rim:hit", data => {
      const match = this.scene.controlSystem?.state?.match;

      if (data.code !== this.roomCode || data.currentLevel !== match?.currentLevel) return;

      playGameSound(this.scene, "rim", .68);
    });

    this.listen("ball:bounced", data => {
      const match = this.scene.controlSystem?.state?.match;

      if (data.code !== this.roomCode || data.currentLevel !== match?.currentLevel) return;

      playGameSound(this.scene, "bounce", .78);
    });

    this.listen("pass:completed", data => {
      const match = this.scene.controlSystem?.state?.match;

      if (data.code !== this.roomCode || data.currentLevel !== match?.currentLevel) return;

      const receiver = this.scene.players[data.to];

      if (data.from !== data.to) playGameSound(this.scene, "catch", .72);
      if (receiver && data.points > 0) this.scene.showPassEffect(receiver.x, receiver.y, data.points);
    });

    this.listen("disconnect", () => {
      this.pendingThrow = false;

      this.scene.controlSystem?.update();
      this.scene.syncSystem?.clearRemoteAim();
    });
  }


  emit(event, payload = {}, volatile = false) {
    if (!this.socket?.connected) return false;

    const transport = volatile ? this.socket.volatile : this.socket;

    transport.emit(event, { ...payload, code: this.roomCode });

    return true;
  }


  sendDirection(playerIndex, direction) {
    return this.emit("player:direction", { playerIndex, direction });
  }


  sendAim() {
    const scene = this.scene;

    if (!scene.controlSystem?.canControl()) return;

    const now = performance.now();

    if (now - this.lastAimSent < AIM_INTERVAL) return;

    this.lastAimSent = now;

    const path = scene.aimingSystem.getPath();

    const points = path.filter((_, index) => index % 6 === 0 || index === path.length - 1);

    this.emit("player:aim", {
      playerIndex: scene.turn,
      angle: scene.aimingSystem.getAngle(),
      power: scene.throwingSystem.power,
      path: points
    }, true);
  }


  requestThrow(payload) {
    if (this.pendingThrow || !this.socket?.connected) return false;

    this.pendingThrow = true;

    const sent = this.emit("throw:request", payload);

    if (!sent) this.resetPendingThrow();

    return sent;
  }

  resetPendingThrow() {
    this.pendingThrow = false;

    const control = this.scene.controlSystem;

    if (control) {
      control.enabled = false;

      control.update();
    }
  }


  destroy() {
    for (const { event, handler } of this.listeners) {
      this.socket.off(event, handler);
    }

    this.listeners = [];
    this.pendingThrow = false;
  }
}
