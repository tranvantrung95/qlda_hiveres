// User types
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
  role: 'admin' | 'member' | 'viewer';
  bio?: string;
  status: 'online' | 'offline' | 'away' | 'busy';
  createdAt: string;
  lastActive?: string;
  department?: string; // Mã bộ phận
  position?: string; // Mã chức vụ
}

// Project types
export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'completed' | 'on_hold' | 'cancelled';
  startDate: string;
  endDate: string;
  managerId: string;
  members: string[];
  columns: Column[];
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface Column {
  id: string;
  name: string;
  color: string;
  order: number;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: 'pdf' | 'image' | 'document' | 'other';
  size: string;
  uploadedAt: string;
}

// Task types
export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  columnId: string;
  parentId?: string; // ID của công việc cha (để phân cấp task)
  assigneeId?: string;
  creatorId?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  difficulty: 'easy' | 'medium' | 'hard';
  tags: Tag[];
  startDate?: string;
  dueDate?: string;
  estimatedHours?: number;
  completedAt?: string;
  subtasks: Subtask[];
  attachments: Attachment[];
  comments: Comment[];
  createdAt: string;
  updatedAt: string;
  // Điểm đánh giá
  selfScore?: number; // Điểm tự đánh giá của người thực hiện (0-10)
  managerScore?: number; // Điểm đánh giá của trưởng phòng/phó phòng (0-10)
  finalScore?: number; // Điểm đánh giá cuối cùng của QLDA/BGĐ (0-10)
  selfScoredBy?: string; // ID người tự đánh giá
  managerScoredBy?: string; // ID trưởng phòng đánh giá
  finalScoredBy?: string; // ID người đánh giá cuối cùng
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface Comment {
  id: string;
  userId: string;
  content: string;
  createdAt: string;
}

// Notification types
export interface Notification {
  id: string;
  type: 'task_assigned' | 'deadline' | 'mention' | 'system' | 'task_completed';
  title: string;
  message: string;
  read: boolean;
  actionUrl?: string;
  createdAt: string;
}

// Activity Log types
export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  details: string;
  entityType: 'task' | 'project' | 'user' | 'system';
  entityId: string;
  createdAt: string;
}

// Calendar Event types
export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  type: 'meeting' | 'deadline' | 'reminder' | 'event' | 'task';
  start: Date | string;
  end: Date | string;
  color: string;
  isAllDay?: boolean;
  location?: string;
  participants?: string[];
  projectId?: string;
  taskId?: string;
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  reminder?: number; // minutes before
  createdAt: string;
  updatedAt?: string;
}

// Settings types
export interface UserSettings {
  theme: 'dark' | 'light' | 'system';
  language: string;
  timezone: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  marketingEmails: boolean;
}

// Stats types
export interface DashboardStats {
  totalTasks: number;
  newTasks: number;
  inProgress: number;
  needsAction: number;
  completionRate: number;
  overdueCount: number;
  totalHours: number;
  performanceScore: number;
}

export interface KPIData {
  name: string;
  progress: number;
}

export interface ChartData {
  name: string;
  value: number;
  date?: string;
}

