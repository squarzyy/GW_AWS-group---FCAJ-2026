export const level06 = {
  id: 6,
  name: "Aquarium Ambient",
  difficulty: "Medium",
  background: "/assets/pass_me_bro/maps/6_Aquarium.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundOverflow: 200,
  groundTint: 0x246b83,
  stairTint: 0x68c9bd,

  textures: {
    container_aquarium: "/assets/pass_me_bro/textures/prop/Level6/container_aquarium.png",
    fossil_aquarium: "/assets/pass_me_bro/textures/prop/Level6/fossil_aquarium.png",
    pufferfish_aquarium: "/assets/pass_me_bro/textures/prop/Level6/pufferfish_aquarium.png",
    coral_aquarium: "/assets/pass_me_bro/textures/prop/Level6/coral_aquarium.png"
  },

  players: [
    { id: 1, character: 1, x: 130, y: 546 },
    { id: 2, character: 2, x: 630, y: 384 },
    { id: 3, character: 3, x: 1020, y: 480 }
  ],

  basket: { x: 1184, y: 190 },

  stars: [
    { id: 1, x: 340, y: 260 },
    { id: 2, x: 810, y: 160 },
    { id: 3, x: 1110, y: 200 }
  ],

  platforms: [
    { x: 130, y: 560, width: 200, height: 40, texture: "brick" },
    { x: 630, y: 480, width: 240, height: 200, texture: "brick" },
    { x: 1020, y: 530, width: 180, height: 100, texture: "brick" }
  ],

  obstacles: [
    { type: "coral_aquarium", x: 300, y: 510, width: 110, height: 140 },
    { type: "container_aquarium", x: 425, y: 520, width: 120, height: 120 },
    { type: "pufferfish_aquarium", x: 425, y: 410, width: 100, height: 100 },
    { type: "fossil_aquarium", x: 835, y: 495, width: 140, height: 170 },
    { type: "coral_aquarium", x: 1160, y: 540, width: 80, height: 80 }
  ]
};
