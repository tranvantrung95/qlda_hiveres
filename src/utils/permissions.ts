// Hệ thống phân quyền

export type UserRole = 'admin' | 'director' | 'project_manager' | 'department_manager' | 'member' | 'viewer';

export interface PermissionContext {
  user: any;
  userPosition?: any;
  userDepartment?: string | null;
  managedProjects?: string[]; // Danh sách projectId user là manager
}

/**
 * Xác định vai trò của user dựa trên thông tin
 */
export function getUserRoles(context: PermissionContext): UserRole[] {
  const roles: UserRole[] = [];
  const { user, userPosition } = context;
  
  if (!user) return ['viewer'];
  
  // Admin (role trong Users table)
  if (user.role === 'admin') {
    roles.push('admin');
  }
  
  // Ban giám đốc (dựa vào position)
  const positionName = userPosition?.name?.toLowerCase() || '';
  if (positionName.includes('giám đốc') || positionName.includes('giam doc') ||
      positionName.includes('ceo') || positionName.includes('tổng giám đốc')) {
    roles.push('director');
  }
  
  // Trưởng phòng / Phó phòng
  if (positionName.includes('trưởng phòng') || positionName.includes('truong phong') ||
      positionName.includes('phó phòng') || positionName.includes('pho phong') ||
      positionName.includes('team lead') || positionName.includes('trưởng nhóm')) {
    roles.push('department_manager');
  }
  
  // Member (default)
  if (roles.length === 0) {
    roles.push('member');
  }
  
  return roles;
}

/**
 * Kiểm tra xem user có quyền xem project không
 */
export function canViewProject(context: PermissionContext, project: any): boolean {
  const roles = getUserRoles(context);
  
  // Ban Giám đốc: xem tất cả
  if (roles.includes('director')) {
    return true;
  }
  
  // Project Manager: xem project mình quản lý
  if (String(project.managerId) === String(context.user?.id)) {
    return true;
  }
  
  // Trưởng phòng: xem tất cả project (vì cần quản lý công việc của team)
  if (roles.includes('department_manager')) {
    return true;
  }
  
  // Admin hệ thống (không phải trưởng phòng): xem tất cả
  if (roles.includes('admin')) {
    return true;
  }
  
  // Member: chỉ xem project mình tham gia
  if (project.members?.includes(context.user?.id)) {
    return true;
  }
  
  return false;
}

/**
 * Kiểm tra xem user có quyền xem task không
 */
export function canViewTask(context: PermissionContext, task: any, allMembers: any[]): boolean {
  const roles = getUserRoles(context);
  
  // Người được giao task - luôn được xem
  if (String(task.assigneeId) === String(context.user?.id)) {
    return true;
  }
  
  // Người tạo task - luôn được xem
  if (String(task.creatorId) === String(context.user?.id)) {
    return true;
  }
  
  // Ban Giám đốc: xem tất cả
  if (roles.includes('director')) {
    return true;
  }
  
  // Project Manager: xem task trong project mình quản lý
  if (context.managedProjects?.includes(task.projectId)) {
    return true;
  }
  
  // Trưởng phòng: chỉ xem task của người trong bộ phận
  if (roles.includes('department_manager')) {
    if (!context.userDepartment) {
      return true; // Fallback nếu chưa gán bộ phận
    }
    const assignee = allMembers.find((m: any) => String(m.id) === String(task.assigneeId));
    return assignee?.department === context.userDepartment;
  }
  
  // Admin hệ thống (không phải trưởng phòng): xem tất cả
  if (roles.includes('admin')) {
    return true;
  }
  
  return false;
}

/**
 * Kiểm tra xem user có quyền xem member không
 * Ưu tiên: Chức vụ (position) quyết định quyền xem, không phải role hệ thống
 */
export function canViewMember(context: PermissionContext, member: any): boolean {
  const roles = getUserRoles(context);
  
  // Xem chính mình - luôn được phép
  if (String(member.id) === String(context.user?.id)) {
    return true;
  }
  
  // Ban Giám đốc (dựa vào chức vụ): xem tất cả
  if (roles.includes('director')) {
    return true;
  }
  
  // Trưởng phòng/Phó phòng (department_manager): chỉ xem người trong bộ phận
  if (roles.includes('department_manager')) {
    // Nếu chưa được gán bộ phận, cho xem tất cả (fallback)
    if (!context.userDepartment) {
      return true;
    }
    // Chỉ xem người cùng bộ phận
    return member.department === context.userDepartment;
  }
  
  // Admin hệ thống (không phải trưởng phòng): xem tất cả
  if (roles.includes('admin')) {
    return true;
  }
  
  // Nhân viên thường: chỉ xem chính mình (đã check ở trên)
  return false;
}

/**
 * Kiểm tra quyền chỉnh sửa
 */
export function canEditProject(context: PermissionContext, project: any): boolean {
  const roles = getUserRoles(context);
  
  if (roles.includes('admin') || roles.includes('director')) {
    return true;
  }
  
  if (project.managerId === context.user.id) {
    return true;
  }
  
  return false;
}

export function canEditTask(context: PermissionContext, task: any): boolean {
  const roles = getUserRoles(context);
  
  if (roles.includes('admin') || roles.includes('director')) {
    return true;
  }
  
  if (task.assigneeId === context.user.id) {
    return true;
  }
  
  if (task.creatorId === context.user.id) {
    return true;
  }
  
  if (context.managedProjects?.includes(task.projectId)) {
    return true;
  }
  
  return false;
}

export function canEditMember(context: PermissionContext, member: any): boolean {
  const roles = getUserRoles(context);
  
  if (roles.includes('admin') || roles.includes('director')) {
    return true;
  }
  
  // Chỉnh sửa chính mình (thông tin cá nhân)
  if (member.id === context.user.id) {
    return true;
  }
  
  return false;
}

/**
 * Kiểm tra quyền xóa
 */
export function canDeleteProject(context: PermissionContext, project: any): boolean {
  const roles = getUserRoles(context);
  return roles.includes('admin') || roles.includes('director');
}

export function canDeleteTask(context: PermissionContext, task: any): boolean {
  const roles = getUserRoles(context);
  
  if (roles.includes('admin') || roles.includes('director')) {
    return true;
  }
  
  if (task.creatorId === context.user.id) {
    return true;
  }
  
  if (context.managedProjects?.includes(task.projectId)) {
    return true;
  }
  
  return false;
}

export function canDeleteMember(context: PermissionContext): boolean {
  const roles = getUserRoles(context);
  return roles.includes('admin') || roles.includes('director');
}

/**
 * Kiểm tra quyền truy cập các trang
 */
export function canAccessPage(context: PermissionContext, page: string): boolean {
  const roles = getUserRoles(context);
  
  // Admin, Director: truy cập tất cả
  if (roles.includes('admin') || roles.includes('director')) {
    return true;
  }
  
  // Các trang công khai cho tất cả user
  const publicPages = ['dashboard', 'profile', 'notifications'];
  if (publicPages.includes(page)) {
    return true;
  }
  
  // Projects, Tasks: tất cả user đăng nhập
  if (['projects', 'tasks', 'calendar'].includes(page)) {
    return true;
  }
  
  // Team: chỉ manager trở lên
  if (page === 'team') {
    return roles.includes('department_manager') || roles.includes('project_manager');
  }
  
  // Reports, Categories, Settings: chỉ director và admin
  if (['reports', 'categories', 'settings'].includes(page)) {
    return roles.includes('director') || roles.includes('admin');
  }
  
  return false;
}




