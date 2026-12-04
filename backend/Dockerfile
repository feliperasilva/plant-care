# Stage 1: Install dependencies
FROM node:24-alpine AS dependencies

WORKDIR /app

COPY package*.json ./
RUN npm ci

# Stage 2: Build application
FROM node:24-alpine AS build

WORKDIR /app

COPY --from=dependencies /app/node_modules ./node_modules
COPY . .

RUN DATABASE_URL="mysql://build:build@localhost:3306/plant_care" npx prisma generate
RUN npm run build
RUN npm prune --omit=dev

# Stage 3: Production runtime
FROM node:24-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package*.json ./

USER node

EXPOSE 3000

CMD ["node", "dist/main"]
