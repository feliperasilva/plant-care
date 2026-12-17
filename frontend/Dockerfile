# Stage 1: Install dependencies
FROM node:24-alpine3.21 AS dependencies

WORKDIR /app

COPY package*.json ./
RUN npm ci

# Stage 2: Build web application
FROM node:24-alpine3.21 AS build

WORKDIR /app

ARG EXPO_PUBLIC_API_URL=/api
ARG EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=""
ENV EXPO_PUBLIC_API_URL=${EXPO_PUBLIC_API_URL}
ENV EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=${EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID}
ENV EXPO_NO_TELEMETRY=1

COPY --from=dependencies /app/node_modules ./node_modules
COPY . .

RUN npx expo export --platform web
RUN npm prune --omit=dev

# Stage 3: Production runtime
FROM node:24-alpine3.21 AS production

WORKDIR /app

ENV NODE_ENV=production
ENV EXPO_NO_TELEMETRY=1

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package*.json ./
COPY --from=build --chown=node:node /app/app.json ./

USER node

EXPOSE 8081

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8081/').then((r)=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["./node_modules/.bin/expo", "serve", "--port", "8081"]
