export const level09 = {
  id: 9,
  name: "Haunted Land",
  difficulty: "Insane",
  background: "/assets/pass_me_bro/maps/9_Haunted.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundOverflow: 200,
  groundTint: 0x383b35,
  stairTint: 0x686c60,

  textures: {
    raven_haunted: "/assets/pass_me_bro/textures/prop/level9/raven_haunted.png",
    scarecrow_haunted: "/assets/pass_me_bro/textures/prop/level9/scarecrow_haunted.png",
    scarecow_haunted_v2: "/assets/pass_me_bro/textures/prop/level9/scarecow_haunted_v2.png",
    grave_haunted: "/assets/pass_me_bro/textures/prop/level9/grave_haunted.png",
    haybale_haunted: "/assets/pass_me_bro/textures/prop/level9/haybale_haunted.png"
  },

  players: [
    { id: 1, character: 1, x: 130, y: 336 },
    { id: 2, character: 2, x: 600, y: 475 },
    { id: 3, character: 3, x: 1010, y: 280 }
  ],

  basket: { x: 1190, y: 340 },

  stars: [
    { id: 1, x: 365, y: 305 },
    { id: 2, x: 810, y: 110 },
    { id: 3, x: 1130, y: 155 }
  ],

  platforms: [
    { x: 130, y: 350, width: 180, height: 40, texture: "brick" },
    { x: 620, y: 490, width: 160, height: 40, texture: "brick" },
    { x: 1010, y: 300, width: 150, height: 40, texture: "brick" },
    { x: 365, y: 180, width: 240, height: 35, texture: "brick" },
    { x: 365, y: 465, width: 180, height: 35, texture: "brick" },
    { x: 820, y: 390, width: 120, height: 35, texture: "brick" }
  ],

obstacles: [
  { type: "scarecrow_haunted", x: 190, y: 492.5, width: 100, height: 175 },
  { type: "grave_haunted", x: 365, y: 402.5, width: 75, height: 90 },
  { type: "raven_haunted", x: 615, y: 105, width: 80, height: 65 },
  { type: "scarecow_haunted_v2", x: 820, y: 267.5, width: 100, height: 210 },
  { type: "raven_haunted", x: 1090, y: 75, width: 80, height: 65 },
  { type: "haybale_haunted", x: 365, y: 117.5, width: 130, height: 90 },
  { type: "grave_haunted", x: 500, y: 530, width: 80, height: 100 },
  { type: "haybale_haunted", x: 960, y: 540, width: 120, height: 80 },
  { type: "grave_haunted", x: 1130, y: 525, width: 80, height: 110 }
]
};
