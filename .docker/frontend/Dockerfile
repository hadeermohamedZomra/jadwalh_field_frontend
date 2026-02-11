# Stage 1: Build frontend (monorepo)
FROM node:22-alpine AS builder

WORKDIR /app

# Copy workspace and package files
COPY package.json package-lock.json ./
COPY apps/react-app/package.json ./apps/react-app/
COPY packages/api/package.json ./packages/api/
COPY packages/hooks/package.json ./packages/hooks/
COPY packages/ui/package.json ./packages/ui/
COPY packages/utils/package.json ./packages/utils/

# Install all dependencies (including workspaces)
RUN npm ci

# Copy source
COPY apps/react-app ./apps/react-app
COPY packages ./packages

# Build react-app (uses workspace packages)
RUN npm run build --workspace=apps/react-app

# Stage 2: Serve with nginx
FROM nginx:alpine

# Remove default config and copy custom
RUN rm -f /etc/nginx/conf.d/default.conf
COPY .docker/nginx/conf.d/frontend.conf /etc/nginx/conf.d/default.conf

# Copy built assets from builder
COPY --from=builder /app/apps/react-app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
