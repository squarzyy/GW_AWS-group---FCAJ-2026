export const level05 = {
  id: 5,
  name: "Jungle Rush",
  difficulty: "Medium",
  background: "/assets/pass_me_bro/maps/5_Jungle.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundOverflow: 200,
  groundTint: 0x96704b,
  stairTint: 0x8fa86b,

  textures: {
    log_jungle: "/assets/pass_me_bro/textures/prop/Level5/log_jungle.png",
    melon_jungle: "/assets/pass_me_bro/textures/prop/Level5/melon_jungle.png",
    rock_jungle: "/assets/pass_me_bro/textures/prop/Level5/rock_jungle.png",
    stand_jungle: "/assets/pass_me_bro/textures/prop/Level5/stand_jungle.png"
  },

  players: [
    { id: 1, character: 1, x: 150, y: 447 },
    { id: 2, character: 2, x: 640, y: 545 },
    { id: 3, character: 3, x: 990, y: 410 }
  ],

  basket: { x: 1185, y: 100 },

  stars: [
    { id: 1, x: 370, y: 220 },
    { id: 2, x: 805, y: 190 },
    { id: 3, x: 1090, y: 100 }
  ],

  platforms: [
    { x: 150, y: 510, width: 220, height: 140, texture: "brick" },
    { x: 640, y: 560, width: 180, height: 40, texture: "brick" },
    { x: 990, y: 495, width: 200, height: 170, texture: "brick" }
  ],

  obstacles: [
    { type: "log_jungle", x: 325, y: 530, width: 100, height: 100 },
    { type: "stand_jungle", x: 455, y: 495, width: 140, height: 170 },
    { type: "melon_jungle", x: 455, y: 380, width: 60, height: 60 },
    { type: "rock_jungle", x: 805, y: 510, width: 110, height: 140 },
    { type: "melon_jungle", x: 1140, y: 545, width: 70, height: 70 }
  ]
};
