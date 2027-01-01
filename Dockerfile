
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

# Install production and development dependencies
RUN npm ci

COPY . .

# Compile TypeScript and resolve aliases
RUN npm run build

# Remove development dependencies after compilation
RUN npm prune --omit=dev

# Create upload directory
RUN mkdir -p /app/src/uploads \
    && chown -R node:node /app

EXPOSE 5000

USER node

CMD ["npm", "start"]
