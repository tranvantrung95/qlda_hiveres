# TaskFlow - Ứng dụng Quản lý Dự án

Ứng dụng quản lý dự án và công việc hiện đại với giao diện Dark Mode, được xây dựng bằng React, TypeScript và Tailwind CSS.

## 🚀 Tính năng

### Màn hình chính
- **Bảng điều khiển (Dashboard)**: Tổng quan về các dự án, KPI, thống kê công việc
- **Quản lý Dự án**: Xem danh sách dự án dạng lưới hoặc bảng
- **Chi tiết Dự án**: 
  - Bảng Kanban kéo thả
  - Xem Lịch theo tháng/tuần/ngày
  - Biểu đồ Gantt
  - Danh sách công việc

### Quản lý công việc
- Tạo, chỉnh sửa, xóa công việc
- Phân loại theo độ ưu tiên và độ khó
- Gắn thẻ (tags) và subtasks
- Đính kèm tệp từ Google Drive

### Cộng tác nhóm
- Quản lý thành viên (dạng lưới và bảng)
- Phân quyền vai trò
- Mời thành viên mới

### Báo cáo & Phân tích
- Dashboard phân tích hiệu suất
- Biểu đồ xu hướng hoàn thành
- Phân bổ công việc theo dự án

### Tính năng khác
- Hệ thống thông báo
- Cài đặt tài khoản và ứng dụng
- Trung tâm hỗ trợ
- Đăng nhập/Đăng ký với Google/Microsoft
- Onboarding hướng dẫn người dùng mới

## 🛠 Công nghệ sử dụng

- **Frontend**: React 18, TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router DOM v6
- **Charts**: Recharts
- **Icons**: Lucide React
- **Drag & Drop**: @dnd-kit
- **Date Handling**: date-fns

## 📦 Cài đặt

1. Clone repository:
```bash
git clone <repository-url>
cd qlda
```

2. Cài đặt dependencies:
```bash
npm install
```

3. Chạy development server:
```bash
npm run dev
```

4. Mở trình duyệt tại `http://localhost:5173`

## 📁 Cấu trúc thư mục

```
src/
├── components/
│   ├── layout/          # Sidebar, Header, MainLayout
│   └── ui/              # Button, Card, Modal, Input, etc.
├── context/
│   └── AppContext.tsx   # Global state management
├── data/
│   └── mockData.ts      # Sample data
├── pages/
│   ├── Dashboard.tsx
│   ├── Projects.tsx
│   ├── ProjectDetail.tsx
│   ├── Tasks.tsx
│   ├── Calendar.tsx
│   ├── Team.tsx
│   ├── Reports.tsx
│   ├── Notifications.tsx
│   ├── Settings.tsx
│   ├── Profile.tsx
│   ├── Help.tsx
│   ├── Login.tsx
│   └── Onboarding.tsx
├── types/
│   └── index.ts         # TypeScript interfaces
├── App.tsx
├── main.tsx
└── index.css
```

## 🎨 Thiết kế

Ứng dụng được thiết kế với chủ đề Dark Mode hiện đại:
- Nền tối (#0a0a0f, #12121a)
- Màu nhấn tím (#8b5cf6)
- Bo góc mềm mại
- Hiệu ứng hover và transition mượt mà
- Typography sử dụng font Inter

## 📝 Scripts

- `npm run dev` - Chạy development server
- `npm run build` - Build production
- `npm run preview` - Preview production build
- `npm run lint` - Kiểm tra lỗi với ESLint

## 📄 License

MIT License





