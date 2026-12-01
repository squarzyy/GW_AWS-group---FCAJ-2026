import { CharacterSystem } from "../systems/character-system.js";

const VALID_DIRECTIONS = ["front", "left", "right"];

export class MultiplayerCharacterSystem extends CharacterSystem {
  constructor(scene) {
    super(scene);

    this.remoteDirections = new Map();
    this.lastDirection = null;
    this.lastPlayerIndex = null;
  }

  /* Remote Direction */

  setRemoteDirection(index, direction) {
    if (!VALID_DIRECTIONS.includes(direction)) return;

    this.remoteDirections.set(index, direction);
  }

  /* Direction Override */

  getDirection(player) {
    const scene = this.scene;
    const index = player.playerIndex;

    if (scene.controlSystem?.canControl()) {
      const direction = super.getDirection(player);

      if (this.lastDirection !== direction || this.lastPlayerIndex !== index) {
        this.lastDirection = direction;
        this.lastPlayerIndex = index;

        scene.networkSystem?.sendDirection(index, direction);
      }

      return direction;
    }

    return this.remoteDirections.get(index) ?? player.direction ?? "front";
  }

  /* Update */

  update() {
    const scene = this.scene;
    const ballState = scene.controlSystem?.state?.match?.ball?.state;

    if (ballState !== "held") {
      this.holdingBall.setVisible(false);
      return;
    }

    super.update();
  }

  /* Cleanup */

  destroy() {
    this.remoteDirections.clear();

    super.destroy();
  }
}