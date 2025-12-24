import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useMemo } from 'react';
import { User, Project, Task, Notification, UserSettings, CalendarEvent } from '../types';
import { projectsAPI, tasksAPI, usersAPI, healthAPI, notificationsAPI, calendarAPI, categoriesAPI, authAPI, tokenManager } from '../services/api';
import { getUserRoles, canViewProject, canViewTask, canViewMember } from '../utils/permissions';

// Member type cho danh sách thành viên
interface Member {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
  role: string;
  status: string;
  bio?: string;
  department?: string;
  phone?: string;
  position?: string;
}

// Category Type (loại danh mục)
interface CategoryType {
  id: string;
  name: string;
  code: string;
  description?: string;
  icon: string;
  prefix: string;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  isSystem: boolean;
  itemCount?: number;
}

// Category (danh mục - dùng chung cho bộ phận, chức vụ, v.v.)
interface Category {
  id: string;
  typeId: string;
  typeName?: string;
  typeCode?: string;
  name: string;
  code: string;
  description?: string;
  color: string;
  icon: string;
  parentId?: string;
  metadata?: any;
  order: number;
}

// Department type (alias cho backward compatibility)
type Department = Category;

interface AppContextType {
  // Connection state
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Auth state
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  userRoles: string[]; // Vai trò của user hiện tại
  userPosition: any; // Chức vụ của user
  userDepartment: string | null; // Bộ phận của user
  
  // Members (all users)
  members: Member[];
  refreshMembers: () => Promise<void>;
  createMember: (member: Partial<Member>) => Promise<any>;
  updateMember: (id: string, member: Partial<Member>) => Promise<any>;
  deleteMember: (id: string) => Promise<void>;
  updateMemberStatus: (id: string, status: string) => Promise<any>;
  
  // Categories (flexible category system)
  categoryTypes: CategoryType[];
  categories: Category[];
  departments: Department[]; // Alias for categories filtered by department type
  refreshCategories: () => Promise<void>;
  getCategoriesByType: (typeCode: string) => Category[];
  createCategory: (category: Partial<Category>) => Promise<any>;
  updateCategory: (id: string, category: Partial<Category>) => Promise<any>;
  deleteCategory: (id: string) => Promise<void>;
  createCategoryType: (type: Partial<CategoryType>) => Promise<any>;
  updateCategoryType: (id: string, type: Partial<CategoryType>) => Promise<any>;
  deleteCategoryType: (id: string) => Promise<void>;
  
