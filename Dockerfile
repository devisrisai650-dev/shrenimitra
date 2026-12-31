FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-fund --no-audit
COPY public ./public
COPY server.js admin.html ./
USER node
EXPOSE 3000
CMD ["node","server.js"]
