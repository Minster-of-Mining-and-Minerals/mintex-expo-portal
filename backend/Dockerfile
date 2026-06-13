# syntax=docker/dockerfile:1

FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat python3 make g++

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS runner
ENV NODE_ENV=production
ENV TZ=UTC

RUN addgroup --system --gid 1001 appgroup \
  && adduser --system --uid 1001 --ingroup appgroup appuser

COPY package.json package-lock.json ./
COPY --from=deps /app/node_modules ./node_modules
COPY --chown=appuser:appgroup . .

RUN chmod +x docker-entrypoint.sh \
  && mkdir -p uploads/attachments public/uploads/temp public/uploads/solutions \
  && chown -R appuser:appgroup /app

USER appuser

EXPOSE 4000 5000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=5 \
  CMD node -e "require('http').get('http://127.0.0.1:4000/', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

ENTRYPOINT ["./docker-entrypoint.sh"]
