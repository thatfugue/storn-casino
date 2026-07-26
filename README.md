# Storn Casino — Open Source Torn Gaming & Community Platform

[![Live Demo](https://img.shields.io/badge/Live_Demo-storn.tech-1475E1?style=for-the-badge&logo=vercel&logoColor=white)](https://storn.tech)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.8-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![Prisma](https://img.shields.io/badge/Prisma-5.21-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

An open-source casino and community web application built for **Torn City**. It provides a full-stack starting point with real-time multiplayer chat, provably fair game verification, automated deposit tracking via the Torn API, and an admin dashboard.

### 🌐 Live Demo
You can try out a live deployment here: **[https://storn.tech](https://storn.tech)**

---

## 📸 Screenshots

| **Casino Lobby & Live Feed** | **Provably Fair Mines Game** |
| :---: | :---: |
| [![Casino Lobby](https://i.imgur.com/M1TWZID.png)](https://storn.tech) | [![Mines Game](https://i.imgur.com/0haBHtK.png)](https://storn.tech) |
| **VIP Loyalty Club** | **User Profile & Transaction History** |
| [![VIP Loyalty Club](https://i.imgur.com/Hk2JgLz.png)](https://storn.tech) | [![User Profile](https://i.imgur.com/bfdjOke.png)](https://storn.tech) |
| **Live Chat & Badges** | **Torn API Economy & Wallet** |
| [![Live Chat](https://i.imgur.com/hYTEpsm.png)](https://storn.tech) | [![Wallet & Torn API](https://i.imgur.com/oDtnjGU.png)](https://storn.tech) |

<br>

<div align="center">
  <h3><b>Admin & Moderation Dashboard</b></h3>
  <a href="https://storn.tech" target="_blank">
    <img src="https://i.imgur.com/WE8Q4C5.png" alt="Admin Dashboard" width="760" />
  </a>
</div>

---

## What's Included

### Provably Fair Gaming
- **HMAC-SHA256 Verification**: Rounds are calculated using a server seed, a user-defined client seed, and a sequential nonce so results can be verified independently.
- **Mines Game**: A Minesweeper-style game where players pick grid tiles, avoid hidden mines, and cash out whenever they want.

### Real-Time Chat & Live Feed
- **Socket.io Chat**: Includes General and Staff-only rooms, basic 3-second rate limiting, user role badges, and profile inspect cards.
- **Live Activity Feed**: Broadcasts active bets and larger payouts across connected clients without refreshing the page.

### Torn City API Integration
- **Key Authentication**: Users log in using their official Torn API key.
- **Automated Deposits**: A background cron poller checks incoming Torn events for unique 8-character memo codes and automatically credits user balances.
- **Torn Profiles**: Links local accounts to verified Torn user IDs and external profile links.

### Admin & Moderation Tools
- **Role Management**: Basic permissions for User, Tester, Moderator, and Admin roles.
- **Moderation Actions**: Moderators can mute players, issue temporary bans, or lock global chat.
- **Platform Management**: Admins can adjust user balances, process withdrawals, check audit logs, and toggle maintenance mode.

### VIP Tiers
- **Wager Tracking**: Users progress through 5 tiers (Bronze, Silver, Gold, Platinum, Diamond) based on total wagered volume.
- **Custom Medals**: Admins can assign custom badges or override VIP levels manually.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express.js, TypeScript, Socket.io
- **Database**: PostgreSQL with Prisma ORM
- **Auth & Math**: JWT Authentication, HMAC-SHA256 seed hashing

---

## Project Structure

```text
storn-casino/
├── client/                     # Next.js Frontend
│   ├── public/                 # Static assets and sounds
│   └── src/
│       ├── app/                # App Router pages (Mines, VIP Club, Profile, Admin)
│       ├── components/         # Reusable UI components (Navbar, ChatPanel, WalletModal)
│       ├── store/              # State stores (useAuthStore, useUIStore)
│       └── utils/              # Helper functions
└── server/                     # Express + Socket.io Backend
    ├── prisma/                 # Database schema and migrations
    └── src/
        ├── controllers/        # Route handlers (Auth, Game, Chat, Admin, User)
        ├── routes/             # REST endpoints
        └── services/           # Background services (Mines Engine, Socket Server, Deposit Cron)
```

---

## Local Development Setup

### 1. Requirements
- Node.js v18+
- A running PostgreSQL database
- A Torn City API key (for testing deposit verification)

### 2. Backend Setup
```bash
cd server
npm install
```

Create a `.env` file inside `/server`:
```env
PORT=5000
DATABASE_URL="postgresql://username:password@localhost:5432/storn_db?sslmode=disable"
JWT_SECRET="your-jwt-secret"
ADMIN_API_KEY="your-torn-admin-api-key"
```

Push the schema to your database and run the server:
```bash
npx prisma db push
npm run dev
```

### 3. Frontend Setup
```bash
cd client
npm install
```

Create a `.env.local` file inside `/client`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Start the frontend app:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Provably Fair Math

How round outcomes are calculated:
1. **Server Seed**: The server generates a random 16-byte hex string and shares its `SHA-256` hash with the client before the round begins.
2. **Client Seed**: A random string set by the player (can be changed anytime).
3. **Nonce**: A number that increments by 1 after each game played.
4. **Verification**: When a round finishes, the server reveals the unhashed server seed. Anyone can compute `HMAC_SHA256(server_seed, client_seed + nonce)` to verify that the tile positions were not altered after the bet was placed.

---

## License

MIT License. Open source for anyone to learn from, modify, or host.
