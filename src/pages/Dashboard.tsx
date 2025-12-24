import React, { useMemo } from 'react';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Plus,
  MoreHorizontal,
  Filter,
  ArrowUpDown,
  LayoutGrid,
  List,
  Calendar,
} from 'lucide-react';
import { Card, Button, Badge, Avatar, AvatarGroup } from '../components/ui';
import { useApp } from '../context/AppContext';

export function Dashboard() {
  const { tasks, projects, members } = useApp();
  const [viewMode, setViewMode] = React.useState<'board' | 'list' | 'calendar'>('board');

  // Calculate real stats from database
  const stats = useMemo(() => {
    const totalTasks = tasks.length;
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    // New tasks (created in last 7 days)
    const newTasks = tasks.filter(t => {
      const createdAt = new Date(t.createdAt);
      return createdAt >= sevenDaysAgo;
    }).length;

    // In progress tasks
    const inProgress = tasks.filter(t => {
      const colId = t.columnId?.toLowerCase() || '';
      return colId.includes('progress') || colId.includes('đang');
    }).length;

    // Needs action (backlog tasks)
    const needsAction = tasks.filter(t => {
      const colId = t.columnId?.toLowerCase() || '';
      return colId.includes('backlog') || colId.includes('cần làm');
    }).length;

    // Completed tasks
    const completedTasks = tasks.filter(t => {
      if (t.completedAt) return true;
      const colId = t.columnId?.toLowerCase() || '';
      return colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
    }).length;

    // Completion rate
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Overdue tasks
    const overdueCount = tasks.filter(t => {
      if (!t.dueDate) return false;
      if (t.completedAt) return false;
      const colId = t.columnId?.toLowerCase() || '';
      const isCompleted = colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
      return new Date(t.dueDate) < now && !isCompleted;
    }).length;

    return {
      totalTasks,
      newTasks,
      inProgress,
      needsAction,
      completedTasks,
      completionRate,
      overdueCount,
    };
  }, [tasks]);

  // Calculate KPI data based on projects
  const kpiData = useMemo(() => {
    return projects.slice(0, 2).map(project => {
      const projectTasks = tasks.filter(t => t.projectId === project.id);
      const completedTasks = projectTasks.filter(t => {
        if (t.completedAt) return true;
        const colId = t.columnId?.toLowerCase() || '';
        return colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
      }).length;
      const progress = projectTasks.length > 0 
        ? Math.round((completedTasks / projectTasks.length) * 100) 
        : 0;
      
      return {
        name: project.name.length > 25 ? project.name.substring(0, 25) + '...' : project.name,
        progress,
      };
    });
  }, [projects, tasks]);

  // Calculate difficulty distribution
  const difficultyData = useMemo(() => {
    const high = tasks.filter(t => t.difficulty === 'hard').length;
    const medium = tasks.filter(t => t.difficulty === 'medium').length;
    const low = tasks.filter(t => t.difficulty === 'easy').length;
    const total = tasks.length || 1;

    return [
      { label: 'Cao', percentage: Math.round((high / total) * 100), color: 'bg-red-500' },
      { label: 'Trung bình', percentage: Math.round((medium / total) * 100), color: 'bg-orange-500' },
      { label: 'Thấp', percentage: Math.round((low / total) * 100), color: 'bg-green-500' },
    ];
  }, [tasks]);

  // Stat cards with real data
  const statCards = [
    {
      label: 'Tổng số công việc',
      value: stats.totalTasks,
      icon: ClipboardList,
      color: 'bg-primary-500',
      progress: Math.min(100, stats.totalTasks),
    },
    {
      label: 'Công việc mới',
      value: stats.newTasks,
      icon: Clock,
      color: 'bg-cyan-500',
      progress: stats.totalTasks > 0 ? Math.round((stats.newTasks / stats.totalTasks) * 100) : 0,
    },
    {
      label: 'Đang thực hiện',
      value: stats.inProgress,
      icon: TrendingUp,
      color: 'bg-yellow-500',
      progress: stats.totalTasks > 0 ? Math.round((stats.inProgress / stats.totalTasks) * 100) : 0,
    },
    {
      label: 'Cần làm',
      value: stats.needsAction,
      icon: AlertTriangle,
      color: 'bg-red-500',
      progress: stats.totalTasks > 0 ? Math.round((stats.needsAction / stats.totalTasks) * 100) : 0,
    },
  ];

  // Group tasks by column
  const backlogTasks = tasks.filter(t => t.columnId === 'backlog');
  const inProgressTasks = tasks.filter(t => t.columnId === 'in_progress');
  const reviewTasks = tasks.filter(t => t.columnId === 'review');

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Bảng điều khiển công việc</h1>
        <p className="text-gray-400 mt-1">Sprint phát triển sản phẩm</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Card key={index} className="relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-gray-400 text-sm">{stat.label}</p>
                <p className="text-3xl font-bold text-white mt-2">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${stat.color}/20`}>
                <stat.icon className={`w-6 h-6 ${stat.color.replace('bg-', 'text-')}`} />
              </div>
            </div>
            <div className="mt-4 h-1 bg-dark-600 rounded-full overflow-hidden">
              <div
                className={`h-full ${stat.color} rounded-full transition-all duration-500`}
                style={{ width: `${stat.progress}%` }}
              />
            </div>
          </Card>
        ))}
      </div>

      {/* KPI & OKR Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* KPI Progress */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">KPI & OKR</h2>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-400">Tiến độ trung bình:</span>
              <span className={`font-semibold ${
                stats.completionRate >= 80 ? 'text-green-400' : 
                stats.completionRate >= 50 ? 'text-primary-400' : 'text-amber-400'
              }`}>
                {stats.completionRate}%
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-400 mb-3">Tổng quan tiến độ</p>
              <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    stats.completionRate >= 80 ? 'bg-gradient-to-r from-green-500 to-green-400' :
                    stats.completionRate >= 50 ? 'bg-gradient-to-r from-primary-500 to-primary-400' :
                    'bg-gradient-to-r from-amber-500 to-amber-400'
                  }`}
                  style={{ width: `${stats.completionRate}%` }}
                />
              </div>
            </div>

            {kpiData.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                {kpiData.map((kpi, index) => (
                  <div
                    key={index}
                    className="bg-dark-700 rounded-xl p-4 border border-dark-600"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-white font-medium truncate" title={kpi.name}>{kpi.name}</span>
                      <span className={`font-semibold ${kpi.progress >= 80 ? 'text-green-400' : kpi.progress >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {kpi.progress}%
                      </span>
                    </div>
                    <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${kpi.progress >= 80 ? 'bg-green-500' : kpi.progress >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                        style={{ width: `${kpi.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                Chưa có dự án nào
              </div>
            )}
          </div>
        </Card>

        {/* Difficulty Distribution */}
        <Card>
          <h2 className="text-lg font-semibold text-white mb-6">Phân loại theo Độ khó</h2>
          <div className="space-y-4">
            {difficultyData.map((item, index) => (
              <div key={index} className="flex items-center gap-4">
                <span className="text-gray-400 text-sm w-20">{item.label}</span>
                <div className="flex-1 h-3 bg-dark-600 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${item.color} rounded-full`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
                <span className="text-white font-medium text-sm w-12 text-right">
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-6">
            Dựa trên {tasks.length} công việc trong hệ thống.
          </p>
        </Card>
      </div>

      {/* View Mode Toggle & Filters */}
      <div className="flex items-center justify-between">
        <div className="flex items-center bg-dark-700 rounded-xl p-1">
          <button
            onClick={() => setViewMode('board')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'board' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Board
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'list' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            <List className="w-4 h-4" />
            List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === 'calendar' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Calendar
          </button>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" icon={<Filter className="w-4 h-4" />}>
            Lọc
          </Button>
          <Button variant="outline" size="sm" icon={<ArrowUpDown className="w-4 h-4" />}>
            Sắp xếp
          </Button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Backlog Column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-gray-500 rounded-full" />
              <h3 className="font-semibold text-white">BACKLOG</h3>
              <span className="text-gray-500 text-sm">{backlogTasks.length}</span>
            </div>
            <button className="p-1 hover:bg-dark-600 rounded-lg transition-colors">
              <Plus className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="space-y-3">
            {backlogTasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        </div>

        {/* In Progress Column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-yellow-500 rounded-full" />
              <h3 className="font-semibold text-white">ĐANG LÀM</h3>
              <Badge variant="warning" size="sm">{inProgressTasks.length}</Badge>
            </div>
            <button className="p-1 hover:bg-dark-600 rounded-lg transition-colors">
              <Plus className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="space-y-3">
            {inProgressTasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        </div>

        {/* Review Column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              <h3 className="font-semibold text-white">REVIEW</h3>
              <Badge variant="success" size="sm">{reviewTasks.length}</Badge>
            </div>
          </div>

          <div className="space-y-3">
            {reviewTasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Task Card Component
function TaskCard({ task }: { task: any }) {
  const { members } = useApp();
  const assignee = members.find(m => m.id === task.assigneeId);
  const completedSubtasks = task.subtasks?.filter((s: any) => s.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  return (
    <Card hover className="space-y-3">
      {/* Tags */}
      {task.tags && task.tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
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

      {/* Priority Badge */}
      {task.priority === 'urgent' && (
        <Badge variant="danger" size="sm">ƯU TIÊN CAO</Badge>
      )}

      {/* Title */}
      <h4 className="font-medium text-white">{task.title}</h4>

      {/* Subtasks Progress */}
      {totalSubtasks > 0 && (
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <CheckCircle2 className="w-4 h-4" />
          <span>{completedSubtasks}/{totalSubtasks}</span>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2">
        {task.dueDate && (
          <div className="flex items-center gap-1 text-sm text-gray-400">
            <Clock className="w-4 h-4" />
            <span>
              {new Date(task.dueDate).toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        )}
        {task.comments && task.comments.length > 0 && (
          <div className="flex items-center gap-1 text-sm text-gray-400">
            <MoreHorizontal className="w-4 h-4" />
            <span>{task.comments.length}</span>
          </div>
        )}
        {assignee && (
          <Avatar src={assignee.avatar} name={`${assignee.firstName} ${assignee.lastName}`} size="sm" />
        )}
      </div>
    </Card>
  );
}




