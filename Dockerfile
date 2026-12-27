FROM node:22-slim
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public
COPY config ./config
COPY models ./models
RUN mkdir -p /app/data && chown -R node:node /app
USER node
ENV PORT=3000 DATABASE_PATH=/app/data/rescue.sqlite
EXPOSE 3000
CMD ["node", "src/server.js"]
