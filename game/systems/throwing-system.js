const MIN_SPEED = 4;
const MAX_SPEED = 28;
const POWER_DURATION = 1000;
const BAR_WIDTH = 150;
const BAR_HEIGHT = 14;

export class ThrowingSystem {
    constructor(scene, aimingSystem) {
        this.scene = scene;
        this.aimingSystem = aimingSystem;

        this.charging = false;
        this.power = 0;
        this.chargeStart = 0;
        this.lastPercent = -1;

        this.graphics = scene.add.graphics().setDepth(12);
        this.marker = scene.add.graphics().setDepth(13);

        this.powerText = scene.add.text(0, 0, "", { fontFamily: "Arial", fontSize: "15px", fontStyle: "bold", color: "#ffffff", stroke: "#08091d", strokeThickness: 4 })
            .setOrigin(0.5)
            .setDepth(14)
            .setVisible(false);

        this.onPointerDown = this.startCharge.bind(this);
        this.onPointerUp = this.releaseThrow.bind(this);

        scene.input.on("pointerdown", this.onPointerDown);
        scene.input.on("pointerup", this.onPointerUp);
    }

    /* Charging */

    startCharge(pointer) {
        const scene = this.scene;
        const ball = scene.ball;

        if (pointer.button !== 0 || this.charging || scene.finished || scene.scored || !ball?.body?.isStatic) return;

        scene.characterSystem?.update();

        this.aimingSystem.lock(ball);

        this.charging = true;
        this.chargeStart = scene.time.now;
        this.power = 0;
        this.lastPercent = -1;

        this.drawPowerBar(scene.players[scene.turn]);
    }

    calculatePower() {
        const elapsed = this.scene.time.now - this.chargeStart;
        const cycle = (elapsed / POWER_DURATION) % 2;

        return cycle <= 1 ? cycle : 2 - cycle;
    }

    getLaunchSpeed(power) {
        return MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;
    }

    /* Throw */

    releaseThrow(pointer) {
        if (!this.charging || pointer.button !== 0) return;

        const scene = this.scene;
        const ball = scene.ball;

        this.power = this.calculatePower();
        this.charging = false;

        this.clearPowerBar();

        if (!ball?.body?.isStatic || scene.finished || scene.scored) {
            this.aimingSystem.unlock();
            return;
        }

        const direction = this.aimingSystem.getDirection();
        const speed = this.getLaunchSpeed(this.power);

        scene.characterSystem?.playThrow();

        ball.setVisible(true);
        ball.setStatic(false);

        ball.setVelocity(direction.x * speed, direction.y * speed);
        ball.setAngularVelocity(direction.x * 0.15);

        scene.ballSystem?.startFlight();
    }

    /* Power Bar */

    drawPowerBar(player) {
        if (!player) return;

        this.barX = player.x - BAR_WIDTH / 2;
        this.barY = player.y - player.characterHeight - 45;

        const x = this.barX;
        const y = this.barY;

        this.graphics.clear();

        this.graphics.fillStyle(0x08091d, 0.9);
        this.graphics.fillRect(x - 4, y - 4, BAR_WIDTH + 8, BAR_HEIGHT + 8);

        for (let i = 0; i < BAR_WIDTH; i++) {
            const ratio = i / BAR_WIDTH;

            const red = ratio < 0.5 ? 255 : Math.round(255 * (2 - ratio * 2));
            const green = ratio < 0.5 ? Math.round(ratio * 510) : 255;
            const color = (red << 16) | (green << 8);

            this.graphics.fillStyle(color, 1);
            this.graphics.fillRect(x + i, y, 1, BAR_HEIGHT);
        }

        this.graphics.setVisible(true);

        this.powerText
            .setPosition(player.x, y - 25)
            .setVisible(true);
    }

    /* Update */

    update() {
        if (!this.charging) return;

        // One full power sweep is up then back down. Holding beyond that is
        // treated as cancelling the shot in every game mode.
        if (this.scene.time.now - this.chargeStart >= POWER_DURATION * 2) {
            this.cancelCharge();
            return;
        }

        this.power = this.calculatePower();

        const markerX = this.barX + BAR_WIDTH * this.power;
        const y = this.barY;

        this.marker.clear();

        this.marker.fillStyle(0xffffff, 1);
        this.marker.fillRect(markerX - 2, y - 3, 4, BAR_HEIGHT + 6);
        this.marker.fillTriangle(markerX - 6, y - 12, markerX + 6, y - 12, markerX, y - 4);

        const percent = Math.round(this.power * 100);

        if (percent !== this.lastPercent) {
            this.powerText.setText(`POWER: ${percent}%`);
            this.lastPercent = percent;
        }
    }

    clearPowerBar() {
        this.graphics.clear();
        this.marker.clear();
        this.powerText.setVisible(false);
    }

    cancelCharge() {
        this.charging = false;
        this.power = 0;
        this.lastPercent = -1;
        this.clearPowerBar();
        this.aimingSystem.unlock();
    }

    /* Cleanup */

    destroy() {
        this.scene.input?.off("pointerdown", this.onPointerDown);
        this.scene.input?.off("pointerup", this.onPointerUp);

        if (this.graphics?.scene) this.graphics.destroy();
        if (this.marker?.scene) this.marker.destroy();
        if (this.powerText?.scene) this.powerText.destroy();

        this.charging = false;
    }
}
