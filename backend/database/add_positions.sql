-- =============================================
-- Thêm dữ liệu mẫu cho danh mục Chức vụ
-- =============================================

-- Kiểm tra và thêm chức vụ nếu chưa có
IF NOT EXISTS (SELECT 1 FROM Categories WHERE typeId = 'type-position')
BEGIN
  INSERT INTO Categories (id, typeId, name, code, description, color, icon, [order]) VALUES
  ('pos-1', 'type-position', N'Giám đốc', 'CV001', N'Giám đốc điều hành', '#ef4444', 'Crown', 1),
  ('pos-2', 'type-position', N'Phó giám đốc', 'CV002', N'Phó giám đốc', '#f97316', 'Star', 2),
  ('pos-3', 'type-position', N'Trưởng phòng', 'CV003', N'Trưởng phòng ban', '#eab308', 'Award', 3),
  ('pos-4', 'type-position', N'Phó phòng', 'CV004', N'Phó phòng ban', '#84cc16', 'UserCog', 4),
  ('pos-5', 'type-position', N'Trưởng nhóm', 'CV005', N'Trưởng nhóm/Team Lead', '#22c55e', 'Users', 5),
  ('pos-6', 'type-position', N'Senior Developer', 'CV006', N'Lập trình viên cao cấp', '#14b8a6', 'Code', 6),
  ('pos-7', 'type-position', N'Junior Developer', 'CV007', N'Lập trình viên', '#06b6d4', 'Code', 7),
  ('pos-8', 'type-position', N'Nhân viên', 'CV008', N'Nhân viên', '#6366f1', 'User', 8),
  ('pos-9', 'type-position', N'Thực tập sinh', 'CV009', N'Thực tập sinh', '#8b5cf6', 'GraduationCap', 9);
  
  PRINT N'✅ Đã thêm 9 chức vụ mẫu';
END
ELSE
BEGIN
  PRINT N'ℹ️ Đã có dữ liệu chức vụ trong database';
END

-- Hiển thị danh sách chức vụ
SELECT id, name, code, color, icon FROM Categories WHERE typeId = 'type-position' ORDER BY [order];





