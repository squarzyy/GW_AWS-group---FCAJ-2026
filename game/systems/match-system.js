const TIME_LIMITS = { easy: 60, medium: 75, hard: 90, insane: 120 };
import { playGameSound } from "./game-sound.js";

const STUCK_DURATION = 3000;
const STUCK_DELAY = 1500;
const STUCK_SPEED = 1.5;

export class MatchSystem {
    constructor(scene) {
        this.scene = scene;
        this.timeLimit = scene.level.timeLimit ?? TIME_LIMITS[scene.level.difficulty.toLowerCase()] ?? 60;
        this.timerElement = document.getElementById("match-timer");

        this.onCollision = this.handleCollision.bind(this);

        scene.matter.world.on("collisionstart", this.onCollision);

        this.reset();
    }


    handleCollision(event) {
        const scene = this.scene;
        const ball = scene.ball;

        if (scene.finished || scene.scored || !ball?.body || ball.body.isStatic) return;

        const ballBody = ball.body;
        const groundBody = scene.ground.body;

        for (const pair of event.pairs) {
            const otherBody = pair.bodyA === ballBody ? pair.bodyB : pair.bodyB === ballBody ? pair.bodyA : null;
            const hitGround = otherBody === groundBody;

            if (hitGround) {
                this.pendingGround = true;
                break;
            }

            if (otherBody?.label === "boundary") {
                playGameSound(scene, "bounce", .78);
                continue;
            }

            const hitSolid = scene.obstacles?.some(obstacle => obstacle.body === otherBody)
                || scene.platforms?.some(platform => platform.body === otherBody);

            if (hitSolid) {
                playGameSound(scene, "bounce", .78);
            }
        }
    }


    updateTimer() {
        const seconds = Math.max(0, Math.ceil(this.remainingTime / 1000));

        if (seconds === this.lastSecond) return;

        this.lastSecond = seconds;

        const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
        const remaining = String(seconds % 60).padStart(2, "0");

        if (this.timerElement) {
            this.timerElement.textContent = `${minutes}:${remaining}`;
            this.timerElement.style.color = seconds <= 10 ? "#ff5252" : seconds <= 20 ? "#ffc43c" : "#ffffff";
        }


    }


    isBallRestingOnObject() {
        const scene = this.scene;
        const ballBody = scene.ball?.body;

        if (!ballBody || ballBody.isStatic) return false;

        return scene.matter.world.engine.pairs.list.some(pair => {
            if (!pair.isActive) return false;

            const otherBody = pair.bodyA === ballBody ? pair.bodyB : pair.bodyB === ballBody ? pair.bodyA : null;

            return otherBody?.isStatic && !otherBody.isSensor && otherBody !== scene.ground.body && otherBody.label !== "boundary" && !String(otherBody.label).startsWith("player-");
        });
    }


    updateStuckCountdown() {
        const scene = this.scene;
        const ball = scene.ball;

        if (!ball?.body || ball.body.isStatic) {
            this.clearStuckCountdown();
            return false;
        }

        const isResting = this.isBallRestingOnObject() && ball.body.speed <= STUCK_SPEED;

        if (!isResting) {
            this.clearStuckCountdown();
            return false;
        }

        if (!this.stuckSurface) {
            this.stuckSurface = true;
            this.stuckStartedAt = performance.now();
        }

        const elapsed = performance.now() - this.stuckStartedAt;
        const countdownElapsed = Math.max(0, elapsed - STUCK_DELAY);
        const seconds = Math.max(0, Math.ceil((STUCK_DURATION - countdownElapsed) / 1000));

        if (elapsed >= STUCK_DELAY + STUCK_DURATION) {
            this.clearStuckCountdown();
            this.loseCurrentBall("BALL STUCK");
            return true;
        }

        if (elapsed < STUCK_DELAY) return false;

        if (!this.stuckCountdownText) {
            this.stuckCountdownText = scene.add.text(ball.x, ball.y - 48, "3", {
                fontFamily: "Barlow Condensed, Impact, sans-serif",
                fontSize: "48px",
                fontStyle: "bold",
                color: "#ffffff",
                stroke: "#17101c",
                strokeThickness: 6
            }).setOrigin(0.5).setDepth(13);
        }

        this.stuckCountdownText.setPosition(ball.x, ball.y - 48);

        if (seconds !== this.lastStuckSecond) {
            this.lastStuckSecond = seconds;

            this.stuckCountdownText.setText(String(seconds));
            this.stuckCountdownText.setAlpha(1).setScale(0.65);

            scene.tweens.add({ targets: this.stuckCountdownText, alpha: 0, scale: 1.25, duration: 420, ease: "Quad.out" });
        }

        return false;
    }

