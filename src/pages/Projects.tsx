import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  LayoutGrid,
  List,
  Calendar,
  BarChart3,
  MoreVertical,
  Clock,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { Card, Button, Badge, Avatar, AvatarGroup, Input, Modal, Tabs } from '../components/ui';
import { useApp } from '../context/AppContext';
import { defaultColumns } from '../constants/columns';
import { Project } from '../types';

export function Projects() {
  const { projects, addProject, currentProject, setCurrentProject, members: allMembers, tasks } = useApp();

  // Tính tiến độ dự án từ tasks
  const getProjectProgress = (projectId: string) => {
    const projectTasks = tasks.filter(t => t.projectId === projectId);
    console.log(`📊 Project ${projectId}: ${projectTasks.length} tasks`, projectTasks.map(t => ({ title: t.title, columnId: t.columnId })));
    
    if (projectTasks.length === 0) return 0;
    
    const completedTasks = projectTasks.filter(t => {
      // Kiểm tra nhiều điều kiện
      if (t.completedAt) return true;
      
      // Kiểm tra columnId (hỗ trợ cả format ngắn và có prefix)
      const colId = t.columnId?.toLowerCase() || '';
      const isCompleted = colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
      console.log(`  Task "${t.title}": columnId="${t.columnId}", isCompleted=${isCompleted}`);
      return isCompleted;
    }).length;
    
    console.log(`✅ Completed: ${completedTasks}/${projectTasks.length} = ${Math.round((completedTasks / projectTasks.length) * 100)}%`);
    
    return Math.round((completedTasks / projectTasks.length) * 100);
  };

  // Đếm số task theo trạng thái
  const getTaskStats = (projectId: string) => {
    const projectTasks = tasks.filter(t => t.projectId === projectId);
    const completed = projectTasks.filter(t => {
      if (t.completedAt) return true;
      const colId = t.columnId?.toLowerCase() || '';
      return colId.includes('done') || colId.includes('completed') || colId.includes('hoàn thành');
    }).length;
    return { total: projectTasks.length, completed };
  };
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);

  const filteredProjects = projects.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: Project['status']) => {
    const statusConfig = {
      active: { variant: 'success' as const, label: 'Đang thực hiện' },
      completed: { variant: 'primary' as const, label: 'Hoàn thành' },
      on_hold: { variant: 'warning' as const, label: 'Tạm dừng' },
      cancelled: { variant: 'danger' as const, label: 'Đã hủy' },
    };
    return statusConfig[status];
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Quản lý dự án</h1>
          <p className="text-gray-400 mt-1">Theo dõi và quản lý tất cả dự án của bạn</p>
        </div>
        <Button
          variant="primary"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setShowNewProjectModal(true)}
        >
          Thêm dự án
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="Tìm kiếm dự án..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-5 h-5" />}
          />
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" icon={<Filter className="w-4 h-4" />}>
            Lọc
          </Button>

          <div className="flex items-center bg-dark-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => {
            const status = getStatusBadge(project.status);
            const manager = allMembers.find(m => m.id === project.managerId);
            const members = project.members.map(id => allMembers.find(m => m.id === id)).filter(Boolean);
            const progress = getProjectProgress(project.id);
            const taskStats = getTaskStats(project.id);

            return (
              <Card
                key={project.id}
                hover
                className="cursor-pointer"
                onClick={() => {
                  setCurrentProject(project);
                  navigate(`/projects/${project.id}`);
                }}
              >
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <Badge variant={status.variant}>{status.label}</Badge>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentProject(project);
                        setShowProjectModal(true);
                      }}
                      className="p-1 hover:bg-dark-600 rounded-lg transition-colors"
                    >
                      <MoreVertical className="w-5 h-5 text-gray-400" />
                    </button>
                  </div>

                  {/* Title */}
                  <div>
                    <h3 className="text-lg font-semibold text-white">{project.name}</h3>
                    <p className="text-sm text-gray-400 mt-1 line-clamp-2">{project.description}</p>
                  </div>

                  {/* Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">Tiến độ ({taskStats.completed}/{taskStats.total} task)</span>
                      <span className={`font-medium ${progress === 100 ? 'text-green-400' : progress >= 50 ? 'text-primary-400' : 'text-yellow-400'}`}>
                        {progress}%
                      </span>
                    </div>
                    <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all ${progress === 100 ? 'bg-green-500' : progress >= 50 ? 'bg-primary-500' : 'bg-yellow-500'}`} 
                        style={{ width: `${progress}%` }} 
                      />
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-2 border-t border-dark-600">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Clock className="w-4 h-4" />
                      <span>{new Date(project.endDate).toLocaleDateString('vi-VN')}</span>
                    </div>
                    <AvatarGroup
                      users={members.map(m => ({
                        id: m!.id,
                        name: `${m!.firstName} ${m!.lastName}`,
                        avatar: m!.avatar,
                      }))}
                      max={3}
                      size="sm"
                    />
                  </div>
                </div>
              </Card>
            );
          })}

          {/* Add New Project Card */}
          <Card
            hover
            className="cursor-pointer border-dashed flex items-center justify-center min-h-[240px]"
            onClick={() => setShowNewProjectModal(true)}
          >
            <div className="text-center">
              <div className="w-12 h-12 rounded-xl bg-dark-600 flex items-center justify-center mx-auto mb-3">
                <Plus className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-gray-400 font-medium">Tạo dự án mới</p>
            </div>
          </Card>
        </div>
      ) : (
        /* List View */
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-600">
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Tên dự án</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Trạng thái</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Tiến độ</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Hạn chót</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-400">Thành viên</th>
                  <th className="px-6 py-4 text-right text-sm font-medium text-gray-400"></th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.map((project) => {
                  const status = getStatusBadge(project.status);
                  const members = project.members.map(id => allMembers.find(m => m.id === id)).filter(Boolean);
                  const progress = getProjectProgress(project.id);
                  const taskStats = getTaskStats(project.id);

                  return (
                    <tr
                      key={project.id}
                      className="border-b border-dark-600 hover:bg-dark-700 cursor-pointer transition-colors"
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <td className="px-6 py-4">
                        <p className="font-medium text-white">{project.name}</p>
                        <p className="text-sm text-gray-400">{project.description?.slice(0, 50) || ''}...</p>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-24 h-2 bg-dark-600 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${progress === 100 ? 'bg-green-500' : progress >= 50 ? 'bg-primary-500' : 'bg-yellow-500'}`} 
                              style={{ width: `${progress}%` }} 
                            />
                          </div>
                          <span className={`text-sm ${progress === 100 ? 'text-green-400' : progress >= 50 ? 'text-primary-400' : 'text-yellow-400'}`}>
                            {progress}% ({taskStats.completed}/{taskStats.total})
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-400">
                        {new Date(project.endDate).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-6 py-4">
                        <AvatarGroup
                          users={members.map(m => ({
                            id: m!.id,
                            name: `${m!.firstName} ${m!.lastName}`,
                            avatar: m!.avatar,
                          }))}
                          max={4}
                          size="sm"
                        />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-1 hover:bg-dark-600 rounded-lg transition-colors">
                          <MoreVertical className="w-5 h-5 text-gray-400" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* New Project Modal */}
      <NewProjectModal
        isOpen={showNewProjectModal}
        onClose={() => setShowNewProjectModal(false)}
        onSave={(project) => {
          addProject(project);
          setShowNewProjectModal(false);
        }}
      />

      {/* Project Detail Modal */}
      {currentProject && (
        <ProjectDetailModal
          isOpen={showProjectModal}
          onClose={() => setShowProjectModal(false)}
          project={currentProject}
        />
      )}
    </div>
  );
}

// New Project Modal
function NewProjectModal({
  isOpen,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (project: Project) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSave = () => {
    const newProject: Project = {
      id: Date.now().toString(),
      name,
      description,
      status: 'active',
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      managerId: '1',
      members: ['1'],
      columns: defaultColumns,
      attachments: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSave(newProject);
    setName('');
    setDescription('');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Tạo dự án mới" size="md">
      <div className="space-y-4">
        <Input
          label="Tên dự án"
          placeholder="Nhập tên dự án..."
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Mô tả</label>
          <textarea
            className="w-full bg-dark-700 border border-dark-500 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
            rows={4}
            placeholder="Mô tả chi tiết dự án..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={onClose}>Hủy bỏ</Button>
          <Button variant="primary" onClick={handleSave}>Tạo dự án</Button>
        </div>
      </div>
    </Modal>
  );
}

// Project Detail Modal
function ProjectDetailModal({
  isOpen,
  onClose,
  project,
}: {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
}) {
  const { members: allMembers, tasks, updateProject, refreshProjects } = useApp();
  const [activeTab, setActiveTab] = useState('details');
  const [isSaving, setIsSaving] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    name: project.name,
    description: project.description || '',
    startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : '',
    endDate: project.endDate ? new Date(project.endDate).toISOString().split('T')[0] : '',
    managerId: project.managerId || '',
  });

  const tabs = [
    { id: 'details', label: 'Chi tiết', icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'columns', label: 'Cột', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'attachments', label: 'Tệp đính kèm', icon: <Calendar className="w-4 h-4" /> },
  ];

  const manager = allMembers.find(m => m.id === formData.managerId);
  
  // Tự động tổng hợp thành viên từ các task trong dự án
  const projectTasks = tasks.filter(t => t.projectId === project.id);
  const memberIdsFromTasks = [...new Set(projectTasks.map(t => t.assigneeId).filter(Boolean))];
  const membersFromTasks = memberIdsFromTasks.map(id => allMembers.find(m => m.id === id)).filter(Boolean);

  // Xử lý thay đổi form
  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Xử lý lưu thay đổi
  const handleSave = async () => {
    if (!formData.name.trim()) {
      alert('Vui lòng nhập tên dự án');
      return;
    }
    
    setIsSaving(true);
    try {
      await updateProject(project.id, {
        name: formData.name,
        description: formData.description,
        startDate: formData.startDate,
        endDate: formData.endDate,
        managerId: formData.managerId,
      });
      await refreshProjects();
      alert('✅ Lưu thành công!');
      onClose();
    } catch (error) {
      console.error('Error saving project:', error);
      alert('❌ Lỗi khi lưu. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Chi tiết dự án" size="lg">
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} variant="pills" />

      <div className="mt-6">
        {activeTab === 'details' && (
          <div className="space-y-4">
            <Input 
              label="Tên dự án" 
              value={formData.name} 
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Nhập tên dự án..."
            />
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Mô tả dự án</label>
              <textarea
                className="w-full bg-dark-700 border border-dark-500 rounded-lg px-4 py-2.5 text-white resize-none focus:outline-none focus:ring-2 focus:ring-primary-500"
                rows={3}
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Nhập mô tả dự án..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Ngày bắt đầu</label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => handleChange('startDate', e.target.value)}
                  className="w-full bg-dark-700 border border-dark-500 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Ngày kết thúc dự kiến</label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => handleChange('endDate', e.target.value)}
                  className="w-full bg-dark-700 border border-dark-500 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Người quản lý dự án</label>
                <div className="flex items-center gap-2">
                  {manager && (
                    <Avatar src={manager.avatar} name={`${manager.firstName} ${manager.lastName}`} size="sm" />
                  )}
                  <select
                    value={formData.managerId}
                    onChange={(e) => handleChange('managerId', e.target.value)}
                    className="flex-1 bg-dark-700 border border-dark-500 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Chọn người quản lý</option>
                    {allMembers.map(m => (
                      <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Thành viên tham gia 
                  <span className="text-xs text-gray-500 ml-1">({membersFromTasks.length} người từ {projectTasks.length} công việc)</span>
                </label>
                <div className="flex items-center gap-3 bg-dark-700 border border-dark-500 rounded-lg px-4 py-2.5 min-h-[42px]">
                  {membersFromTasks.length > 0 ? (
                    <AvatarGroup
                      users={membersFromTasks.map(m => ({
                        id: m!.id,
                        name: `${m!.firstName} ${m!.lastName}`,
                        avatar: m!.avatar,
                      }))}
                      max={5}
                      size="sm"
                    />
                  ) : (
                    <span className="text-sm text-gray-500">Chưa có thành viên (thêm công việc để tự động cập nhật)</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'columns' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-400 mb-4">
              Quản lý các trạng thái công việc (cột) trong bảng Kanban.
            </p>
            {project.columns.map((column, index) => (
              <div
                key={column.id}
                className="flex items-center gap-3 bg-dark-700 border border-dark-600 rounded-lg p-3"
              >
                <div className="cursor-grab text-gray-500">⋮⋮</div>
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: column.color }}
                />
                <input
                  className="flex-1 bg-transparent border-none text-white focus:outline-none"
                  value={column.name}
                  readOnly
                />
              </div>
            ))}
            <button className="w-full py-3 border border-dashed border-dark-500 rounded-lg text-gray-400 hover:text-white hover:border-primary-500 transition-colors flex items-center justify-center gap-2">
              <Plus className="w-4 h-4" />
              Thêm cột mới
            </button>
          </div>
        )}

        {activeTab === 'attachments' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-400">Quản lý các tài liệu và tệp đính kèm của dự án.</p>
            {project.attachments.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-3 bg-dark-700 border border-dark-600 rounded-lg p-4"
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  file.type === 'pdf' ? 'bg-red-500/20' :
                  file.type === 'image' ? 'bg-blue-500/20' : 'bg-green-500/20'
                }`}>
                  {file.type === 'pdf' ? '📄' : file.type === 'image' ? '🖼️' : '📝'}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">{file.name}</p>
                  <p className="text-xs text-gray-400">{file.uploadedAt} • {file.size}</p>
                </div>
              </div>
            ))}

            <div className="border border-dashed border-dark-500 rounded-lg p-4">
              <h4 className="text-sm font-medium text-white mb-3">🏠 Thêm tệp mới</h4>
              <div className="space-y-3">
                <Input placeholder="Nhập tên tệp..." label="Tên hiển thị" />
                <Input placeholder="https://..." label="Đường dẫn tệp (URL)" />
                <Button variant="primary" size="sm" icon={<Plus className="w-4 h-4" />}>
                  Thêm
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-dark-600">
        <Button variant="outline" onClick={onClose}>Hủy bỏ</Button>
        <Button variant="primary" onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
        </Button>
      </div>
    </Modal>
  );
}





