export const level01 = {
  id: 1,
  name: "Sunset Court",
  difficulty: "Easy",
  background: "/assets/pass_me_bro/maps/level_01.png",
  width: 1280,
  height: 720,
  attempts: 5,

  groundY: 580,
  groundTint: 0x795078,
  groundTexture: false,

  players: [
    { id: 1, character: 1, x: 150, y: 586, tint: 0x38d9ff },
    { id: 2, character: 2, x: 480, y: 586, tint: 0xffc43c },
    { id: 3, character: 3, x: 850, y: 580, tint: 0xe879f9 }
  ],

  basket: { x: 1132, y: 340 },

  stars: [
    { id: 1, x: 315, y: 380 },
    { id: 2, x: 665, y: 320 },
    { id: 3, x: 1000, y: 240 }
  ],

  platforms: [],
  obstacles: []
};