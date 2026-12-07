FROM oven/bun:1-alpine AS builder

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

RUN bun run build

FROM nginx:alpine AS runner

ARG VERSION
ARG BUILD_TIME

COPY ./nginx.conf /etc/nginx/nginx.conf
# Rendered to /etc/nginx/conf.d/default.conf at start-up (MDRIVE_WEB_API_ORIGIN is substituted)
COPY ./docker/default.conf.template /etc/nginx/templates/default.conf.template
# Runtime settings: the API origin for the proxy, and /config.js for the browser (written at every start)
COPY ./docker/api-origin.envsh /docker-entrypoint.d/15-api-origin.envsh
COPY ./docker/runtime-config.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh

COPY --from=builder /app/dist /usr/share/nginx/html

ENV NODE_ENV=production
ENV VUE_APP_VERSION=$VERSION
ENV VUE_APP_BUILD_TIME=$BUILD_TIME
# Runtime settings (container env): MDRIVE_WEB_API_ORIGIN (or VITE_MDRIVE_WEB_API_URL), VITE_MDRIVE_WEB_SITE_URL

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
