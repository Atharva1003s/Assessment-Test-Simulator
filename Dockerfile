FROM node:20-alpine

WORKDIR /app

# Install root, server, and client dependencies
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/
RUN npm run install:all

# Copy source and build frontend bundle
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=5000
ENV ALLOW_DEMO_SESSION=true

EXPOSE 5000

CMD ["npm", "start"]
