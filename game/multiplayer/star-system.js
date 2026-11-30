export class StarSystem {
  constructor(scene) {
    this.scene = scene;
    this.stars = new Map();
  }

  /* Create Star */

  createStar(data) {
    const scene = this.scene;

    const glow = scene.add.circle(data.x, data.y, 32, 0xffc43c, 0.08)
      .setDepth(8);

    const sprite = scene.add.star(data.x, data.y, 5, 10, 22, 0xffc43c)
      .setStrokeStyle(2, 0xfff4b0)
      .setDepth(9);

    const tween = scene.tweens.add({
      targets: [sprite, glow],
      scaleX: { from: 0.9, to: 1.1 },
      scaleY: { from: 0.9, to: 1.1 },
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });

    const star = { ...data, sprite, glow, tween };

    this.stars.set(data.id, star);

    return star;
  }

  /* Server State */

  setState(stars = []) {
    for (const data of stars) {
      let star = this.stars.get(data.id);

      if (!star) {
        if (data.collected) {
          this.stars.set(data.id, { ...data });
          continue;
        }

        star = this.createStar(data);
      }

      if (data.collected && !star.collected) {
        this.collect(data.id, data.points ?? 50);
      }
    }
  }

  /* Collect */

  collect(id, points = 50) {
    const star = this.stars.get(id);

    if (!star || star.collected) return;

    star.collected = true;

    star.tween?.stop();

    star.sprite?.destroy();
    star.glow?.destroy();

    this.showPoints(star.x, star.y, points);
    this.showParticles(star.x, star.y);
  }

  /* Floating Points */

  showPoints(x, y, points) {
    const scene = this.scene;

    const text = scene.add.text(x, y - 25, `+${points} PTS`, {
      fontFamily: "Barlow Condensed, Impact, Arial",
      fontSize: "32px",
      fontStyle: "bold italic",
      color: "#4ade80",
      stroke: "#08091d",
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(30);

    scene.tweens.add({
      targets: text,
      y: y - 100,
      alpha: 0,
      duration: 1100,
      ease: "Quad.easeOut",
      onComplete: () => text.destroy()
    });
  }

  /* Particles */

  showParticles(x, y) {
    const scene = this.scene;

    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 25 + Math.random() * 50;

      const particle = scene.add.rectangle(x, y, 6, 6, 0xffc43c)
        .setDepth(25);

      scene.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: 500,
        ease: "Quad.easeOut",
        onComplete: () => particle.destroy()
      });
    }
  }

  /* Cleanup */

  destroy() {
    for (const star of this.stars.values()) {
      star.tween?.stop();
      star.sprite?.destroy();
      star.glow?.destroy();
    }

    this.stars.clear();
  }
}