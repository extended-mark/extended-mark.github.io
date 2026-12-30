# The site with its server (server.mjs), for a preview: docker build -t extended-mark-site . && docker run --rm -p 8080:8080 extended-mark-site
# What runs is Node, the server, dist/, the examples and the packs: the server uses Node's own modules only.

FROM node:22-bookworm-slim AS site
WORKDIR /app
COPY package.json package-lock.json source.mjs ./
COPY mui ./mui
# with it comes Extended Mark's source of the same release, in source/ (package.json: prepare)
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && test -s dist/home.html && test -s dist/docs/index.html && test -s dist/xtmd.wasm

FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=site /app/server.mjs /app/source.mjs /app/package.json ./
COPY --from=site /app/examples ./examples
COPY --from=site /app/dist ./dist
COPY --from=site /app/source/examples/graphs ./source/examples/graphs
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.mjs"]
