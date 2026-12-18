const ASSET_PATH = "/assets/pass_me_bro/textures/";
const CHARACTER_PATH = `${ASSET_PATH}character/`;
const PROP_PATH = `${ASSET_PATH}prop/`;
import { preloadGameSounds } from "./game-sound.js";

const PLAYER_HEIGHT = 110;
const BASKET_HEIGHT = 340;
const BALL_SIZE = 45;
const COURT_GROUND_TINT = 0x1a4278;
const GROUND_TINT = 0xa85f38;
const GROUND_BRICK_WIDTH = 256;

const BRO_FILTERS = {
  1: "sepia(1) saturate(4.5) hue-rotate(165deg) brightness(.88) contrast(1.08)",
  2: "sepia(1) saturate(4.5) hue-rotate(345deg) brightness(.88) contrast(1.08)",
  3: "sepia(1) saturate(4.5) hue-rotate(220deg) brightness(.88) contrast(1.08)",
  4: "sepia(1) saturate(4.5) hue-rotate(185deg) brightness(.88) contrast(1.08)",
  5: "sepia(.9) saturate(3.1) hue-rotate(75deg) brightness(.80) contrast(1.06)",
  6: "sepia(1) saturate(4.5) hue-rotate(275deg) brightness(.88) contrast(1.08)"
};

// Kept in sync with the multiplayer lobby and squad portrait filters.
export function getBroFilter(characterId) {
  return BRO_FILTERS[characterId] ?? "none";
}

export function getBroTexture(scene, sourceKey, characterId) {
  const filter = getBroFilter(characterId);
  if (filter === "none") return sourceKey;

  const textureKey = `${sourceKey}_bro-${characterId}`;
  if (scene.textures.exists(textureKey)) return textureKey;

  const source = scene.textures.get(sourceKey)?.getSourceImage();
  if (!source) return sourceKey;

  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;

  const context = canvas.getContext("2d");
  if (!context) return sourceKey;

  context.imageSmoothingEnabled = false;
  context.filter = filter;
  context.drawImage(source, 0, 0);
  context.filter = "none";

  scene.textures.addCanvas(textureKey, canvas);
  return textureKey;
}

const textures = { ball: `${PROP_PATH}ball.png`, basket: `${PROP_PATH}basket_v2.png`, brick: `${PROP_PATH}brick.png`, rebrick: `${PROP_PATH}rebrick.png`, crate: `${PROP_PATH}crate.png`, barrel: `${PROP_PATH}barrel.png` };

const DIRECTIONS = ["front", "left", "right"];
const ACTIONS = ["idle", "throwing"];

for (let id = 1; id <= 6; id++) {
  for (const direction of DIRECTIONS) {
    for (const action of ACTIONS) {
      const key = `p${id}_${direction}_${action}`;
      textures[key] = `${CHARACTER_PATH}character_${id}_${direction}_${action}.png`;
    }
  }
}

for (const direction of DIRECTIONS) {
  textures[`ball_${direction}_holding`] = `${CHARACTER_PATH}ball_${direction}_holding.png`;
}

textures.hand_left_throwing = `${CHARACTER_PATH}left_throwing.png`;
textures.hand_right_throwing = `${CHARACTER_PATH}right_throwing.png`;


export function preloadLevel(scene, level) {
  preloadGameSounds(scene);

  const backgroundKey = `background-${level.id}`;

  if (!scene.textures.exists(backgroundKey)) {
    scene.load.image(backgroundKey, level.background);
  }

  Object.entries({ ...textures, ...level.textures }).forEach(([key, url]) => {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, url);
    }
  });
}


function buildBackground(scene, level) {
  return scene.add.image(0, 0, `background-${level.id}`)
    .setOrigin(0, 0)
    .setDisplaySize(level.width, level.height)
    .setDepth(0);
}


function buildGround(scene, level) {
  const groundHeight = level.height - level.groundY;
  const brickWidth = level.groundBrickWidth ?? GROUND_BRICK_WIDTH;
  const ground = scene.add.container(0, 0).setDepth(1);

  for (let x = 0; x < level.width; x += brickWidth) {
    const width = Math.min(brickWidth, level.width - x);
    const brick = scene.add.image(x + width / 2, level.groundY + groundHeight / 2, "rebrick")
      .setDisplaySize(width + (level.groundOverflow ?? 0), groundHeight)
      .setTint(level.groundTint ?? GROUND_TINT);

    ground.add(brick);
  }

  const body = scene.matter.add.rectangle(level.width / 2, level.groundY + groundHeight / 2, level.width, groundHeight, { isStatic: true, friction: 0.8, label: "ground" });

  return { ground, body };
}


