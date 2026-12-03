FROM node:22-alpine
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY apps/web apps/web
ARG API_INTERNAL_URL=http://api:4318
ENV API_INTERNAL_URL=$API_INTERNAL_URL
RUN pnpm --filter @behonush/web build
EXPOSE 4317
CMD ["pnpm", "--filter", "@behonush/web", "start"]
