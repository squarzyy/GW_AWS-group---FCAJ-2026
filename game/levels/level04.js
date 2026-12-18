export const level04 = {
  id: 4,
  name: "Frozen Land",
  difficulty: "Medium",
  background: "/assets/pass_me_bro/maps/4_Snowey.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundOverflow: 200,
  groundTint: 0x589ac7,
  stairTint: 0xbce9fa,

  textures: {
    rock_snowey: "/assets/pass_me_bro/textures/prop/Level4/rock_snowey.png",
    log_snowey: "/assets/pass_me_bro/textures/prop/Level4/log_snowey.png",
    log_snowey_v2: "/assets/pass_me_bro/textures/prop/Level4/log_snowey_v2.png",
    tree_snowey: "/assets/pass_me_bro/textures/prop/Level4/tree_snowey.png",
    tree_snowey_v2: "/assets/pass_me_bro/textures/prop/Level4/tree_snowey_v2.png",
    crate_snowey: "/assets/pass_me_bro/textures/prop/Level4/crate_snowey.png"
  },

  players: [
    { id: 1, character: 1, x: 180, y: 527 },
    { id: 2, character: 2, x: 640, y: 306 },
    { id: 3, character: 3, x: 960, y: 460 }
  ],

  basket: { x: 1185, y: 180 },

  stars: [
    { id: 1, x: 380, y: 270 },
    { id: 2, x: 850, y: 240 },
    { id: 3, x: 1100, y: 160 }
  ],

  platforms: [
    { x: 180, y: 550, width: 260, height: 60, texture: "brick" },
    { x: 640, y: 320, width: 180, height: 40, texture: "brick" },
    { x: 960, y: 520, width: 220, height: 120, texture: "brick" }
  ],

  obstacles: [
    { type: "rock_snowey", x: 335, y: 550, width: 50, height: 60 },
    { type: "tree_snowey", x: 410, y: 475, width: 100, height: 210 },
    { type: "crate_snowey", x: 577, y: 542, width: 76, height: 76 },
    { type: "crate_snowey", x: 775, y: 542, width: 76, height: 76 },
    { type: "log_snowey", x: 1130, y: 555, width: 100, height: 50 }
  ]
};