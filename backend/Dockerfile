# Backend Dockerfile - Node.js API
FROM node:18-alpine

# Tạo thư mục làm việc
WORKDIR /app

# Copy package files
COPY package*.json ./

# Cài đặt dependencies
RUN npm install

# Copy source code
COPY . .

# Expose port
EXPOSE 3001

# Khởi động server
CMD ["npm", "run", "dev"]





