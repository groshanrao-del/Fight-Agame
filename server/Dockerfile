FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
EXPOSE 2567
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:2567/health || exit 1
CMD ["node", "dist/index.js"]
