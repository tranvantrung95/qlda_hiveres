import React, { useState, useMemo } from 'react';
import {
  X,
  FileText,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Tag,
  Trash2,
  Plus,
  Save,
  Link,
  User,
  Users,
  FolderOpen,
  GitBranch,
} from 'lucide-react';
import { Modal, Button, Input, Select, Badge, Avatar } from './ui';
import { useApp } from '../context/AppContext';

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (task: any) => void;
  task?: any; // For editing existing task (deprecated)
  editTask?: any; // For editing existing task
  projectId?: string; // Current project ID
  parentTaskId?: string; // Pre-selected parent task ID
  defaultColumnId?: string; // Pre-selected column (status)
}

export function TaskFormModal({ isOpen, onClose, onSave, task, editTask, projectId, parentTaskId, defaultColumnId }: TaskFormModalProps) {
  const { projects, tasks, members, user, categories } = useApp();
  const today = new Date();
  const currentTask = editTask || task; // Support both props

  // Calculate project progress based on tasks
  const getProjectProgress = (projId: string) => {
    const projectTasks = tasks.filter(t => t.projectId === projId);
    if (projectTasks.length === 0) return 0;
    const completedTasks = projectTasks.filter(t => 
      t.columnId === 'done' || 
      t.columnId === 'completed' || 
      t.completedAt
    ).length;
    return Math.round((completedTasks / projectTasks.length) * 100);
  };
  
  // Map columnId to status (hỗ trợ cả format ngắn và format có prefix)
  const getStatusFromColumnId = (columnId?: string) => {
    if (!columnId) return 'in_progress';
    
    // Lấy phần cuối của columnId (sau dấu _ cuối cùng)
    const parts = columnId.split('_');
    const lastPart = parts[parts.length - 1];
    
    // Hoặc check nếu columnId chứa keyword
    const colIdLower = columnId.toLowerCase();
    
    if (colIdLower.includes('backlog') || lastPart === 'backlog') return 'todo';
    if (colIdLower.includes('progress') || lastPart === 'progress') return 'in_progress';
    if (colIdLower.includes('review') || lastPart === 'review') return 'review';
    if (colIdLower.includes('done') || lastPart === 'done') return 'done';
    
    return 'in_progress';
  };

  // Format date as DD/MM/YYYY
  const formatDate = (date: Date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Find parent task to get title for display
  const parentTask = parentTaskId ? tasks.find(t => t.id === parentTaskId) : null;

  // Get column name for display
  const getColumnName = (columnId?: string) => {
    switch (columnId) {
      case 'backlog': return 'Cần làm';
      case 'in_progress': return 'Đang thực hiện';
      case 'review': return 'Đang review';
      case 'done': return 'Hoàn thành';
      default: return null;
    }
  };

  // Helper to format date from API format (YYYY-MM-DD or ISO) to DD/MM/YYYY
  const formatDateFromAPI = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return '';
      return formatDate(date);
    } catch {
      return '';
    }
  };

  const getInitialFormData = () => ({
    title: currentTask?.title || '',
    description: currentTask?.description || '',
    tags: currentTask?.tags?.map((t: any) => t.name || t).join(', ') || '',
    startDate: currentTask?.startDate ? formatDateFromAPI(currentTask.startDate) : formatDate(today),
    endDate: currentTask?.dueDate ? formatDateFromAPI(currentTask.dueDate) : (currentTask?.endDate ? formatDateFromAPI(currentTask.endDate) : formatDate(new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000))),
    priority: currentTask?.priority || 'high',
    difficulty: currentTask?.difficulty || 'hard',
    status: currentTask?.columnId ? getStatusFromColumnId(currentTask.columnId) : (currentTask?.status || getStatusFromColumnId(defaultColumnId)),
    projectId: currentTask?.projectId || projectId || '',
    creatorId: currentTask?.creatorId || user?.id || '1',
    assigneeId: currentTask?.assigneeId || '',
    parentId: currentTask?.parentId || parentTaskId || '',
    // Điểm đánh giá
    selfScore: currentTask?.selfScore ?? '',
    managerScore: currentTask?.managerScore ?? '',
    finalScore: currentTask?.finalScore ?? '',
  });

  const [formData, setFormData] = useState(getInitialFormData());

  // Parse date from DD/MM/YYYY format to Date object
  const parseDateFromInput = (dateStr: string): Date | null => {
    if (!dateStr) return null;
    const parts = dateStr.split('/');
    if (parts.length !== 3) return null;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
    const date = new Date(year, month, day);
    return isNaN(date.getTime()) ? null : date;
  };

  // Calendar state - Focus on current date or form date
  const [currentMonth, setCurrentMonth] = useState(() => {
    const startDate = parseDateFromInput(getInitialFormData().startDate);
    if (startDate) {
      return new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    }
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  // Reset form when currentTask changes
  React.useEffect(() => {
    if (isOpen) {
      setFormData(getInitialFormData());
    }
  }, [currentTask, isOpen]);

  // Update parentId when parentTaskId prop changes
  React.useEffect(() => {
    if (parentTaskId) {
      setFormData(prev => ({ ...prev, parentId: parentTaskId }));
    }
  }, [parentTaskId]);

  // Update status when defaultColumnId prop changes
  React.useEffect(() => {
    if (defaultColumnId) {
      setFormData(prev => ({ ...prev, status: getStatusFromColumnId(defaultColumnId) }));
    }
  }, [defaultColumnId]);

  // Sync calendar month with input dates
  React.useEffect(() => {
    const startDate = parseDateFromInput(formData.startDate);
    if (startDate) {
      setCurrentMonth(new Date(startDate.getFullYear(), startDate.getMonth(), 1));
    }
  }, [formData.startDate]);

  // Also sync when endDate changes (if startDate is empty)
  React.useEffect(() => {
    if (!formData.startDate && formData.endDate) {
      const endDate = parseDateFromInput(formData.endDate);
      if (endDate) {
        setCurrentMonth(new Date(endDate.getFullYear(), endDate.getMonth(), 1));
      }
    }
  }, [formData.endDate, formData.startDate]);

  // Lấy danh sách tasks có thể làm cha (cùng project, không phải chính nó)
  const availableParentTasks = useMemo(() => {
    const currentProjectId = formData.projectId || projectId;
    if (!currentProjectId) return [];
    
    // Helper để tính cấp của task
    const getTaskLevel = (taskId: string, visited: Set<string> = new Set()): number => {
      if (visited.has(taskId)) return 0;
      visited.add(taskId);
      const t = tasks.find(t => t.id === taskId);
      if (!t || !t.parentId) return 0;
      return 1 + getTaskLevel(t.parentId, visited);
    };

    return tasks
      .filter(t => 
        t.projectId === currentProjectId && 
        t.id !== task?.id && // Không phải chính nó
        getTaskLevel(t.id) < 3 // Giới hạn 3 cấp
      )
      .map(t => ({
        ...t,
        level: getTaskLevel(t.id),
      }));
  }, [tasks, formData.projectId, projectId, task?.id]);

  const [attachments, setAttachments] = useState<Array<{ name: string; url: string }>>([
    { name: 'SRS_Document_Final.pdf', url: 'drive.google.com/file/d/1x...' },
  ]);

  const [newAttachment, setNewAttachment] = useState({ name: '', url: '' });

  // Compute selectedDates from formData
  const selectedDates = useMemo(() => {
    const dates: Date[] = [];
    const startDate = parseDateFromInput(formData.startDate);
    const endDate = parseDateFromInput(formData.endDate);
    if (startDate) dates.push(startDate);
    if (endDate && (!startDate || endDate.getTime() !== startDate.getTime())) {
      dates.push(endDate);
    }
    return dates;
  }, [formData.startDate, formData.endDate]);

  // Update formData when calendar date is clicked
  const handleCalendarDateClick = (date: Date) => {
    const dateStr = formatDate(date);
    
    if (selectedDates.length === 0) {
      // First click - set start date
      setFormData(prev => ({ ...prev, startDate: dateStr }));
    } else if (selectedDates.length === 1) {
      // Second click - set end date (or swap if before start)
      const startDate = selectedDates[0];
      if (date < startDate) {
        setFormData(prev => ({ ...prev, startDate: dateStr, endDate: formatDate(startDate) }));
      } else {
        setFormData(prev => ({ ...prev, endDate: dateStr }));
      }
    } else {
      // Reset - start new selection
      setFormData(prev => ({ ...prev, startDate: dateStr, endDate: '' }));
    }
  };

  const monthNames = [
    'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
  ];

  const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: (Date | null)[] = [];

    // Get the day of week for the first day (0 = Sunday, 1 = Monday, etc.)
    let startDayOfWeek = firstDay.getDay();
    // Convert to Monday-based (0 = Monday, 6 = Sunday)
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    // Add days from previous month
    const prevMonth = new Date(year, month, 0);
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      days.push(new Date(year, month - 1, prevMonth.getDate() - i));
    }

    // Add days of current month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }

    // Add days from next month to complete the grid
    const remaining = 42 - days.length; // 6 rows * 7 days
    for (let i = 1; i <= remaining; i++) {
      days.push(new Date(year, month + 1, i));
    }

    return days.slice(0, 35); // 5 rows
  };

  const isDateSelected = (date: Date) => {
    return selectedDates.some(
      (d) => d.getDate() === date.getDate() && d.getMonth() === date.getMonth() && d.getFullYear() === date.getFullYear()
    );
  };

  const isDateInRange = (date: Date) => {
    if (selectedDates.length !== 2) return false;
    const [start, end] = selectedDates.sort((a, b) => a.getTime() - b.getTime());
    return date >= start && date <= end;
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentMonth.getMonth();
  };

  const isToday = (date: Date) => {
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const handleAddAttachment = () => {
    if (newAttachment.name && newAttachment.url) {
      setAttachments([...attachments, newAttachment]);
      setNewAttachment({ name: '', url: '' });
    }
  };

  const handleRemoveAttachment = (index: number) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (!formData.title.trim()) {
      alert('Vui lòng nhập tên công việc');
      return;
    }
    const taskData: any = {
      ...formData,
      tags: formData.tags.split(',').map((t: string) => t.trim()).filter(Boolean),
      attachments,
    };
    
    // Thêm thông tin người đánh giá
    if (formData.selfScore && user && userRoles.includes('assignee')) {
      taskData.selfScoredBy = user.id;
    }
    if (formData.managerScore && user && userRoles.includes('department_manager')) {
      taskData.managerScoredBy = user.id;
    }
    if (formData.finalScore && user && (userRoles.includes('director') || userRoles.includes('project_manager'))) {
      taskData.finalScoredBy = user.id;
    }
    
    // Chuyển đổi điểm thành số hoặc null
    taskData.selfScore = formData.selfScore ? parseFloat(formData.selfScore as string) : null;
    taskData.managerScore = formData.managerScore ? parseFloat(formData.managerScore as string) : null;
    taskData.finalScore = formData.finalScore ? parseFloat(formData.finalScore as string) : null;
    
    onSave?.(taskData);
    onClose();
  };

  const priorityOptions = [
    { value: 'low', label: 'Thấp' },
    { value: 'medium', label: 'Trung bình' },
    { value: 'high', label: 'Cao' },
    { value: 'urgent', label: 'Khẩn cấp' },
  ];

  const difficultyOptions = [
    { value: 'easy', label: 'Dễ' },
    { value: 'medium', label: 'Trung bình' },
    { value: 'hard', label: 'Khó' },
  ];

  // Xác định quyền đánh giá của user hiện tại
  const positions = useMemo(() => {
    return categories.filter(c => c.typeId === 'type-position');
  }, [categories]);

  const currentProject = projects.find(p => p.id === formData.projectId);
  
  // Xác định các vai trò của user (có thể có nhiều vai trò cùng lúc)
  const userRoles = useMemo(() => {
    const roles: string[] = [];
    if (!user) {
      console.log('⚠️ No user logged in');
      return roles;
    }
    
    console.log('👤 Current user:', user.id, (user as any).firstName, (user as any).lastName);
    console.log('📍 User position code:', (user as any).position);
    console.log('📋 Task assigneeId:', formData.assigneeId);
    console.log('🏢 Project managerId:', currentProject?.managerId);
    
    // Kiểm tra vị trí của user
    const userPosition = positions.find(p => p.code === (user as any).position);
    const positionName = userPosition?.name?.toLowerCase() || '';
    console.log('🏷️ Position name:', positionName);
    
    // Ban giám đốc
    if (positionName.includes('giám đốc') || positionName.includes('giam doc')) {
      roles.push('director');
    }
    
    // Quản lý dự án
    if (currentProject?.managerId === user.id) {
      roles.push('project_manager');
    }
    
    // Trưởng phòng / Phó phòng
    if (positionName.includes('trưởng phòng') || positionName.includes('truong phong') ||
        positionName.includes('phó phòng') || positionName.includes('pho phong') ||
        positionName.includes('team lead') || positionName.includes('trưởng nhóm')) {
      roles.push('department_manager');
    }
    
    // Người thực hiện
    if (formData.assigneeId === user.id) {
      roles.push('assignee');
    }
    
    console.log('✅ User roles:', roles);
    console.log('🔓 canEditManagerScore:', roles.includes('department_manager'));
    
    return roles;
  }, [user, positions, currentProject, formData.assigneeId]);

  // Xác định quyền chỉnh sửa điểm (dựa trên nhiều vai trò)
  const canEditSelfScore = userRoles.includes('assignee');
  const canEditManagerScore = userRoles.includes('department_manager');
  const canEditFinalScore = userRoles.includes('director') || userRoles.includes('project_manager');
  
  // Xác định hiển thị các ô điểm
  const showSelfScore = userRoles.includes('assignee') || userRoles.includes('department_manager') || userRoles.includes('director') || userRoles.includes('project_manager');
  const showManagerScore = userRoles.includes('department_manager') || userRoles.includes('director') || userRoles.includes('project_manager');
  const showFinalScore = userRoles.includes('director') || userRoles.includes('project_manager');

  const statusOptions = [
    { value: 'todo', label: 'Cần làm' },
    { value: 'in_progress', label: 'Đang thực hiện' },
    { value: 'review', label: 'Đang review' },
    { value: 'done', label: 'Hoàn thành' },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" size="xl">
      <div className="flex flex-col h-full -mt-4 -mx-6">
        {/* Custom Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${parentTaskId ? 'bg-amber-500/20' : defaultColumnId ? 'bg-cyan-500/20' : 'bg-primary-600/20'}`}>
              {parentTaskId ? (
                <GitBranch className="w-5 h-5 text-amber-400" />
              ) : (
                <FileText className={`w-5 h-5 ${defaultColumnId ? 'text-cyan-400' : 'text-primary-400'}`} />
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                {currentTask ? 'Chỉnh sửa công việc' : (parentTaskId ? 'Thêm công việc con' : 'Thêm công việc mới')}
              </h2>
              {currentTask && (
                <p className="text-sm text-primary-400">
                  Đang sửa: {currentTask.title}
                </p>
              )}
              {!currentTask && parentTask && (
                <p className="text-sm text-amber-400">
                  Thuộc: {parentTask.title}
                </p>
              )}
              {!currentTask && !parentTaskId && defaultColumnId && getColumnName(defaultColumnId) && (
                <p className="text-sm text-cyan-400">
                  Thêm vào: {getColumnName(defaultColumnId)}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-dark-600 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Side - Form */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            {/* Tên công việc */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Tên công việc <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Nhập tên công việc..."
                className="w-full px-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Ghi chú chi tiết */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Ghi chú chi tiết
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Thêm ghi chú chi tiết..."
                className="w-full h-32 px-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              />
            </div>

            {/* Dự án */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Dự án
              </label>
              <div className="relative">
                <FolderOpen className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <select
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value, parentId: '' })}
                  className="w-full pl-11 pr-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
                >
                  <option value="">Chọn dự án...</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Công việc cha */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Công việc cha (tùy chọn)
              </label>
              <div className="relative">
                <GitBranch className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <select
                  value={formData.parentId}
                  onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                  className="w-full pl-11 pr-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
                  disabled={!formData.projectId}
                >
                  <option value="">Không có (công việc gốc)</option>
                  {availableParentTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {'─'.repeat(t.level)} {t.level > 0 ? '└ ' : ''}{t.title}
                    </option>
                  ))}
                </select>
              </div>
              {formData.parentId && (
                <p className="mt-1 text-xs text-gray-500">
                  Công việc này sẽ là con của "{availableParentTasks.find(t => t.id === formData.parentId)?.title}"
                </p>
              )}
            </div>

            {/* Người tạo & Người thực hiện */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Người tạo
                </label>
                <div className="flex items-center gap-2 bg-dark-700 border border-dark-500 rounded-xl px-4 py-3">
                  <User className="w-4 h-4 text-gray-500" />
                  <Avatar 
                    src={members.find(m => m.id === formData.creatorId)?.avatar}
                    name={`${members.find(m => m.id === formData.creatorId)?.firstName || ''}`}
                    size="sm"
                  />
                  <span className="text-white text-sm">
                    {members.find(m => m.id === formData.creatorId)?.firstName} {members.find(m => m.id === formData.creatorId)?.lastName}
                  </span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Người thực hiện
                </label>
                <div className="relative">
                  <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <select
                    value={formData.assigneeId}
                    onChange={(e) => setFormData({ ...formData, assigneeId: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
                  >
                    <option value="">Chọn người thực hiện...</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.firstName} {member.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Thẻ */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Thẻ (cách nhau bởi dấu phẩy)
              </label>
              <div className="relative">
                <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  placeholder="Backend, Database, API"
                  className="w-full pl-11 pr-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            {/* Ngày bắt đầu & Ngày kết thúc */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Ngày bắt đầu
                </label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    value={formData.startDate || '02/08/2025'}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    placeholder="DD/MM/YYYY"
                    className="w-full pl-11 pr-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Ngày kết thúc
                </label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    value={formData.endDate || '06/08/2025'}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    placeholder="DD/MM/YYYY"
                    className="w-full pl-11 pr-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
            </div>

            {/* Độ ưu tiên, Độ khó, Trạng thái */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Độ ưu tiên
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
                >
                  {priorityOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Độ khó
                </label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="w-full px-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
                >
                  {difficultyOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-purple-400 mb-2">
                  Trạng thái
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-3 bg-primary-600/20 border border-primary-500/50 rounded-xl text-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none cursor-pointer"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Đánh giá điểm - Chỉ hiển thị khi đang chỉnh sửa task */}
            {currentTask && (showSelfScore || showManagerScore || showFinalScore) && (
              <div className="p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-xl">
                <h4 className="text-sm font-semibold text-amber-400 mb-4 flex items-center gap-2">
                  ⭐ Đánh giá điểm công việc
                  <span className="text-xs font-normal text-gray-400">(Thang điểm 0-10)</span>
                </h4>
                <div className="grid grid-cols-3 gap-4">
                  {/* Điểm tự đánh giá */}
                  {showSelfScore && (
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        Người thực hiện tự đánh giá
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={formData.selfScore}
                        onChange={(e) => setFormData({ ...formData, selfScore: e.target.value })}
                        disabled={!canEditSelfScore}
                        placeholder="0-10"
                        className={`w-full px-3 py-2 rounded-lg text-center font-semibold ${
                          canEditSelfScore
                            ? 'bg-dark-700 border border-amber-500/50 text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500'
                            : 'bg-dark-800 border border-dark-600 text-gray-500 cursor-not-allowed'
                        }`}
                      />
                    </div>
                  )}
                  
                  {/* Điểm trưởng phòng đánh giá */}
                  {showManagerScore && (
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        Trưởng phòng đánh giá
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={formData.managerScore}
                        onChange={(e) => setFormData({ ...formData, managerScore: e.target.value })}
                        disabled={!canEditManagerScore}
                        placeholder="0-10"
                        className={`w-full px-3 py-2 rounded-lg text-center font-semibold ${
                          canEditManagerScore
                            ? 'bg-dark-700 border border-primary-500/50 text-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500'
                            : 'bg-dark-800 border border-dark-600 text-gray-500 cursor-not-allowed'
                        }`}
                      />
                    </div>
                  )}
                  
                  {/* Điểm cuối cùng của QLDA/BGĐ */}
                  {showFinalScore && (
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        QLDA / Ban giám đốc
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={formData.finalScore}
                        onChange={(e) => setFormData({ ...formData, finalScore: e.target.value })}
                        disabled={!canEditFinalScore}
                        placeholder="0-10"
                        className={`w-full px-3 py-2 rounded-lg text-center font-semibold ${
                          canEditFinalScore
                            ? 'bg-dark-700 border border-emerald-500/50 text-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500'
                            : 'bg-dark-800 border border-dark-600 text-gray-500 cursor-not-allowed'
                        }`}
                      />
                    </div>
                  )}
                </div>
                
                {/* Hướng dẫn */}
                <p className="text-xs text-gray-500 mt-3">
                  💡 Vai trò của bạn: {userRoles.join(', ') || 'viewer'}. 
                  {canEditSelfScore && ' Bạn có thể tự đánh giá.'}
                  {canEditManagerScore && ' Bạn có thể đánh giá với tư cách trưởng phòng.'}
                  {canEditFinalScore && ' Bạn có thể đánh giá điểm cuối cùng.'}
                </p>
              </div>
            )}

            {/* Tệp đính kèm */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Tệp đính kèm (Google Drive)
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newAttachment.name}
                  onChange={(e) => setNewAttachment({ ...newAttachment, name: e.target.value })}
                  placeholder="Tên tệp"
                  className="flex-1 px-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <input
                  type="text"
                  value={newAttachment.url}
                  onChange={(e) => setNewAttachment({ ...newAttachment, url: e.target.value })}
                  placeholder="URL tệp"
                  className="flex-[2] px-4 py-3 bg-dark-700 border border-dark-500 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                  onClick={handleAddAttachment}
                  className="px-4 py-3 bg-primary-600 hover:bg-primary-700 rounded-xl text-white transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              {/* Attachment List */}
              <div className="space-y-2">
                {attachments.map((attachment, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 bg-dark-700 border border-dark-500 rounded-xl"
                  >
                    <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{attachment.name}</p>
                      <p className="text-xs text-gray-500 truncate">{attachment.url}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveAttachment(index)}
                      className="p-2 hover:bg-dark-600 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-400" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Side - Calendar & Progress */}
          <div className="w-80 p-6 border-l border-dark-600 bg-dark-800/50">
            {/* Lịch trình */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                  Lịch trình
                </h3>
                <button className="text-sm text-primary-400 hover:text-primary-300">
                  Chi tiết
                </button>
              </div>

              {/* Mini Calendar */}
              <div className="bg-dark-700 rounded-xl p-4">
                {/* Calendar Header */}
                <div className="flex items-center justify-between mb-2">
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                    className="p-1 hover:bg-dark-600 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4 text-gray-400" />
                  </button>
                  <span className="text-sm font-medium text-white">
                    {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                  </span>
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                    className="p-1 hover:bg-dark-600 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </button>
                </div>

                {/* Today indicator */}
                <div className="flex items-center justify-center gap-2 mb-3 py-1.5 bg-cyan-500/10 rounded-lg">
                  <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span className="text-xs text-cyan-400 font-medium">
                    Hôm nay: {formatDate(today)}
                  </span>
                </div>

                {/* Day Names */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {dayNames.map((day) => (
                    <div key={day} className="text-center text-xs text-gray-500 py-1">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {getDaysInMonth(currentMonth).map((date, index) => {
                    if (!date) return <div key={index} />;
                    
                    const isSelected = isDateSelected(date);
                    const inRange = isDateInRange(date);
                    const isCurrent = isCurrentMonth(date);
                    const isTodayDate = isToday(date);

                    return (
                      <button
                        key={index}
                        onClick={() => handleCalendarDateClick(date)}
                        className={`
                          w-8 h-8 rounded-full text-xs font-medium transition-all relative
                          ${isSelected
                            ? 'bg-primary-600 text-white'
                            : inRange
                            ? 'bg-primary-600/30 text-primary-300'
                            : isTodayDate
                            ? 'bg-cyan-500/20 text-cyan-400 ring-2 ring-cyan-500'
                            : isCurrent
                            ? 'text-white hover:bg-dark-600'
                            : 'text-gray-600'
                          }
                        `}
                        title={isTodayDate ? 'Hôm nay' : undefined}
                      >
                        {date.getDate()}
                        {isTodayDate && !isSelected && (
                          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-cyan-400 rounded-full" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Thông tin nhanh */}
            <div className="mb-6 space-y-4">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                Thông tin
              </h3>

              {/* Dự án */}
              {formData.projectId && (
                <div className="flex items-center gap-3 p-3 bg-dark-700 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-primary-600/20 flex items-center justify-center">
                    <FolderOpen className="w-4 h-4 text-primary-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Dự án</p>
                    <p className="text-sm font-medium text-white truncate">
                      {projects.find(p => p.id === formData.projectId)?.name || 'Chưa chọn'}
                    </p>
                  </div>
                </div>
              )}

              {/* Công việc cha */}
              {formData.parentId && (
                <div className="flex items-center gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
                    <GitBranch className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-amber-400/70">Công việc cha</p>
                    <p className="text-sm font-medium text-amber-300 truncate">
                      {availableParentTasks.find(t => t.id === formData.parentId)?.title || 'Không có'}
                    </p>
                  </div>
                </div>
              )}

              {/* Người tạo */}
              {formData.creatorId && (
                <div className="flex items-center gap-3 p-3 bg-dark-700 rounded-xl">
                  <Avatar 
                    src={members.find(m => m.id === formData.creatorId)?.avatar}
                    name={`${members.find(m => m.id === formData.creatorId)?.firstName || ''}`}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Người tạo</p>
                    <p className="text-sm font-medium text-white truncate">
                      {members.find(m => m.id === formData.creatorId)?.firstName} {members.find(m => m.id === formData.creatorId)?.lastName}
                    </p>
                  </div>
                </div>
              )}

              {/* Người thực hiện */}
              {formData.assigneeId && (
                <div className="flex items-center gap-3 p-3 bg-dark-700 rounded-xl">
                  <Avatar 
                    src={members.find(m => m.id === formData.assigneeId)?.avatar}
                    name={`${members.find(m => m.id === formData.assigneeId)?.firstName || ''}`}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Người thực hiện</p>
                    <p className="text-sm font-medium text-white truncate">
                      {members.find(m => m.id === formData.assigneeId)?.firstName} {members.find(m => m.id === formData.assigneeId)?.lastName}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Tiến độ dự án */}
            {formData.projectId && (
              <div className="mt-auto">
                {(() => {
                  const progress = getProjectProgress(formData.projectId);
                  const projectTasks = tasks.filter(t => t.projectId === formData.projectId);
                  const completedTasks = projectTasks.filter(t => 
                    t.columnId === 'done' || t.columnId === 'completed' || t.completedAt
                  ).length;
                  
                  return (
                    <>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${progress === 100 ? 'bg-green-400' : progress >= 50 ? 'bg-cyan-400' : 'bg-amber-400'}`} />
                          <span className="text-sm text-gray-400">Tiến độ dự án</span>
                        </div>
                        <span className={`text-sm font-semibold ${progress === 100 ? 'text-green-400' : progress >= 50 ? 'text-cyan-400' : 'text-amber-400'}`}>
                          {progress}%
                        </span>
                      </div>
                      <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            progress === 100 
                              ? 'bg-gradient-to-r from-green-500 to-green-400' 
                              : progress >= 50 
                                ? 'bg-gradient-to-r from-cyan-500 to-cyan-400'
                                : 'bg-gradient-to-r from-amber-500 to-amber-400'
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {completedTasks}/{projectTasks.length} công việc hoàn thành
                      </p>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-dark-600">
          <Button variant="outline" onClick={onClose}>
            Hủy bỏ
          </Button>
          <Button variant="primary" icon={<Save className="w-4 h-4" />} onClick={handleSave}>
            {currentTask ? 'Cập nhật' : 'Lưu công việc'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}





