---
title: "Proposal"
date: 2026-11-25
weight: 2
chapter: false
pre: " <b> 2. </b> "
---

# Members
- Nguyễn Hữu Quốc Huy 
- Nguyễn Hồng Nam
- Đặng Dương Mạnh Dũng

# P.M.B - Browser-based cooperative multiplayer game
## A co-op puzzle web game where players pass balls to each other and into the basket.

### 1. Executive Summary
The P.M.B (Pass me Bro) is designed as a web game for easier marketing, developing, access and collect player's feedback before the official release. The game supports both single-player and online cooperative multiplayer. A multiplayer room has three player slots and requires all three players to be ready before the host can start the match. This proposal covers the browser game and its supporting account, social, and match services.

### 2. Problem Statement
### What’s the Problem?
Developing a game made from commercial game engines in the period of 3 months is something we need to investigate further because the curve of learning is steed so we figure out making it as a browser based game is easier, to test our ideas and can use AWS services to operate some of the game functions. The game needs a backend for accounts, room management, and multiplayer communication, as well as persistent storage for profiles, friends, and rankings. The team also states that a straightforward way to share access to the game is through shared links.

### The Solution
The game uses well-known web technology: HTML5 for structure and CSS for styling. Phaser 4 serves as the game engine on the client side, responsible for graphics rendering and game elements, with Matter.js (bundled with Phaser) as the physics engine. Node.js with Express and Socket.IO runs the backend, handling HTTP APIs, authentication, room lifecycle, and real-time connections.

On AWS, Amazon S3 and Amazon CloudFront host and distribute the static frontend files (HTML, JS, JSON, Phaser, sounds). The Node.js backend runs on Amazon EC2, with CloudFront forwarding API and Socket.IO traffic to it. Application data is stored in MongoDB Atlas. The backend is a persistent Node.js process, so the project is described as browser-based and cloud-hosted. The AWS services are planned infrastructure; the backend source and deployment configuration still need to be verified before they are claimed as implemented.

**Game modes and content**
- Offline single-player, and authenticated ranked single-player.
- Online cooperative multiplayer with three players per room.
- Ten level definitions (`level01`-`level10`) with themed maps and assets. Playable progression should be confirmed at runtime, because the current navigation logic has a separate next-level limit.
- Scoring: completion points, successful-pass points, star points, a remaining-attempt bonus, and difficulty multipliers (easy, medium, hard, insane).
- Phaser/Matter gameplay systems for aiming, throwing, catching, ball physics, basket detection, characters, stars, sound, and level building.

**Multiplayer room and match flow**
1. An authenticated player creates or joins a room using a room code.
2. The room exposes three player slots and a ready/not-ready state.
3. The host can invite friends, transfer host control, kick a player, and start the match when all slots are ready.
4. Players can select or cycle their playable character (the "Bro" slot).
5. The match synchronizes player direction, aiming, throws, ball state, pass completion, star collection, rim hits, misses, and level progression.
6. Players can leave, forfeit, reconnect, or rejoin an active lobby or match.

**Friends and social features**
- Username search.
- Friend requests: send, accept, decline, and request-state updates.
- Online/offline presence shown in the social UI.
- Room invitations sent to friends, with accept/decline handling.
- Notifications for friend requests, room invites, host changes, kicks, and invite declines.

**Accounts, profiles, and progression**
- Registration and login with display name, username, date of birth, password, and an optional avatar.
- Avatar validation: PNG, JPEG, or WebP, maximum 5 MB, with replace and remove support.
- Profile statistics: levels completed, matches won, best score, and total score.
- Single-player and multiplayer rank cards, rank points, global rank, and rank tier display.
- Leaderboard, and protected profile, multiplayer, and ranked routes.

