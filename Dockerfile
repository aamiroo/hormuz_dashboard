# syntax=docker/dockerfile:1

# node:26.13.1-alpine3.24 (official, pinned by digest)
ARG NODE_IMAGE=node:26.13.1-alpine3.24@sha256:a90bda2938f2b57112d94ee2e3722c5346efca76e4a034042b5223197567a16c

# ── deps: install the full dependency tree (for build) ──────────────────
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ── builder: compile Next.js ────────────────────────────────────────────
FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build \
    && rm -rf .next/cache .next/dev

# ── prod-deps: runtime dependencies only ────────────────────────────────
FROM ${NODE_IMAGE} AS prod-deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
RUN npm ci --omit=dev --no-audit --no-fund

# ── runner: minimal runtime, non-root ───────────────────────────────────
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    BIND_HOST=0.0.0.0 \
    PORT=3000

RUN apk add --no-cache tini \
    && addgroup -S -g 1001 nodejs \
    && adduser -S -u 1001 -G nodejs nextjs

# Copy only the production dependencies.
COPY --from=prod-deps --chown=nextjs:nodejs /app/node_modules ./node_modules

# Copy the compiled Next.js output and required assets.
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Copy source files required at runtime.
COPY --chown=nextjs:nodejs package.json next.config.mjs server.mts ./
COPY --chown=nextjs:nodejs lib ./lib

# Remove the SWC binary that is not needed at runtime and makes the image larger.
RUN rm -rf /app/node_modules/@next/swc-*

# Drop privileges and run as non-root user.
USER nextjs
EXPOSE 3000
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.status < 500 ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "--experimental-strip-types", "server.mts"]
