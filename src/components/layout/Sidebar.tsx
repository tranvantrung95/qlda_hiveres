import { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Calendar,
  BarChart3,
  Users,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  Bell,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../ui/Avatar';
import { canAccessPage } from '../../utils/permissions';

const allNavItems = [
  { path: '/', icon: LayoutDashboard, label: 'Tổng quan', page: 'dashboard', roles: ['all'] },
  { path: '/projects', icon: FolderKanban, label: 'Dự án', page: 'projects', roles: ['all'] },
  { path: '/tasks', icon: CheckSquare, label: 'Công việc', page: 'tasks', roles: ['all'] },
  { path: '/calendar', icon: Calendar, label: 'Lịch biểu', page: 'calendar', roles: ['all'] },
  { path: '/reports', icon: BarChart3, label: 'Báo cáo', page: 'reports', roles: ['admin', 'director'] },
  { path: '/team', icon: Users, label: 'Thành viên', page: 'team', roles: ['admin', 'director', 'department_manager', 'project_manager'] },
  { path: '/categories', icon: Layers, label: 'Danh mục', page: 'categories', roles: ['admin', 'director'] },
  { path: '/notifications', icon: Bell, label: 'Thông báo', page: 'notifications', roles: ['all'] },
];

const bottomNavItems = [
  { path: '/settings', icon: Settings, label: 'Cài đặt', page: 'settings', roles: ['admin', 'director'] },
  { path: '/help', icon: HelpCircle, label: 'Hỗ trợ', page: 'help', roles: ['all'] },
];

export function Sidebar() {
  const { user, logout, sidebarCollapsed, toggleSidebar, userPosition, userDepartment } = useApp();
  
  // Filter menu items theo quyền
  const visibleMainItems = useMemo(() => {
    if (!user) return [];
    
    const permissionContext = { 
      user, 
      userPosition, 
      userDepartment: userDepartment || undefined,
      managedProjects: [] 
    };
    
    return allNavItems.filter(item => {
      if (item.roles.includes('all')) return true;
      return canAccessPage(permissionContext, item.page);
    });
  }, [user, userPosition, userDepartment]);
  
  const visibleBottomItems = useMemo(() => {
    if (!user) return [];
    
    const permissionContext = { 
      user, 
      userPosition, 
      userDepartment: userDepartment || undefined,
      managedProjects: [] 
    };
    
    return bottomNavItems.filter(item => {
      if (item.roles.includes('all')) return true;
      return canAccessPage(permissionContext, item.page);
    });
  }, [user, userPosition, userDepartment]);

  return (
    <aside
      className={`
        fixed left-0 top-0 h-full bg-dark-800 border-r border-dark-600
        flex flex-col transition-all duration-300 z-40
        ${sidebarCollapsed ? 'w-20' : 'w-64'}
      `}
    >
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-5 border-b border-dark-600">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
            <CheckSquare className="w-6 h-6 text-white" />
          </div>
          {!sidebarCollapsed && (
            <div>
              <h1 className="font-bold text-lg text-white">TaskFlow</h1>
              <p className="text-xs text-gray-500">Quản lý dự án</p>
            </div>
          )}
        </div>
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg hover:bg-dark-600 text-gray-400 hover:text-white transition-colors"
        >
          <ChevronLeft className={`w-5 h-5 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visibleMainItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-xl
              transition-all duration-200 group
              ${isActive
                ? 'bg-primary-600/20 text-primary-400'
                : 'text-gray-400 hover:bg-dark-600 hover:text-white'
              }
            `}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!sidebarCollapsed && (
              <span className="font-medium">{item.label}</span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Navigation */}
      <div className="px-3 py-4 border-t border-dark-600 space-y-1">
        {visibleBottomItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-xl
              transition-all duration-200
              ${isActive
                ? 'bg-primary-600/20 text-primary-400'
                : 'text-gray-400 hover:bg-dark-600 hover:text-white'
              }
            `}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!sidebarCollapsed && (
              <span className="font-medium">{item.label}</span>
            )}
          </NavLink>
        ))}

        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all duration-200"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!sidebarCollapsed && <span className="font-medium">Đăng xuất</span>}
        </button>
      </div>

      {/* User Profile */}
      {user && (
        <div className="px-3 py-4 border-t border-dark-600">
          <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <Avatar
              src={user.avatar}
              name={`${user.firstName} ${user.lastName}`}
              status={user.status}
              size="md"
            />
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}





