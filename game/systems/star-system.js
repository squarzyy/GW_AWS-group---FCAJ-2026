export class StarSystem {
  constructor(scene) {
    this.scene = scene;
    this.stars = new Map();
    this.onCollision = this.handleCollision.bind(this);

    for (const data of scene.level.stars ?? []) this.createStar(data);

    scene.matter.world.on("collisionstart", this.onCollision);
  }

  createStar(data) {
    const glow = this.scene.add.circle(data.x, data.y, 32, 0xffc43c, .08).setDepth(8);
    const sprite = this.scene.add.star(data.x, data.y, 5, 10, 22, 0xffc43c)
      .setStrokeStyle(2, 0xfff4b0)
      .setDepth(9);
    const body = this.scene.matter.add.circle(data.x, data.y, 22, { isStatic: true, isSensor: true, label: `star-${data.id}` });
    const tween = this.scene.tweens.add({
      targets: [sprite, glow],
      scaleX: { from: .9, to: 1.1 },
      scaleY: { from: .9, to: 1.1 },
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });

    this.stars.set(data.id, { ...data, body, glow, sprite, tween, collected: false });
  }

  handleCollision(event) {
    const ballBody = this.scene.ball?.body;

    if (!ballBody || this.scene.finished) return;

    for (const pair of event.pairs) {
      const otherBody = pair.bodyA === ballBody ? pair.bodyB : pair.bodyB === ballBody ? pair.bodyA : null;
      const star = [...this.stars.values()].find(item => item.body === otherBody);

      if (star && !star.collected) this.collect(star);
    }
  }

  collect(star) {
    star.collected = true;
    star.tween.stop();
    this.scene.matter.world.remove(star.body);
    star.sprite.destroy();
    star.glow.destroy();
    this.scene.starsCollected += 1;
    this.scene.updateHud();

    const text = this.scene.add.text(star.x, star.y - 25, "+50 PTS", {
      fontFamily: "Barlow Condensed, Impact, Arial",
      fontSize: "32px",
      fontStyle: "bold italic",
      color: "#4ade80",
      stroke: "#08091d",
      strokeThickness: 5
    }).setOrigin(.5).setDepth(30);

    this.scene.tweens.add({
      targets: text,
      y: star.y - 100,
      alpha: 0,
      duration: 900,
      ease: "Quad.easeOut",
      onComplete: () => text.destroy()
    });
  }

  destroy() {
    this.scene.matter?.world?.off("collisionstart", this.onCollision);

    for (const star of this.stars.values()) {
      star.tween?.stop();
      star.sprite?.destroy();
      star.glow?.destroy();
      if (!star.collected) this.scene.matter?.world?.remove(star.body);
    }

    this.stars.clear();
  }
}