    clearStuckCountdown() {
        if (this.stuckCountdownText) {
            this.scene.tweens.killTweensOf(this.stuckCountdownText);
            this.stuckCountdownText.destroy();
        }

        this.stuckSurface = false;
        this.stuckStartedAt = null;
        this.stuckCountdownText = null;
        this.lastStuckSecond = -1;
    }



    update() {
        const scene = this.scene;

        if (scene.finished || scene.scored) {
            this.clearStuckCountdown();
            return true;
        }

        this.remainingTime = Math.max(0, this.timeLimit * 1000 - (performance.now() - this.startedAt));

        this.updateTimer();

        if (this.remainingTime <= 0) {
            this.clearStuckCountdown();
            scene.finishGame(false, "TIME UP");
            return true;
        }

        if (this.pendingGround && scene.catchingSystem?.pendingCatch != null) {
            this.pendingGround = false;
        }

        if (this.pendingGround) {
            this.pendingGround = false;
            const basket = scene.level.basket;
            const rimWidth = basket.rimWidth ?? 84;
            const hitBelowHoop = Math.abs(scene.ball.x - basket.x) <= rimWidth;

            this.loseCurrentBall(hitBelowHoop ? "AIRBALL" : "GROUND HIT");
            return true;
        }

        if (this.updateStuckCountdown()) return true;

        return false;
    }



    loseCurrentBall(reason = "MISSED") {
        const scene = this.scene;

        if (scene.finished || scene.scored || !scene.ball?.body || scene.ball.body.isStatic) return;

        const x = scene.ball.x;
        const y = scene.ball.y;

        this.pendingGround = false;
        this.clearStuckCountdown();

        this.showMissEffect(x, y, reason);

        if (reason === "GROUND HIT" || reason === "AIRBALL") {
            playGameSound(scene, "bounce", .78);
        }

        if (!scene.ballSystem.inFlight) {
            scene.ballSystem.startFlight();
        }

        scene.ballSystem.loseBall();
    }


    showMissEffect(x, y, reason) {
        const scene = this.scene;
        const safeX = Math.max(120, Math.min(scene.level.width - 120, x));
        const safeY = Math.max(65, y - 30);

        const text = scene.add.text(safeX, safeY, `${reason}\n-1 BALL`, {
            fontFamily: "Barlow Condensed, Arial",
            fontSize: "28px",
            fontStyle: "bold italic",
            color: "#ff5252",
            stroke: "#08091d",
            strokeThickness: 5,
            align: "center"
        }).setOrigin(0.5).setDepth(30);

        scene.tweens.add({
            targets: text,
            y: safeY - 65,
            alpha: 0,
            duration: 1000,
            ease: "Quad.easeOut",
            onComplete: () => text.destroy()
        });
    }


    reset() {
        this.clearStuckCountdown();

        this.remainingTime = this.timeLimit * 1000;
        this.startedAt = performance.now();
        this.pendingGround = false;
        this.lastSecond = -1;
        this.timerElement = document.getElementById("match-timer");

        this.updateTimer();
    }



    destroy() {
        this.clearStuckCountdown();

        this.scene.matter?.world?.off("collisionstart", this.onCollision);

        this.pendingGround = false;
        this.timerElement = null;
    }
}
