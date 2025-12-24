import React, { useState, useMemo } from 'react';
import {
  Share2,
  Download,
  Filter,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Star,
  MoreHorizontal,
  X,
  Calendar,
  FolderOpen,
  Users,
  Building2,
} from 'lucide-react';
import { Card, Button, Badge } from '../components/ui';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useApp } from '../context/AppContext';

export function Reports() {
  const { tasks, projects, members, departments } = useApp();
  const [timeRange, setTimeRange] = useState('30days');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedMember, setSelectedMember] = useState('all');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Check if has active filters
  const hasActiveFilters = selectedProject !== 'all' || selectedMember !== 'all' || selectedDepartment !== 'all' || timeRange !== '30days';

  const clearFilters = () => {
    setTimeRange('30days');
    setSelectedProject('all');
    setSelectedMember('all');
    setSelectedDepartment('all');
  };

  // Filter tasks based on selections
  const filteredTasks = useMemo(() => {
    let result = [...tasks];
    
    if (selectedProject !== 'all') {
      result = result.filter(t => t.projectId === selectedProject);
    }
    
    if (selectedMember !== 'all') {
      result = result.filter(t => t.assigneeId === selectedMember);
    }

    // Filter by department (thông qua assigneeId -> member.department)
    if (selectedDepartment !== 'all') {
      const membersInDept = members.filter(m => m.department === selectedDepartment).map(m => m.id);
      result = result.filter(t => t.assigneeId && membersInDept.includes(t.assigneeId));
    }

    // Filter by time range
    const now = new Date();
    let startDate: Date;
    
    switch (timeRange) {
      case '7days':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '90days':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default: // 30days
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    result = result.filter(t => {
      const createdAt = new Date(t.createdAt);
      return createdAt >= startDate;
    });

    return result;
  }, [tasks, selectedProject, selectedMember, selectedDepartment, members, timeRange]);

  // Calculate real stats
  const stats = useMemo(() => {
    const now = new Date();
    const totalTasks = filteredTasks.length;
    
    // Completed tasks
    const completedTasks = filteredTasks.filter(t => 
      t.columnId === 'done' || t.columnId === 'completed' || t.completedAt
    ).length;
    
    // Completion rate
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    // Overdue tasks
    const overdueCount = filteredTasks.filter(t => 
      t.dueDate && 
      new Date(t.dueDate) < now && 
      t.columnId !== 'done' && 
      t.columnId !== 'completed' &&
      !t.completedAt
    ).length;

    // Calculate average performance (based on on-time completion)
    const tasksWithDueDate = filteredTasks.filter(t => t.dueDate && t.completedAt);
    let performanceScore = 0;
    if (tasksWithDueDate.length > 0) {
      const onTimeCount = tasksWithDueDate.filter(t => 
        new Date(t.completedAt!) <= new Date(t.dueDate!)
      ).length;
      performanceScore = (onTimeCount / tasksWithDueDate.length) * 10;
    }

    return {
      completionRate,
      overdueCount,
      totalTasks,
      completedTasks,
      performanceScore: performanceScore.toFixed(1),
    };
  }, [filteredTasks]);

  // Generate chart data from real tasks only - no fake data
  const chartData = useMemo(() => {
    const now = new Date();
    const data = [];
    
    // Data points based on time range
    const dataPoints = timeRange === '7days' ? 7 : timeRange === '90days' ? 15 : 10;
    const totalDays = timeRange === '7days' ? 7 : timeRange === '90days' ? 90 : 30;
    const interval = totalDays / dataPoints;
    
    for (let i = dataPoints - 1; i >= 0; i--) {
      const targetDate = new Date(now.getTime() - i * interval * 24 * 60 * 60 * 1000);
      const dateStr = targetDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
      
      // Count completed tasks up to this date (cumulative)
      const completed = filteredTasks.filter(t => {
        if (!t.completedAt) {
          // Check by columnId if completedAt is not set
          const colId = t.columnId?.toLowerCase() || '';
          if (colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành')) {
            // Use createdAt as fallback for completion date
            const createdDate = new Date(t.createdAt);
            return createdDate <= targetDate;
          }
          return false;
        }
        const completedDate = new Date(t.completedAt);
        return completedDate <= targetDate;
      }).length;

      // Count created tasks up to this date (cumulative)
      const created = filteredTasks.filter(t => {
        if (!t.createdAt) return false;
        const createdDate = new Date(t.createdAt);
        return createdDate <= targetDate;
      }).length;

      data.push({
        name: dateStr,
        completed,
        created,
      });
    }

    return data;
  }, [filteredTasks, timeRange]);

  // Project distribution based on real data
  const projectDistribution = useMemo(() => {
    const colors = ['#8b5cf6', '#22c55e', '#f59e0b', '#3b82f6', '#ec4899', '#6b7280'];
    const projectTaskCounts: Record<string, number> = {};
    
    filteredTasks.forEach(task => {
      if (task.projectId) {
        projectTaskCounts[task.projectId] = (projectTaskCounts[task.projectId] || 0) + 1;
      }
    });

    const total = filteredTasks.length || 1;
    
    return projects
      .filter(p => projectTaskCounts[p.id])
      .map((project, index) => ({
        name: project.name.length > 20 ? project.name.substring(0, 20) + '...' : project.name,
        value: Math.round((projectTaskCounts[project.id] / total) * 100),
        color: colors[index % colors.length],
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 4);
  }, [projects, filteredTasks]);

  // Task status distribution based on real data
  const taskStatusDistribution = useMemo(() => {
    const completed = filteredTasks.filter(t => t.columnId === 'done' || t.columnId === 'completed' || t.completedAt).length;
    const inProgress = filteredTasks.filter(t => t.columnId === 'in_progress').length;
    const review = filteredTasks.filter(t => t.columnId === 'review').length;
    const backlog = filteredTasks.filter(t => t.columnId === 'backlog').length;
    
    return [
      { name: 'Hoàn thành', value: completed, color: '#22c55e' },
      { name: 'Đang làm', value: inProgress, color: '#f59e0b' },
      { name: 'Chờ duyệt', value: review, color: '#8b5cf6' },
      { name: 'Chưa bắt đầu', value: backlog, color: '#6b7280' },
    ].filter(item => item.value > 0);
  }, [filteredTasks]);

  // Stats cards with real data
  const statsCards = [
    {
      label: 'Tỷ lệ hoàn thành',
      value: `${stats.completionRate}%`,
      change: stats.completionRate >= 80 ? '+Tốt' : stats.completionRate >= 50 ? 'Trung bình' : 'Cần cải thiện',
      trend: stats.completionRate >= 50 ? 'up' : 'down',
      icon: CheckCircle2,
      color: 'text-green-400',
      bgColor: 'bg-green-400/10',
      barColor: 'bg-green-500',
      progress: stats.completionRate,
    },
    {
      label: 'Công việc quá hạn',
      value: stats.overdueCount.toString(),
      change: stats.overdueCount === 0 ? 'Tuyệt vời!' : stats.overdueCount <= 3 ? 'Chấp nhận' : 'Cần chú ý',
      trend: stats.overdueCount === 0 ? 'up' : 'down',
      icon: AlertTriangle,
      color: 'text-red-400',
      bgColor: 'bg-red-400/10',
      barColor: 'bg-red-500',
      progress: stats.totalTasks > 0 ? Math.round((stats.overdueCount / stats.totalTasks) * 100) : 0,
    },
    {
      label: 'Tổng công việc',
      value: stats.totalTasks.toString(),
      change: `${stats.completedTasks} hoàn thành`,
      trend: 'up',
      icon: Clock,
      color: 'text-orange-400',
      bgColor: 'bg-orange-400/10',
      barColor: 'bg-orange-500',
      progress: 100,
    },
    {
      label: 'Điểm hiệu suất',
      value: stats.performanceScore,
      change: Number(stats.performanceScore) >= 8 ? 'Xuất sắc' : Number(stats.performanceScore) >= 5 ? 'Khá' : 'Cần cải thiện',
      trend: Number(stats.performanceScore) >= 5 ? 'up' : 'down',
      icon: Star,
      color: 'text-purple-400',
      bgColor: 'bg-purple-400/10',
      barColor: 'bg-purple-500',
      progress: Number(stats.performanceScore) * 10,
    },
  ];

  // Get filter labels
  const getTimeRangeLabel = () => {
    switch (timeRange) {
      case '7days': return '7 ngày qua';
      case '90days': return '90 ngày qua';
      default: return '30 ngày qua';
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard Phân tích</h1>
          <p className="text-gray-400 mt-1">Theo dõi hiệu suất dự án và năng suất cá nhân trong thời gian thực.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" icon={<Share2 className="w-4 h-4" />}>Chia sẻ</Button>
          <Button variant="primary" icon={<Download className="w-4 h-4" />}>Xuất báo cáo PDF</Button>
        </div>
      </div>

      {/* Single Filter Button with Dropdown */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative">
          <Button 
            variant={hasActiveFilters ? 'primary' : 'outline'} 
            icon={<Filter className="w-4 h-4" />}
            onClick={() => setShowFilterMenu(!showFilterMenu)}
          >
            Bộ lọc {hasActiveFilters && '(Đang lọc)'}
          </Button>

          {showFilterMenu && (
            <div className="absolute left-0 top-full mt-2 w-80 bg-dark-800 border border-dark-600 rounded-xl shadow-xl z-50 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-white">Bộ lọc báo cáo</h3>
                <button onClick={() => setShowFilterMenu(false)} className="p-1 hover:bg-dark-600 rounded">
                  <X className="w-4 h-4 text-gray-400" />
                </button>
              </div>

              {/* Time range filter */}
              <div>
                <label className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                  <Calendar className="w-4 h-4" />
                  Khoảng thời gian
                </label>
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="w-full px-3 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="7days">7 ngày qua</option>
                  <option value="30days">30 ngày qua</option>
                  <option value="90days">90 ngày qua</option>
                </select>
              </div>

              {/* Project filter */}
              <div>
                <label className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                  <FolderOpen className="w-4 h-4" />
                  Dự án
                </label>
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="w-full px-3 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">Tất cả dự án</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Member filter */}
              <div>
                <label className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                  <Users className="w-4 h-4" />
                  Thành viên
                </label>
                <select
                  value={selectedMember}
                  onChange={(e) => setSelectedMember(e.target.value)}
                  className="w-full px-3 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">Tất cả thành viên</option>
                  {members.map(m => (
                    <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
                  ))}
                </select>
              </div>

              {/* Department filter */}
              <div>
                <label className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                  <Building2 className="w-4 h-4" />
                  Bộ phận
                </label>
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full px-3 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">Tất cả bộ phận</option>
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

        {/* Active filters display */}
        {hasActiveFilters && (
          <div className="flex items-center gap-2 flex-wrap">
            {timeRange !== '30days' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary-600/20 text-primary-400 text-xs rounded-full">
                <Calendar className="w-3 h-3" />
                {getTimeRangeLabel()}
                <button onClick={() => setTimeRange('30days')} className="hover:text-white ml-1">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedProject !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-cyan-600/20 text-cyan-400 text-xs rounded-full">
                <FolderOpen className="w-3 h-3" />
                {projects.find(p => p.id === selectedProject)?.name}
                <button onClick={() => setSelectedProject('all')} className="hover:text-white ml-1">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedMember !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-600/20 text-amber-400 text-xs rounded-full">
                <Users className="w-3 h-3" />
                {members.find(m => m.id === selectedMember)?.firstName}
                <button onClick={() => setSelectedMember('all')} className="hover:text-white ml-1">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedDepartment !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-600/20 text-emerald-400 text-xs rounded-full">
                <Building2 className="w-3 h-3" />
                {departments.find(d => d.code === selectedDepartment)?.name}
                <button onClick={() => setSelectedDepartment('all')} className="hover:text-white ml-1">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button onClick={clearFilters} className="text-xs text-gray-500 hover:text-white underline">
              Xóa tất cả
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat, index) => (
          <Card key={index}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-400">{stat.label}</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-white">{stat.value}</span>
                  <span className={`text-sm flex items-center gap-0.5 ${stat.trend === 'up' ? 'text-green-400' : 'text-red-400'}`}>
                    {stat.trend === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {stat.change}
                  </span>
                </div>
              </div>
              <div className={`p-2 rounded-xl ${stat.bgColor}`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
            </div>
            <div className="mt-4 h-1 bg-dark-600 rounded-full overflow-hidden">
              <div className={`h-full ${stat.barColor} rounded-full`} style={{ width: `${Math.min(100, stat.progress)}%` }} />
            </div>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-white">Xu hướng hoàn thành công việc</h3>
              <p className="text-sm text-gray-400">Số lượng task hoàn thành theo thời gian</p>
            </div>
            <button className="p-1 hover:bg-dark-600 rounded-lg">
              <MoreHorizontal className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#32323f" />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1a25',
                    border: '1px solid #32323f',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  stroke="#22c55e"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorCreated)"
                  name="Tạo mới"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorCompleted)"
                  name="Hoàn thành"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Chart Legend */}
          <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-dark-600">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-purple-500" />
              <span className="text-sm text-gray-400">Hoàn thành</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-sm text-gray-400">Tạo mới</span>
            </div>
          </div>
        </Card>

        {/* Side Stats */}
        <div className="space-y-6">
          {/* Project Distribution */}
          <Card>
            <h3 className="font-semibold text-white mb-4">Phân bổ theo dự án</h3>
            {projectDistribution.length > 0 ? (
              <div className="space-y-3">
                {projectDistribution.map((item, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-gray-300 truncate" title={item.name}>{item.name}</span>
                        <span className="text-sm text-gray-400">{item.value}%</span>
                      </div>
                      <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${item.value}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-gray-500 text-sm">
                Không có dữ liệu
              </div>
            )}
          </Card>

          {/* Task Status Distribution */}
          <Card>
            <h3 className="font-semibold text-white mb-4">Trạng thái công việc</h3>
            {taskStatusDistribution.length > 0 ? (
              <>
                <div className="flex items-center justify-center">
                  <div className="relative w-32 h-32">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={taskStatusDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={35}
                          outerRadius={55}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {taskStatusDistribution.map((entry, index) => (
                            <Cell key={index} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xs text-gray-400">Tổng</span>
                      <span className="text-xl font-bold text-white">{filteredTasks.length}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {taskStatusDistribution.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-gray-400">{item.name}</span>
                      </div>
                      <span className="text-white">{item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-gray-500 text-sm">
                Không có dữ liệu
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}




