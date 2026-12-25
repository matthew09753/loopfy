FROM node:22-alpine

WORKDIR /app

# Copy package manifests first for layer caching
COPY package*.json ./
RUN npm ci

# Copy application source, schema, seed data, and pre-generated audio/covers
COPY . .

# Build React + Vite production bundle into /app/dist
RUN npm run build

# Ensure SQLite database directory exists
RUN mkdir -p /app/database /app/server/media/audio /app/server/media/covers

ENV NODE_ENV=production
ENV PORT=3001

EXPOSE 3001

# Auto-initializes SQLite database if missing, then starts Express + static frontend
CMD ["npm", "start"]
