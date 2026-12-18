import { playGameSound } from "./game-sound.js";

export class CatchingSystem {
    constructor(scene) {
        this.scene = scene;
        this.pendingCatch = null;

        this.onCollision = this.handleCollision.bind(this);

        scene.matter.world.on("collisionstart", this.onCollision);
    }


    handleCollision(event) {
        const scene = this.scene;
        const ball = scene.ball;

        if (scene.finished || !ball?.body || ball.body.isStatic) return;

        if (this.pendingCatch !== null) return;

        const ballBody = ball.body;
        for (const pair of event.pairs) {
            const bodyA = pair.bodyA;
            const bodyB = pair.bodyB;

            const otherBody = bodyA === ballBody ? bodyB : bodyB === ballBody ? bodyA : null;

            if (otherBody?.isStatic && !otherBody.isSensor && otherBody.label !== "ground" && otherBody.label !== "boundary") {
                scene.ballSystem.hasRebounded = true;
            }

            for (let index = 0; index < scene.players.length; index++) {
                const canSelfCatch = scene.ballSystem.hasRebounded;

                if (index === scene.turn && !canSelfCatch) continue;

                const targetBody = scene.players[index]?.catchBody;
                const touchedTarget =
                    (bodyA === ballBody && bodyB === targetBody) ||
                    (bodyB === ballBody && bodyA === targetBody);

                if (touchedTarget) {
                    this.pendingCatch = index;
                    return;
                }
            }
        }
    }


    update() {
        if (this.pendingCatch === null) return;

        const playerIndex = this.pendingCatch;

        this.pendingCatch = null;

        if (this.scene.finished) return;

        const previousPlayerIndex = this.scene.turn;
        this.scene.ballSystem.holdBall(playerIndex);

        if (previousPlayerIndex === playerIndex) return;

        playGameSound(this.scene, "catch", .72);

        const route = `${previousPlayerIndex}->${playerIndex}`;
        const scoredPass = !this.scene.passBonusRoutes.has(route);

        if (scoredPass) {
            this.scene.passBonusRoutes.add(route);
            this.scene.successfulPasses = this.scene.passBonusRoutes.size;
            this.scene.updateHud();
        }

        const receiver = this.scene.players[playerIndex];
        if (scoredPass) this.scene.showPassEffect(receiver.x, receiver.y, 100);
    }

    reset() {
        this.pendingCatch = null;
    }


    destroy() {
        this.scene.matter?.world?.off("collisionstart", this.onCollision);
        this.pendingCatch = null;
    }
}
