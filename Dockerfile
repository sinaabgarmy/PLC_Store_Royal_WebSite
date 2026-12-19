# ICS Control Systems — production image (multi-stage)
# Build:  docker build -t ics-web .
# Run:    docker run -p 3000:3000 --env-file .env.production ics-web

FROM node:20-slim AS build
WORKDIR /app
COPY package*.json bun.lock ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:20-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json bun.lock ./
RUN npm ci --omit=dev --legacy-peer-deps --no-audit --no-fund
COPY server.ts ./
COPY src ./src
COPY --from=build /app/dist ./dist
RUN mkdir -p public/uploads
EXPOSE 3000
USER node
CMD ["npx", "tsx", "server.ts"]
