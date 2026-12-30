# The live site in one image: the server with the built website.
# Settings and passwords are never in here. docker-compose.yml gives them when the server starts.
# Same Node version as .node-version.

FROM node:26.15.1-slim AS website
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --include=dev
COPY web ./
RUN npm run build

FROM node:26.15.1-slim
ENV NODE_ENV=production
WORKDIR /app
COPY server/package.json server/package-lock.json ./server/
RUN npm ci --prefix server --omit=dev
COPY server ./server
COPY --from=website /app/web/dist ./web/dist
# The volume for uploads starts with the owner of this folder.
RUN mkdir /data && chown node:node /data
USER node
# node itself and not npm, so it gets the signal to stop.
CMD ["node", "server/src/server.js"]
