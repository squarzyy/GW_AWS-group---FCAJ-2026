import Matter from "matter-js";

const { Bodies, Composite } = Matter;

const STAR_RADIUS = 22;
const STAR_POINTS = 50;

export class StarManager {
  constructor(world, level) {
    this.world = world;
    this.level = level;
    this.stars = new Map();

    this.createStars();
  }

  /* Create Stars */

  createStars() {
    const positions = this.level.stars || [];

    positions.forEach(position => {
      const body = Bodies.circle(position.x, position.y, STAR_RADIUS, { isStatic: true, isSensor: true, label: `star-${position.id}` });

      const star = {
        id: position.id,
        x: position.x,
        y: position.y,
        points: STAR_POINTS,
        collected: false,
        collectedBy: null,
        body
      };

      this.stars.set(star.id, star);

      Composite.add(this.world, body);
    });
  }

  /* Collision Detection */

  findByBody(body) {
    return [...this.stars.values()].find(star => star.body === body);
  }

  /* Collect Star */

  collect(starId, playerIndex) {
    const star = this.stars.get(starId);

    if (!star || star.collected) return null;

    star.collected = true;
    star.collectedBy = playerIndex;

    Composite.remove(this.world, star.body);

    return {
      id: star.id,
      x: star.x,
      y: star.y,
      points: star.points,
      collectedBy: playerIndex
    };
  }

  /* Star Statistics */

  getCollectedCount() {
    return [...this.stars.values()].filter(star => star.collected).length;
  }

  getTotalPoints() {
    return this.getCollectedCount() * STAR_POINTS;
  }

  getTotalStars() {
    return this.stars.size;
  }

  /* Network State */

  getState() {
    return [...this.stars.values()].map(({ body, ...star }) => ({ ...star }));
  }

  /* Cleanup */

  destroy() {
    for (const star of this.stars.values()) {
      Composite.remove(this.world, star.body);
    }

    this.stars.clear();
  }
}
