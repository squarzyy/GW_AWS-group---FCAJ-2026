import Phaser from "phaser";
import { getLevel } from "../levels/index.js";
import { MultiplayerScene } from "./multiplayer-scene.js";

let game = null;

export function mountMultiplayerGame(parent, options) {
  destroyMultiplayerGame();

  const levelId = options.levelId ?? 1;
  const baseLevel = getLevel(levelId);

  if (!baseLevel) {
    throw new Error(`Multiplayer level ${levelId} not found.`);
  }

  const level = structuredClone(baseLevel);
  const positions = options.state?.match?.playerPositions;

  if (Array.isArray(positions) && positions.length === level.players.length) {
    level.players = level.players.map((player, index) => ({
      ...player,
      x: positions[index].x,
      y: positions[index].y,
      id: index + 1,
      character: index + 1
    }));
  }

  if (!options.socket || !options.state || !options.userId) {
    throw new Error("Missing multiplayer configuration.");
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
    scene: [new MultiplayerScene(level, options)],
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }
  };

  game = new Phaser.Game(config);

  return game;
}

/* Get Scene */

export function getMultiplayerScene() {
  return game?.scene.getScene("MultiplayerScene") ?? null;
}

/* Destroy */

export function destroyMultiplayerGame() {
  if (!game) return;

  game.destroy(true);

  game = null;
}
