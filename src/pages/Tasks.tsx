import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  LayoutGrid,
  List,
  Calendar,
  Clock,
  CheckCircle2,
  MoreVertical,
  ChevronDown,
  ChevronRight,
  Edit2,
  Trash2,
  X,
  GitBranch,
  FolderOpen,
  ListTodo,
  Play,
  AlertTriangle,
  Building2,
} from 'lucide-react';
import { Card, Button, Badge, Avatar, Input, Modal } from '../components/ui';
import { useApp } from '../context/AppContext';
import { TaskFormModal } from '../components/TaskFormModal';

export function Tasks() {
  const { tasks, projects, members, departments, updateTask, deleteTask, createTask } = useApp();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  
  // Filter states
  const [filterProject, setFilterProject] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterPriority, setFilterPriority] = useState<string>('');
  const [filterAssignee, setFilterAssignee] = useState<string>('');
  const [filterWorkStatus, setFilterWorkStatus] = useState<string>('');
  const [filterDepartment, setFilterDepartment] = useState<string>('');

  // Build task tree structure
  const taskTree = useMemo(() => {
    // First, apply filters
    let filtered = tasks.filter(t => {
      // Search filter
      if (searchQuery && !t.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      // Project filter
      if (filterProject && t.projectId !== filterProject) {
        return false;
      }
      // Status filter
      if (filterStatus && t.columnId !== filterStatus) {
        return false;
      }
      // Priority filter
      if (filterPriority && t.priority !== filterPriority) {
        return false;
      }
      // Assignee filter
      if (filterAssignee && t.assigneeId !== filterAssignee) {
        return false;
      }
      // Work status filter (đang làm, hoàn thành, quá hạn)
      if (filterWorkStatus) {
        const now = new Date();
        const colId = t.columnId?.toLowerCase() || '';
        const isCompleted = t.completedAt || colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
        const isOverdue = t.dueDate && new Date(t.dueDate) < now && !isCompleted;
        const isInProgress = colId.includes('progress') || colId.includes('đang');
        
        if (filterWorkStatus === 'in_progress' && !isInProgress) return false;
        if (filterWorkStatus === 'completed' && !isCompleted) return false;
        if (filterWorkStatus === 'overdue' && !isOverdue) return false;
      }
      // Department filter (lọc theo bộ phận của người được giao)
      if (filterDepartment) {
        const membersInDept = members.filter(m => m.department === filterDepartment).map(m => m.id);
        if (!t.assigneeId || !membersInDept.includes(t.assigneeId)) return false;
      }
      return true;
    });

    // Build parent-child map
    const childrenMap: Record<string, any[]> = {};
    const rootTasks: any[] = [];

    // Get all task IDs that match filter
    const filteredIds = new Set(filtered.map(t => t.id));

    // For each filtered task, also include its ancestors
    const getAncestors = (taskId: string): string[] => {
      const task = tasks.find(t => t.id === taskId);
      if (!task || !task.parentId) return [];
      return [task.parentId, ...getAncestors(task.parentId)];
    };

    // Include ancestors of filtered tasks
    filtered.forEach(t => {
      const ancestors = getAncestors(t.id);
      ancestors.forEach(id => {
        if (!filteredIds.has(id)) {
          const ancestorTask = tasks.find(task => task.id === id);
          if (ancestorTask) {
            filtered.push(ancestorTask);
            filteredIds.add(id);
          }
        }
      });
    });

    // Now build tree
    filtered.forEach(task => {
      if (task.parentId && filteredIds.has(task.parentId)) {
        if (!childrenMap[task.parentId]) {
          childrenMap[task.parentId] = [];
        }
        childrenMap[task.parentId].push(task);
      } else {
        rootTasks.push(task);
      }
    });

    // Flatten tree with level info
    const flattenTree = (taskList: any[], level: number = 0): any[] => {
      const result: any[] = [];
      taskList.forEach(task => {
        const children = childrenMap[task.id] || [];
        result.push({
          ...task,
          level,
          hasChildren: children.length > 0,
          childCount: children.length,
        });
        if (children.length > 0 && expandedTasks.has(task.id)) {
          result.push(...flattenTree(children, level + 1));
        }
      });
      return result;
    };

    return flattenTree(rootTasks);
  }, [tasks, searchQuery, filterProject, filterStatus, filterPriority, filterAssignee, filterWorkStatus, filterDepartment, members, expandedTasks]);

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

  const expandAll = () => {
    const allParentIds = tasks.filter(t => tasks.some(c => c.parentId === t.id)).map(t => t.id);
    setExpandedTasks(new Set(allParentIds));
  };

  const collapseAll = () => {
    setExpandedTasks(new Set());
  };

  const getPriorityBadge = (priority: string) => {
    const config: Record<string, { variant: 'danger' | 'warning' | 'info' | 'default'; label: string }> = {
      urgent: { variant: 'danger', label: 'Khẩn cấp' },
      high: { variant: 'warning', label: 'Cao' },
      medium: { variant: 'info', label: 'Trung bình' },
      low: { variant: 'default', label: 'Thấp' },
    };
    return config[priority] || { variant: 'default' as const, label: priority };
  };

  const getStatusBadge = (columnId: string) => {
    const config: Record<string, { variant: 'success' | 'warning' | 'info' | 'default'; label: string }> = {
      done: { variant: 'success', label: 'Hoàn thành' },
      in_progress: { variant: 'warning', label: 'Đang làm' },
      review: { variant: 'info', label: 'Review' },
      backlog: { variant: 'default', label: 'Cần làm' },
    };
    return config[columnId] || { variant: 'default' as const, label: columnId };
  };

  // Tính tiến độ của task (bao gồm task con)
  const getTaskProgress = (taskId: string): { completed: number; total: number; percentage: number } => {
    // Helper: kiểm tra task có hoàn thành không
    const isTaskCompleted = (task: any): boolean => {
      if (task.completedAt) return true;
      const colId = task.columnId?.toLowerCase() || '';
      return colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
    };
    
    // Lấy tất cả task con (đệ quy)
    const getAllDescendants = (parentId: string): any[] => {
      const children = tasks.filter(t => t.parentId === parentId);
      let descendants = [...children];
      children.forEach(child => {
        descendants = [...descendants, ...getAllDescendants(child.id)];
      });
      return descendants;
    };

    const descendants = getAllDescendants(taskId);
    
    if (descendants.length === 0) {
      // Không có task con - tính dựa trên status của chính nó
      const task = tasks.find(t => t.id === taskId);
      if (!task) return { completed: 0, total: 1, percentage: 0 };
      
      const isCompleted = isTaskCompleted(task);
      return { completed: isCompleted ? 1 : 0, total: 1, percentage: isCompleted ? 100 : 0 };
    }

    // Có task con - tính dựa trên số task con hoàn thành
    const completedCount = descendants.filter(t => isTaskCompleted(t)).length;
    
    const percentage = Math.round((completedCount / descendants.length) * 100);
    
    return { completed: completedCount, total: descendants.length, percentage };
  };

  // Lấy màu progress bar
  const getProgressColor = (percentage: number) => {
    if (percentage === 100) return 'bg-green-500';
    if (percentage >= 70) return 'bg-cyan-500';
    if (percentage >= 40) return 'bg-amber-500';
    return 'bg-gray-500';
  };

  const handleSaveTask = async (taskData: any) => {
    try {
      if (editingTask) {
        await updateTask(editingTask.id, taskData);
      } else {
        await createTask(taskData);
      }
      setEditingTask(null);
      setShowNewTaskModal(false);
    } catch (error) {
      console.error('Error saving task:', error);
    }
  };

  const handleDeleteTask = async (task: any) => {
    if (window.confirm(`Bạn có chắc muốn xóa "${task.title}"?`)) {
      try {
        await deleteTask(task.id);
      } catch (error) {
        console.error('Error deleting task:', error);
      }
    }
  };

  const clearFilters = () => {
    setFilterProject('');
    setFilterStatus('');
    setFilterPriority('');
    setFilterAssignee('');
    setFilterWorkStatus('');
    setFilterDepartment('');
    setSearchQuery('');
  };

  const hasActiveFilters = filterProject || filterStatus || filterPriority || filterAssignee || filterWorkStatus || filterDepartment;

  // Stats
  const stats = useMemo(() => {
    const now = new Date();
    return {
      total: tasks.length,
      inProgress: tasks.filter(t => {
        const colId = t.columnId?.toLowerCase() || '';
        return colId.includes('progress') || colId.includes('đang');
      }).length,
      completed: tasks.filter(t => {
        if (t.completedAt) return true;
        const colId = t.columnId?.toLowerCase() || '';
        return colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
      }).length,
      overdue: tasks.filter(t => {
        if (!t.dueDate) return false;
        if (t.completedAt) return false;
        const colId = t.columnId?.toLowerCase() || '';
        const isCompleted = colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
        return new Date(t.dueDate) < now && !isCompleted;
      }).length,
    };
  }, [tasks]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Công việc của tôi</h1>
          <p className="text-gray-400 mt-1">Quản lý tất cả công việc được giao cho bạn</p>
        </div>
        <Button
          variant="primary"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setShowNewTaskModal(true)}
        >
          Thêm công việc
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="Tìm kiếm công việc..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-5 h-5" />}
          />
        </div>

        <div className="flex items-center gap-3">
          {/* Filter dropdown */}
          <div className="relative">
            <Button 
              variant={hasActiveFilters ? 'primary' : 'outline'} 
              size="sm" 
              icon={<Filter className="w-4 h-4" />}
              onClick={() => setShowFilterMenu(!showFilterMenu)}
            >
              Lọc {hasActiveFilters && `(${[filterProject, filterStatus, filterPriority, filterAssignee, filterWorkStatus, filterDepartment].filter(Boolean).length})`}
            </Button>

            {showFilterMenu && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-dark-800 border border-dark-600 rounded-xl shadow-xl z-50 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-white">Bộ lọc</h3>
                  <button onClick={() => setShowFilterMenu(false)} className="p-1 hover:bg-dark-600 rounded">
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                </div>

                {/* Project filter */}
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Dự án</label>
                  <select
                    value={filterProject}
                    onChange={(e) => setFilterProject(e.target.value)}
                    className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Tất cả dự án</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                {/* Status filter */}
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Trạng thái</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Tất cả trạng thái</option>
                    <option value="backlog">Cần làm</option>
                    <option value="in_progress">Đang làm</option>
                    <option value="review">Review</option>
                    <option value="done">Hoàn thành</option>
                  </select>
                </div>

                {/* Priority filter */}
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Độ ưu tiên</label>
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Tất cả độ ưu tiên</option>
                    <option value="urgent">Khẩn cấp</option>
                    <option value="high">Cao</option>
                    <option value="medium">Trung bình</option>
                    <option value="low">Thấp</option>
                  </select>
                </div>

                {/* Assignee filter */}
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Người thực hiện</label>
                  <select
                    value={filterAssignee}
                    onChange={(e) => setFilterAssignee(e.target.value)}
                    className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Tất cả</option>
                    {members.map(m => (
                      <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
                    ))}
                  </select>
                </div>

                {/* Work status filter */}
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Tình trạng</label>
                  <select
                    value={filterWorkStatus}
                    onChange={(e) => setFilterWorkStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Tất cả</option>
                    <option value="in_progress">Đang làm</option>
                    <option value="completed">Hoàn thành</option>
                    <option value="overdue">Quá hạn</option>
                  </select>
                </div>

                {/* Department filter */}
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Bộ phận</label>
                  <select
                    value={filterDepartment}
                    onChange={(e) => setFilterDepartment(e.target.value)}
                    className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Tất cả bộ phận</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.code}>{d.name}</option>
                    ))}
                  </select>
                </div>

                {/* Filter actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-dark-600">
                  <Button variant="outline" size="sm" onClick={clearFilters} className="flex-1">
                    Xóa bộ lọc
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => setShowFilterMenu(false)} className="flex-1">
                    Áp dụng
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Expand/Collapse buttons */}
          <div className="flex items-center gap-1 bg-dark-700 rounded-lg p-1">
            <button
              onClick={expandAll}
              className="px-2 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-dark-600 rounded transition-colors"
              title="Mở rộng tất cả"
            >
              Mở rộng
            </button>
            <button
              onClick={collapseAll}
              className="px-2 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-dark-600 rounded transition-colors"
              title="Thu gọn tất cả"
            >
              Thu gọn
            </button>
          </div>

          {/* View mode toggle */}
          <div className="flex items-center bg-dark-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
              title="Dạng lưới"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
              title="Dạng danh sách"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Active filters display */}
      {hasActiveFilters && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-400">Đang lọc:</span>
          {filterProject && (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary-600/20 text-primary-400 text-xs rounded-full">
              <FolderOpen className="w-3 h-3" />
              {projects.find(p => p.id === filterProject)?.name}
              <button onClick={() => setFilterProject('')} className="hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filterStatus && (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-cyan-600/20 text-cyan-400 text-xs rounded-full">
              {getStatusBadge(filterStatus).label}
              <button onClick={() => setFilterStatus('')} className="hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filterPriority && (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-600/20 text-amber-400 text-xs rounded-full">
              {getPriorityBadge(filterPriority).label}
              <button onClick={() => setFilterPriority('')} className="hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filterAssignee && (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded-full">
              {members.find(m => m.id === filterAssignee)?.firstName}
              <button onClick={() => setFilterAssignee('')} className="hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filterWorkStatus && (
            <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full ${
              filterWorkStatus === 'in_progress' ? 'bg-yellow-600/20 text-yellow-400' :
              filterWorkStatus === 'completed' ? 'bg-green-600/20 text-green-400' :
              'bg-red-600/20 text-red-400'
            }`}>
              {filterWorkStatus === 'in_progress' ? 'Đang làm' :
               filterWorkStatus === 'completed' ? 'Hoàn thành' : 'Quá hạn'}
              <button onClick={() => setFilterWorkStatus('')} className="hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          {filterDepartment && (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-600/20 text-emerald-400 text-xs rounded-full">
              <Building2 className="w-3 h-3" />
              {departments.find(d => d.code === filterDepartment)?.name}
              <button onClick={() => setFilterDepartment('')} className="hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
          <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-white underline">
            Xóa tất cả
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
              <ListTodo className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Tổng công việc</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
              <Play className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Đang thực hiện</p>
              <p className="text-2xl font-bold text-yellow-400">{stats.inProgress}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Hoàn thành</p>
              <p className="text-2xl font-bold text-green-400">{stats.completed}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Quá hạn</p>
              <p className="text-2xl font-bold text-red-400">{stats.overdue}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Tasks Display */}
      {viewMode === 'list' ? (
        /* List View with Tree */
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-600">
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400 w-[30%]">Công việc</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">Tiến độ</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">Dự án</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">Trạng thái</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">Độ ưu tiên</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">Người thực hiện</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">Hạn chót</th>
                  <th className="px-4 py-4 text-right text-sm font-medium text-gray-400 w-24">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {taskTree.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-gray-400">
                      {hasActiveFilters || searchQuery ? 'Không tìm thấy công việc phù hợp' : 'Chưa có công việc nào'}
                    </td>
                  </tr>
                ) : (
                  taskTree.map((task) => {
                    const project = projects.find(p => p.id === task.projectId);
                    const assignee = members.find(m => m.id === task.assigneeId);
                    const priorityBadge = getPriorityBadge(task.priority);
                    const statusBadge = getStatusBadge(task.columnId);
                    const isExpanded = expandedTasks.has(task.id);
                    const colId = task.columnId?.toLowerCase() || '';
                    const isTaskDone = task.completedAt || colId.includes('done') || colId.includes('completed');
                    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !isTaskDone;
                    const progress = getTaskProgress(task.id);

                    return (
                      <tr 
                        key={task.id} 
                        className={`border-b border-dark-600 hover:bg-dark-700/50 transition-colors cursor-pointer ${task.level > 0 ? 'bg-dark-750' : ''}`}
                        onClick={() => setEditingTask(task)}
                      >
                        <td className="px-4 py-3">
                          <div 
                            className="flex items-center gap-2"
                            style={{ marginLeft: task.level * 24 }}
                          >
                            {/* Expand/Collapse button */}
                            {task.hasChildren ? (
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleExpand(task.id); }}
                                className="w-6 h-6 flex items-center justify-center rounded hover:bg-dark-500 transition-colors"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4 text-gray-400" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 text-gray-400" />
                                )}
                              </button>
                            ) : (
                              <span className="w-6" />
                            )}

                            {/* Task level indicator */}
                            {task.level > 0 && (
                              <GitBranch className="w-3.5 h-3.5 text-amber-400" />
                            )}

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className={`font-medium truncate ${task.columnId === 'done' ? 'text-gray-400 line-through' : 'text-white'}`}>
                                  {task.title}
                                </p>
                                {task.hasChildren && (
                                  <span className="text-xs text-gray-500">({task.childCount})</span>
                                )}
                              </div>
                              {task.tags && task.tags.length > 0 && (
                                <div className="flex gap-1 mt-1 flex-wrap">
                                  {task.tags.slice(0, 3).map((tag: any) => (
                                    <span
                                      key={tag.id}
                                      className="px-1.5 py-0.5 text-[10px] font-medium rounded"
                                      style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
                                    >
                                      {tag.name}
                                    </span>
                                  ))}
                                  {task.tags.length > 3 && (
                                    <span className="px-1.5 py-0.5 text-[10px] text-gray-500">
                                      +{task.tags.length - 3}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 min-w-[100px]">
                            <div className="flex-1 h-2 bg-dark-600 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all ${getProgressColor(progress.percentage)}`}
                                style={{ width: `${progress.percentage}%` }}
                              />
                            </div>
                            <span className={`text-xs font-medium min-w-[36px] text-right ${
                              progress.percentage === 100 ? 'text-green-400' : 
                              progress.percentage >= 70 ? 'text-cyan-400' : 
                              progress.percentage >= 40 ? 'text-amber-400' : 'text-gray-400'
                            }`}>
                              {progress.percentage}%
                            </span>
                          </div>
                          {task.hasChildren && (
                            <p className="text-[10px] text-gray-500 mt-0.5">
                              {progress.completed}/{progress.total} hoàn thành
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {project && (
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-2 h-2 rounded-full" 
                                style={{ backgroundColor: project.color || '#6366f1' }}
                              />
                              <span className="text-sm text-gray-400 truncate max-w-[120px]">{project.name}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={statusBadge.variant} size="sm">{statusBadge.label}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={priorityBadge.variant} size="sm">{priorityBadge.label}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          {assignee && (
                            <div className="flex items-center gap-2">
                              <Avatar src={assignee.avatar} name={`${assignee.firstName} ${assignee.lastName}`} size="xs" />
                              <span className="text-sm text-gray-300 truncate max-w-[80px]">{assignee.firstName}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {task.dueDate && (
                            <div className={`flex items-center gap-1 text-sm ${isOverdue ? 'text-red-400' : 'text-gray-400'}`}>
                              <Calendar className="w-3.5 h-3.5" />
                              <span>{new Date(task.dueDate).toLocaleDateString('vi-VN')}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={(e) => { e.stopPropagation(); setEditingTask(task); }}
                              className="p-1.5 hover:bg-primary-600/20 rounded text-gray-400 hover:text-primary-400 transition-colors"
                              title="Sửa"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDeleteTask(task); }}
                              className="p-1.5 hover:bg-red-600/20 rounded text-gray-400 hover:text-red-400 transition-colors"
                              title="Xóa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        /* Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {taskTree.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-400">
              {hasActiveFilters || searchQuery ? 'Không tìm thấy công việc phù hợp' : 'Chưa có công việc nào'}
            </div>
          ) : (
            taskTree.map((task) => {
              const project = projects.find(p => p.id === task.projectId);
              const assignee = members.find(m => m.id === task.assigneeId);
              const priorityBadge = getPriorityBadge(task.priority);
              const statusBadge = getStatusBadge(task.columnId);
              const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.columnId !== 'done';
              const progress = getTaskProgress(task.id);

              return (
                <Card 
                  key={task.id} 
                  hover 
                  className="cursor-pointer relative group"
                  onClick={() => setEditingTask(task)}
                >
                  {/* Level indicator */}
                  {task.level > 0 && (
                    <div className="absolute top-2 left-2 flex items-center gap-1 text-xs text-amber-400">
                      <GitBranch className="w-3 h-3" />
                      <span>Cấp {task.level + 1}</span>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditingTask(task); }}
                      className="p-1.5 rounded bg-dark-600 hover:bg-primary-600 text-gray-400 hover:text-white transition-colors"
                      title="Sửa"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteTask(task); }}
                      className="p-1.5 rounded bg-dark-600 hover:bg-red-600 text-gray-400 hover:text-white transition-colors"
                      title="Xóa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Tags */}
                  {task.tags && task.tags.length > 0 && (
                    <div className={`flex flex-wrap gap-1 mb-2 ${task.level > 0 ? 'mt-4' : ''}`}>
                      {task.tags.slice(0, 2).map((tag: any) => (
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

                  {/* Status & Priority badges */}
                  <div className={`flex items-center gap-2 mb-2 ${task.level > 0 && (!task.tags || task.tags.length === 0) ? 'mt-4' : ''}`}>
                    <Badge variant={statusBadge.variant} size="sm">{statusBadge.label}</Badge>
                    <Badge variant={priorityBadge.variant} size="sm">{priorityBadge.label}</Badge>
                  </div>

                  {/* Title */}
                  <h4 className={`font-medium text-sm mb-2 pr-12 ${task.columnId === 'done' ? 'text-gray-400 line-through' : 'text-white'}`}>
                    {task.title}
                  </h4>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500">Tiến độ</span>
                      <span className={`text-xs font-semibold ${
                        progress.percentage === 100 ? 'text-green-400' : 
                        progress.percentage >= 70 ? 'text-cyan-400' : 
                        progress.percentage >= 40 ? 'text-amber-400' : 'text-gray-400'
                      }`}>
                        {progress.percentage}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${getProgressColor(progress.percentage)}`}
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                    {task.hasChildren && (
                      <p className="text-[10px] text-gray-500 mt-1">
                        {progress.completed}/{progress.total} công việc con hoàn thành
                      </p>
                    )}
                  </div>

                  {/* Project */}
                  {project && (
                    <div className="flex items-center gap-2 mb-2">
                      <div 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: project.color || '#6366f1' }}
                      />
                      <span className="text-xs text-gray-500">{project.name}</span>
                    </div>
                  )}

                  {/* Children count */}
                  {task.hasChildren && (
                    <div className="flex items-center gap-1.5 text-xs text-amber-400 mb-2">
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>{task.childCount} công việc con</span>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-dark-600">
                    {task.dueDate && (
                      <div className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-red-400' : 'text-gray-400'}`}>
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(task.dueDate).toLocaleDateString('vi-VN')}</span>
                      </div>
                    )}
                    {assignee && (
                      <Avatar src={assignee.avatar} name={`${assignee.firstName} ${assignee.lastName}`} size="xs" />
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Task Form Modal */}
      <TaskFormModal
        isOpen={showNewTaskModal || !!editingTask}
        onClose={() => { setShowNewTaskModal(false); setEditingTask(null); }}
        onSave={handleSaveTask}
        editTask={editingTask}
      />
    </div>
  );
}




