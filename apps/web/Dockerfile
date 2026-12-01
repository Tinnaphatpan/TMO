# Build from monorepo root: docker build -f apps/web/Dockerfile .
# Zero build-time NEXT_PUBLIC_API_URL required — BFF proxies both REST & SSE via runtime BACKEND_URL.
FROM node:22-alpine AS build
WORKDIR /repo

COPY package.json ./
COPY packages/contracts/package.json ./packages/contracts/
COPY apps/web/package*.json ./apps/web/

RUN npm install --workspaces --include-workspace-root=false

COPY packages/contracts ./packages/contracts
COPY apps/web ./apps/web

RUN npm --workspace=@tmo/contracts run build && npm --workspace=@tmo/web run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /repo/apps/web/public ./apps/web/public
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
