# Pass Me Bro

Browser MVP built with HTML5/CSS3, Phaser 4, Matter.js, Node.js and Socket.IO.

# Contributors:
- **Nguyen Hong Nam:** Full-Stack, Game Developer, Tester

- **Dang Duong Manh Dung:** Business Analysis, AWS Console Manager, Backend, Tester

- **Nguyen Huu Quoc Huy:** Game Designer, GitHub Manager, PM, Artist, Game Technical Lead, Tester

# Musics:
- **HumanstudioED** - Pixabay

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:5173`.

The Node.js API and Socket.IO server use port `3000`. Development data is written to `server/data/db.json` when the first account or verified run is created.

## Included MVP flows

- Guest Single Player with Phaser 4 and Matter.js ball physics.
- Register, login, profile and logout.
- Auth-required modal for Multiplayer and Leaderboard.
- Verified Single Player run submission for authenticated users.
- Single Player leaderboard.
- Socket.IO create/join room, three-player readiness, server-authoritative turn order and throw validation.
- Persisted browser options.

## Authentication update

1. Install Node.js 20+ and start a local MongoDB server, or use MongoDB Atlas.
2. Run `npm install` (updates the original lockfile with MongoDB and dotenv).
3. Run `cp .env.example .env`. Set MONGODB_URI and a unique JWT_SECRET (generate with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`).
4. Run `npm start`. Open http://localhost:5173 (backend port 3000).
5. Sign up with username, date of birth, password and confirmation, and optional avatar (PNG/JPEG/WebP, max 5 MiB). Login uses username and password; registration logs in automatically. MongoDB collection: pass_me_bro.users. JWT expires after two hours.

Authentication uses MongoDB, while existing progress/runs/matches remain in the original JSON store. No email/OTP verification is implemented. Do not commit .env. Local development only; production needs HTTPS, rate limiting, and further security testing.
