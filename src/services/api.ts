/**
 * API Service - Kết nối với Backend SQL Server
 * Bao gồm JWT Authentication
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Token storage keys
const ACCESS_TOKEN_KEY = 'taskflow_access_token';
const REFRESH_TOKEN_KEY = 'taskflow_refresh_token';
const USER_KEY = 'taskflow_user';

/**
 * Token management
 */
export const tokenManager = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  setAccessToken: (token: string) => localStorage.setItem(ACCESS_TOKEN_KEY, token),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  getUser: () => {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },
  setUser: (user: any) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

/**
 * Refresh access token using refresh token
 */
async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenManager.getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      tokenManager.clear();
      return null;
    }

    const data = await response.json();
    tokenManager.setAccessToken(data.accessToken);
    return data.accessToken;
  } catch {
    tokenManager.clear();
    return null;
  }
}

/**
 * Helper function để gọi API với JWT authentication
 */
async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const accessToken = tokenManager.getAccessToken();
  
  const defaultOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken && { 'Authorization': `Bearer ${accessToken}` }),
    },
  };

  // Merge headers properly
  const mergedOptions = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...(options.headers || {}),
    },
  };

  const response = await fetch(url, mergedOptions);

  // Handle 401 - try to refresh token
  if (response.status === 401 && retry) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return fetchAPI<T>(endpoint, options, false);
    }
    // Redirect to login if refresh failed
    window.location.href = '/login';
    throw new Error('Session expired');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Lỗi không xác định' }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// ============== Auth API ==============

export const authAPI = {
  login: async (email: string, password: string) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Đăng nhập thất bại');
    }
    
    const data = await response.json();
    
    // Save tokens and user
    if (data.accessToken) {
      tokenManager.setAccessToken(data.accessToken);
    }
    if (data.refreshToken) {
      tokenManager.setRefreshToken(data.refreshToken);
    }
    if (data.user) {
      tokenManager.setUser(data.user);
    }
    
    return data;
  },

  logout: async () => {
    try {
      await fetchAPI('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore errors on logout
    } finally {
      tokenManager.clear();
    }
  },

  register: (userData: { email: string; password: string; firstName: string; lastName: string }) =>
    fetchAPI<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    fetchAPI<any>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  forgotPassword: (email: string) =>
    fetchAPI<any>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, newPassword: string) =>
    fetchAPI<any>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    }),

  refreshToken: () =>
    fetchAPI<any>('/auth/refresh-token', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: tokenManager.getRefreshToken() }),
    }),

  getMe: () => fetchAPI<any>('/auth/me'),
  
  isAuthenticated: () => !!tokenManager.getAccessToken(),
  
  getCurrentUser: () => tokenManager.getUser(),
};

// ============== Users API ==============

export const usersAPI = {
  getAll: () => fetchAPI<any[]>('/users'),
  
  getById: (id: string) => fetchAPI<any>(`/users/${id}`),
  
  create: (userData: any) =>
    fetchAPI<any>('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),
  
  update: (id: string, userData: any) =>
    fetchAPI<any>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    }),
  
  delete: (id: string) =>
    fetchAPI<any>(`/users/${id}`, {
      method: 'DELETE',
    }),
  
  updateStatus: (id: string, status: string) =>
    fetchAPI<any>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

// ============== Projects API ==============

