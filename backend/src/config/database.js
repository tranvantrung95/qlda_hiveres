/**
 * Cấu hình kết nối SQL Server
 * 
 * Cách sử dụng:
 * 1. Tạo file .env trong thư mục backend với nội dung:
 *    DB_SERVER=localhost
 *    DB_PORT=1433
 *    DB_USER=sa
 *    DB_PASSWORD=YourStrong@Password123
 *    DB_NAME=QLDA
 *    PORT=3001
 * 
 * 2. Hoặc chỉnh sửa trực tiếp các giá trị bên dưới
 * 
 * Nếu chạy với Docker:
 *    DB_SERVER=sqlserver (tên container)
 *    DB_PASSWORD=YourStrong@Password123
 */

require('dotenv').config();

const config = {
  server: process.env.DB_SERVER || 'localhost',
  port: parseInt(process.env.DB_PORT) || 1433,
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || 'YourStrong@Password123',
  database: process.env.DB_NAME || 'QLDA',
  options: {
    encrypt: false, // Đặt true nếu sử dụng Azure SQL
    trustServerCertificate: true, // Cho phép self-signed certificates
    enableArithAbort: true,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

module.exports = config;





