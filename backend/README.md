# Reloadly Backend API

A simple Node.js Express API application for the Reloadly Tutorial.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file with the following variables:
```bash
PORT=3000
NODE_ENV=development
RELOADLY_CLIENT_ID=your_client_id_here
RELOADLY_CLIENT_SECRET=your_client_secret_here
RELOADLY_AUTH_URL=https://auth.reloadly.com/oauth/token
RELOADLY_AUDIENCE=https://giftcards-sandbox.reloadly.com
```

**Note:** For `RELOADLY_AUDIENCE`:
- Staging: `https://giftcards-sandbox.reloadly.com`
- Production: `https://giftcards.reloadly.com`

3. Start the server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

## API Endpoints

- `GET /api/token` - Generate/get Reloadly access token
- `GET /api/balance` - Get account balance

## Port

Default port: 3000 (configurable via `.env` file)

