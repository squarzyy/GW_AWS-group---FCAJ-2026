export const level03 = {
  id: 3,
  name: "Cyber Night",
  difficulty: "Easy",
  background: "/assets/pass_me_bro/maps/level_03.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundTint: 0x29345c,
  stairTint: 0x7564b8,

  players: [
    { id: 1, character: 1, x: 140, y: 587, tint: 0xc084fc },
    { id: 2, character: 2, x: 510, y: 467, tint: 0x38d9ff },
    { id: 3, character: 3, x: 900, y: 340, tint: 0xff5263 }
  ],

  basket: { x: 1182, y: 350 },

  stars: [
    { id: 1, x: 325, y: 320 },
    { id: 2, x: 705, y: 220 },
    { id: 3, x: 1025, y: 135 }
  ],

  platforms: [
    { x: 510, y: 520, width: 220, height: 120, texture: "brick" },
    { x: 705, y: 490, width: 170, height: 180, texture: "brick" },
    { x: 900, y: 460, width: 220, height: 240, texture: "brick" }
  ],

  obstacles: [
    { type: "crate", x: 340, y: 548, width: 64, height: 64, tint: 0xd879c5 }
  ]
};
