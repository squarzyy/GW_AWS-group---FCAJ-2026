import Matter from "matter-js";

const AIM_LENGTH = 300;
const MIN_LENGTH = 40;
const DOT_SPACING = 14;
const DOT_SIZE = 3;
const AIM_COLOR = 0xffffff;

const MAX_CURVE = 280;
const STRAIGHT_THRESHOLD = 0.95;
const MAX_CURVE_RATIO = 0.8;
const CURVE_SEGMENTS = 180;

function isAimGuideEnabled() {
    try {
        return JSON.parse(localStorage.getItem("pmb-options") || "{}").aimGuide !== false;
    } catch {
        return true;
    }
}

export class AimingSystem {
    constructor(scene) {
        this.scene = scene;

        this.angle = 0;
        this.direction = { x: 1, y: 0 };

        this.enabled = true;
        this.locked = false;

        this.distance = AIM_LENGTH;
        this.maxDistance = AIM_LENGTH;
        this.curve = 0;
        this.path = [];
        this.aimStrength = 1;

        this.graphics = scene.add.graphics().setDepth(10);

        this.angleText = scene.add.text(0, 0, "", { fontFamily: "Arial", fontSize: "16px", fontStyle: "bold", color: "#ffffff", stroke: "#08091d", strokeThickness: 4 })
            .setDepth(11)
            .setOrigin(0.5);
    }


    update(ball) {
        if (this.locked) return;

        this.graphics.clear();
        this.path = [];

        if (!this.enabled || !ball?.body?.isStatic) {
            this.hideText();
            return;
        }

        const pointer = this.scene.input.activePointer;
        const position = pointer.positionToCamera(this.scene.cameras.main);

        const origin = { x: ball.x, y: ball.y };
        const target = { x: position.x, y: position.y };

        const vector = Matter.Vector.sub(target, origin);
        const mouseDistance = Matter.Vector.magnitude(vector);

        if (mouseDistance < 5) {
            this.hideText();
            return;
        }

        this.direction = Matter.Vector.normalise(vector);

        this.distance = Math.max(MIN_LENGTH, mouseDistance);
        this.maxDistance = Math.max(this.maxDistance, this.distance);

        const extension = this.distance / this.maxDistance;
        this.aimStrength = extension;

        const compression = Math.max(
            0,
            1 - extension / STRAIGHT_THRESHOLD
        );

        const rawCurve =
            this.maxDistance *
            (MAX_CURVE / AIM_LENGTH) *
            compression;

        this.curve = Math.min(
            rawCurve,
            this.distance * MAX_CURVE_RATIO
        );

        const points = this.getCurvePoints(origin);

        this.angle = Math.atan2(
            points.control1.y - points.start.y,
            points.control1.x - points.start.x
        );

        this.buildPath(points);
        this.drawAim();

        if (isAimGuideEnabled()) this.drawAngle(points);
        else this.hideText();
    }


    getCurvePoints(origin) {
        const start = {
            x: origin.x,
            y: origin.y
        };

        const end = {
            x: origin.x + this.direction.x * this.distance,
            y: origin.y + this.direction.y * this.distance
        };

        const control1 = {
            x: origin.x + this.direction.x * this.distance * 0.33,
            y: origin.y + this.direction.y * this.distance * 0.33 - this.curve
        };

        const control2 = {
            x: origin.x + this.direction.x * this.distance * 0.85,
            y: origin.y + this.direction.y * this.distance * 0.66 - this.curve * 0.75
        };

        return { start, control1, control2, end };
    }


    getBezierPoint(t, start, control1, control2, end) {
        const inverse = 1 - t;

        return {
            x: inverse ** 3 * start.x
                + 3 * inverse ** 2 * t * control1.x
                + 3 * inverse * t ** 2 * control2.x
                + t ** 3 * end.x,

            y: inverse ** 3 * start.y
                + 3 * inverse ** 2 * t * control1.y
                + 3 * inverse * t ** 2 * control2.y
                + t ** 3 * end.y
        };
    }


