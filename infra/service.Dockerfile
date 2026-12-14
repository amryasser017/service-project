# One Dockerfile for every NestJS application in the monorepo.
# Build:  docker build -f infra/service.Dockerfile --build-arg APP=apps/services/wallet-service -t skillbridge/wallet .
FROM node:22-alpine AS build
WORKDIR /repo
ARG APP
COPY package.json package-lock.json turbo.json tsconfig.base.json ./
COPY packages ./packages
COPY apps ./apps
RUN rm -rf apps/client && npm ci --no-audit --no-fund --workspaces --include-workspace-root
RUN npx turbo build --filter="./${APP}"
# Keep only production dependencies.
RUN npm prune --omit=dev

FROM node:22-alpine
ENV NODE_ENV=production HOST=0.0.0.0
WORKDIR /repo
ARG APP
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/packages ./packages
COPY --from=build /repo/${APP}/package.json ./${APP}/package.json
COPY --from=build /repo/${APP}/dist ./${APP}/dist
WORKDIR /repo/${APP}
USER node
CMD ["node", "dist/main.js"]
