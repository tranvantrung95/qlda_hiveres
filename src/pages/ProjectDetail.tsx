import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Calendar,
  BarChart3,
  List,
  Settings,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  CheckCircle2,
  MoreHorizontal,
  Filter,
  Search,
  Users,
  GitBranch,
  Edit2,
  Trash2,
  X,
} from 'lucide-react';
import { Card, Button, Badge, Avatar, AvatarGroup, Input, Tabs, Modal } from '../components/ui';
import { TaskFormModal } from '../components/TaskFormModal';
import { useApp } from '../context/AppContext';
import { Task } from '../types';

const viewTabs = [
  { id: 'board', label: 'Bảng', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'calendar', label: 'Lịch', icon: <Calendar className="w-4 h-4" /> },
  { id: 'gantt', label: 'Gantt', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'list', label: 'Danh sách', icon: <List className="w-4 h-4" /> },
];

export function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { projects, tasks, moveTask, addTask, updateTask, deleteTask, members: allMembers, isLoading, user, calendarEvents } = useApp();
  const [activeView, setActiveView] = useState('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [selectedParentId, setSelectedParentId] = useState<string | undefined>(undefined);
  const [selectedColumnId, setSelectedColumnId] = useState<string | undefined>(undefined);
  
  // Edit/Delete state
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  // Map status to columnId (với prefix của project)
  const statusToColumnId = (status: string) => {
    if (!project) return 'backlog';
    
    const statusMap: Record<string, string> = {
      'todo': 'backlog',
      'in_progress': 'in_progress',
      'review': 'review',
      'done': 'done',
    };
    
    const baseStatus = statusMap[status] || 'backlog';
    
    // Tìm column có name tương ứng
    const matchingColumn = project.columns.find(col => {
      const colName = col.name.toLowerCase();
      if (baseStatus === 'backlog') return colName.includes('cần làm') || colName.includes('backlog');
      if (baseStatus === 'in_progress') return colName.includes('đang') || colName.includes('progress');
      if (baseStatus === 'review') return colName.includes('review');
      if (baseStatus === 'done') return colName.includes('hoàn thành') || colName.includes('done');
      return false;
    });
    
    return matchingColumn?.id || `${project.id}_${baseStatus}`;
  };

  const handleSaveTask = async (taskData: any) => {
    try {
      // Convert date format from DD/MM/YYYY to YYYY-MM-DD
      const parseDate = (dateStr: string) => {
        if (!dateStr) return undefined;
        const parts = dateStr.split('/');
        if (parts.length === 3) {
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
        return dateStr;
      };

      await addTask({
        title: taskData.title,
        description: taskData.description,
        projectId: id,
        columnId: selectedColumnId || statusToColumnId(taskData.status) || 'backlog',
        parentId: selectedParentId || taskData.parentId || undefined,
        assigneeId: taskData.assigneeId || undefined,
        creatorId: taskData.creatorId || '1',
        priority: taskData.priority || 'medium',
        difficulty: taskData.difficulty || 'medium',
        startDate: parseDate(taskData.startDate),
        dueDate: parseDate(taskData.endDate),
        // Scores (nếu có nhập)
        selfScore: taskData.selfScore ?? null,
        managerScore: taskData.managerScore ?? null,
        finalScore: taskData.finalScore ?? null,
        selfScoredBy: taskData.selfScoredBy || null,
        managerScoredBy: taskData.managerScoredBy || null,
        finalScoredBy: taskData.finalScoredBy || null,
      });
      console.log('✅ Task đã được tạo thành công!');
    } catch (error) {
      console.error('❌ Lỗi khi tạo task:', error);
    }
    setSelectedParentId(undefined);
    setSelectedColumnId(undefined);
  };

  const handleCloseTaskForm = () => {
    setShowTaskForm(false);
    setSelectedParentId(undefined);
    setSelectedColumnId(undefined);
  };

  // Handle edit task
  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setShowEditModal(true);
  };

  // Handle save edited task
  const handleSaveEditedTask = async (taskData: any) => {
    if (!editingTask) return;
    
    try {
      const parseDate = (dateStr: string) => {
        if (!dateStr) return undefined;
        const parts = dateStr.split('/');
        if (parts.length === 3) {
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
        return dateStr;
      };

      await updateTask({
        ...editingTask,
        title: taskData.title,
        description: taskData.description,
        assigneeId: taskData.assigneeId || undefined,
        priority: taskData.priority || 'medium',
        difficulty: taskData.difficulty || 'medium',
        startDate: parseDate(taskData.startDate),
        dueDate: parseDate(taskData.endDate),
        columnId: statusToColumnId(taskData.status) || editingTask.columnId,
        selfScore: taskData.selfScore ?? editingTask.selfScore ?? null,
        managerScore: taskData.managerScore ?? editingTask.managerScore ?? null,
        finalScore: taskData.finalScore ?? editingTask.finalScore ?? null,
        selfScoredBy: taskData.selfScoredBy || editingTask.selfScoredBy || null,
        managerScoredBy: taskData.managerScoredBy || editingTask.managerScoredBy || null,
        finalScoredBy: taskData.finalScoredBy || editingTask.finalScoredBy || null,
      }, user?.id);
      
      console.log('✅ Task đã được cập nhật thành công!');
      setShowEditModal(false);
      setEditingTask(null);
    } catch (error) {
      console.error('❌ Lỗi khi cập nhật task:', error);
    }
  };

  // Handle delete task
  const handleDeleteClick = (task: Task) => {
    setTaskToDelete(task);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    
    try {
      await deleteTask(taskToDelete.id, user?.id);
      console.log('✅ Task đã được xóa thành công!');
      setShowDeleteConfirm(false);
      setTaskToDelete(null);
    } catch (error) {
      console.error('❌ Lỗi khi xóa task:', error);
    }
  };

  const project = projects.find(p => p.id === id);
  const projectTasks = tasks.filter(t => t.projectId === id);
  const members = project?.members?.map(memberId => allMembers.find(m => m.id === memberId)).filter(Boolean) || [];

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Đang tải dự án...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-gray-400 mb-4">Dự án không tồn tại hoặc đã bị xóa</p>
          <button 
            onClick={() => navigate('/projects')}
            className="text-primary-400 hover:underline"
          >
            ← Quay lại danh sách dự án
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <button onClick={() => navigate('/projects')} className="hover:text-white">Dự án</button>
        <span>/</span>
        <span className="text-white">{project.name}</span>
        <span>/</span>
        <span className="text-primary-400">{viewTabs.find(v => v.id === activeView)?.label}</span>
      </div>

      {/* Project Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{project.name}</h1>
          <div className="flex items-center gap-4 mt-2">
            <Badge variant="success">Đang thực hiện</Badge>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Calendar className="w-4 h-4" />
              <span>Hạn chót: {new Date(project.endDate).toLocaleDateString('vi-VN')}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <AvatarGroup
            users={members.map(m => ({
              id: m!.id,
              name: `${m!.firstName} ${m!.lastName}`,
              avatar: m!.avatar,
            }))}
            max={4}
            size="md"
          />
          <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setShowTaskForm(true)}>
            Thêm công việc
          </Button>
        </div>
      </div>

      {/* Task Form Modal - Add New */}
      <TaskFormModal
        isOpen={showTaskForm}
        onClose={handleCloseTaskForm}
        onSave={handleSaveTask}
        projectId={id}
        parentTaskId={selectedParentId}
        defaultColumnId={selectedColumnId}
      />

      {/* Task Form Modal - Edit */}
      <TaskFormModal
        isOpen={showEditModal}
        onClose={() => { setShowEditModal(false); setEditingTask(null); }}
        onSave={handleSaveEditedTask}
        projectId={id}
        editTask={editingTask}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => { setShowDeleteConfirm(false); setTaskToDelete(null); }}
        title="Xác nhận xóa công việc"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-gray-300">
            Bạn có chắc chắn muốn xóa công việc <strong className="text-white">"{taskToDelete?.title}"</strong>?
          </p>
          <p className="text-sm text-gray-500">
            Công việc sẽ được chuyển vào thùng rác và có thể khôi phục sau.
          </p>
          <div className="flex gap-3 justify-end pt-4">
            <Button
              variant="ghost"
              onClick={() => { setShowDeleteConfirm(false); setTaskToDelete(null); }}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmDelete}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Xóa
            </Button>
          </div>
        </div>
      </Modal>

      {/* View Tabs & Filters */}
      <div className="flex items-center justify-between">
        <Tabs tabs={viewTabs} activeTab={activeView} onChange={setActiveView} />
        <button className="flex items-center gap-2 text-gray-400 hover:text-white">
          <Settings className="w-4 h-4" />
          <span>Cài đặt</span>
        </button>
      </div>

      {/* Filters Bar - Hidden for Gantt view which has its own filter bar */}
      {activeView !== 'gantt' && (
        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Tìm công việc..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-dark-700 border border-dark-500 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <Button variant="outline" size="sm" icon={<Users className="w-4 h-4" />}>
            Tất cả nhân viên
          </Button>
        </div>
      )}

      {/* View Content */}
      {activeView === 'board' && (
        <KanbanBoard 
          project={project} 
          tasks={projectTasks} 
          onMoveTask={moveTask}
          onAddTask={(columnId: string) => {
            setSelectedColumnId(columnId);
            setShowTaskForm(true);
          }}
          onEditTask={handleEditTask}
          onDeleteTask={handleDeleteClick}
        />
      )}
      {activeView === 'calendar' && (
        <CalendarView 
          events={calendarEvents.filter(e => !e.projectId || e.projectId === id)} 
          tasks={projectTasks}
        />
      )}
      {activeView === 'gantt' && (
        <GanttView tasks={projectTasks} />
      )}
      {activeView === 'list' && (
        <ListView 
          tasks={projectTasks} 
          onAddSubtask={(parentId: string) => {
            setSelectedParentId(parentId);
            setShowTaskForm(true);
          }}
          onEditTask={handleEditTask}
          onDeleteTask={handleDeleteClick}
        />
      )}
    </div>
  );
}

