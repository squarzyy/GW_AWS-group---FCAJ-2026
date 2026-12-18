export const level10 = {
  id: 10,
  name: "Flaming Volcano",
  difficulty: "Insane",
  background: "/assets/pass_me_bro/maps/10_Lava.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundOverflow: 200,
  groundTint: 0x59312e,
  stairTint: 0xffffff,

  textures: {
    platform_lava: "/assets/pass_me_bro/textures/prop/level10/platform_lava.png",
    volcanic_symbol_lava: "/assets/pass_me_bro/textures/prop/level10/volcanic_symbol_lava.png",
    rock_lava: "/assets/pass_me_bro/textures/prop/level10/rock_lava.png",
    rock_lava_v2: "/assets/pass_me_bro/textures/prop/level10/rock_lava_v2.png",
    volcano_lava: "/assets/pass_me_bro/textures/prop/level10/volcano_lava.png"
  },

  players: [
    { id: 1, character: 1, x: 140, y: 446 },
    { id: 2, character: 2, x: 630, y: 585 },
    { id: 3, character: 3, x: 970, y: 260 }
  ],

  basket: { x: 1184, y: 100 },

  stars: [
    { id: 1, x: 370, y: 70 },
    { id: 2, x: 790, y: 230 },
    { id: 3, x: 1090, y: 100 }
  ],

  platforms: [
    { x: 140, y: 510, width: 180, height: 140, texture: "platform_lava" },
    { x: 970, y: 340, width: 180, height: 160, texture: "platform_lava" },
    { x: 380, y: 340, width: 160, height: 120, texture: "platform_lava" },
    { x: 680, y: 150, width: 200, height: 100, texture: "platform_lava" },
    { x: 1120, y: 490, width: 120, height: 100, texture: "platform_lava" }
  ],

  obstacles: [
    { type: "volcano_lava", x: 380, y: 210, width: 130, height: 140 },
    { type: "rock_lava", x: 300, y: 510, width: 120, height: 140 },
    { type: "rock_lava_v2", x: 470, y: 490, width: 140, height: 180 },
    { type: "volcanic_symbol_lava", x: 680, y: 60, width: 80, height: 80 },
    { type: "volcano_lava", x: 800, y: 490, width: 150, height: 180 },
    { type: "rock_lava_v2", x: 980, y: 520, width: 100, height: 120 },
    { type: "volcanic_symbol_lava", x: 1120, y: 400, width: 80, height: 80 }
  ]
};
