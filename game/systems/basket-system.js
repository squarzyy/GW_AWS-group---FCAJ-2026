import { BASKET_CONFIG } from "../../config/basket.config.js";
import { playGameSound } from "./game-sound.js";

const RIM_ORIGIN_X = 0.35;
const RIM_ORIGIN_Y = 0.25;
const RIM_WIDTH = BASKET_CONFIG.rim.width;

export class BasketSystem {
  constructor(scene) {
    this.scene = scene;
    this.hoop = scene.hoop;
    this.completed = false;
    this.pendingSwish = false;

    const basket = scene.level.basket;

    this.rimX = basket.x;
    this.rimY = basket.y;
    this.rimWidth = basket.rimWidth ?? RIM_WIDTH;

    this.hoop.setOrigin(basket.rimOriginX ?? RIM_ORIGIN_X, basket.rimOriginY ?? RIM_ORIGIN_Y);
    this.hoop.setPosition(this.rimX, this.rimY);

    this.createRimColliders();
    this.createBackboardCollider();
    this.createSwishSensor();

    this.onCollision = this.handleCollision.bind(this);
    scene.matter.world.on("collisionstart", this.onCollision);
  }


  createRimColliders() {
    const scene = this.scene;
    const config = BASKET_CONFIG.rim;

    const x = this.rimX + config.offsetX;
    const y = this.rimY + config.offsetY;

    const leftX = x - config.width / 2;
    const rightX = x + config.width / 2;

    const options = { isStatic: true, restitution: config.restitution, friction: config.friction, frictionStatic: 0 };

    this.leftRim = scene.matter.add.circle(leftX, y, config.radius, { ...options, label: "basket-rim-left" });

    this.rightRim = scene.matter.add.circle(rightX, y, config.radius, { ...options, label: "basket-rim-right" });

    if (BASKET_CONFIG.debug) {
      this.leftRimDebug = scene.add.circle(leftX, y, config.radius, 0xff0000, 0.35)
        .setStrokeStyle(2, 0xff0000)
        .setDepth(15);

      this.rightRimDebug = scene.add.circle(rightX, y, config.radius, 0xff0000, 0.35)
        .setStrokeStyle(2, 0xff0000)
        .setDepth(15);
    }
  }


  createBackboardCollider() {
    const scene = this.scene;
    const config = BASKET_CONFIG.backboard;

    const x = this.rimX + config.offsetX;
    const y = this.rimY + config.offsetY;

    this.backboard = scene.matter.add.rectangle(x, y, config.width, config.height, { isStatic: true, restitution: config.restitution, friction: config.friction, frictionStatic: 0, label: "basket-backboard" });

    if (BASKET_CONFIG.debug) {
      this.backboardDebug = scene.add.rectangle(x, y, config.width, config.height, 0x0088ff, 0.35)
        .setStrokeStyle(2, 0x0088ff)
        .setDepth(15);
    }
  }


  createSwishSensor() {
    const scene = this.scene;
    const config = BASKET_CONFIG.sensor;

    const x = this.rimX + config.offsetX;
    const y = this.rimY + config.offsetY;

    this.swishSensor = scene.matter.add.rectangle(x, y, config.width, config.height, { isStatic: true, isSensor: true, label: "basket-sensor" });

    if (BASKET_CONFIG.debug) {
      this.sensorDebug = scene.add.rectangle(x, y, config.width, config.height, 0x22ff00, 0.35)
        .setStrokeStyle(2, 0x22ff00)
        .setDepth(15);
    }
  }


  handleCollision(event) {
    const scene = this.scene;
    const ball = scene.ball;

    if (scene.finished || scene.scored || this.completed || !ball?.body || ball.body.isStatic) return;

    const body = ball.body;
    const sensor = this.swishSensor;

    for (const pair of event.pairs) {
      const otherBody = pair.bodyA === body ? pair.bodyB : pair.bodyB === body ? pair.bodyA : null;

      if (otherBody === this.leftRim || otherBody === this.rightRim) {
        this.playRimSound();
      }

      if (body.velocity.y <= 0 || body.positionPrev.y >= sensor.position.y) continue;

      const hitSensor = (pair.bodyA === body && pair.bodyB === sensor) || (pair.bodyB === body && pair.bodyA === sensor);

      if (hitSensor) {
        this.pendingSwish = true;
        break;
      }
    }
  }


  playRimSound() {
    playGameSound(this.scene, "rim", .68);
  }


  syncBall() {
    this.pendingSwish = false;
  }


  update() {
    if (!this.pendingSwish) return;

    this.pendingSwish = false;

    if (this.scene.finished || this.scene.scored || this.completed) return;

    this.scoreBasket();
  }


