---
title: "System Integration and Testing"
date: 2026-12-11
weight: 7
chapter: false
pre: " <b> 5.7. </b> "
---

This section verifies the integration between the P.M.B frontend, backend, and monitoring components after deployment. The tests focus on frontend access, API connectivity, real-time communication, and backend activity logs.

### 1. Frontend and API Connectivity

The frontend is hosted in the Amazon S3 bucket and delivered through the Amazon CloudFront distribution.

Open the CloudFront distribution domain in a web browser:

`https://d33idfqhytfp33.cloudfront.net`

Verify that the P.M.B frontend loads correctly. Then access the backend health endpoint:

`https://d33idfqhytfp33.cloudfront.net/api/health`

A successful health check confirms that requests can pass through CloudFront to the backend service.

<img width="1917" height="1078" alt="frontend-homepage" src="https://github.com/user-attachments/assets/6d2d9cf0-1033-4036-b745-b30aa90d5268" />

<img width="1917" height="1078" alt="api-health-check" src="https://github.com/user-attachments/assets/aa96b5c4-5d03-466a-a288-b367e4539f05" />

### 2. Socket.IO and Multiplayer Testing

P.M.B uses Socket.IO to support real-time communication between players and the backend server.

The integration test covers the main multiplayer flow:

- Connect players to the backend.
- Create and join a game room.
- Set players as ready and start a game.
- Test in-game actions, such as throwing the ball and collecting stars.
- Verify that the backend receives and processes game events.

These tests help verify communication between the browser-based game and the Socket.IO backend.

<img width="1917" height="1078" alt="multiplayer-gameplay" src="https://github.com/user-attachments/assets/64eda3e9-f1ba-4397-96ab-ed92606a013b" />

### 3. CloudWatch Log Verification

Amazon CloudWatch Logs is used to inspect backend activity during integration testing.

The `/pmb/backend` log group collects logs from the `pmb-backend.service` systemd unit. The log stream provides evidence of backend initialization, player connections, room activities, and gameplay events.

Reviewing these events helps verify that the backend is running and processing multiplayer interactions.

<img width="1917" height="928" alt="cloudwatch-test-logs" src="https://github.com/user-attachments/assets/5ba5c691-a6e3-4a2c-a2d9-314ba2a72d4f" />

The integration tests demonstrate how the deployed frontend, backend, and monitoring components work together as part of the P.M.B system.
