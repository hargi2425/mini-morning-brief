FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/prisma.config.ts ./apps/api/
COPY apps/api/prisma ./apps/api/prisma
RUN npm ci -w api
COPY apps/api ./apps/api
COPY data ./data
RUN npm run build -w api
WORKDIR /app/apps/api
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/import/run.js ../../data/market_data.csv && node dist/local.js"]
