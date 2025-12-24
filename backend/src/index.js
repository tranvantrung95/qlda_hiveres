require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db');

// Import routes
const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');
const projectsRouter = require('./routes/projects');
const tasksRouter = require('./routes/tasks');
const notificationsRouter = require('./routes/notifications');
const activityLogsRouter = require('./routes/activityLogs');
const calendarRouter = require('./routes/calendar');
const departmentsRouter = require('./routes/departments');
const categoriesRouter = require('./routes/categories');
const uploadsRouter = require('./routes/uploads');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/activity-logs', activityLogsRouter);
app.use('/api/calendar', calendarRouter);
app.use('/api/departments', departmentsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/uploads', uploadsRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'API đang hoạt động!',
    timestamp: new Date().toISOString(),
  });
});

// API info
app.get('/api', (req, res) => {
  res.json({
    name: 'QLDA API',
    version: '2.0.0',
    description: 'API cho ứng dụng Quản lý Dự án',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      projects: '/api/projects',
      tasks: '/api/tasks',
      notifications: '/api/notifications',
      activityLogs: '/api/activity-logs',
      calendar: '/api/calendar',
      departments: '/api/departments',
      categories: '/api/categories',
      uploads: '/api/uploads',
      health: '/api/health',
    },
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Đã xảy ra lỗi server',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'API endpoint không tồn tại' });
});

// Start server
async function startServer() {
  try {
    // Kết nối database
    await db.connect();
    
    // Start Express server
    app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   🚀 QLDA Backend Server đang chạy!                   ║
║                                                       ║
║   📍 URL: http://localhost:${PORT}                      ║
║   📚 API: http://localhost:${PORT}/api                  ║
║   💚 Health: http://localhost:${PORT}/api/health        ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('❌ Không thể khởi động server:', error.message);
    console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   ⚠️  HƯỚNG DẪN CẤU HÌNH SQL SERVER:                  ║
║                                                       ║
║   1. Tạo file .env trong thư mục backend:             ║
║      DB_SERVER=localhost                              ║
║      DB_PORT=1433                                     ║
║      DB_USER=sa                                       ║
║      DB_PASSWORD=YourPassword123                      ║
║      DB_NAME=QLDA                                     ║
║      PORT=3001                                        ║
║                                                       ║
║   2. Chạy script SQL để tạo database:                 ║
║      - Mở SQL Server Management Studio                ║
║      - Chạy file: backend/database/schema.sql         ║
║                                                       ║
║   3. Khởi động lại server: npm run dev                ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
    `);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🔌 Đang đóng kết nối...');
  await db.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await db.close();
  process.exit(0);
});

startServer();





