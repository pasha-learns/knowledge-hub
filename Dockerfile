FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

FROM node:24-alpine AS production
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache curl
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001 -G nodejs
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force && chown -R nestjs:nodejs /app
COPY --from=build --chown=nestjs:nodejs /app/dist ./dist
USER nestjs
EXPOSE 4000
CMD ["node", "dist/main"]