function buildPlatforms(scene, level) {
  return level.platforms.map(platform => {
    // A platform is one large block, not a repeated wall of small bricks.
    const image = scene.add.image(platform.x, platform.y, platform.texture || "brick")
      .setDisplaySize(platform.width, platform.height)
      .setTint(platform.tint ?? level.stairTint ?? COURT_GROUND_TINT)
      .setDepth(2);

    const body = scene.matter.add.rectangle(platform.x, platform.y, platform.width, platform.height, { isStatic: true, friction: 0.8, label: "platform" });

    return { image, body };
  });
}


function buildObstacles(scene, level) {
  return level.obstacles.map(obstacle => {
    const image = scene.add.image(obstacle.x, obstacle.y, obstacle.type)
      .setDisplaySize(obstacle.width, obstacle.height)
      .setTint(obstacle.tint ?? 0xffffff)
      .setDepth(3);

    const body = scene.matter.add.rectangle(obstacle.x, obstacle.y, obstacle.width, obstacle.height, { isStatic: true, friction: 0.6, restitution: 0.3, label: obstacle.type });

    return { image, body };
  });
}


function buildPlayers(scene, level) {
  return level.players.map((player, index) => {
    const sourceKey = `p${player.character}_front_idle`;
    const sprite = scene.add.image(player.x, player.y, getBroTexture(scene, sourceKey, player.character))
      .setOrigin(0.5, 1)
      .setDepth(5);

    sprite.setScale(PLAYER_HEIGHT / sprite.height);

    sprite.characterId = player.character;
    sprite.playerIndex = index;
    sprite.characterHeight = PLAYER_HEIGHT;
    sprite.baseWidth = sprite.displayWidth;
    sprite.direction = "front";
    sprite.characterState = "idle";

    const hitboxWidth = sprite.displayWidth * 0.75;
    const hitboxHeight = sprite.displayHeight * 0.9;

    sprite.catchBody = scene.matter.add.rectangle(sprite.x, sprite.y - hitboxHeight / 2, hitboxWidth, hitboxHeight, { isStatic: true, isSensor: true, label: `player-${index + 1}` });

    return sprite;
  });
}


function buildBasket(scene, level) {
  const basket = scene.add.image(level.basket.x, level.groundY, "basket")
    .setOrigin(0.5, 1)
    .setDepth(4);

  basket.setScale(BASKET_HEIGHT / basket.height);

  return basket;
}


export function getHoldingPosition(player) {
  const width = player.baseWidth || player.displayWidth;
  const height = player.characterHeight || player.displayHeight;

  const offsets = { left: -0.42, front: 0, right: 0.42 };
  const offset = offsets[player.direction] ?? 0;

  return { x: player.x + width * offset, y: player.y - height * 0.45 };
}


function buildBall(scene, player) {
  const position = getHoldingPosition(player);

  const ball = scene.matter.add.image(position.x, position.y, "ball", null, { restitution: 0.65, frictionAir: 0.012, label: "ball" });

  ball.setDisplaySize(BALL_SIZE, BALL_SIZE);
  ball.setCircle(BALL_SIZE / 2, { label: "ball", restitution: 0.65, frictionAir: 0.012 });
  ball.setDepth(6);
  ball.setStatic(true);

  return ball;
}


export function buildLevel(scene, level) {
  scene.matter.world.setBounds(0, 0, level.width, level.height);
  Object.values(scene.matter.world.walls ?? {}).forEach(wall => {
    wall.label = "boundary";
  });

  const background = buildBackground(scene, level);
  const ground = buildGround(scene, level);
  const platforms = buildPlatforms(scene, level);
  const obstacles = buildObstacles(scene, level);
  const players = buildPlayers(scene, level);
  const hoop = buildBasket(scene, level);
  const ball = buildBall(scene, players[0]);

  return { background, ground, platforms, obstacles, players, hoop, ball };
}
