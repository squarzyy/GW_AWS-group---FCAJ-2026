export const BASKET_CONFIG = {
  rim: {
    width: 84,
    radius: 5,
    restitution: 0.7,
    friction: 0.1
  },

  sensor: {
    // This is a scoring zone, not a visible guide. Its offsets place it in
    // the opening of basket_v2.png, relative to each level's basket anchor.
    width: 50,
    height: 18,
    offsetX: 20,
    offsetY: 28
  },

  backboard: {
    width: 10,
    height: 100,
    restitution: 0.8,
    friction: 0.05
  },

  debug: false
};
