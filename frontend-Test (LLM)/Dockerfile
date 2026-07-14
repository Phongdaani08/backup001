FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_BACKEND_URL is read directly by the browser (see lib/api.ts),
# so it must be inlined at build time via a build arg.
ARG NEXT_PUBLIC_BACKEND_URL=http://localhost:9080
ENV NEXT_PUBLIC_BACKEND_URL=$NEXT_PUBLIC_BACKEND_URL

RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# No public/ dir in this app; copy the full built app rather than a
# hand-picked subset to avoid missing-file surprises.
COPY --from=builder /app ./

EXPOSE 3000
CMD ["npm", "run", "start"]
