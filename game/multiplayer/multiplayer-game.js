import Phaser from "phaser";
import { getLevel } from "../levels/index.js";
import { MultiplayerScene } from "./multiplayer-scene.js";

let game = null;
let resizeObserver = null;
let resizeFrame = null;

/**
 * Phaser's FIT mode recalculates on window resize, but the multiplayer board
 * can also change size when the surrounding grid/sidebar changes. Observe the
 * actual parent so every player sees the largest 16:9 board that fits in the
 * available space.
 */
function watchGameSize(parent) {
  const element = typeof parent === "string" ? document.getElementById(parent) : parent;

  if (!element) return;

  const refreshScale = () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = null;

      if (game && element.clientWidth > 0 && element.clientHeight > 0) {
        game.scale.getParentBounds();
        game.scale.refresh();
      }
    });
  };

  resizeObserver = new ResizeObserver(refreshScale);
  resizeObserver.observe(element);
  refreshScale();
}

export function mountMultiplayerGame(parent, options) {
  destroyMultiplayerGame();

  const levelId = options.levelId ?? 1;
  const baseLevel = getLevel(levelId);

  if (!baseLevel) {
    throw new Error(`Multiplayer level ${levelId} not found.`);
  }

  const level = structuredClone(baseLevel);
  const positions = options.state?.match?.playerPositions;
  const broPositions = options.state?.match?.broPositions;

  if (Array.isArray(positions) && positions.length === level.players.length) {
    level.players = level.players.map((player, index) => ({
      ...player,
      x: positions[index].x,
      y: positions[index].y,
      id: index + 1,
      character: Number.isInteger(broPositions?.[index]) ? broPositions[index] : index + 1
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
  watchGameSize(parent);

  return game;
}

/* Get Scene */

export function getMultiplayerScene() {
  return game?.scene.getScene("MultiplayerScene") ?? null;
}

/* Destroy */

export function destroyMultiplayerGame() {
  resizeObserver?.disconnect();
  resizeObserver = null;

  if (resizeFrame !== null) {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = null;
  }

  if (!game) return;

  game.destroy(true);

  game = null;
}
