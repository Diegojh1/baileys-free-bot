FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --omit=dev && npm cache clean --force

COPY tsconfig.json ./
COPY src ./src

RUN npm install typescript tsx && npm run build

# Volumen para la sesión de WhatsApp (persistencia entre reinicios)
VOLUME ["/app/auth"]

ENV NODE_ENV=production
ENV AUTH_DIR=/app/auth

CMD ["node", "dist/index.js"]