**Current status**
- **Implemented in the reviewed client:** game UI, Phaser single-player systems, ten level modules, multiplayer UI/game modules, room/social event consumers, account/profile UI, leaderboard/rank UI, and static assets and audio.
- **Requires backend verification:** API implementation, Socket.IO server handlers, MongoDB schemas, authentication enforcement, persistence of results and ranks, reconnect policy, and deployment configuration.
- **Open decisions:** final AWS topology (EC2 vs. ECS/Fargate), authoritative simulation boundary, scaling strategy, feedback/analytics collection, production domain, observability, backup/restore, and budget assumptions.

### Benefits and Return on Investment
The web version gives players a direct way to try P.M.B without installing a native application, and gives the team a channel for pre-release testing and feedback. A link can make access easier during demonstrations and marketing activities.

Financial return and monthly savings have not yet been quantified. They should be assessed after estimating infrastructure costs and defining expected player traffic and the value of feedback to the release plan.
### 3. Solution Architecture
The architecture has two main traffic paths. For game delivery, a player’s browser sends an HTTPS request to CloudFront, which serves frontend assets from a private S3 origin using Origin Access Control (OAC). For game services, API and Socket.IO requests pass through CloudFront to the Node.js backend on EC2. The backend reads and writes application data in MongoDB Atlas, including users, rooms, and rankings.

The EC2 backend is placed in a VPC and is associated with a security group. The diagram also shows IAM, AWS Systems Manager, and Amazon CloudWatch for permissions, instance management, and monitoring. The diagram depicts one EC2 backend instance, so the initial design should be treated as a single-instance deployment until redundancy and scaling are added. This keeps the current Socket.IO contract; an API Gateway WebSocket and Lambda design would require a deliberate protocol and state-management redesign and is not part of this baseline.

**Architecture:**
<img width="3415" height="2099" alt="AWS Architecture-P M B - AWS Architecture drawio (2)" src="https://github.com/user-attachments/assets/6f779358-b2c8-4d73-8ff6-6ac86ecd7d69" />

**End-to-end workflow:**
<img width="1242" height="418" alt="AWS Architecture-P M B - End-to-End Workflow drawio" src="https://github.com/user-attachments/assets/9c69c324-2a3f-46d2-9930-8a945d6ef8bc" />


### AWS Services and external tools Used
- **Amazon CloudFront:** Delivers frontend assets and serves as the entry point for API and Socket.IO traffic.
- **Amazon S3:** Stores the static frontend files, including HTML, CSS, JavaScript, and game assets.
- **Amazon EC2:** Runs the Node.js, Express, and Socket.IO backend.
- **Amazon VPC:** Provides the network boundary and subnets for the backend environment.
- **Internet Gateway and route table:** Provide internet routing for the VPC as configured in the diagram.
- **Security Group:** Controls network access to the EC2 backend.
- **AWS IAM:** Provides permissions for AWS resources and operations.
- **AWS Systems Manager:** Supports remote instance management.
- **Amazon CloudWatch:** Supports monitoring, logs, and operational visibility.
- **AWS Secrets Manager or Parameter Store:** Holds backend secrets such as the JWT secret and database credentials.
- **MongoDB Atlas:** External database service used for users, rooms, rankings, profiles, and social relationships; it is not an AWS service.

### Component Design
- **Game Client:** Phaser 4 web game, served to players through CloudFront from an S3 bucket.
- **Request Routing:** CloudFront forwards api and socket.io requests to the backend origin.
- **Backend:** Node.js and Express handle HTTP requests; Socket.IO manages real-time communication and room events.
- **Data Store:** MongoDB Atlas stores the application data identified in the workflow diagram.
- **Network and Operations:** The EC2 instance runs in a VPC with a security group; IAM, Systems Manager, and CloudWatch support access management and operations.

