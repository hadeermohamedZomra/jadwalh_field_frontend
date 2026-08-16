# Stage 1: Build next-app (monorepo)
FROM node:22-alpine AS builder

WORKDIR /app

ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_BASE_URL
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL
ENV NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
COPY apps/next-app/package.json ./apps/next-app/
COPY apps/react-app/package.json ./apps/react-app/
COPY packages/api/package.json ./packages/api/
COPY packages/hooks/package.json ./packages/hooks/
COPY packages/ui/package.json ./packages/ui/
COPY packages/utils/package.json ./packages/utils/

# Install all deps including typescript / @types/* (do not set NODE_ENV=production here)
RUN npm ci --no-audit --no-fund || (echo '==== npm ci failed; last log ===='; ls -1t /root/.npm/_logs/*-debug-0.log 2>/dev/null | head -1 | xargs -r tail -n 80; exit 1)

COPY apps/next-app ./apps/next-app
COPY packages ./packages

RUN NODE_ENV=production npm run build --workspace=apps/next-app

# Stage 2: Run Next.js standalone server
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/next-app/public ./apps/next-app/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/next-app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/next-app/.next/static ./apps/next-app/.next/static

USER nextjs

EXPOSE 3001

CMD ["node", "apps/next-app/server.js"]
