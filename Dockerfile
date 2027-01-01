
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

# Install dependencies for TypeScript compilation
RUN npm ci

COPY . .

# Compile TypeScript
RUN npm run build

# Keep production dependencies only
RUN npm prune --omit=dev

# Cloudinary/local upload directory permissions
RUN mkdir -p /app/src/uploads \
    && chown -R node:node /app

EXPOSE 5000

USER node

CMD ["node", "dist/index.js"]
