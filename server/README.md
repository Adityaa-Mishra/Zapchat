# Zap Chat Backend

Production-ready backend for an anonymous random video calling platform. Designed for Node.js, Express.js, Socket.IO, WebRTC signaling, and MongoDB.

## Features

- Gender-based matchmaking queue
- WebRTC signaling with offer/answer/ICE
- Real-time text chat and room messaging
- Call history with pagination
- User profiles with locked gender
- Reporting system with duplicate prevention
- JWT authentication and protected REST APIs
- Security middleware: Helmet, CORS, rate limiting, sanitization

## Folder structure

```
server/
  package.json
  server.js
  .env.example
  src/
    config/
    controllers/
    middleware/
    models/
    routes/
    sockets/
    services/
    utils/
    validators/
```

## Setup

1. Install dependencies:

```bash
cd server
npm install
```

2. Create `.env` from `.env.example`.
3. Start local server:

```bash
npm run dev
```

## API Documentation

See `docs/api.md` and `docs/socket-events.md` for full details.
