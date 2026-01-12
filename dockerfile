FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY src ./src

# Create data directory
RUN mkdir -p /app/data/mbtiles

# Expose port
EXPOSE 3000

# Start app
CMD ["npm", "start"]
