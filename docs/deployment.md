# Deployment

## Requirements

- Node.js 22.7+ (required for the `--experimental-transform-types` flag used by `server.mts`)
- npm 9+
- Optional: Docker or Podman
- Optional: AISStream API key for live vessel data

## Local Development

```bash
npm install
cp .env.example .env.local
# Edit .env.local as needed
npm run dev
```

- App: `http://localhost:3000`
- WebSocket: `ws://localhost:3000/ws/dashboard`

The `dev` and `start` scripts load `.env.local` via Node's `--env-file=.env.local`.

## Production (Node.js)

```bash
npm install
npm run build
npm start
```

Set required environment variables in `.env.local` or your process environment.

## Container

Build and run with Docker:

```bash
docker build -t hormuz-dashboard .
docker run --rm -p 3000:3000 --env-file .env.local hormuz-dashboard
```

Or with Docker Compose:

```bash
docker compose up --build
```

Podman users can use `podman build` / `podman run` or `podman-compose` with the same files.

The provided image uses `node:26-alpine` and runs `npm run start`.

## Environment Configuration

See [../.env.example](../.env.example) for supported variables.

Key variables:

| Variable | Default | Purpose |
|----------|---------|---------|
| `BIND_HOST` | `0.0.0.0` | Bind address |
| `PORT` | `3000` | HTTP/WebSocket port |
| `MARKET_REFRESH_MS` | `30000` | Market refresh interval |
| `NEWS_REFRESH_MS` | `60000` | News refresh interval |
| `NEWS_MAX_AGE_MS` | `259200000` | Max news age |
| `AISSTREAM_API_KEY` | empty | Enables AIS ingest |
| `NEWS_RSS_FEEDS` | empty | Comma-separated RSS feeds override |
| `UPSTASH_REDIS_REST_URL` | empty | Optional Redis cache URL |
| `UPSTASH_REDIS_REST_TOKEN` | empty | Optional Redis cache token |
| `USD_IRR_API_URL` | empty | Optional USD/IRR source |
| `TENDIX_API_TOKEN` | empty | Optional Tindex token |
| `ALANCHAND_API_URL` | empty | Optional Alanchand USD/IRR source |

## Reverse Proxy / TLS

When deploying behind a reverse proxy:

- Proxy HTTP to the Node.js server.
- Forward WebSocket upgrade requests for `/ws/dashboard`.
- Set external TLS at the proxy.

## Notes

- The app uses an in-memory snapshot store (single process).
- No authentication is built into the public REST/WebSocket endpoints.
- Do not expose secret environment values in client-side code.
