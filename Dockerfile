FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY game.mjs server.mjs SPICE-LICENSE.txt ./
USER node
ENV HOST=0.0.0.0 PORT=8080 DB_FILE=/data/rooms.sqlite
EXPOSE 8080
CMD ["node","server.mjs"]
