export const level02 = {
  id: 2,
  name: " Busy Pier",
  difficulty: "Easy",
  background: "/assets/pass_me_bro/maps/level_02.png",
  width: 1280,
  height: 720,
  attempts: 5,
  groundY: 580,

  players: [
    { id: 1, character: 1, x: 130, y: 587, tint: 0xff8844 },
    { id: 2, character: 2, x: 510, y: 507, tint: 0x4ade80 },
    { id: 3, character: 3, x: 900, y: 580, tint: 0x60a5fa }
  ],

  basket: { x: 1185, y: 320 },


  stars: [
    { id: 1, x: 320, y: 340 },
    { id: 2, x: 730, y: 280 },
    { id: 3, x: 1030, y: 230 }
  ],

  platforms: [
    { x: 510, y: 540, width: 180, height: 80, texture: "brick" }
  ],

  obstacles: [
    { type: "crate", x: 310, y: 548, width: 64, height: 64, tint: 0x654321 },
    { type: "crate", x: 730, y: 548, width: 64, height: 64, tint: 0x654321 },
    { type: "crate", x: 730, y: 484, width: 64, height: 64, tint: 0x654321 }
  ]
};