  // Projects
  projects: Project[];
  currentProject: Project | null;
  setCurrentProject: (project: Project | null) => void;
  addProject: (project: Partial<Project>) => Promise<void>;
  updateProject: (projectId: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  refreshProjects: () => Promise<void>;
  
  // Tasks
  tasks: Task[];
  addTask: (task: Partial<Task>) => Promise<void>;
  updateTask: (task: Task, updatedBy?: string) => Promise<any>;
  deleteTask: (taskId: string, deletedBy?: string) => Promise<void>;
  moveTask: (taskId: string, newColumnId: string) => Promise<void>;
  refreshTasks: () => Promise<void>;
  
  // Notifications
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  refreshNotifications: () => Promise<void>;
  
  // Settings
  settings: UserSettings;
  updateSettings: (settings: Partial<UserSettings>) => void;
  
  // Calendar Events
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (event: Partial<CalendarEvent>) => Promise<CalendarEvent>;
  updateCalendarEvent: (id: string, event: Partial<CalendarEvent>) => Promise<CalendarEvent>;
  deleteCalendarEvent: (id: string) => Promise<void>;
  refreshCalendarEvents: () => Promise<void>;
  
  // UI State
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

const defaultSettings: UserSettings = {
  theme: 'dark',
  language: 'vi',
  timezone: 'Asia/Ho_Chi_Minh',
  emailNotifications: true,
  pushNotifications: true,
  marketingEmails: false,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  // Connection state
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Auth state - Khởi tạo rỗng, sẽ load từ API
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  // Data state - Khởi tạo rỗng, sẽ load từ API
  const [members, setMembers] = useState<Member[]>([]);
  const [categoryTypes, setCategoryTypes] = useState<CategoryType[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  
  // Raw data (không filter) - để tính toán
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [allMembers, setAllMembers] = useState<Member[]>([]);
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Check API connection on mount
  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Kiểm tra kết nối
      await healthAPI.check();
      setIsConnected(true);
      
      // Kiểm tra xem có token đã lưu không
      const savedUser = tokenManager.getUser();
      const accessToken = tokenManager.getAccessToken();
      
      if (savedUser && accessToken) {
        // Có token, thử xác thực
        try {
          const currentUser = await authAPI.getMe();
          setUser({
            id: currentUser.id,
            firstName: currentUser.firstName,
            lastName: currentUser.lastName,
            email: currentUser.email,
            avatar: currentUser.avatar,
            role: currentUser.role as 'admin' | 'member' | 'viewer',
            status: currentUser.status || 'online',
            createdAt: currentUser.createdAt || new Date().toISOString(),
            department: currentUser.department,
            position: currentUser.position,
          });
          setIsAuthenticated(true);
          
          // Load dữ liệu sau khi đã xác thực
          await loadAllData();
        } catch {
          // Token không hợp lệ, xóa và yêu cầu đăng nhập lại
          tokenManager.clear();
          setIsAuthenticated(false);
          setUser(null);
        }
      } else {
        // Không có token, chưa đăng nhập
        setIsAuthenticated(false);
        setUser(null);
      }
      
    } catch (err) {
      console.error('❌ Lỗi kết nối API:', err);
      setIsConnected(false);
      setError('Không thể kết nối đến server. Vui lòng kiểm tra backend đang chạy.');
    } finally {
      setIsLoading(false);
    }
  };

  // Load tất cả dữ liệu
  const loadAllData = async () => {
    await Promise.all([
      loadMembers(),
      loadCategories(),
      loadProjects(),
      loadTasks(),
      loadNotifications(),
    ]);
  };

  // Load members (users) from API
  const loadMembers = async () => {
    try {
      const data = await usersAPI.getAll();
      setAllMembers(data); // Lưu tất cả members
      setMembers(data); // Sẽ filter sau
    } catch (err) {
      console.error('Error loading members:', err);
    }
  };

  // Load categories from API
  const loadCategories = async () => {
    try {
      const [typesData, categoriesData] = await Promise.all([
        categoriesAPI.getAllTypes(),
        categoriesAPI.getAll()
      ]);
      setCategoryTypes(typesData);
      setCategories(categoriesData);
    } catch (err) {
      // Silent fail - Categories table may not exist yet
      console.error('Error loading categories:', err);
      setCategoryTypes([]);
      setCategories([]);
    }
  };

  // Load projects from API
  const loadProjects = async () => {
    try {
      const data = await projectsAPI.getAll();
      setAllProjects(data); // Lưu tất cả projects
      setProjects(data); // Sẽ filter sau
    } catch (err) {
      console.error('Error loading projects:', err);
    }
  };

  // Load tasks from API
  const loadTasks = async () => {
    try {
      const data = await tasksAPI.getAll();
      setAllTasks(data); // Lưu tất cả tasks
      setTasks(data); // Sẽ filter sau
    } catch (err) {
      console.error('Error loading tasks:', err);
    }
  };

  // Load notifications from API
  const loadNotifications = async () => {
    try {
      const data = await notificationsAPI.getAll();
      // Transform API data to match Notification type
      const transformedNotifications: Notification[] = data.map((n: any) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        read: n.read,
        createdAt: n.createdAt,
        actionUrl: n.actionUrl,
      }));
      setNotifications(transformedNotifications);
    } catch (err) {
      console.error('Error loading notifications:', err);
      setNotifications([]);
    }
  };

  // Load calendar events from API (silent fail if table doesn't exist)
  const loadCalendarEvents = async () => {
    try {
      const data = await calendarAPI.getAll();
      // Transform API data to match CalendarEvent type
      const transformedEvents: CalendarEvent[] = data.map((e: any) => ({
        id: e.id,
        title: e.title,
        description: e.description,
        type: e.type,
        start: new Date(e.start || e.startDate),
        end: new Date(e.end || e.endDate),
        color: e.color,
        isAllDay: e.isAllDay,
        location: e.location,
        participants: e.participants || [],
        projectId: e.projectId,
        taskId: e.taskId,
        recurrence: e.recurrence,
        reminder: e.reminder,
        createdAt: e.createdAt,
        updatedAt: e.updatedAt,
      }));
      setCalendarEvents(transformedEvents);
    } catch {
      // Silent fail - Calendar events table may not exist yet
      // To enable calendar: run backend/database/calendar_events.sql
      setCalendarEvents([]);
    }
  };

  const refreshMembers = useCallback(async () => {
    await loadMembers();
  }, []);

  const createMember = async (memberData: Partial<Member>) => {
    try {
      const newMember = await usersAPI.create(memberData);
      setMembers(prev => [...prev, newMember]);
      return newMember;
    } catch (err) {
      console.error('Error creating member:', err);
      throw err;
    }
  };

  const updateMember = async (id: string, memberData: Partial<Member>) => {
    try {
      const updatedMember = await usersAPI.update(id, memberData);
      setMembers(prev => prev.map(m => m.id === id ? { ...m, ...updatedMember } : m));
      return updatedMember;
    } catch (err) {
      console.error('Error updating member:', err);
      throw err;
    }
  };

  const deleteMember = async (id: string) => {
    try {
      await usersAPI.delete(id);
      setMembers(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      console.error('Error deleting member:', err);
      throw err;
    }
  };

  const updateMemberStatus = async (id: string, status: string) => {
    try {
      const updatedMember = await usersAPI.updateStatus(id, status);
      setMembers(prev => prev.map(m => m.id === id ? { ...m, status } : m));
      return updatedMember;
    } catch (err) {
      console.error('Error updating member status:', err);
      throw err;
    }
  };

  // Category functions
  const refreshCategories = useCallback(async () => {
    await loadCategories();
  }, []);

  const getCategoriesByType = useCallback((typeCode: string) => {
    return categories.filter(c => c.typeCode === typeCode);
  }, [categories]);

  // Departments alias (filtered from categories)
  const departments = useMemo(() => {
    return categories.filter(c => c.typeCode === 'department');
  }, [categories]);
  
  // User info và permissions
  const userPosition = useMemo(() => {
    if (!user) return null;
    return categories.find(c => 
      (c.typeId === 'type-position' || c.typeCode === 'position') && 
      c.code === user.position
    );
  }, [user, categories]);
  
  const userDepartment = useMemo(() => {
    if (!user) return null;
    return user.department || null;
  }, [user]);
  
  const managedProjects = useMemo(() => {
    return allProjects.filter(p => p.managerId === user?.id).map(p => p.id);
  }, [allProjects, user]);
  
  const userRoles = useMemo(() => {
    if (!user) return [];
    return getUserRoles({
      user,
      userPosition,
      userDepartment: userDepartment || undefined,
      managedProjects,
    });
  }, [user, userPosition, userDepartment, managedProjects]);
  
  // Filter projects theo quyền
  useEffect(() => {
    if (!user || allProjects.length === 0) {
      setProjects(allProjects);
      return;
    }
    
    const permissionContext = { user, userPosition, userDepartment: userDepartment || undefined, managedProjects };
    const filteredProjects = allProjects.filter(p => canViewProject(permissionContext, p));
    setProjects(filteredProjects);
  }, [user, allProjects, userPosition, userDepartment, managedProjects]);
  
  // Filter tasks theo quyền
  useEffect(() => {
    if (!user || allTasks.length === 0) {
      setTasks(allTasks);
      return;
    }
    
    const permissionContext = { user, userPosition, userDepartment: userDepartment || undefined, managedProjects };
    const filteredTasks = allTasks.filter(t => canViewTask(permissionContext, t, allMembers));
    setTasks(filteredTasks);
  }, [user, allTasks, allMembers, userPosition, userDepartment, managedProjects]);
  
  // Filter members theo quyền
  useEffect(() => {
    if (!user || allMembers.length === 0) {
      setMembers(allMembers);
      return;
    }
    
    const permissionContext = { user, userPosition, userDepartment: userDepartment || undefined, managedProjects };
    
    // Debug: Log permission context
    console.log('🔐 Permission Context:', {
      userId: user.id,
      userName: `${user.firstName} ${user.lastName}`,
      userDepartment,
      userPositionName: userPosition?.name,
      roles: getUserRoles(permissionContext),
    });
    
    const filteredMembers = allMembers.filter(m => canViewMember(permissionContext, m));
    
    console.log('👥 Members filtered:', {
      total: allMembers.length,
      visible: filteredMembers.length,
    });
    
    setMembers(filteredMembers);
  }, [user, allMembers, userPosition, userDepartment, managedProjects]);

  const createCategory = async (categoryData: Partial<Category>) => {
    try {
      const newCategory = await categoriesAPI.create(categoryData);
      setCategories(prev => [...prev, newCategory]);
      return newCategory;
    } catch (err) {
      console.error('Error creating category:', err);
      throw err;
    }
  };

  const updateCategory = async (id: string, categoryData: Partial<Category>) => {
    try {
      const updatedCategory = await categoriesAPI.update(id, categoryData);
      setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updatedCategory } : c));
      return updatedCategory;
    } catch (err) {
      console.error('Error updating category:', err);
      throw err;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await categoriesAPI.delete(id);
      setCategories(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      console.error('Error deleting category:', err);
      throw err;
    }
  };

  const createCategoryType = async (typeData: Partial<CategoryType>) => {
    try {
      const newType = await categoriesAPI.createType(typeData);
      setCategoryTypes(prev => [...prev, newType]);
      return newType;
    } catch (err) {
      console.error('Error creating category type:', err);
      throw err;
    }
  };

  const updateCategoryType = async (id: string, typeData: Partial<CategoryType>) => {
    try {
      const updatedType = await categoriesAPI.updateType(id, typeData);
      setCategoryTypes(prev => prev.map(t => t.id === id ? { ...t, ...updatedType } : t));
      return updatedType;
    } catch (err) {
      console.error('Error updating category type:', err);
      throw err;
    }
  };

  const deleteCategoryType = async (id: string) => {
    try {
      await categoriesAPI.deleteType(id);
      setCategoryTypes(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      console.error('Error deleting category type:', err);
      throw err;
    }
  };

  const refreshProjects = useCallback(async () => {
    await loadProjects();
  }, []);

  const refreshTasks = useCallback(async () => {
    await loadTasks();
  }, []);

  const refreshNotifications = useCallback(async () => {
    await loadNotifications();
  }, []);

  const refreshCalendarEvents = useCallback(async () => {
    await loadCalendarEvents();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      // Đăng nhập với API thực sự
      const result = await authAPI.login(email, password);
      
      if (result.success && result.user) {
        setUser({
          id: result.user.id,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          email: result.user.email,
          avatar: result.user.avatar,
          role: result.user.role as 'admin' | 'member' | 'viewer',
          status: result.user.status || 'online',
          createdAt: result.user.createdAt || new Date().toISOString(),
          department: result.user.department,
          position: result.user.position,
        });
        setIsAuthenticated(true);
        
        // Load dữ liệu sau khi đăng nhập
        await loadAllData();
        
        return true;
      }
      return false;
    } catch (err) {
      console.error('Login error:', err);
      throw err; // Re-throw để hiển thị lỗi cho user
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore errors
    } finally {
      tokenManager.clear();
      setUser(null);
      setIsAuthenticated(false);
      // Clear local data
      setProjects([]);
      setTasks([]);
      setMembers([]);
      setNotifications([]);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const result = await authAPI.changePassword(currentPassword, newPassword);
    if (!result.success) {
      throw new Error(result.error || 'Đổi mật khẩu thất bại');
    }
  };

  // Project operations
  const addProject = async (projectData: Partial<Project>) => {
    try {
      const newProject = await projectsAPI.create(projectData);
      setProjects(prev => [...prev, newProject]);
    } catch (err) {
      console.error('Error adding project:', err);
      throw err;
    }
  };

  const updateProject = async (projectId: string, updates: Partial<Project>) => {
    try {
      const updatedProject = await projectsAPI.update(projectId, updates);
      setProjects(prev => prev.map(p => p.id === projectId ? { ...p, ...updatedProject } : p));
    } catch (err) {
      console.error('Error updating project:', err);
      throw err;
    }
  };

  const deleteProject = async (projectId: string) => {
    try {
      await projectsAPI.delete(projectId);
      setProjects(prev => prev.filter(p => p.id !== projectId));
    } catch (err) {
      console.error('Error deleting project:', err);
      throw err;
    }
  };

  // Task operations
  const addTask = async (taskData: Partial<Task>) => {
    try {
      const newTask = await tasksAPI.create(taskData);
      setTasks(prev => [...prev, newTask]);
    } catch (err) {
      console.error('Error adding task:', err);
      throw err;
    }
  };

  const updateTask = async (task: Task, updatedBy?: string) => {
    try {
      const taskWithAudit = { ...task, updatedBy: updatedBy || user?.id };
      const updatedTask = await tasksAPI.update(task.id, taskWithAudit);
      setTasks(prev => prev.map(t => t.id === task.id ? updatedTask : t));
      return updatedTask;
    } catch (err) {
      console.error('Error updating task:', err);
      throw err;
    }
  };

  const deleteTask = async (taskId: string, deletedBy?: string) => {
    try {
      await tasksAPI.delete(taskId, deletedBy || user?.id);
      setTasks(prev => prev.filter(t => t.id !== taskId));
    } catch (err) {
      console.error('Error deleting task:', err);
      throw err;
    }
  };

  const moveTask = async (taskId: string, newColumnId: string) => {
    try {
      await tasksAPI.move(taskId, newColumnId);
      setTasks(prev => prev.map(t => 
        t.id === taskId ? { ...t, columnId: newColumnId } : t
      ));
    } catch (err) {
      console.error('Error moving task:', err);
      throw err;
    }
  };

  // Notification operations
  const unreadCount = notifications.filter(n => !n.read).length;

  const markAsRead = async (notificationId: string) => {
    try {
      await notificationsAPI.markAsRead(notificationId);
      setNotifications(prev => prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ));
    } catch (err) {
      console.error('Error marking notification as read:', err);
      // Cập nhật local state anyway
      setNotifications(prev => prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ));
    }
  };

  const markAllAsRead = async () => {
    try {
      if (user) {
        await notificationsAPI.markAllAsRead(user.id);
      }
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      // Cập nhật local state anyway
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  };

  // Calendar Event operations
  const addCalendarEvent = async (eventData: Partial<CalendarEvent>): Promise<CalendarEvent> => {
    try {
      const newEvent = await calendarAPI.create({
        ...eventData,
        createdBy: user?.id,
      });
      const transformedEvent: CalendarEvent = {
        id: newEvent.id,
        title: newEvent.title,
        description: newEvent.description,
        type: newEvent.type,
        start: new Date(newEvent.start || newEvent.startDate),
        end: new Date(newEvent.end || newEvent.endDate),
        color: newEvent.color,
        isAllDay: newEvent.isAllDay,
        location: newEvent.location,
        participants: newEvent.participants || [],
        projectId: newEvent.projectId,
        taskId: newEvent.taskId,
        recurrence: newEvent.recurrence,
        reminder: newEvent.reminder,
        createdAt: newEvent.createdAt,
      };
      setCalendarEvents(prev => [...prev, transformedEvent]);
      return transformedEvent;
    } catch (err) {
      console.error('Error adding calendar event:', err);
      throw err;
    }
  };

  const updateCalendarEvent = async (id: string, eventData: Partial<CalendarEvent>): Promise<CalendarEvent> => {
    try {
      const updatedEvent = await calendarAPI.update(id, eventData);
      const transformedEvent: CalendarEvent = {
        id: updatedEvent.id,
        title: updatedEvent.title,
        description: updatedEvent.description,
        type: updatedEvent.type,
        start: new Date(updatedEvent.start || updatedEvent.startDate),
        end: new Date(updatedEvent.end || updatedEvent.endDate),
        color: updatedEvent.color,
        isAllDay: updatedEvent.isAllDay,
        location: updatedEvent.location,
        participants: updatedEvent.participants || [],
        projectId: updatedEvent.projectId,
        taskId: updatedEvent.taskId,
        recurrence: updatedEvent.recurrence,
        reminder: updatedEvent.reminder,
        createdAt: updatedEvent.createdAt,
        updatedAt: updatedEvent.updatedAt,
      };
      setCalendarEvents(prev => prev.map(e => e.id === id ? transformedEvent : e));
      return transformedEvent;
    } catch (err) {
      console.error('Error updating calendar event:', err);
      throw err;
    }
  };

  const deleteCalendarEvent = async (id: string): Promise<void> => {
    try {
      await calendarAPI.delete(id);
      setCalendarEvents(prev => prev.filter(e => e.id !== id));
    } catch (err) {
      console.error('Error deleting calendar event:', err);
      throw err;
    }
  };

  // Settings operations
  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  // UI operations
  const toggleSidebar = () => {
    setSidebarCollapsed(prev => !prev);
  };

  return (
    <AppContext.Provider value={{
      isConnected,
      isLoading,
      error,
      user,
      isAuthenticated,
      login,
      logout,
      changePassword,
      userRoles,
      userPosition,
      userDepartment,
      members,
      refreshMembers,
      createMember,
      updateMember,
      deleteMember,
      updateMemberStatus,
      categoryTypes,
      categories,
      departments,
      refreshCategories,
      getCategoriesByType,
      createCategory,
      updateCategory,
      deleteCategory,
      createCategoryType,
      updateCategoryType,
      deleteCategoryType,
      projects,
      currentProject,
      setCurrentProject,
      addProject,
      updateProject,
      deleteProject,
      refreshProjects,
      tasks,
      addTask,
      updateTask,
      deleteTask,
      moveTask,
      refreshTasks,
      notifications,
      unreadCount,
      markAsRead,
      markAllAsRead,
      refreshNotifications,
      calendarEvents,
      addCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      refreshCalendarEvents,
      settings,
      updateSettings,
      sidebarCollapsed,
      toggleSidebar,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}