// Kanban Board Component
function KanbanBoard({ project, tasks, onMoveTask, onAddTask, onEditTask, onDeleteTask }: any) {
  const columns = project.columns;

  return (
    <div className="flex gap-6 overflow-x-auto pb-4">
      {columns.map((column: any) => {
        const columnTasks = tasks.filter((t: any) => t.columnId === column.id);

        return (
          <div key={column.id} className="flex-shrink-0 w-80">
            {/* Column Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: column.color }}
                />
                <h3 className="font-semibold text-white uppercase text-sm">
                  {column.name}
                </h3>
                <span className="text-gray-500 text-sm">{columnTasks.length}</span>
              </div>
              <button 
                onClick={() => onAddTask?.(column.id)}
                className="p-1 hover:bg-dark-600 rounded-lg transition-colors"
                title={`Thêm công việc vào "${column.name}"`}
              >
                <Plus className="w-4 h-4 text-gray-400 hover:text-white" />
              </button>
            </div>

            {/* Tasks */}
            <div className="space-y-3">
              {columnTasks.map((task: any) => (
                <TaskCard 
                  key={task.id} 
                  task={task} 
                  onEdit={onEditTask}
                  onDelete={onDeleteTask}
                />
              ))}

              {columnTasks.length === 0 && (
                <div className="border-2 border-dashed border-dark-600 rounded-xl p-6 text-center">
                  <p className="text-gray-500 text-sm">Kéo công việc vào đây</p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Task Card for Kanban
function TaskCard({ task, onEdit, onDelete }: { task: any; onEdit?: (task: any) => void; onDelete?: (task: any) => void }) {
  const { members } = useApp();
  const [showActions, setShowActions] = useState(false);
  const assignee = members.find(m => m.id === task.assigneeId);
  const completedSubtasks = task.subtasks?.filter((s: any) => s.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  return (
    <Card 
      hover 
      className="cursor-pointer active:cursor-grabbing relative group"
      onClick={() => onEdit?.(task)}
    >
      {/* Action buttons */}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
        {onEdit && (
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(task); }}
            className="p-1.5 rounded bg-dark-600 hover:bg-primary-600 text-gray-400 hover:text-white transition-colors"
            title="Sửa"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
        )}
        {onDelete && (
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(task); }}
            className="p-1.5 rounded bg-dark-600 hover:bg-red-600 text-gray-400 hover:text-white transition-colors"
            title="Xóa"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Tags */}
      {task.tags && task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.tags.map((tag: any) => (
            <span
              key={tag.id}
              className="px-2 py-0.5 text-xs font-medium rounded"
              style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      {task.priority === 'urgent' && (
        <Badge variant="danger" size="sm" className="mb-2">ƯU TIÊN CAO</Badge>
      )}

      <h4 className="font-medium text-white text-sm mb-3 pr-16">{task.title}</h4>

      {totalSubtasks > 0 && (
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
          <List className="w-3 h-3" />
          <span>{completedSubtasks}/{totalSubtasks}</span>
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-dark-600">
        {task.dueDate && (
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Clock className="w-3 h-3" />
            <span>
              {Math.ceil((new Date(task.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))}
              {' '}ngày còn lại
            </span>
          </div>
        )}
        {assignee && (
          <Avatar src={assignee.avatar} name={`${assignee.firstName} ${assignee.lastName}`} size="xs" />
        )}
      </div>
    </Card>
  );
}

// Calendar View Component
function CalendarView({ events, tasks = [] }: { events: any[]; tasks?: any[] }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');

  const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
  const dayNames = ['CN', 'THỨ 2', 'THỨ 3', 'THỨ 4', 'THỨ 5', 'THỨ 6', 'THỨ 7'];
  const fullDayNames = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

  // Màu sắc theo priority
  const priorityColors: Record<string, string> = {
    critical: '#ef4444',
    high: '#f97316',
    medium: '#eab308',
    low: '#22c55e',
  };

  // Màu sắc theo status
  const statusColors: Record<string, string> = {
    todo: '#6b7280',
    in_progress: '#3b82f6',
    review: '#a855f7',
    done: '#22c55e',
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();

    const days = [];
    for (let i = startingDay - 1; i >= 0; i--) {
      const prevDate = new Date(year, month, -i);
      days.push({ date: prevDate, isCurrentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }
    return days;
  };

  // Lấy các ngày trong tuần
  const getWeekDays = (date: Date) => {
    const day = date.getDay();
    const diff = date.getDate() - day;
    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      weekDays.push(new Date(date.getFullYear(), date.getMonth(), diff + i));
    }
    return weekDays;
  };

  const days = getDaysInMonth(currentDate);
  const weekDays = getWeekDays(currentDate);
  const hours = Array.from({ length: 24 }, (_, i) => i);

  // Kết hợp events và tasks
  const getItemsForDate = (date: Date) => {
    const dateStr = date.toDateString();
    const items: Array<{ id: string; title: string; color: string; type: 'event' | 'task'; startTime?: string }> = [];

    events.forEach(event => {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      const dateStart = new Date(date);
      dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(date);
      dateEnd.setHours(23, 59, 59, 999);
      if (eventStart <= dateEnd && eventEnd >= dateStart) {
        items.push({
          id: event.id,
          title: event.title,
          color: event.color || '#3b82f6',
          type: 'event',
          startTime: eventStart.toTimeString().slice(0, 5),
        });
      }
    });

    tasks.forEach(task => {
      const taskStart = task.startDate ? new Date(task.startDate) : null;
      const taskDue = task.dueDate ? new Date(task.dueDate) : null;
      
      if (taskStart && taskDue) {
        const dateStart = new Date(date);
        dateStart.setHours(0, 0, 0, 0);
        const dateEnd = new Date(date);
        dateEnd.setHours(23, 59, 59, 999);
        
        if (taskStart <= dateEnd && taskDue >= dateStart) {
          items.push({
            id: `task-${task.id}`,
            title: task.title,
            color: priorityColors[task.priority] || statusColors[task.status] || '#6b7280',
            type: 'task',
          });
        }
      } else if (taskDue) {
        if (taskDue.toDateString() === dateStr) {
          items.push({
            id: `task-${task.id}`,
            title: `📌 ${task.title}`,
            color: priorityColors[task.priority] || '#f97316',
            type: 'task',
          });
        }
      } else if (taskStart) {
        if (taskStart.toDateString() === dateStr) {
          items.push({
            id: `task-${task.id}`,
            title: task.title,
            color: statusColors[task.status] || '#3b82f6',
            type: 'task',
          });
        }
      }
    });

    return items;
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const navigatePrev = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    } else if (viewMode === 'week') {
      setCurrentDate(new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000));
    } else {
      setCurrentDate(new Date(currentDate.getTime() - 24 * 60 * 60 * 1000));
    }
  };

  const navigateNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    } else if (viewMode === 'week') {
      setCurrentDate(new Date(currentDate.getTime() + 7 * 24 * 60 * 60 * 1000));
    } else {
      setCurrentDate(new Date(currentDate.getTime() + 24 * 60 * 60 * 1000));
    }
  };

  const getHeaderTitle = () => {
    if (viewMode === 'month') {
      return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    } else if (viewMode === 'week') {
      const startOfWeek = weekDays[0];
      const endOfWeek = weekDays[6];
      if (startOfWeek.getMonth() === endOfWeek.getMonth()) {
        return `${startOfWeek.getDate()} - ${endOfWeek.getDate()} ${monthNames[startOfWeek.getMonth()]} ${startOfWeek.getFullYear()}`;
      }
      return `${startOfWeek.getDate()}/${startOfWeek.getMonth() + 1} - ${endOfWeek.getDate()}/${endOfWeek.getMonth() + 1}/${endOfWeek.getFullYear()}`;
    } else {
      return `${fullDayNames[currentDate.getDay()]}, ${currentDate.getDate()} ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    }
  };

  const hasItems = events.length > 0 || tasks.length > 0;

  return (
    <Card padding="none">
      {/* Calendar Header */}
      <div className="flex items-center justify-between p-4 border-b border-dark-600">
        <div className="flex items-center gap-4">
          <button onClick={navigatePrev} className="p-1 hover:bg-dark-600 rounded-lg">
            <ChevronLeft className="w-5 h-5 text-gray-400" />
          </button>
          <button onClick={navigateNext} className="p-1 hover:bg-dark-600 rounded-lg">
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
          <h2 className="text-lg font-semibold text-white">{getHeaderTitle()}</h2>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" icon={<Calendar className="w-4 h-4" />} onClick={goToToday}>
            Hôm nay
          </Button>
          <div className="flex bg-dark-700 rounded-lg p-1">
            <button 
              onClick={() => setViewMode('month')}
              className={`px-3 py-1 text-sm rounded-lg ${viewMode === 'month' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
              Tháng
            </button>
            <button 
              onClick={() => setViewMode('week')}
              className={`px-3 py-1 text-sm rounded-lg ${viewMode === 'week' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
              Tuần
            </button>
            <button 
              onClick={() => setViewMode('day')}
              className={`px-3 py-1 text-sm rounded-lg ${viewMode === 'day' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'}`}
            >
              Ngày
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 px-4 py-2 border-b border-dark-600 text-xs text-gray-400">
        <span>Chú thích:</span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded" style={{ backgroundColor: '#ef4444' }}></span>
          Quan trọng
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded" style={{ backgroundColor: '#f97316' }}></span>
          Cao
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded" style={{ backgroundColor: '#eab308' }}></span>
          Trung bình
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded" style={{ backgroundColor: '#22c55e' }}></span>
          Thấp/Hoàn thành
        </span>
      </div>

      {/* Empty state */}
      {!hasItems && (
        <div className="p-8 text-center">
          <Calendar className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400">Chưa có công việc hoặc sự kiện nào</p>
          <p className="text-sm text-gray-500 mt-1">Tạo task mới để hiển thị trên lịch</p>
        </div>
      )}

      {/* Month View */}
      {hasItems && viewMode === 'month' && (
        <div className="grid grid-cols-7">
          {dayNames.map(day => (
            <div key={day} className="p-3 text-center text-sm font-medium text-gray-500 border-b border-dark-600">
              {day}
            </div>
          ))}
          {days.map((day, index) => {
            const dayItems = getItemsForDate(day.date);
            const isToday = day.date.toDateString() === new Date().toDateString();
            return (
              <div
                key={index}
                className={`min-h-[120px] p-2 border-b border-r border-dark-600 ${!day.isCurrentMonth ? 'bg-dark-900/50' : ''}`}
              >
                <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-sm ${isToday ? 'bg-primary-600 text-white' : day.isCurrentMonth ? 'text-white' : 'text-gray-600'}`}>
                  {day.date.getDate()}
                </span>
                <div className="mt-1 space-y-1">
                  {dayItems.slice(0, 3).map((item) => (
                    <div key={item.id} className="px-2 py-1 rounded text-xs font-medium truncate" style={{ backgroundColor: item.color, color: 'white' }} title={item.title}>
                      {item.title}
                    </div>
                  ))}
                  {dayItems.length > 3 && <p className="text-xs text-gray-500 pl-2">+{dayItems.length - 3} thêm</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Week View */}
      {hasItems && viewMode === 'week' && (
        <div className="overflow-auto max-h-[600px]">
          {/* Week Headers */}
          <div className="grid grid-cols-8 sticky top-0 bg-dark-800 z-10">
            <div className="p-3 border-b border-r border-dark-600"></div>
            {weekDays.map((day, i) => {
              const isToday = day.toDateString() === new Date().toDateString();
              return (
                <div key={i} className={`p-3 text-center border-b border-r border-dark-600 ${isToday ? 'bg-primary-600/20' : ''}`}>
                  <div className="text-xs text-gray-500">{dayNames[i]}</div>
                  <div className={`text-lg font-semibold ${isToday ? 'text-primary-400' : 'text-white'}`}>{day.getDate()}</div>
                </div>
              );
            })}
          </div>
          {/* Time slots */}
          {hours.map(hour => (
            <div key={hour} className="grid grid-cols-8">
              <div className="p-2 text-xs text-gray-500 text-right pr-3 border-r border-dark-600">
                {hour.toString().padStart(2, '0')}:00
              </div>
              {weekDays.map((day, i) => {
                const dayItems = getItemsForDate(day);
                const hourItems = dayItems.filter(item => {
                  if (item.startTime) {
                    const itemHour = parseInt(item.startTime.split(':')[0]);
                    return itemHour === hour;
                  }
                  return hour === 9; // Default show at 9 AM for tasks without time
                });
                const isToday = day.toDateString() === new Date().toDateString();
                return (
                  <div key={i} className={`min-h-[50px] p-1 border-b border-r border-dark-600 ${isToday ? 'bg-primary-600/5' : ''}`}>
                    {hourItems.map(item => (
                      <div key={item.id} className="px-1 py-0.5 rounded text-xs truncate mb-1" style={{ backgroundColor: item.color, color: 'white' }} title={item.title}>
                        {item.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Day View */}
      {hasItems && viewMode === 'day' && (
        <div className="overflow-auto max-h-[600px]">
          <div className="grid grid-cols-[80px_1fr]">
            {hours.map(hour => {
              const dayItems = getItemsForDate(currentDate);
              const hourItems = dayItems.filter(item => {
                if (item.startTime) {
                  const itemHour = parseInt(item.startTime.split(':')[0]);
                  return itemHour === hour;
                }
                return hour === 9;
              });
              const isCurrentHour = new Date().getHours() === hour && currentDate.toDateString() === new Date().toDateString();
              return (
                <React.Fragment key={hour}>
                  <div className={`p-2 text-xs text-right pr-3 border-r border-b border-dark-600 ${isCurrentHour ? 'text-primary-400 font-semibold' : 'text-gray-500'}`}>
                    {hour.toString().padStart(2, '0')}:00
                  </div>
                  <div className={`min-h-[60px] p-2 border-b border-dark-600 ${isCurrentHour ? 'bg-primary-600/10' : ''}`}>
                    {hourItems.map(item => (
                      <div key={item.id} className="px-3 py-2 rounded text-sm mb-1" style={{ backgroundColor: item.color, color: 'white' }}>
                        <div className="font-medium">{item.title}</div>
                        {item.startTime && <div className="text-xs opacity-80">{item.startTime}</div>}
                      </div>
                    ))}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}

// Gantt View Component
function GanttView({ tasks }: { tasks: any[] }) {
  const { members } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [hoveredTask, setHoveredTask] = useState<{ task: any; x: number; y: number } | null>(null);

  const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
  
  const getDayName = (dayOfWeek: number) => {
    const names = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return names[dayOfWeek];
  };

  // Màu sắc theo priority
  const priorityColors: Record<string, string> = {
    critical: '#ef4444',
    high: '#f97316',
    medium: '#eab308',
    low: '#22c55e',
  };

  // Màu sắc theo status
  const statusColors: Record<string, string> = {
    todo: '#6b7280',
    in_progress: '#3b82f6',
    review: '#a855f7',
    done: '#22c55e',
  };

  // Lấy màu cho task - ưu tiên theo trạng thái hoàn thành, sau đó priority
  const getTaskColor = (task: any) => {
    const columnId = task.columnId?.toLowerCase();
    const status = task.status?.toLowerCase();
    
    // Nếu đã hoàn thành - màu xanh lá
    if (task.completedAt || columnId === 'done' || columnId === 'completed' || status === 'done' || status === 'completed') {
      return '#22c55e';
    }
    
    // Nếu đang review - màu tím
    if (columnId === 'review' || columnId === 'testing' || status === 'review') {
      return '#a855f7';
    }
    
    // Nếu đang làm - màu xanh dương
    if (columnId === 'in_progress' || columnId === 'in-progress' || columnId === 'doing' || status === 'in_progress') {
      return '#3b82f6';
    }
    
    // Còn lại theo priority
    return priorityColors[task.priority] || '#6b7280';
  };

  // Tính progress dựa trên columnId hoặc status hoặc completedAt
  const getTaskProgress = (task: any) => {
    // Nếu có completedAt thì đã hoàn thành
    if (task.completedAt) return 100;
    
    // Check columnId (tên column trong database)
    const columnId = task.columnId?.toLowerCase();
    if (columnId === 'done' || columnId === 'completed') return 100;
    if (columnId === 'review' || columnId === 'testing') return 80;
    if (columnId === 'in_progress' || columnId === 'in-progress' || columnId === 'doing') return 50;
    if (columnId === 'backlog' || columnId === 'todo' || columnId === 'to-do') return 0;
    
    // Check status (nếu có)
    const status = task.status?.toLowerCase();
    if (status === 'done' || status === 'completed') return 100;
    if (status === 'review' || status === 'testing') return 80;
    if (status === 'in_progress' || status === 'in-progress' || status === 'doing') return 50;
    
    // Nếu có subtasks, tính progress từ subtasks
    if (task.subtasks && task.subtasks.length > 0) {
      const completed = task.subtasks.filter((s: any) => s.completed).length;
      return Math.round((completed / task.subtasks.length) * 100);
    }
    
    return 0;
  };

  // Lấy danh sách ngày theo view mode
  const getDaysArray = () => {
    const days: Date[] = [];
    
    if (viewMode === 'month') {
      // Hiển thị toàn bộ tháng
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      for (let i = 1; i <= daysInMonth; i++) {
        days.push(new Date(year, month, i));
      }
    } else if (viewMode === 'week') {
      // Hiển thị 7 ngày trong tuần
      const dayOfWeek = currentDate.getDay();
      const startOfWeek = new Date(currentDate);
      startOfWeek.setDate(currentDate.getDate() - dayOfWeek);
      for (let i = 0; i < 7; i++) {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);
        days.push(date);
      }
    } else {
      // View ngày - hiển thị 24 giờ (nhưng vẫn hiển thị 1 ngày để có thanh Gantt)
      days.push(new Date(currentDate));
    }
    
    return days;
  };

  const daysArray = getDaysArray();
  const todayDate = new Date();
  const TASK_ROW_HEIGHT = 54;
  const LEFT_PANEL_WIDTH = 350;

  // Filter tasks theo search
  const filteredTasks = tasks.filter(task => 
    task.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Format date as dd/mm
  const formatDateShort = (dateStr: string | Date | undefined) => {
    if (!dateStr) return '--/--';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '--/--';
    return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
  };

  // Lấy assignee từ members
  const getAssignee = (assigneeId: string | undefined) => {
    if (!assigneeId) return null;
    return members.find(m => m.id === assigneeId);
  };

  const getTaskPosition = (task: any) => {
    const startDate = task.startDate ? new Date(task.startDate) : null;
    const endDate = task.dueDate ? new Date(task.dueDate) : null;
    
    if (!startDate && !endDate) {
      return { left: 0, width: 0, visible: false };
    }

    if (daysArray.length === 0) {
      return { left: 0, width: 0, visible: false };
    }

    const totalDays = daysArray.length;

    // Nếu chỉ có dueDate, hiển thị 1 ngày tại vị trí đó
    const effectiveStart = startDate || endDate!;
    const effectiveEnd = endDate || startDate!;

    // Reset time để so sánh chính xác theo ngày
    const normalizeDate = (d: Date) => {
      const normalized = new Date(d);
      normalized.setHours(0, 0, 0, 0);
      return normalized;
    };

    const taskStartNorm = normalizeDate(effectiveStart);
    const taskEndNorm = normalizeDate(effectiveEnd);
    const firstDisplayNorm = normalizeDate(daysArray[0]);
    const lastDisplayNorm = normalizeDate(daysArray[daysArray.length - 1]);

    // Kiểm tra xem task có nằm trong khoảng hiển thị không
    if (taskEndNorm < firstDisplayNorm || taskStartNorm > lastDisplayNorm) {
      return { left: 0, width: 0, visible: false };
    }

    // Tìm index của ngày bắt đầu và kết thúc trong mảng
    let startIndex = daysArray.findIndex(d => normalizeDate(d).getTime() === taskStartNorm.getTime());
    let endIndex = daysArray.findIndex(d => normalizeDate(d).getTime() === taskEndNorm.getTime());

    // Nếu ngày bắt đầu trước khoảng hiển thị
    if (startIndex === -1 && taskStartNorm < firstDisplayNorm) {
      startIndex = 0;
    }
    // Nếu ngày kết thúc sau khoảng hiển thị
    if (endIndex === -1 && taskEndNorm > lastDisplayNorm) {
      endIndex = daysArray.length - 1;
    }
    // Nếu vẫn không tìm thấy
    if (startIndex === -1) startIndex = 0;
    if (endIndex === -1) endIndex = startIndex;

    const leftPercent = (startIndex / totalDays) * 100;
    const duration = endIndex - startIndex + 1;
    const widthPercent = (duration / totalDays) * 100;

    return {
      left: Math.max(0, leftPercent),
      width: Math.max(100 / totalDays, widthPercent), // Minimum 1 ngày
      visible: true,
    };
  };

  // Get today line position - tính theo index của ngày trong mảng
  const getTodayPosition = () => {
    if (daysArray.length === 0) return { position: -1, index: -1 };
    
    // Tìm index của ngày hôm nay trong mảng
    const todayStr = todayDate.toDateString();
    const todayIndex = daysArray.findIndex(d => d.toDateString() === todayStr);
    
    if (todayIndex === -1) {
      return { position: -1, index: -1 };
    }
    
    // Tính vị trí: giữa ô của ngày hôm nay + offset theo giờ hiện tại
    const currentHour = todayDate.getHours();
    const hourOffset = currentHour / 24; // 0 đến 1 trong ngày
    
    // Vị trí = (index + hourOffset) / totalDays * 100
    const position = ((todayIndex + hourOffset) / daysArray.length) * 100;
    
    return { position, index: todayIndex };
  };

  const { position: todayPosition, index: todayIndex } = getTodayPosition();

  // Navigation
  const navigatePrev = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    } else if (viewMode === 'week') {
      setCurrentDate(new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000));
    } else {
      setCurrentDate(new Date(currentDate.getTime() - 24 * 60 * 60 * 1000));
    }
  };

  const navigateNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    } else if (viewMode === 'week') {
      setCurrentDate(new Date(currentDate.getTime() + 7 * 24 * 60 * 60 * 1000));
    } else {
      setCurrentDate(new Date(currentDate.getTime() + 24 * 60 * 60 * 1000));
    }
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  // Header title theo view mode
  const getHeaderTitle = () => {
    if (viewMode === 'month') {
      // Hiển thị tháng năm và số ngày thực trong tháng
      const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
      return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()} (${daysInMonth} ngày)`;
    } else if (viewMode === 'week') {
      const startOfWeek = daysArray[0];
      const endOfWeek = daysArray[daysArray.length - 1];
      if (startOfWeek && endOfWeek) {
        return `${startOfWeek.getDate()}/${startOfWeek.getMonth() + 1} - ${endOfWeek.getDate()}/${endOfWeek.getMonth() + 1}/${endOfWeek.getFullYear()}`;
      }
      return '';
    } else {
      const dayNames = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
      return `${dayNames[currentDate.getDay()]}, ${currentDate.getDate()}/${currentDate.getMonth() + 1}/${currentDate.getFullYear()}`;
    }
  };

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Gantt Filter Bar */}
      <div className="flex items-center gap-4 p-4 border-b border-dark-600 bg-dark-800">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Tìm công việc..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-dark-700 border border-dark-600 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <Button variant="outline" size="sm" onClick={goToToday}>
          Hôm nay
        </Button>

        <div className="flex items-center gap-1 ml-auto">
          <button onClick={navigatePrev} className="p-2 hover:bg-dark-600 rounded-lg transition-colors">
            <ChevronLeft className="w-5 h-5 text-gray-400" />
          </button>
          <span className="text-white font-medium min-w-[180px] text-center text-sm">
            {getHeaderTitle()}
          </span>
          <button onClick={navigateNext} className="p-2 hover:bg-dark-600 rounded-lg transition-colors">
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="flex bg-dark-700 rounded-lg p-1 border border-dark-600">
          <button
            onClick={() => setViewMode('month')}
            className={`px-4 py-2 text-sm rounded-md font-medium transition-all ${
              viewMode === 'month' ? 'bg-primary-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-dark-600'
            }`}
          >
            Tháng
          </button>
          <button
            onClick={() => setViewMode('week')}
            className={`px-4 py-2 text-sm rounded-md font-medium transition-all ${
              viewMode === 'week' ? 'bg-primary-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-dark-600'
            }`}
          >
            Tuần
          </button>
          <button
            onClick={() => setViewMode('day')}
            className={`px-4 py-2 text-sm rounded-md font-medium transition-all ${
              viewMode === 'day' ? 'bg-primary-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-dark-600'
            }`}
          >
            Ngày
          </button>
        </div>
      </div>

      {/* Empty state */}
      {filteredTasks.length === 0 && (
        <div className="p-8 text-center">
          <BarChart3 className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400">Chưa có công việc nào</p>
          <p className="text-sm text-gray-500 mt-1">Tạo task mới để hiển thị trên Gantt chart</p>
        </div>
      )}

      {/* Gantt Content */}
      {filteredTasks.length > 0 && (
        <div className="overflow-x-auto">
          <div style={{ minWidth: viewMode === 'day' ? '600px' : viewMode === 'month' ? `${LEFT_PANEL_WIDTH + daysArray.length * 35}px` : '900px' }}>
            {/* Timeline Header */}
            <div className="flex border-b border-dark-600 bg-dark-800/50">
              <div 
                className="shrink-0 px-4 py-3 border-r border-dark-600 flex items-center"
                style={{ width: LEFT_PANEL_WIDTH }}
              >
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Tên công việc</span>
              </div>
              <div className="flex-1 flex">
                {viewMode === 'day' ? (
                  // Day view - hiển thị giờ
                  Array.from({ length: 12 }, (_, i) => i * 2).map((hour) => (
                    <div
                      key={hour}
                      className={`flex-1 text-center py-3 border-r border-dark-600 ${
                        new Date().getHours() >= hour && new Date().getHours() < hour + 2 ? 'bg-primary-900/20' : ''
                      }`}
                    >
                      <p className="text-sm font-medium text-white">{hour.toString().padStart(2, '0')}:00</p>
                    </div>
                  ))
                ) : (
                  // Month/Week view - hiển thị ngày
                  daysArray.map((date, index) => {
                    const isToday = date.toDateString() === todayDate.toDateString();
                    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                    
                    return (
                      <div
                        key={index}
                        className={`flex-1 text-center py-3 border-r border-dark-600 transition-colors ${
                          isWeekend ? 'bg-dark-700/40' : ''
                        } ${isToday ? 'bg-primary-900/20' : ''}`}
                        style={{ minWidth: viewMode === 'month' ? '30px' : '80px' }}
                      >
                        <p className={`text-xs font-medium ${isToday ? 'text-primary-400' : 'text-gray-500'}`}>
                          {getDayName(date.getDay())}
                        </p>
                        <p className={`text-sm font-bold mt-0.5 ${isToday ? 'text-primary-400' : 'text-white'}`}>
                          {date.getDate()}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Tasks Rows */}
            <div className="relative" style={{ minHeight: (filteredTasks.length + 1) * TASK_ROW_HEIGHT }}>
              {/* Today Line - Đường đỏ chỉ ngày giờ hiện tại */}
              {todayIndex >= 0 && viewMode !== 'day' && (
                <div
                  className="absolute top-0 bottom-0 z-30 pointer-events-none"
                  style={{ 
                    left: LEFT_PANEL_WIDTH,
                    width: `calc(100% - ${LEFT_PANEL_WIDTH}px)`,
                  }}
                >
                  <div 
                    className="absolute top-0 bottom-0"
                    style={{ 
                      left: `${todayPosition}%`,
                    }}
                  >
                    <div className="absolute top-0 bottom-0 w-0.5 bg-red-500" />
                    <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full shadow-lg" />
                    {/* Hiển thị giờ hiện tại */}
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded whitespace-nowrap">
                      {todayDate.getHours().toString().padStart(2, '0')}:{todayDate.getMinutes().toString().padStart(2, '0')}
                    </div>
                  </div>
                </div>
              )}

              {filteredTasks.map((task) => {
                const position = getTaskPosition(task);
                const assignee = getAssignee(task.assigneeId);
                const taskColor = getTaskColor(task);
                const progress = getTaskProgress(task);
                
                return (
                  <div 
                    key={task.id} 
                    className="flex border-b border-dark-600 hover:bg-dark-700/20 transition-colors"
                    style={{ height: TASK_ROW_HEIGHT }}
                  >
                    {/* Task Info - Left Panel */}
                    <div 
                      className="shrink-0 px-4 py-2 border-r border-dark-600 flex items-center"
                      style={{ width: LEFT_PANEL_WIDTH }}
                    >
                      <div className="flex items-center gap-3 w-full">
                        <div className="cursor-grab text-gray-600 hover:text-gray-400 transition-colors select-none">
                          <span className="text-lg leading-none">⋮⋮</span>
                        </div>
                        <div 
                          className="w-2 h-2 rounded-full shrink-0" 
                          style={{ backgroundColor: taskColor }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-white text-sm truncate">{task.title}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {formatDateShort(task.startDate)} - {formatDateShort(task.dueDate)}
                          </p>
                        </div>
                        {assignee && (
                          <Avatar 
                            src={assignee.avatar} 
                            name={assignee.name || task.title} 
                            size="sm" 
                          />
                        )}
                      </div>
                    </div>

                    {/* Task Bar - Right Panel (Timeline) */}
                    <div className="flex-1 relative">
                      {/* Grid lines */}
                      <div className="absolute inset-0 flex">
                        {viewMode === 'day' ? (
                          Array.from({ length: 12 }, (_, i) => (
                            <div key={i} className="flex-1 border-r border-dark-600/30" />
                          ))
                        ) : (
                          daysArray.map((date, i) => {
                            const isToday = date.toDateString() === todayDate.toDateString();
                            const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                            return (
                              <div
                                key={i}
                                className={`flex-1 border-r border-dark-600/30 ${
                                  isWeekend ? 'bg-dark-700/20' : ''
                                } ${isToday ? 'bg-primary-900/10' : ''}`}
                                style={{ minWidth: viewMode === 'month' ? '30px' : '80px' }}
                              />
                            );
                          })
                        )}
                      </div>

                      {/* Task Bar with Progress */}
                      {position.visible && (
                        <div
                          className="absolute top-1/2 -translate-y-1/2 h-8 rounded-md overflow-hidden cursor-pointer hover:scale-[1.02] transition-transform"
                          style={{
                            left: `${position.left}%`,
                            width: `${position.width}%`,
                            backgroundColor: `${taskColor}40`,
                            boxShadow: `0 4px 15px ${taskColor}30, 0 2px 4px rgba(0,0,0,0.2)`,
                            minWidth: '60px',
                            border: `1px solid ${taskColor}60`,
                          }}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredTask({
                              task: { ...task, progress, taskColor, assignee },
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onMouseLeave={() => setHoveredTask(null)}
                        >
                          {/* Progress Fill */}
                          <div
                            className="absolute top-0 left-0 h-full rounded-md"
                            style={{
                              width: `${progress}%`,
                              background: `linear-gradient(135deg, ${taskColor} 0%, ${taskColor}dd 100%)`,
                            }}
                          />
                          {/* Text Label */}
                          <div className="absolute inset-0 flex items-center justify-center px-2">
                            <span className="text-xs font-semibold text-white truncate drop-shadow-md">
                              {task.title?.split(' ').slice(0, 2).join(' ')} ({progress}%)
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Add New Row */}
              <div 
                className="flex border-b border-dark-600 hover:bg-dark-700/30 transition-colors cursor-pointer"
                style={{ height: TASK_ROW_HEIGHT }}
              >
                <div 
                  className="shrink-0 px-4 border-r border-dark-600 flex items-center"
                  style={{ width: LEFT_PANEL_WIDTH }}
                >
                  <button className="flex items-center gap-2 text-gray-400 hover:text-primary-400 transition-colors">
                    <Plus className="w-4 h-4" />
                    <span className="text-sm font-medium">Thêm mới</span>
                  </button>
                </div>
                <div className="flex-1 relative">
                  <div className="absolute inset-0 flex">
                    {viewMode === 'day' ? (
                      Array.from({ length: 12 }, (_, i) => (
                        <div key={i} className="flex-1 border-r border-dark-600/30" />
                      ))
                    ) : (
                      daysArray.map((_, i) => (
                        <div key={i} className="flex-1 border-r border-dark-600/30" style={{ minWidth: viewMode === 'month' ? '30px' : '80px' }} />
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Tooltip */}
      {hoveredTask && (
        <div
          className="fixed z-[9999] pointer-events-none"
          style={{
            left: hoveredTask.x,
            top: hoveredTask.y - 10,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="bg-dark-800 border border-dark-600 rounded-lg shadow-2xl p-3 min-w-[240px] max-w-[320px]">
            {/* Task Title */}
            <p className="font-semibold text-white text-sm mb-2 leading-tight">
              {hoveredTask.task.title}
            </p>
            
            {/* Task Details */}
            <div className="space-y-2 text-xs">
              {/* Date Range */}
              <div className="flex items-center gap-2 text-gray-400">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{formatDateShort(hoveredTask.task.startDate)} → {formatDateShort(hoveredTask.task.dueDate)}</span>
              </div>
              
              {/* Progress */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-dark-600 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all"
                    style={{ width: `${hoveredTask.task.progress}%`, backgroundColor: hoveredTask.task.taskColor }}
                  />
                </div>
                <span className="text-white font-semibold w-12 text-right">{hoveredTask.task.progress}%</span>
              </div>
              
              {/* Priority & Status */}
              <div className="flex items-center gap-3">
                <span 
                  className="px-2 py-0.5 rounded text-white text-xs font-medium"
                  style={{ backgroundColor: priorityColors[hoveredTask.task.priority] || '#6b7280' }}
                >
                  {hoveredTask.task.priority === 'critical' ? 'Quan trọng' : 
                   hoveredTask.task.priority === 'high' ? 'Cao' : 
                   hoveredTask.task.priority === 'medium' ? 'TB' : 
                   hoveredTask.task.priority === 'low' ? 'Thấp' : 'N/A'}
                </span>
                <span className="text-gray-400">
                  {hoveredTask.task.progress === 100 ? '✅ Hoàn thành' : 
                   hoveredTask.task.progress >= 80 ? '🔍 Đang review' :
                   hoveredTask.task.progress >= 50 ? '🔄 Đang làm' : '⏳ Chờ xử lý'}
                </span>
              </div>
              
              {/* Assignee */}
              {hoveredTask.task.assignee && hoveredTask.task.assignee.name && (
                <div className="flex items-center gap-2 pt-1 border-t border-dark-600">
                  <Avatar src={hoveredTask.task.assignee.avatar} name={hoveredTask.task.assignee.name || 'N/A'} size="xs" />
                  <span className="text-white">{hoveredTask.task.assignee.name}</span>
                </div>
              )}
            </div>
            
            {/* Arrow */}
            <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-dark-600" />
          </div>
        </div>
      )}
    </Card>
  );
}

// List View Component with Tree Hierarchy
function ListView({ tasks, onAddSubtask, onEditTask, onDeleteTask }: { 
  tasks: any[]; 
  onAddSubtask?: (parentId: string) => void;
  onEditTask?: (task: any) => void;
  onDeleteTask?: (task: any) => void;
}) {
  const { members } = useApp();
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());

  // Build task tree structure
  const taskTree = useMemo(() => {
    // Get root tasks (no parent)
    const rootTasks = tasks.filter(t => !t.parentId);
    
    // Get children for a task
    const getChildren = (parentId: string): any[] => {
      return tasks.filter(t => t.parentId === parentId);
    };

    // Build tree recursively
    const buildTree = (task: any, level: number = 0): any => {
      const children = getChildren(task.id);
      return {
        ...task,
        level,
        children: children.map(child => buildTree(child, level + 1)),
        hasChildren: children.length > 0,
      };
    };

    return rootTasks.map(task => buildTree(task, 0));
  }, [tasks]);

  // Toggle expand/collapse
  const toggleExpand = (taskId: string) => {
    setExpandedTasks(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.add(taskId);
      }
      return next;
    });
  };

  // Expand all
  const expandAll = () => {
    const allIds = tasks.filter(t => tasks.some(c => c.parentId === t.id)).map(t => t.id);
    setExpandedTasks(new Set(allIds));
  };

  // Collapse all
  const collapseAll = () => {
    setExpandedTasks(new Set());
  };

  // Flatten tree for rendering
  const flattenTree = (nodes: any[], result: any[] = []): any[] => {
    nodes.forEach(node => {
      result.push(node);
      if (node.hasChildren && expandedTasks.has(node.id)) {
        flattenTree(node.children, result);
      }
    });
    return result;
  };

  const flatTasks = flattenTree(taskTree);

  // Get level colors
  const getLevelColor = (level: number) => {
    const colors = [
      'border-l-primary-500',
      'border-l-cyan-500',
      'border-l-amber-500',
      'border-l-pink-500',
    ];
    return colors[level % colors.length];
  };

  return (
    <Card padding="none">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-dark-600">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-gray-400" />
          <span className="text-sm text-gray-400">
            {tasks.filter(t => !t.parentId).length} công việc gốc, {tasks.filter(t => t.parentId).length} công việc con
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={expandAll}
            className="px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-white hover:bg-dark-600 rounded-lg transition-colors"
          >
            Mở rộng tất cả
          </button>
          <button
            onClick={collapseAll}
            className="px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-white hover:bg-dark-600 rounded-lg transition-colors"
          >
            Thu gọn tất cả
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-dark-600">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-400 min-w-[300px]">Tên công việc</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Thao tác</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Trạng thái</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Độ ưu tiên</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Người thực hiện</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-400">Hạn chót</th>
            </tr>
          </thead>
          <tbody>
            {flatTasks.map((task) => {
              const assignee = members.find(m => m.id === task.assigneeId);
              const isExpanded = expandedTasks.has(task.id);
              
              return (
                <tr 
                  key={task.id} 
                  className={`
                    border-b border-dark-600 hover:bg-dark-700 transition-colors
                    ${task.level > 0 ? 'bg-dark-800/50' : ''}
                  `}
                >
                  <td className="px-4 py-3">
                    <div 
                      className={`
                        flex items-center gap-2
                        ${task.level > 0 ? `ml-${task.level * 6} pl-3 border-l-2 ${getLevelColor(task.level)}` : ''}
                      `}
                      style={{ marginLeft: task.level * 24 }}
                    >
                      {/* Expand/Collapse button */}
                      {task.hasChildren ? (
                        <button
                          onClick={() => toggleExpand(task.id)}
                          className="w-6 h-6 flex items-center justify-center rounded hover:bg-dark-500 transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-gray-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          )}
                        </button>
                      ) : (
                        <div className="w-6 h-6 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-dark-500" />
                        </div>
                      )}
                      
                      {/* Task info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-white truncate">{task.title}</p>
                          {task.hasChildren && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-dark-600 text-gray-400 rounded">
                              {task.children.length} con
                            </span>
                          )}
                        </div>
                        {task.level > 0 && (
                          <p className="text-xs text-gray-500 truncate">
                            Cấp {task.level + 1}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {/* Add subtask button - limit to 3 levels */}
                      {task.level < 2 && onAddSubtask && (
                        <button
                          onClick={() => onAddSubtask(task.id)}
                          className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded transition-colors"
                          title={`Thêm công việc con cho "${task.title}"`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {/* Edit button */}
                      {onEditTask && (
                        <button
                          onClick={() => onEditTask(task)}
                          className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-primary-400 hover:text-primary-300 hover:bg-primary-500/10 rounded transition-colors"
                          title={`Sửa "${task.title}"`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {/* Delete button */}
                      {onDeleteTask && (
                        <button
                          onClick={() => onDeleteTask(task)}
                          className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                          title={`Xóa "${task.title}"`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        task.columnId === 'done' ? 'success' :
                        task.columnId === 'in_progress' ? 'warning' : 'default'
                      }
                    >
                      {task.columnId === 'done' ? 'Hoàn thành' :
                       task.columnId === 'in_progress' ? 'Đang làm' :
                       task.columnId === 'review' ? 'Review' : 'Cần làm'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        task.priority === 'urgent' ? 'danger' :
                        task.priority === 'high' ? 'warning' :
                        task.priority === 'medium' ? 'info' : 'default'
                      }
                    >
                      {task.priority === 'urgent' ? 'Khẩn cấp' :
                       task.priority === 'high' ? 'Cao' :
                       task.priority === 'medium' ? 'Trung bình' : 'Thấp'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {assignee && (
                      <div className="flex items-center gap-2">
                        <Avatar src={assignee.avatar} name={`${assignee.firstName} ${assignee.lastName}`} size="sm" />
                        <span className="text-sm text-gray-300">{assignee.firstName} {assignee.lastName}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-400">
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString('vi-VN') : '-'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}





