import { getBroFilter, getBroTexture, getHoldingPosition } from "./level-builder.js";

const FRONT_THRESHOLD = 20;
const THROW_DURATION = 250;
const HAND_SIZE = 55;

const HAND_OFFSETS = {
    left: { x: -0.35, y: 0.90 },
    right: { x: 0.35, y: 0.90 }
};

export class CharacterSystem {
    constructor(scene) {
        this.scene = scene;
        this.activePlayer = null;
        this.throwTimers = new Map();
        this.throwingHands = new Map();

        this.holdingBall = scene.add.image(0, 0, "ball_front_holding")
            .setDepth(7)
            .setVisible(false);
    }

    /* Direction */

    getDirection(player) {
        if (this.scene.aimingSystem?.isLocked()) return player.direction;

        const pointer = this.scene.input.activePointer;
        const position = pointer.positionToCamera(this.scene.cameras.main);
        const distance = position.x - player.x;

        if (distance < -FRONT_THRESHOLD) return "left";
        if (distance > FRONT_THRESHOLD) return "right";

        return "front";
    }

    /* Character State */

    setState(player, state, direction = player.direction) {
        const action = state === "idle" ? "idle" : "throwing";
        const sourceKey = `p${player.characterId}_${direction}_${action}`;
        const key = getBroTexture(this.scene, sourceKey, player.characterId);

        if (player.texture.key !== key && this.scene.textures.exists(key)) {
            player.setTexture(key);
            player.setScale(player.characterHeight / player.height);
        }

        player.direction = direction;
        player.characterState = state;
    }

    /* Holding Texture Color */

    getColoredHoldingTexture(direction, characterId) {
        const scene = this.scene;
        const sourceKey = `ball_${direction}_holding`;
        const textureKey = `${sourceKey}_bro-${characterId}`;

        if (scene.textures.exists(textureKey)) {
            return textureKey;
        }

        const source = scene.textures.get(sourceKey).getSourceImage();

        const canvas = document.createElement("canvas");
        const coloredCanvas = document.createElement("canvas");
        canvas.width = coloredCanvas.width = source.width;
        canvas.height = coloredCanvas.height = source.height;

        const context = canvas.getContext("2d");
        const coloredContext = coloredCanvas.getContext("2d");

        if (!context || !coloredContext) return sourceKey;

        context.imageSmoothingEnabled = false;
        context.drawImage(source, 0, 0);
        coloredContext.imageSmoothingEnabled = false;
        coloredContext.filter = getBroFilter(characterId);
        coloredContext.drawImage(source, 0, 0);

        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        const coloredPixels = coloredContext.getImageData(0, 0, canvas.width, canvas.height).data;
        const pixels = imageData.data;

        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            const a = pixels[i + 3];

            if (a === 0) continue;

            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);

            const isGray = max - min <= 12;
            const isHand = isGray && max >= 140;

            if (!isHand) continue;

            // Use the exact same CSS filter result as the character texture,
            // rather than Phaser's RGB multiply tint.
            pixels[i] = coloredPixels[i];
            pixels[i + 1] = coloredPixels[i + 1];
            pixels[i + 2] = coloredPixels[i + 2];
        }

        context.putImageData(imageData, 0, 0);

        scene.textures.addCanvas(textureKey, canvas);

        return textureKey;
    }

    /* Holding */

    showHolding(player) {
        const scene = this.scene;
        const direction = this.getDirection(player);
        this.setState(player, "holding", direction);

        const position = getHoldingPosition(player);
        const key = this.getColoredHoldingTexture(direction, player.characterId);

        if (scene.ball.x !== position.x || scene.ball.y !== position.y) {
            scene.ball.setPosition(position.x, position.y);
        }

        if (this.holdingBall.texture.key !== key) {
            this.holdingBall.setTexture(key);
            this.holdingBall.clearTint();
            this.holdingBall.setDisplaySize(scene.ball.displayWidth, scene.ball.displayHeight);
        }

        this.holdingBall
            .setPosition(position.x, position.y)
            .setVisible(true);

        scene.ball.setVisible(false);
    }

    /* Throwing Hand */

    showThrowingHand(player) {
        const scene = this.scene;
        const direction = player.direction === "left" ? "left" : "right";
        const key = `hand_${direction}_throwing`;
        const offset = HAND_OFFSETS[direction];

        let hand = this.throwingHands.get(player);

        if (!hand) {
            hand = scene.add.image(0, 0, key)
                .setDepth(7)
                .setVisible(false);

            this.throwingHands.set(player, hand);
        }

        hand.setTexture(getBroTexture(scene, key, player.characterId));
        hand.setScale(HAND_SIZE / Math.max(hand.width, hand.height));

        hand
            .setPosition(
                player.x + player.baseWidth * offset.x,
                player.y - player.characterHeight * offset.y
            )
            .clearTint()
            .setVisible(true);
    }

    hideThrowingHand(player) {
        this.throwingHands.get(player)?.setVisible(false);
    }

    /* Throwing */

    playThrow() {
        const player = this.scene.players[this.scene.turn];

        if (!player) return;

        const direction = player.direction;

        this.throwTimers.get(player)?.remove(false);

        this.setState(player, "throwing", direction);

        this.holdingBall.setVisible(false);
        this.showThrowingHand(player);

        this.scene.ball.setVisible(true);

        const timer = this.scene.time.delayedCall(THROW_DURATION, () => {
            if (player.scene && player.characterState === "throwing") {
                this.setState(player, "idle", direction);
            }

            this.hideThrowingHand(player);
            this.throwTimers.delete(player);
        });

        this.throwTimers.set(player, timer);
        this.activePlayer = null;
    }

    /* Game Loop */

    update() {
        const scene = this.scene;

        if (scene.finished || scene.scored) {
            this.holdingBall.setVisible(false);

            for (const hand of this.throwingHands.values()) {
                hand.setVisible(false);
            }

            return;
        }

        if (!scene.ball?.body?.isStatic) {
            this.holdingBall.setVisible(false);
            return;
        }

        const player = scene.players[scene.turn];

        if (!player) return;

        if (this.activePlayer !== player) {
            if (this.activePlayer?.characterState === "holding") {
                this.setState(this.activePlayer, "idle");
            }

            this.throwTimers.get(player)?.remove(false);
            this.throwTimers.delete(player);

            this.hideThrowingHand(player);

            this.activePlayer = player;
        }

        this.showHolding(player);
    }

    /* Cleanup */

    destroy() {
        for (const timer of this.throwTimers.values()) {
            timer.remove(false);
        }

        this.throwTimers.clear();

        for (const hand of this.throwingHands.values()) {
            if (hand?.scene) hand.destroy();
        }

        this.throwingHands.clear();

        if (this.holdingBall?.scene) {
            this.holdingBall.destroy();
        }

        this.activePlayer = null;
    }
}
