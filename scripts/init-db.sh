#!/bin/bash
# Script khởi tạo database QLDA trên Docker

echo "🐳 Khởi tạo SQL Server và Database QLDA..."

# Chờ SQL Server khởi động
echo "⏳ Đợi SQL Server khởi động (30 giây)..."
sleep 30

# Tạo database
echo "📦 Tạo database QLDA..."
docker exec -it qlda-sqlserver /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "YourStrong@Password123" -C \
  -Q "IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'QLDA') CREATE DATABASE QLDA;"

# Chạy schema
echo "📝 Chạy schema.sql..."
docker exec -i qlda-sqlserver /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "YourStrong@Password123" -C -d QLDA \
  < backend/database/schema.sql

echo "✅ Database đã được khởi tạo thành công!"
echo ""
echo "📊 Thông tin kết nối:"
echo "   Server: localhost"
echo "   Port: 1433"
echo "   User: sa"
echo "   Password: YourStrong@Password123"
echo "   Database: QLDA"





