import Matter from "matter-js";
import { StarManager } from "./star.manager.js";

const { Engine, Bodies, Body, Composite, Events } = Matter;

const PLAYER_HEIGHT = 110;
const DEFAULT_PLAYER_WIDTH = 80;

const BALL_RADIUS = 22.5;
const MIN_SPEED = 4;
const MAX_SPEED = 28;

const RIM_WIDTH = 84;
const WALL_SIZE = 64;

const FIXED_DELTA = 1000 / 60;
const STUCK_DURATION = 3_000;
const STUCK_SPEED = 1.5;

const DIRECTIONS = ["front", "left", "right"];

/* Multiplayer Physics */

export class PhysicsManager {
  constructor(level) {
    this.level = level;

    this.engine = Engine.create();
    this.world = this.engine.world;

    this.engine.gravity.y = 1.05;

    this.players = [];
    this.ball = null;
    this.ground = null;

    this.turnIndex = 0;
    this.inFlight = false;
    this.paused = false;
    this.destroyed = false;

    this.pendingGround = false;
    this.pendingCatch = null;
    this.pendingStars = new Set();
    // A Bro cannot immediately catch their own throw. Once the ball has
    // bounced from a level object, however, it becomes a catchable rebound.
    this.hasRebounded = false;
    this.stuckSurface = false;
    this.stuckElapsed = 0;
    this.stuckAnnounced = false;

    this.previousPosition = null;

    this.buildWorld();

    this.starManager = new StarManager(this.world, level);

    this.onCollision = this.handleCollision.bind(this);

    Events.on(this.engine, "collisionStart", this.onCollision);

    this.holdBall(0);
  }

  /* ======================================
     WORLD
  ====================================== */

  buildWorld() {
    this.buildBoundaries();
    this.buildGround();
    this.buildPlatforms();
    this.buildObstacles();
    this.buildPlayers();
    this.buildBall();
  }

  buildBoundaries() {
    const { width, height } = this.level;
    const half = WALL_SIZE / 2;

    const options = { isStatic: true, label: "boundary" };

    const walls = [
      Bodies.rectangle(-half, height / 2, WALL_SIZE, height + WALL_SIZE * 2, options),
      Bodies.rectangle(width + half, height / 2, WALL_SIZE, height + WALL_SIZE * 2, options),
      Bodies.rectangle(width / 2, -half, width, WALL_SIZE, options),
      Bodies.rectangle(width / 2, height + half, width, WALL_SIZE, options)
    ];

    Composite.add(this.world, walls);
  }

  buildGround() {
    const { width, height, groundY } = this.level;
    const groundHeight = height - groundY;

    this.ground = Bodies.rectangle(width / 2, groundY + groundHeight / 2, width, groundHeight, { isStatic: true, friction: 0.8, label: "ground" });

    Composite.add(this.world, this.ground);
  }

  buildPlatforms() {
    const bodies = this.level.platforms.map(platform =>
      Bodies.rectangle(platform.x, platform.y, platform.width, platform.height, { isStatic: true, friction: 0.8, label: "platform" })
    );

    Composite.add(this.world, bodies);
  }

  buildObstacles() {
    const bodies = this.level.obstacles.map(obstacle =>
      Bodies.rectangle(obstacle.x, obstacle.y, obstacle.width, obstacle.height, { isStatic: true, friction: 0.6, restitution: 0.3, label: obstacle.type })
    );

    Composite.add(this.world, bodies);
  }

  /* ======================================
     PLAYERS
  ====================================== */

  buildPlayers() {
    this.players = this.level.players.map((player, index) => {
      const width = player.physicsWidth ?? DEFAULT_PLAYER_WIDTH;
      const hitboxWidth = width * 0.75;
      const hitboxHeight = PLAYER_HEIGHT * 0.9;

      const catchBody = Bodies.rectangle(player.x, player.y - hitboxHeight / 2, hitboxWidth, hitboxHeight, { isStatic: true, isSensor: true, label: `player-${index + 1}` });

      Composite.add(this.world, catchBody);

      return {
        ...player,
        playerIndex: index,
        width,
        height: PLAYER_HEIGHT,
        direction: "front",
        catchBody
      };
    });
  }

  /* ======================================
     BALL
  ====================================== */

  buildBall() {
    const player = this.players[0];

    this.ball = Bodies.circle(player.x, player.y - PLAYER_HEIGHT * 0.45, BALL_RADIUS, { restitution: 0.65, frictionAir: 0.012, label: "ball" });

    Composite.add(this.world, this.ball);

    Body.setStatic(this.ball, true);
  }

  getHoldingPosition(player) {
    const offsets = { left: -0.42, front: 0, right: 0.42 };
    const offset = offsets[player.direction] ?? 0;

    return {
      x: player.x + player.width * offset,
      y: player.y - player.height * 0.45
    };
  }

