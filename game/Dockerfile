FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY assets ./assets
RUN mkdir data && chown node:node data
USER node
ENV PORT=3000 SAVE_FILE=/app/data/save.json
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "src/server.js"]