  scoreBasket() {
    const scene = this.scene;

    if (this.completed || scene.finished) return;

    this.completed = true;
    scene.scored = true;

    const score = scene.calculateScore();

    scene.aimingSystem.setEnabled(false);

    scene.throwingSystem.charging = false;
    scene.throwingSystem.clearPowerBar();

    scene.ballSystem.inFlight = false;
    scene.ballSystem.turnText.setVisible(false);

    scene.input.enabled = false;

    scene.ball.setVelocity(0, 0);
    scene.ball.setAngularVelocity(0);
    scene.ball.setStatic(true);
    scene.ball.setVisible(false);

    this.playSwishEffect(score);

    scene.time.delayedCall(1500, () => {
      scene.finishGame(true, "NICE SHOT!", score);
    });
  }


  playSwishEffect(score) {
    const scene = this.scene;
    const x = this.rimX;
    const y = this.rimY;

    playGameSound(scene, "swish", .86);

    this.animateBall(x, y);
    this.createRings(x, y);
    this.createParticles(x, y);
    this.createScoreText(x, y, score);

    scene.cameras.main.shake(130, 0.002);
  }


  animateBall(x, y) {
    const scene = this.scene;

    const visualBall = scene.add.image(x, y, "ball")
      .setDisplaySize(scene.ball.displayWidth, scene.ball.displayHeight)
      .setDepth(7);

    scene.tweens.add({
      targets: visualBall,
      y: y + 110,
      rotation: Math.PI,
      alpha: 0,
      duration: 450,
      ease: "Quad.easeIn",
      onComplete: () => visualBall.destroy()
    });
  }


  createRings(x, y) {
    const scene = this.scene;

    for (let i = 0; i < 3; i++) {
      const ring = scene.add.ellipse(x, y, this.rimWidth + 10, 30, 0xffc43c, 0.12)
        .setStrokeStyle(3, i === 0 ? 0xffffff : 0xffc43c, 1)
        .setDepth(20)
        .setScale(0.6)
        .setAlpha(0);

      scene.tweens.add({
        targets: ring,
        alpha: { from: 1, to: 0 },
        scaleX: 2.8,
        scaleY: 2.8,
        duration: 650,
        delay: i * 100,
        ease: "Quad.easeOut",
        onComplete: () => ring.destroy()
      });
    }
  }


  createParticles(x, y) {
    const scene = this.scene;
    const colors = [0xffc43c, 0xffffff, 0x4ade80, 0xffda88];

    for (let i = 0; i < 36; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 45 + Math.random() * 115;
      const size = 2 + Math.random() * 5;
      const color = colors[Math.floor(Math.random() * colors.length)];

      const particle = scene.add.rectangle(x, y, size, size, color)
        .setDepth(25);

      scene.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        rotation: Math.PI * 2,
        scaleX: 0,
        scaleY: 0,
        alpha: 0,
        duration: 450 + Math.random() * 450,
        ease: "Cubic.easeOut",
        onComplete: () => particle.destroy()
      });
    }
  }


  createScoreText(x, y, score) {
    const scene = this.scene;
    const textX = Math.max(170, Math.min(scene.level.width - 170, x - 25));
    const textY = Math.max(100, y - 65);

    const swish = scene.add.text(textX, textY, "SWISH!", {
      fontFamily: "Barlow Condensed, Impact, Arial",
      fontSize: "64px",
      fontStyle: "bold italic",
      color: "#ffc43c",
      stroke: "#08091d",
      strokeThickness: 8
    }).setOrigin(0.5).setDepth(30).setScale(0.3);

    const points = scene.add.text(textX, textY + 52, `+${score} PTS`, {
      fontFamily: "Barlow Condensed, Impact, Arial",
      fontSize: "32px",
      fontStyle: "bold italic",
      color: "#4ade80",
      stroke: "#08091d",
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(30).setAlpha(0);

    const complete = scene.add.text(textX, textY + 85, "LEVEL COMPLETE", {
      fontFamily: "Arial",
      fontSize: "16px",
      fontStyle: "bold",
      color: "#ffffff",
      stroke: "#08091d",
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(30).setAlpha(0);

    scene.tweens.add({
      targets: swish,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: "Back.easeOut"
    });

    scene.tweens.add({
      targets: points,
      alpha: 1,
      y: textY + 42,
      duration: 350,
      delay: 150,
      ease: "Quad.easeOut"
    });

    scene.tweens.add({
      targets: complete,
      alpha: 1,
      duration: 300,
      delay: 450
    });

    scene.tweens.add({
      targets: [swish, points, complete],
      alpha: 0,
      duration: 250,
      delay: 1200
    });
  }


  destroy() {
    this.completed = true;
    this.pendingSwish = false;

    this.scene.matter.world.off("collisionstart", this.onCollision);

    const bodies = [this.swishSensor, this.leftRim, this.rightRim, this.backboard];

    bodies.forEach(body => {
      if (body) this.scene.matter.world.remove(body);
    });

    this.sensorDebug?.destroy();
    this.leftRimDebug?.destroy();
    this.rightRimDebug?.destroy();
    this.backboardDebug?.destroy();
  }
}