  holdBall(playerIndex) {
    const player = this.players[playerIndex];

    if (!player || this.destroyed) return false;

    const position = this.getHoldingPosition(player);

    Body.setStatic(this.ball, true);
    Body.setVelocity(this.ball, { x: 0, y: 0 });
    Body.setAngularVelocity(this.ball, 0);
    Body.setPosition(this.ball, position);
    Body.setAngle(this.ball, 0);

    this.turnIndex = playerIndex;
    this.inFlight = false;

    this.pendingCatch = null;
    this.pendingGround = false;
    this.pendingStars.clear();
    this.hasRebounded = false;
    this.stuckSurface = false;
    this.stuckElapsed = 0;
    this.stuckAnnounced = false;

    this.previousPosition = { ...position };

    return true;
  }

  /* ======================================
     CHARACTER DIRECTION
  ====================================== */

  setDirection(playerIndex, direction) {
    if (this.destroyed || this.paused || this.inFlight) return false;

    if (playerIndex !== this.turnIndex) return false;
    if (!DIRECTIONS.includes(direction)) return false;

    const player = this.players[playerIndex];

    if (!player) return false;

    player.direction = direction;

    Body.setPosition(this.ball, this.getHoldingPosition(player));

    this.previousPosition = { ...this.ball.position };

    return true;
  }

  /* ======================================
     THROW
  ====================================== */

  throwBall({ playerIndex, angle, power }) {
    if (this.destroyed || this.paused || this.inFlight) {
      throw new Error("Ball is not available.");
    }

    if (playerIndex !== this.turnIndex) {
      throw new Error("Invalid player turn.");
    }

    if (!Number.isFinite(angle) || !Number.isFinite(power)) {
      throw new Error("Invalid throw data.");
    }

    if (angle < -Math.PI || angle > Math.PI || power < 0 || power > 1) {
      throw new Error("Invalid angle or power.");
    }

    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;

    const facing = direction.x < -0.1 ? "left" : direction.x > 0.1 ? "right" : "front";

    this.setDirection(playerIndex, facing);

    this.pendingGround = false;
    this.pendingCatch = null;
    this.pendingStars.clear();
    this.hasRebounded = false;

    Body.setStatic(this.ball, false);

    Body.setVelocity(this.ball, {
      x: direction.x * speed,
      y: direction.y * speed
    });

    Body.setAngularVelocity(this.ball, direction.x * 0.15);

    this.inFlight = true;
    this.previousPosition = { ...this.ball.position };

    return {
      playerIndex,
      angle,
      power,
      direction,
      speed,
      facing
    };
  }

  /* ======================================
     COLLISIONS
  ====================================== */

  handleCollision(event) {
    if (!this.inFlight || this.destroyed) return;

    for (const pair of event.pairs) {
      const bodyA = pair.bodyA;
      const bodyB = pair.bodyB;

      const otherBody = bodyA === this.ball ? bodyB : bodyB === this.ball ? bodyA : null;

      if (!otherBody) continue;

      /* Ground */

      if (otherBody === this.ground) {
        this.pendingGround = true;
        continue;
      }

      // Rebounds from any solid surface — including a court wall — can be
      // caught by the Bro who threw the ball as well as by the other Bros.
      if (otherBody.isStatic && !otherBody.isSensor) {
        this.hasRebounded = true;
      }

      /* Any other Bro can catch. The thrower can recover a rebound or a ball
         that has arced back down into their catch area. */

      const receiverIndex = this.players.findIndex((player, index) =>
        (index !== this.turnIndex || this.hasRebounded || this.ball.velocity.y > 0) && otherBody === player.catchBody
      );

      if (receiverIndex !== -1) {
        this.pendingCatch = receiverIndex;
        continue;
      }

      /* Star */

      const star = this.starManager.findByBody(otherBody);

      if (star && !star.collected) {
        this.pendingStars.add(star.id);
      }
    }
  }

  /* ======================================
     BASKET DETECTION
  ====================================== */

  checkBasket() {
    if (!this.inFlight) {
      return null;
    }

    const previous = this.previousPosition;
    const current = this.ball.position;

    if (!previous) return null;

    const basket = this.level.basket;

    const rimX = basket.x;
    const rimY = basket.y;
    const rimWidth = basket.rimWidth ?? RIM_WIDTH;

    const movingDown = this.ball.velocity.y > 0;
    const crossedRim = previous.y < rimY && current.y >= rimY;

    if (!movingDown || !crossedRim) return null;

    const distanceY = current.y - previous.y;
    const ratio = distanceY > 0 ? (rimY - previous.y) / distanceY : 0;

    const crossingX = previous.x + (current.x - previous.x) * ratio;
    // The sprite rim is visually wider than its original collision window;
    // retain a fair scoring lane so a clean aimed throw can register.
    const tolerance = Math.max(28, rimWidth / 2 - BALL_RADIUS / 2);

    const made = Math.abs(crossingX - rimX) <= tolerance;

    // Missing the rim line is not automatically an airball: the ball may
    // still be a high pass to a teammate after bouncing off level geometry.
    return made ? "BASKET" : null;
  }

