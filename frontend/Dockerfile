FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# package-lock.json is currently out of sync with package.json in this repo,
# which `npm ci` refuses to tolerate; `npm install` will resync it.
RUN npm install

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_* values are inlined into the client bundle at build time.
ARG NEXT_PUBLIC_SESSION_IDLE_MS=60000
ARG NEXT_PUBLIC_DEFAULT_WORKSPACE_ID=mock-workspace-sales-123
ENV NEXT_PUBLIC_SESSION_IDLE_MS=$NEXT_PUBLIC_SESSION_IDLE_MS
ENV NEXT_PUBLIC_DEFAULT_WORKSPACE_ID=$NEXT_PUBLIC_DEFAULT_WORKSPACE_ID

RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# next-intl resolves message files at runtime via a dynamic import
# (see src/i18n/request.ts), which Next's build-output tracing doesn't
# always catch. Copy the full built app (source + .next + node_modules)
# rather than a hand-picked subset, so nothing is missing at runtime.
COPY --from=builder /app ./

EXPOSE 3000
CMD ["npm", "run", "start"]