export const projectsAPI = {
  getAll: () => fetchAPI<any[]>('/projects'),
  
  getById: (id: string) => fetchAPI<any>(`/projects/${id}`),
  
  create: (projectData: any) =>
    fetchAPI<any>('/projects', {
      method: 'POST',
      body: JSON.stringify(projectData),
    }),
  
  update: (id: string, projectData: any) =>
    fetchAPI<any>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(projectData),
    }),
  
  delete: (id: string) =>
    fetchAPI<any>(`/projects/${id}`, {
      method: 'DELETE',
    }),
  
  // Members
  getMembers: (projectId: string) =>
    fetchAPI<any[]>(`/projects/${projectId}/members`),
  
  addMember: (projectId: string, userId: string, role?: string) =>
    fetchAPI<any[]>(`/projects/${projectId}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId, role }),
    }),
  
  removeMember: (projectId: string, userId: string) =>
    fetchAPI<any[]>(`/projects/${projectId}/members/${userId}`, {
      method: 'DELETE',
    }),
  
  // Columns
  getColumns: (projectId: string) =>
    fetchAPI<any[]>(`/projects/${projectId}/columns`),
  
  addColumn: (projectId: string, columnData: any) =>
    fetchAPI<any[]>(`/projects/${projectId}/columns`, {
      method: 'POST',
      body: JSON.stringify(columnData),
    }),
  
  updateColumn: (projectId: string, columnId: string, columnData: any) =>
    fetchAPI<any[]>(`/projects/${projectId}/columns/${columnId}`, {
      method: 'PUT',
      body: JSON.stringify(columnData),
    }),
  
  deleteColumn: (projectId: string, columnId: string) =>
    fetchAPI<any[]>(`/projects/${projectId}/columns/${columnId}`, {
      method: 'DELETE',
    }),
};

// ============== Tasks API ==============

export const tasksAPI = {
  getAll: (projectId?: string) =>
    fetchAPI<any[]>(`/tasks${projectId ? `?projectId=${projectId}` : ''}`),
  
  getById: (id: string) => fetchAPI<any>(`/tasks/${id}`),
  
  getByProject: (projectId: string) =>
    fetchAPI<any[]>(`/tasks?projectId=${projectId}`),
  
  getChildren: (parentId: string) =>
    fetchAPI<any[]>(`/tasks/${parentId}/children`),
  
  create: (taskData: any) =>
    fetchAPI<any>('/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData),
    }),
  
  update: (id: string, taskData: any) =>
    fetchAPI<any>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(taskData),
    }),
  
  move: (id: string, columnId: string, order?: number) =>
    fetchAPI<any>(`/tasks/${id}/move`, {
      method: 'PATCH',
      body: JSON.stringify({ columnId, order }),
    }),
  
  delete: (id: string, deletedBy?: string) =>
    fetchAPI<any>(`/tasks/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ deletedBy }),
    }),
  
  restore: (id: string) =>
    fetchAPI<any>(`/tasks/${id}/restore`, {
      method: 'PATCH',
    }),
  
  hardDelete: (id: string) =>
    fetchAPI<any>(`/tasks/${id}/permanent`, {
      method: 'DELETE',
    }),
  
  // Subtasks
  getSubtasks: (taskId: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/subtasks`),
  
  addSubtask: (taskId: string, title: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/subtasks`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  
  toggleSubtask: (taskId: string, subtaskId: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/subtasks/${subtaskId}/toggle`, {
      method: 'PATCH',
    }),
  
  deleteSubtask: (taskId: string, subtaskId: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/subtasks/${subtaskId}`, {
      method: 'DELETE',
    }),
  
  // Comments
  getComments: (taskId: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/comments`),
  
  addComment: (taskId: string, userId: string, content: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ userId, content }),
    }),
  
  deleteComment: (taskId: string, commentId: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/comments/${commentId}`, {
      method: 'DELETE',
    }),
  
  // Tags
  addTag: (taskId: string, tagId: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/tags`, {
      method: 'POST',
      body: JSON.stringify({ tagId }),
    }),
  
  removeTag: (taskId: string, tagId: string) =>
    fetchAPI<any[]>(`/tasks/${taskId}/tags/${tagId}`, {
      method: 'DELETE',
    }),
};

// ============== Notifications API ==============

export const notificationsAPI = {
  getAll: (userId?: string) =>
    fetchAPI<any[]>(`/notifications${userId ? `?userId=${userId}` : ''}`),
  
  getByUser: (userId: string) =>
    fetchAPI<any[]>(`/notifications?userId=${userId}`),
  
  markAsRead: (id: string) =>
    fetchAPI<any>(`/notifications/${id}/read`, {
      method: 'PATCH',
    }),
  
  markAllAsRead: (userId: string) =>
    fetchAPI<any>(`/notifications/read-all?userId=${userId}`, {
      method: 'PATCH',
    }),
};

// ============== Activity Logs API ==============

export const activityLogsAPI = {
  getAll: (limit?: number) =>
    fetchAPI<any[]>(`/activity-logs${limit ? `?limit=${limit}` : ''}`),
  
  getByUser: (userId: string) =>
    fetchAPI<any[]>(`/activity-logs?userId=${userId}`),
};

// ============== Calendar API ==============

export const calendarAPI = {
  getAll: (params?: { startDate?: string; endDate?: string; type?: string; projectId?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.startDate) searchParams.append('startDate', params.startDate);
    if (params?.endDate) searchParams.append('endDate', params.endDate);
    if (params?.type) searchParams.append('type', params.type);
    if (params?.projectId) searchParams.append('projectId', params.projectId);
    const query = searchParams.toString();
    return fetchAPI<any[]>(`/calendar${query ? `?${query}` : ''}`);
  },
  
  getById: (id: string) => fetchAPI<any>(`/calendar/${id}`),
  
  getByMonth: (year: number, month: number) =>
    fetchAPI<any[]>(`/calendar/month/${year}/${month}`),
  
  getStats: () => fetchAPI<any>('/calendar/stats/summary'),
  
  create: (eventData: any) =>
    fetchAPI<any>('/calendar', {
      method: 'POST',
      body: JSON.stringify(eventData),
    }),
  
  update: (id: string, eventData: any) =>
    fetchAPI<any>(`/calendar/${id}`, {
      method: 'PUT',
      body: JSON.stringify(eventData),
    }),
  
  delete: (id: string) =>
    fetchAPI<any>(`/calendar/${id}`, {
      method: 'DELETE',
    }),
};

// ============== Departments API (Legacy - use categoriesAPI) ==============

export const departmentsAPI = {
  getAll: () => fetchAPI<any[]>('/departments'),
  
  getById: (id: string) => fetchAPI<any>(`/departments/${id}`),
  
  create: (data: any) =>
    fetchAPI<any>('/departments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (id: string, data: any) =>
    fetchAPI<any>(`/departments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (id: string) =>
    fetchAPI<any>(`/departments/${id}`, {
      method: 'DELETE',
    }),
  
  getMembers: (id: string) => fetchAPI<any[]>(`/departments/${id}/members`),
};

// ============== Categories API (New flexible system) ==============

export const categoriesAPI = {
  // Category Types
  getAllTypes: () => fetchAPI<any[]>('/categories/types'),
  getTypeById: (id: string) => fetchAPI<any>(`/categories/types/${id}`),
  createType: (data: any) =>
    fetchAPI<any>('/categories/types', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateType: (id: string, data: any) =>
    fetchAPI<any>(`/categories/types/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteType: (id: string) =>
    fetchAPI<any>(`/categories/types/${id}`, {
      method: 'DELETE',
    }),

  // Categories
  getAll: (params?: { typeId?: string; typeCode?: string }) => {
    const query = new URLSearchParams();
    if (params?.typeId) query.append('typeId', params.typeId);
    if (params?.typeCode) query.append('typeCode', params.typeCode);
    const queryStr = query.toString();
    return fetchAPI<any[]>(`/categories${queryStr ? `?${queryStr}` : ''}`);
  },
  
  getById: (id: string) => fetchAPI<any>(`/categories/${id}`),
  
  create: (data: any) =>
    fetchAPI<any>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (id: string, data: any) =>
    fetchAPI<any>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (id: string) =>
    fetchAPI<any>(`/categories/${id}`, {
      method: 'DELETE',
    }),

  // Shortcuts
  getDepartments: () => fetchAPI<any[]>('/categories/departments'),
  getPositions: () => fetchAPI<any[]>('/categories/positions'),
  getProjectTypes: () => fetchAPI<any[]>('/categories/project-types'),
  getPriorities: () => fetchAPI<any[]>('/categories/priorities'),
};

// ============== Uploads API ==============

export const uploadsAPI = {
  upload: async (file: File, taskId?: string, projectId?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (taskId) formData.append('taskId', taskId);
    if (projectId) formData.append('projectId', projectId);
    
    const accessToken = tokenManager.getAccessToken();
    const response = await fetch(`${API_BASE_URL}/uploads`, {
      method: 'POST',
      headers: {
        ...(accessToken && { 'Authorization': `Bearer ${accessToken}` }),
      },
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }
    
    return response.json();
  },

  uploadMultiple: async (files: FileList | File[], taskId?: string, projectId?: string) => {
    const formData = new FormData();
    Array.from(files).forEach(file => formData.append('files', file));
    if (taskId) formData.append('taskId', taskId);
    if (projectId) formData.append('projectId', projectId);
    
    const accessToken = tokenManager.getAccessToken();
    const response = await fetch(`${API_BASE_URL}/uploads/multiple`, {
      method: 'POST',
      headers: {
        ...(accessToken && { 'Authorization': `Bearer ${accessToken}` }),
      },
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }
    
    return response.json();
  },

  getAll: (params?: { taskId?: string; projectId?: string }) => {
    const query = new URLSearchParams();
    if (params?.taskId) query.append('taskId', params.taskId);
    if (params?.projectId) query.append('projectId', params.projectId);
    const queryStr = query.toString();
    return fetchAPI<any[]>(`/uploads${queryStr ? `?${queryStr}` : ''}`);
  },

  getById: (id: string) => fetchAPI<any>(`/uploads/${id}`),

  delete: (id: string) => fetchAPI<any>(`/uploads/${id}`, { method: 'DELETE' }),
  
  // Get full URL for uploaded file
  getFileUrl: (relativePath: string) => {
    if (relativePath.startsWith('http')) return relativePath;
    return `http://localhost:3001${relativePath}`;
  },
};

// ============== Health Check ==============

export const healthAPI = {
  check: () => fetchAPI<{ status: string; message: string }>('/health'),
};

// Export all
export default {
  auth: authAPI,
  users: usersAPI,
  projects: projectsAPI,
  tasks: tasksAPI,
  notifications: notificationsAPI,
  activityLogs: activityLogsAPI,
  calendar: calendarAPI,
  departments: departmentsAPI,
  categories: categoriesAPI,
  uploads: uploadsAPI,
  health: healthAPI,
  tokenManager,
};