  /* ======================================
     PHYSICS LOOP
  ====================================== */

  step() {
    if (this.paused || this.destroyed || !this.inFlight) return [];

    const results = [];

    this.previousPosition = { ...this.ball.position };

    Engine.update(this.engine, FIXED_DELTA);

    const restingOnObject = this.engine.pairs.list.some(pair => {
      if (!pair.isActive) return false;

      const otherBody = pair.bodyA === this.ball ? pair.bodyB : pair.bodyB === this.ball ? pair.bodyA : null;

      return otherBody?.isStatic && !otherBody.isSensor && otherBody !== this.ground && otherBody.label !== "boundary" && !String(otherBody.label).startsWith("player-");
    });

    if (this.stuckAnnounced || (restingOnObject && this.ball.speed <= STUCK_SPEED)) {
      this.stuckElapsed += FIXED_DELTA;

      if (!this.stuckAnnounced) {
        this.stuckAnnounced = true;
        results.push({ type: "BALL_STUCK", x: this.ball.position.x, y: this.ball.position.y, duration: STUCK_DURATION });
      }

      if (this.stuckElapsed >= STUCK_DURATION) {
        results.push({ type: "BALL_LOST", reason: "BALL STUCK", x: this.ball.position.x, y: this.ball.position.y });
        this.stopBall();
        return results;
      }
    } else if (!this.stuckAnnounced && this.ball.speed > STUCK_SPEED) {
      this.stuckSurface = false;
      this.stuckElapsed = 0;
      this.stuckAnnounced = false;
    }

    /* Collect Stars */

    for (const starId of this.pendingStars) {
      const star = this.starManager.collect(starId, this.turnIndex);

      if (star) {
        results.push({
          type: "STAR_COLLECTED",
          ...star
        });
      }
    }

    this.pendingStars.clear();

    /* Catch Ball */

    if (this.pendingCatch !== null) {
      const previousPlayer = this.turnIndex;
      const nextPlayer = this.pendingCatch;

      this.holdBall(nextPlayer);

      results.push({
        type: "PASS_COMPLETED",
        from: previousPlayer,
        to: nextPlayer
      });

      return results;
    }

    /* Ground Collision — catches take priority when both happen in one step. */

    if (this.pendingGround) {
      this.pendingGround = false;
      const basket = this.level.basket;
      const rimWidth = basket.rimWidth ?? RIM_WIDTH;
      const hitBelowHoop = Math.abs(this.ball.position.x - basket.x) <= rimWidth;

      results.push({
        type: "BALL_LOST",
        reason: hitBelowHoop ? "AIRBALL" : "GROUND HIT",
        x: this.ball.position.x,
        y: this.ball.position.y
      });

      this.stopBall();

      return results;
    }

    /* Basket */

    const basketResult = this.checkBasket();

    if (basketResult === "BASKET") {
      this.stopBall();

      results.push({
        type: "BASKET_SCORED",
        playerIndex: this.turnIndex
      });

      return results;
    }

    return results;
  }

  /* ======================================
     RESET / STOP
  ====================================== */

  stopBall() {
    this.inFlight = false;

    Body.setVelocity(this.ball, { x: 0, y: 0 });
    Body.setAngularVelocity(this.ball, 0);
    Body.setStatic(this.ball, true);

    this.pendingGround = false;
    this.pendingCatch = null;
    this.pendingStars.clear();

    this.stuckSurface = false;
    this.stuckElapsed = 0;
    this.stuckAnnounced = false;
  }

  resetBall() {
    this.stopBall();

    this.players.forEach(player => {
      player.direction = "front";
    });

    this.holdBall(0);
  }

  /* ======================================
     PAUSE / RESUME
  ====================================== */

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  /* ======================================
     NETWORK STATE
  ====================================== */

  getBallState() {
    return {
      state: this.inFlight ? "inFlight" : "held",
      x: this.ball.position.x,
      y: this.ball.position.y,
      rotation: this.ball.angle,
      velocity: {
        x: this.ball.velocity.x,
        y: this.ball.velocity.y
      }
    };
  }

  getPlayerState() {
    return this.players.map(player => ({
      playerIndex: player.playerIndex,
      direction: player.direction
    }));
  }

  getStarState() {
    return this.starManager.getState();
  }

  getState() {
    return {
      turnIndex: this.turnIndex,
      ball: this.getBallState(),
      players: this.getPlayerState(),
      stars: this.getStarState(),
      starsCollected: this.starManager.getCollectedCount()
    };
  }

  /* ======================================
     CLEANUP
  ====================================== */

  destroy() {
    if (this.destroyed) return;

    this.destroyed = true;

    Events.off(this.engine, "collisionStart", this.onCollision);

    this.starManager.destroy();

    Composite.clear(this.world, false, true);
    Engine.clear(this.engine);

    this.players = [];
    this.pendingStars.clear();
    this.ball = null;
  }
}
