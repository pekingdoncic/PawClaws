FROM node:22 AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM zeabur/caddy-static:latest AS runtime

COPY --from=build /app/dist /usr/share/caddy