### 4. Technical Implementation
**Implementation Phases**
- **Game and Architecture Review:** Confirm the three-player rule, room state model, event names, level availability, rank rules, authoritative server responsibilities, and the AWS deployment design. Locate and review the backend source, API routes, Socket.IO handlers, MongoDB schemas, and authentication middleware. (Mid month 2)
- **Frontend Delivery and asset creation:** Build the browser client, produce and publish static assets to S3 behind CloudFront. Verify login, room lifecycle, friend flow, invitations, character claiming, and leaderboard behavior in the client. (Mid month 2)
- **Backend and Database Integration:** Deploy the Node.js service on EC2, configure API and Socket.IO routing over HTTPS/WSS, secrets, CORS, health checks, logs, and backups, and connect MongoDB Atlas. (End month 2)
- **Integration and Release:** Run three-player functional tests, reconnect and latency tests, authorization tests, load tests, and browser/device compatibility tests across the complete browser-to-backend workflow before release. (Start to mid of month 3)

**Acceptance Criteria**
- Three authenticated users can create or join a room, become ready, and start one synchronized match.
- Friend search, request, and invite flows work and enforce authorization.
- A disconnected user can rejoin according to a documented timeout/state policy.
- Host transfer and kicking cannot be performed by non-hosts.
- Scores, stars, passes, results, and rank/stat updates are consistent across clients and persistence.
- The deployed client uses HTTPS/WSS and no hard-coded localhost endpoint.

**Technical Requirements**
- **Frontend:** HTML, CSS, JavaScript (ES modules), Vite, Phaser 4, Matter.js, and the Socket.IO client.
- **Backend:** Node.js, Express, Socket.IO, JWT authentication (`jsonwebtoken`, `bcryptjs`), and the MongoDB driver, hosted on Amazon EC2.
- **Content Delivery:** Amazon S3 and CloudFront, including the OAC configuration shown for the frontend origin.
- **Data:** MongoDB Atlas connectivity for users, rooms, rankings, profiles, and social data in scope.
- **Operations:** IAM permissions, Security Group rules, Systems Manager access, CloudWatch monitoring, and secrets management.
- **Deployment decisions to confirm:** EC2 instance size, backend origin configuration, database tier, backup approach, expected concurrent players, and WebSocket connection limits.

### 5. Timeline & Milestones 
**Project Timeline**
- Internship (Months 10-12): 3 months.
    - Month 10: Learn AWS services and knowledge, planning for a Game Design Document.
    - Month 11: Start bringing project to life, programming, making arts and wire with AWS services.
    - Month 12: Build, testing and polish the final product.
      
### 6. Budget Estimation 
<img width="1917" height="931" alt="image" src="https://github.com/user-attachments/assets/3581b074-e0d2-4863-90da-fa33319135d4" />

| Service | Usage | Estimated cost (USD/month) |
|---|---|---|
| Amazon EC2 | t3.micro instance, 730 hrs | $9.64 |
| Amazon EC2 | 16 GB gp3 EBS volume | $1.54 |
| Amazon VPC | Public IPv4 address, 730 hrs | $3.65 |
| AWS Secrets Manager | 1 secret, 1,000 API requests | $0.41 |
| Amazon CloudFront | 5,000 HTTPS requests, 1 GB data transfer out | $0.13 |
| Amazon CloudWatch | Log storage (minimal) | $0.00 |
| Amazon S3 | 0.053 GB storage | $0.00 |
| **Total** | | **$15.35** |

