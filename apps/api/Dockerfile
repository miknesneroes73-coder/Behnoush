FROM node:22-alpine
RUN apk add --no-cache openssl
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY apps/api apps/api
RUN pnpm --filter @behonush/api build
RUN chmod +x apps/api/docker-entrypoint.sh
EXPOSE 4318
ENTRYPOINT ["sh", "apps/api/docker-entrypoint.sh"]
