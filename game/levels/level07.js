export const level07 = {
  id: 7,
  name: "Dazzling Desert",
  difficulty: "Hard",
  background: "/assets/pass_me_bro/maps/7_Desert.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundOverflow: 200,
  groundTint: 0xb58b52,
  stairTint: 0xe4bc83,

  textures: {
    tumbleweeds_desert: "/assets/pass_me_bro/textures/prop/Level7/tumbleweeds_desert.png",
    rock_desert: "/assets/pass_me_bro/textures/prop/Level7/rock_desert.png",
    cactus_desert: "/assets/pass_me_bro/textures/prop/Level7/cactus_desert.png",
    cactus_desert_v2: "/assets/pass_me_bro/textures/prop/Level7/cactus_desert_v2.png",
    skull_desert: "/assets/pass_me_bro/textures/prop/Level7/skull_desert.png"
  },

  players: [
    { id: 1, character: 1, x: 130, y: 395 },
    { id: 2, character: 2, x: 620, y: 584 },
    { id: 3, character: 3, x: 1000, y: 420 }
  ],

  basket: { x: 1185, y: 180 },

  stars: [
    { id: 1, x: 365, y: 180 },
    { id: 2, x: 795, y: 210 },
    { id: 3, x: 1090, y: 120 }
  ],

  platforms: [
    { x: 130, y: 485, width: 220, height: 190, texture: "brick" },
    { x: 1000, y: 500, width: 180, height: 160, texture: "brick" }
  ],

  obstacles: [
    { type: "cactus_desert", x: 335, y: 460, width: 100, height: 240 },
    { type: "rock_desert", x: 470, y: 535, width: 120, height: 90 },
    { type: "skull_desert", x: 470, y: 460, width: 70, height: 60 },
    { type: "cactus_desert_v2", x: 795, y: 450, width: 110, height: 260 },
    { type: "tumbleweeds_desert", x: 1140, y: 540, width: 80, height: 80 }
  ]
};
