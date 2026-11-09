# ==============================================================================
# Production Dockerfile for Google Cloud Run / Container Registry
# App: bin chicken - ESP32 Android Flasher & Tool
# ==============================================================================

# Stage 1: Build client assets and compile server
FROM node:22-slim AS builder

WORKDIR /app

# Install build dependencies
COPY package*.json ./
RUN npm ci

# Copy all source files
COPY . .

# Build production assets (Vite frontend -> dist/)
RUN npm run build

# Stage 2: Production runtime image
FROM node:22-slim AS runner

WORKDIR /app

# Set production environment
ENV NODE_ENV=production
# Default port if not provided by Cloud Run (Cloud Run automatically sets $PORT)
ENV PORT=3000

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy built static frontend from builder stage
COPY --from=builder /app/dist ./dist
# Copy server entrypoint and assets
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/public ./public
COPY --from=builder /app/src ./src

# Expose the application port
EXPOSE 3000

# Start server (listens on 0.0.0.0 and process.env.PORT)
CMD ["node", "server.ts"]
