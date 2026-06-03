FROM node:20-alpine AS base

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Environment variable fallback
ENV NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Build Next.js app
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
