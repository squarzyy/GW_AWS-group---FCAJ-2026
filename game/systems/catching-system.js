export class CatchingSystem {
    constructor(scene) {
        this.scene = scene;
        this.pendingCatch = null;

        this.onCollision = this.handleCollision.bind(this);

        scene.matter.world.on("collisionstart", this.onCollision);
    }

    /* Collision */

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

            // A ball becomes a rebound after hitting a crate, platform, or
            // other level object. The throwing Bro can also recover a ball
            // that falls back down into their catch area.
            if (otherBody?.isStatic && !otherBody.isSensor && otherBody.label !== "ground" && otherBody.label !== "boundary") {
                scene.ballSystem.hasRebounded = true;
            }

            for (let index = 0; index < scene.players.length; index++) {
                const canSelfCatch = scene.ballSystem.hasRebounded || ballBody.velocity.y > 0;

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

    /* Catch */

    update() {
        if (this.pendingCatch === null) return;

        const playerIndex = this.pendingCatch;

        this.pendingCatch = null;

        if (this.scene.finished) return;

        const previousPlayerIndex = this.scene.turn;
        this.scene.ballSystem.holdBall(playerIndex);

        // A self-catch after a rebound is a useful recovery move, not a pass.
        // It must never consume or award one of the six pass routes.
        if (previousPlayerIndex === playerIndex) return;

        const route = `${previousPlayerIndex}->${playerIndex}`;
        const scoredPass = !this.scene.passBonusRoutes.has(route);

        if (scoredPass) {
            this.scene.passBonusRoutes.add(route);
            this.scene.successfulPasses = this.scene.passBonusRoutes.size;
        }

        const receiver = this.scene.players[playerIndex];
        if (scoredPass) this.scene.showPassEffect(receiver.x, receiver.y, 100);
    }

    reset() {
        this.pendingCatch = null;
    }

    /* Cleanup */

    destroy() {
        this.scene.matter?.world?.off("collisionstart", this.onCollision);
        this.pendingCatch = null;
    }
}