    buildPath({ start, control1, control2, end }) {
        this.path = [{ x: start.x, y: start.y, distance: 0 }];

        let previous = start;
        let totalDistance = 0;

        for (let i = 1; i <= CURVE_SEGMENTS; i++) {
            const t = i / CURVE_SEGMENTS;

            const point = this.getBezierPoint(
                t, start, control1, control2, end
            );

            totalDistance += Math.hypot(
                point.x - previous.x,
                point.y - previous.y
            );

            this.path.push({
                x: point.x,
                y: point.y,
                distance: totalDistance
            });

            previous = point;
        }
    }


    drawAim() {
        if (this.path.length < 2) return;

        if (!isAimGuideEnabled()) {
            const start = this.path[0];
            const length = 34 + this.aimStrength * 42;
            const end = {
                x: start.x + this.direction.x * length,
                y: start.y + this.direction.y * length
            };
            const color = this.aimStrength < .45 ? 0xfb7185 : this.aimStrength < .75 ? 0xffc43c : 0x4ade80;
            const arrowSize = 9;
            const perpendicular = { x: -this.direction.y, y: this.direction.x };

            this.graphics.lineStyle(4, color, .95);
            this.graphics.beginPath();
            this.graphics.moveTo(start.x, start.y);
            this.graphics.lineTo(end.x, end.y);
            this.graphics.strokePath();
            this.graphics.fillStyle(color, 1);
            this.graphics.fillTriangle(
                end.x, end.y,
                end.x - this.direction.x * arrowSize + perpendicular.x * arrowSize * .65,
                end.y - this.direction.y * arrowSize + perpendicular.y * arrowSize * .65,
                end.x - this.direction.x * arrowSize - perpendicular.x * arrowSize * .65,
                end.y - this.direction.y * arrowSize - perpendicular.y * arrowSize * .65
            );

            return;
        }

        const total = this.path[this.path.length - 1].distance;

        let nextDot = DOT_SPACING;

        for (let i = 1; i < this.path.length; i++) {
            const previous = this.path[i - 1];
            const current = this.path[i];

            const segment = current.distance - previous.distance;

            if (segment <= 0) continue;

            while (nextDot <= current.distance) {
                const ratio =
                    (nextDot - previous.distance) / segment;

                const x = previous.x + (current.x - previous.x) * ratio;
                const y = previous.y + (current.y - previous.y) * ratio;

                const alpha = 1 - (nextDot / total) * 0.65;

                this.graphics.fillStyle(AIM_COLOR, alpha);
                this.graphics.fillCircle(x, y, DOT_SIZE);

                nextDot += DOT_SPACING;
            }
        }

        const end = this.path[this.path.length - 1];

        this.graphics.fillStyle(AIM_COLOR, 0.5);
        this.graphics.fillCircle(end.x, end.y, DOT_SIZE);
    }


    drawAngle({ start, control1, control2, end }) {
        const degrees = Math.round(
            (-this.angle * 180 / Math.PI + 360) % 360
        ) % 360;

        const point = this.getBezierPoint(
            0.25, start, control1, control2, end
        );

        this.angleText
            .setPosition(point.x, point.y - 22)
            .setText(`${degrees}°`)
            .setVisible(true);
    }


    lock(ball = this.scene.ball) {
        if (!this.enabled || !ball?.body?.isStatic) return false;

        if (this.locked) return true;

        this.update(ball);

        if (this.path.length < 2) return false;

        this.locked = true;

        return true;
    }

    unlock() {
        this.locked = false;

        this.curve = 0;
        this.distance = AIM_LENGTH;
        this.maxDistance = AIM_LENGTH;
        this.path = [];

        this.graphics.clear();
        this.hideText();
    }


    getPath() {
        return this.path.map(point => ({ ...point }));
    }

    getDirection() {
        return {
            x: Math.cos(this.angle),
            y: Math.sin(this.angle)
        };
    }

    getAngle() {
        return this.angle;
    }

    isLocked() {
        return this.locked;
    }


    hideText() {
        this.angleText.setVisible(false);
    }

    setEnabled(enabled) {
        this.enabled = enabled;
        this.unlock();
    }


    destroy() {
        if (this.graphics?.scene) this.graphics.destroy();
        if (this.angleText?.scene) this.angleText.destroy();

        this.path = [];
        this.enabled = false;
        this.locked = false;
    }
}
