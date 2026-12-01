# Build from monorepo root: docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /repo

COPY package.json ./
COPY packages/contracts/package.json ./packages/contracts/
COPY apps/api/package*.json ./apps/api/

RUN npm install --workspaces --include-workspace-root=false

COPY packages/contracts ./packages/contracts
COPY apps/api ./apps/api

RUN npm --workspace=@tmo/contracts run build && npm --workspace=@tmo/api run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/packages/contracts ./node_modules/@tmo/contracts
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/migrations ./migrations
COPY --from=build /repo/apps/api/package.json ./package.json
RUN mkdir -p storage/pdfs storage/signatures
EXPOSE 4000
CMD ["node", "dist/main"]
