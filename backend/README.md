# QLDA Backend API

Backend API cho ứng dụng Quản lý Dự án, sử dụng Node.js, Express và SQL Server.

## 📋 Yêu cầu

- Node.js 18+
- SQL Server 2019+ (hoặc SQL Server Express)
- npm hoặc yarn

## 🚀 Cài đặt

### 1. Cài đặt dependencies

```bash
cd backend
npm install
```

### 2. Tạo Database

Mở SQL Server Management Studio (SSMS) và chạy các lệnh sau:

```sql
-- Tạo database
CREATE DATABASE QLDA;
GO

-- Sử dụng database
USE QLDA;
GO
```

Sau đó chạy file `database/schema.sql` để tạo các bảng và dữ liệu mẫu.

### 3. Cấu hình kết nối

Tạo file `.env` trong thư mục `backend`:

```env
# SQL Server Configuration
DB_SERVER=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=YourPassword123
DB_NAME=QLDA

# Server Configuration
PORT=3001
```

**Lưu ý**: Thay đổi thông tin kết nối phù hợp với cấu hình SQL Server của bạn.

### 4. Khởi động server

```bash
# Development mode (có hot reload)
npm run dev

# Production mode
npm start
```

Server sẽ chạy tại: `http://localhost:3001`

## 📚 API Endpoints

### Health Check
- `GET /api/health` - Kiểm tra trạng thái server

### Users
- `GET /api/users` - Lấy danh sách users
- `GET /api/users/:id` - Lấy user theo ID
- `POST /api/users` - Tạo user mới
- `PUT /api/users/:id` - Cập nhật user
- `DELETE /api/users/:id` - Xóa user
- `PATCH /api/users/:id/status` - Cập nhật trạng thái online

### Projects
- `GET /api/projects` - Lấy danh sách projects
- `GET /api/projects/:id` - Lấy project theo ID
- `POST /api/projects` - Tạo project mới
- `PUT /api/projects/:id` - Cập nhật project
- `DELETE /api/projects/:id` - Xóa project
- `GET /api/projects/:id/members` - Lấy thành viên
- `POST /api/projects/:id/members` - Thêm thành viên
- `DELETE /api/projects/:id/members/:userId` - Xóa thành viên
- `GET /api/projects/:id/columns` - Lấy columns
- `POST /api/projects/:id/columns` - Thêm column
- `PUT /api/projects/:id/columns/:columnId` - Cập nhật column
- `DELETE /api/projects/:id/columns/:columnId` - Xóa column

### Tasks
- `GET /api/tasks` - Lấy danh sách tasks
- `GET /api/tasks?projectId=xxx` - Lấy tasks theo project
- `GET /api/tasks/:id` - Lấy task theo ID
- `GET /api/tasks/:id/children` - Lấy tasks con
- `POST /api/tasks` - Tạo task mới
- `PUT /api/tasks/:id` - Cập nhật task
- `PATCH /api/tasks/:id/move` - Di chuyển task
- `DELETE /api/tasks/:id` - Xóa task

#### Subtasks
- `GET /api/tasks/:id/subtasks` - Lấy subtasks
- `POST /api/tasks/:id/subtasks` - Thêm subtask
- `PATCH /api/tasks/:id/subtasks/:subtaskId/toggle` - Toggle subtask
- `DELETE /api/tasks/:id/subtasks/:subtaskId` - Xóa subtask

#### Comments
- `GET /api/tasks/:id/comments` - Lấy comments
- `POST /api/tasks/:id/comments` - Thêm comment
- `DELETE /api/tasks/:id/comments/:commentId` - Xóa comment

#### Tags
- `POST /api/tasks/:id/tags` - Thêm tag
- `DELETE /api/tasks/:id/tags/:tagId` - Xóa tag

## 🗄️ Cấu trúc Database

```
Users           - Người dùng
Projects        - Dự án
ProjectMembers  - Thành viên dự án
Columns         - Cột Kanban
Tags            - Thẻ
Tasks           - Công việc (hỗ trợ phân cấp)
TaskTags        - Liên kết Task-Tag
Subtasks        - Checklist
Attachments     - Tệp đính kèm
Comments        - Bình luận
Notifications   - Thông báo
ActivityLogs    - Lịch sử hoạt động
UserSettings    - Cài đặt người dùng
```

## 🔧 Troubleshooting

### Lỗi kết nối SQL Server

1. Kiểm tra SQL Server đang chạy
2. Kiểm tra TCP/IP được enable trong SQL Server Configuration Manager
3. Kiểm tra firewall cho phép port 1433
4. Đảm bảo thông tin đăng nhập đúng trong file `.env`

### Lỗi "Login failed for user 'sa'"

1. Enable SQL Server Authentication:
   - Mở SSMS → Server Properties → Security
   - Chọn "SQL Server and Windows Authentication mode"
2. Enable user sa và đặt password:
   - Security → Logins → sa → Properties
   - Set password và enable login

## 📝 License

MIT





