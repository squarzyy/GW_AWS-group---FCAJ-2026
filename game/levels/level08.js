export const level08 = {
  id: 8,
  name: "Clown House",
  difficulty: "Hard",
  background: "/assets/pass_me_bro/maps/8_Clown_house.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundOverflow: 200,
  groundTint: 0x713c62,
  stairTint: 0xd49b76,

  textures: {
    ballon_clown_house: "/assets/pass_me_bro/textures/prop/Level8/ballon_clown_house.png",
    corn_candy_clown_house: "/assets/pass_me_bro/textures/prop/Level8/corn_candy_clown_house.png",
    pumpkin_clown_house: "/assets/pass_me_bro/textures/prop/Level8/pumpkin_clown_house.png",
    ball_clown_house: "/assets/pass_me_bro/textures/prop/Level8/ball_clown_house.png"
  },

  players: [
    { id: 1, character: 1, x: 140, y: 466 },
    { id: 2, character: 2, x: 600, y: 584 },
    { id: 3, character: 3, x: 1000, y: 370 }
  ],

  basket: { x: 1185, y: 150 },

  stars: [
    { id: 1, x: 370, y: 230 },
    { id: 2, x: 820, y: 140 },
    { id: 3, x: 1090, y: 110 },
  ],

  platforms: [
    { x: 140, y: 520, width: 200, height: 120, texture: "brick" },
    { x: 1000, y: 475, width: 180, height: 210, texture: "brick" }
  ],

  obstacles: [
    { type: "pumpkin_clown_house", x: 320, y: 530, width: 100, height: 100 },
    { type: "corn_candy_clown_house", x: 455, y: 490, width: 110, height: 180 },
    { type: "ballon_clown_house", x: 510, y: 150, width: 90, height: 140 },
    { type: "ball_clown_house", x: 795, y: 520, width: 120, height: 120 },
    { type: "ballon_clown_house", x: 880, y: 310, width: 80, height: 120 },
    { type: "pumpkin_clown_house", x: 1140, y: 540, width: 80, height: 80 }
  ]
};
