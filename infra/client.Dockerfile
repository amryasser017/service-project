# Next.js web app (standalone output). NEXT_PUBLIC_API_URL is baked in at build time.
FROM node:22-alpine AS build
WORKDIR /repo
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json turbo.json tsconfig.base.json ./
COPY apps/client ./apps/client
RUN npm ci --no-audit --no-fund --workspace=@skillbridge/client --include-workspace-root
RUN npm run build --workspace=@skillbridge/client

FROM node:22-alpine
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /repo/apps/client/.next/standalone ./
COPY --from=build /repo/apps/client/.next/static ./apps/client/.next/static
COPY --from=build /repo/apps/client/public ./apps/client/public
USER node
EXPOSE 3000
CMD ["node", "apps/client/server.js"]