### 7. Risk Assessment
#### Risk Matrix
- **Network interruptions:** Players may disconnect during a cooperative session. Add reconnect handling and define what happens to a room when a player drops.
- **Single-instance failure or overload:** The diagram shows one EC2 backend. Monitor resource use and test expected concurrent load; add redundancy or scaling if availability requirements demand it.
- **Multiplayer state inconsistency:** Delays or dropped events can cause players to see different game states. Define which game state is authoritative and test synchronization under latency.
- **Unauthorized access or abuse:** Restrict backend access through Security Groups and validate requests, room membership, and resource usage.
- **Unexpected costs:** Track EC2 runtime, CloudFront traffic, S3 storage and requests, monitoring, and MongoDB Atlas charges. Configure budget and usage alerts.
- **Protocol drift:** Frontend and backend event payloads may diverge. Use a versioned event contract and shared schemas.
- **Client-authority cheating:** Clients could submit invalid throws, scores, or star collections. Make the server authoritative for match-critical actions and validate room membership and current turn.
- **Authentication and session abuse:** Protect JWTs, password hashes, avatar uploads, and profile endpoints; rate-limit login, search, and friend requests.
- **Room lifecycle edge cases:** Define behavior for host disconnect, full rooms, duplicate invites, match completion, stale rejoin tokens, and forfeits.
- **WebSocket scaling:** Socket.IO needs a stickiness/scaling strategy if multiple backend instances are introduced.
- **Data and privacy:** Define retention and access controls for accounts, birth dates, avatars, ranks, and social relationships.
- **Unsupported architecture claims:** Require an architecture review before presenting AWS services as implemented.
- **Database availability or data loss:** Establish a backup and recovery process appropriate to the selected MongoDB Atlas plan.

#### Mitigation Strategies (Pending)
- **Network interruptions:** Socket.IO automatic reconnection on the client, with a documented rejoin window. A player who returns within the window resumes the same room and match, and room state is kept on the server during that window.
- **Single-instance failure or overload:** Monitor EC2 CPU, memory, and open connections in CloudWatch, with alarms set before the instance reaches its limits. Load-test the expected concurrent rooms before launch to establish the instance size and the connection limit.
- **Multiplayer state inconsistency:** The server is the authority for match-critical actions (throws, passes, star collection, scoring). Clients render server-confirmed state and do not compute results on their own.
- **Unauthorized access or abuse:** Restrict backend access through Security Group rules that allow only CloudFront and administrative access. Validate JWTs, room membership, and host permissions on every protected route and socket event. Rate-limit login, user search, and friend requests.
- **Unexpected costs:** Set AWS Budgets alerts on EC2, CloudFront, S3, and CloudWatch spend, and review the monthly bill against the estimate. Use log retention limits in CloudWatch to control storage growth.
Database availability or data loss: Use MongoDB Atlas automated backups and point-in-time restore where the chosen tier supports them. Keep database credentials in Secrets Manager or Parameter Store, not in source code.

#### Contingency Plans (Pending)
- **EC2 instance failure:** Relaunch the backend from its infrastructure-as-code template or AMI, and restore the environment configuration from Secrets Manager or Parameter Store. Active matches are lost in this case, and players are returned to the lobby.
- **Bad backend release:** Roll back to the previous backend version and keep the previous build available until the new one is verified. Frontend releases are rolled back by repointing CloudFront to the previous S3 build.
- **Database outage or data loss:** Restore from the most recent Atlas backup, and test the restore procedure before launch. Record the restore time so the team knows the realistic recovery window.
- **Multiplayer service degradation:** If the Socket.IO backend is down or overloaded, keep offline single-player available so players can still use the game. Show a clear message in the multiplayer and login screens when those services are unavailable.
- **Infrastructure-as-code rollback:** Redeploy a known-good template version to restore the environment. Use this for repeatable recovery, not as the cost-control measure, which is covered by budget alerts.
- **Manual fallback if AWS fails:** Host the static frontend from an alternative location and point the team's shared link to it, so the marketing and feedback activities can continue while the backend is restored.

### 8. Expected Outcomes
#### Technical Improvements: 
- A browser-accessible version of P.M.B delivered through CloudFront.
- A working backend for HTTP APIs and real-time Socket.IO communication.
- Three-player cooperative room workflows, including friends, invitations, host controls, and rejoin, that can be tested with the intended player group size.
- Persistent storage for the agreed user, profile, social, room, and ranking data.
#### Long-term Value
The web release can help the team demonstrate the game, gather player feedback before the official release, and identify gameplay or usability issues. Usage data and feedback collection should be designed explicitly (an in-game feedback link/form, or a post-launch integration); neither is detailed in the diagrams.
