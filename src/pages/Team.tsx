import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Mail,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  User as UserIcon,
  Phone,
  Building2,
  Shield,
  Ban,
  CheckCircle,
  Clock,
  Key,
  Eye,
  EyeOff,
  Briefcase,
  Filter,
  ChevronDown,
  GitBranch,
  Crown,
  Users,
  Star,
} from 'lucide-react';
import { Card, Button, Badge, Avatar, Input, Modal, Select, Loading } from '../components/ui';
import { useApp } from '../context/AppContext';
import { User } from '../types';

export function Team() {
  const { members, departments, categories, refreshMembers, isLoading, createMember, updateMember, deleteMember, updateMemberStatus } = useApp();
  
  // Lấy danh mục chức vụ từ categories
  const positions = useMemo(() => {
    return categories.filter(c => c.typeId === 'type-position' || c.typeCode === 'position');
  }, [categories]);

  // Tìm code của các chức vụ từ danh mục
  const managerPositionCode = useMemo(() => {
    const managerPos = positions.find(p => 
      p.name?.toLowerCase().includes('trưởng phòng') ||
      p.name?.toLowerCase().includes('truong phong')
    );
    return managerPos?.code || null;
  }, [positions]);

  // Code của Phó phòng / Team Lead
  const deputyPositionCodes = useMemo(() => {
    const deputies = positions.filter(p => 
      p.name?.toLowerCase().includes('phó phòng') ||
      p.name?.toLowerCase().includes('pho phong') ||
      p.name?.toLowerCase().includes('team lead') ||
      p.name?.toLowerCase().includes('trưởng nhóm') ||
      p.name?.toLowerCase().includes('truong nhom')
    );
    return deputies.map(d => d.code);
  }, [positions]);

  // Hàm xác định cấp bậc của thành viên dựa trên chức vụ
  const getMemberLevel = (positionCode: string): 'manager' | 'deputy' | 'staff' => {
    if (positionCode === managerPositionCode) return 'manager';
    if (deputyPositionCodes.includes(positionCode)) return 'deputy';
    return 'staff';
  };
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'org'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [editingMember, setEditingMember] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'account'>('info');
  const itemsPerPage = 8;

  // Đếm số filter đang active
  const activeFilterCount = [departmentFilter, roleFilter, statusFilter].filter(f => f !== 'all').length;

  // Form state
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'member',
    department: '',
    position: '',
    bio: '',
    password: '',
  });

  const resetForm = () => {
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      role: 'member',
      department: '',
      position: '',
      bio: '',
      password: '',
    });
    setShowPassword(false);
  };

  // Group members by department
  const departmentGroups = useMemo(() => {
    const groups: Record<string, any[]> = {};
    members.forEach(m => {
      const dept = m.department || 'other';
      if (!groups[dept]) groups[dept] = [];
      groups[dept].push(m);
    });
    return groups;
  }, [members]);

  const filteredMembers = useMemo(() => {
    return members.filter(member => {
      const matchesSearch = `${member.firstName} ${member.lastName} ${member.email}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'all' || member.role === roleFilter;
      const matchesStatus = statusFilter === 'all' || member.status === statusFilter;
      const matchesDepartment = departmentFilter === 'all' || member.department === departmentFilter;
      return matchesSearch && matchesRole && matchesStatus && matchesDepartment;
    });
  }, [members, searchQuery, roleFilter, statusFilter, departmentFilter]);

  const totalPages = Math.ceil(filteredMembers.length / itemsPerPage);
  const paginatedMembers = filteredMembers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getRoleBadge = (role: string) => {
    const config: Record<string, { variant: 'primary' | 'info' | 'warning' | 'danger'; label: string; icon: string }> = {
      admin: { variant: 'primary', label: 'Quản trị viên', icon: '👑' },
      member: { variant: 'info', label: 'Thành viên', icon: '👤' },
      viewer: { variant: 'warning', label: 'Người xem', icon: '👁️' },
    };
    return config[role] || config.member;
  };

  const getStatusConfig = (status: string) => {
    const config: Record<string, { color: string; label: string; bgColor: string }> = {
      online: { color: 'bg-green-500', label: 'Đang hoạt động', bgColor: 'bg-green-500/10' },
      offline: { color: 'bg-gray-500', label: 'Ngoại tuyến', bgColor: 'bg-gray-500/10' },
      away: { color: 'bg-yellow-500', label: 'Vắng mặt', bgColor: 'bg-yellow-500/10' },
      suspended: { color: 'bg-red-500', label: 'Đình chỉ', bgColor: 'bg-red-500/10' },
    };
    return config[status] || config.offline;
  };

  const getDepartmentLabel = (deptCode: string) => {
    const found = departments.find(d => d.code === deptCode);
    return found?.name || deptCode || 'Chưa phân bộ phận';
  };

  const getPositionLabel = (posCode: string) => {
    const found = positions.find(p => p.code === posCode);
    return found?.name || posCode || 'Chưa có chức vụ';
  };

  // Kiểm tra xem bộ phận đã có trưởng phòng chưa
  const hasManagerInDepartment = useMemo(() => {
    if (!formData.department || !managerPositionCode) return false;
    
    // Tìm tất cả trưởng phòng trong bộ phận đó
    const existingManagers = members.filter(m => 
      m.department === formData.department && 
      m.position === managerPositionCode
    );
    
    // Nếu đang chỉnh sửa, loại trừ chính thành viên đó
    const otherManagers = editingMember 
      ? existingManagers.filter(m => String(m.id) !== String(editingMember.id))
      : existingManagers;
    
    return otherManagers.length > 0;
  }, [formData.department, members, editingMember?.id, managerPositionCode]);

  // Tự động reset position nếu đang chọn chức vụ trưởng phòng nhưng bộ phận đã có trưởng phòng
  useEffect(() => {
    if (managerPositionCode && formData.position === managerPositionCode && formData.department && hasManagerInDepartment) {
      // Chỉ reset nếu không phải đang chỉnh sửa chính trưởng phòng đó
      const isCurrentManager = editingMember && 
        editingMember.department === formData.department && 
        editingMember.position === managerPositionCode;
      
      if (!isCurrentManager) {
        setFormData(prev => ({ ...prev, position: '' }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.department, hasManagerInDepartment, editingMember?.id, managerPositionCode]);

  const handleOpenAddModal = () => {
    resetForm();
    setEditingMember(null);
    setShowAddModal(true);
  };

  const handleOpenEditModal = (member: any) => {
    setFormData({
      firstName: member.firstName || '',
      lastName: member.lastName || '',
      email: member.email || '',
      phone: member.phone || '',
      role: member.role || 'member',
      department: member.department || '',
      position: member.position || '',
      bio: member.bio || '',
      password: '',
    });
    setEditingMember(member);
    setShowAddModal(true);
  };

  const handleOpenDetailModal = (member: any) => {
    setSelectedMember(member);
    setActiveTab('info');
    setShowDetailModal(true);
  };

  const handleSaveMember = async () => {
    try {
      // Validation: Kiểm tra nếu chọn Trưởng phòng khi bộ phận đã có trưởng phòng
      if (managerPositionCode && formData.position === managerPositionCode) {
        if (!formData.department) {
          alert('Vui lòng chọn bộ phận trước khi chọn chức vụ Trưởng phòng.');
          return;
        }
        
        // Tìm tất cả trưởng phòng trong bộ phận này
        const existingManagers = members.filter(m => 
          m.department === formData.department && 
          m.position === managerPositionCode
        );
        
        // Nếu đang chỉnh sửa, loại trừ chính thành viên đó
        const otherManagers = editingMember 
          ? existingManagers.filter(m => String(m.id) !== String(editingMember.id))
          : existingManagers;
        
        if (otherManagers.length > 0) {
          const manager = otherManagers[0];
          alert(`Bộ phận "${getDepartmentLabel(formData.department)}" đã có trưởng phòng là "${manager.firstName} ${manager.lastName}". Vui lòng chọn chức vụ khác.`);
          return;
        }
      }

      // Prepare data - remove empty password if editing
      const dataToSave = { ...formData };
      if (editingMember && !dataToSave.password) {
        delete dataToSave.password;
      }
      
      console.log('Saving member:', editingMember ? 'UPDATE' : 'CREATE', dataToSave);
      
      if (editingMember) {
        const result = await updateMember(editingMember.id, dataToSave);
        console.log('Update result:', result);
      } else {
        const result = await createMember(dataToSave);
        console.log('Create result:', result);
      }
      setShowAddModal(false);
      resetForm();
      await refreshMembers(); // Refresh list after save
    } catch (error) {
      console.error('Error saving member:', error);
      alert('Có lỗi xảy ra khi lưu thành viên: ' + (error as Error).message);
    }
  };

  const handleDeleteMember = async (member: any) => {
    if (window.confirm(`Bạn có chắc muốn xóa "${member.firstName} ${member.lastName}"?`)) {
      try {
        await deleteMember(member.id);
        setShowDetailModal(false);
      } catch (error) {
        console.error('Error deleting member:', error);
        alert('Có lỗi xảy ra khi xóa thành viên');
      }
    }
  };

  const handleSuspendMember = async (member: any) => {
    const newStatus = member.status === 'suspended' ? 'offline' : 'suspended';
    const action = member.status === 'suspended' ? 'kích hoạt lại' : 'đình chỉ';
    
    if (window.confirm(`Bạn có chắc muốn ${action} "${member.firstName} ${member.lastName}"?`)) {
      try {
        await updateMemberStatus(member.id, newStatus);
        if (selectedMember?.id === member.id) {
          setSelectedMember({ ...selectedMember, status: newStatus });
        }
      } catch (error) {
        console.error('Error updating member status:', error);
        alert('Có lỗi xảy ra');
      }
    }
  };

  if (members.length === 0 && isLoading) {
    return <Loading message="Đang tải danh sách thành viên..." />;
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Quản lý thành viên</h1>
          <p className="text-gray-400 mt-1">
            Quản lý <span className="text-white font-medium">{members.length} thành viên</span> trong{' '}
            <span className="text-primary-400">{Object.keys(departmentGroups).length} bộ phận</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => refreshMembers()}
          >
            Làm mới
          </Button>
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenAddModal}
          >
            Thêm thành viên
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="Tìm kiếm theo tên hoặc email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-5 h-5" />}
          />
        </div>

        <div className="flex items-center gap-3">
          {/* Filter Button */}
          <div className="relative">
            <button
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                activeFilterCount > 0
                  ? 'bg-primary-600/20 border-primary-500 text-primary-400'
                  : 'bg-dark-700 border-dark-600 text-gray-400 hover:border-gray-500 hover:text-white'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span className="text-sm">Bộ lọc</span>
              {activeFilterCount > 0 && (
                <span className="bg-primary-500 text-white text-xs px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className={`w-4 h-4 transition-transform ${showFilterMenu ? 'rotate-180' : ''}`} />
            </button>

            {/* Filter Dropdown */}
            {showFilterMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowFilterMenu(false)} />
                <div className="absolute right-0 top-full mt-2 w-72 bg-dark-800 border border-dark-600 rounded-xl shadow-xl z-50 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-white">Bộ lọc</h4>
                    {activeFilterCount > 0 && (
                      <button
                        onClick={() => {
                          setDepartmentFilter('all');
                          setRoleFilter('all');
                          setStatusFilter('all');
                        }}
                        className="text-xs text-primary-400 hover:text-primary-300"
                      >
                        Xóa tất cả
                      </button>
                    )}
                  </div>

                  {/* Department Filter */}
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Bộ phận</label>
                    <select
                      value={departmentFilter}
                      onChange={(e) => setDepartmentFilter(e.target.value)}
                      className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="all">Tất cả bộ phận</option>
                      {departments.map(d => (
                        <option key={d.id} value={d.code}>{d.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Role Filter */}
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Vai trò</label>
                    <select
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value)}
                      className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="all">Tất cả vai trò</option>
                      <option value="admin">Quản trị viên</option>
                      <option value="member">Thành viên</option>
                      <option value="viewer">Người xem</option>
                    </select>
                  </div>

                  {/* Status Filter */}
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Trạng thái</label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full px-3 py-2 bg-dark-700 border border-dark-500 rounded-lg text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="all">Tất cả trạng thái</option>
                      <option value="online">Đang hoạt động</option>
                      <option value="offline">Ngoại tuyến</option>
                      <option value="away">Vắng mặt</option>
                      <option value="suspended">Đình chỉ</option>
                    </select>
                  </div>

                  <button
                    onClick={() => setShowFilterMenu(false)}
                    className="w-full py-2 bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    Áp dụng
                  </button>
                </div>
              </>
            )}
          </div>

          {/* View Mode Toggle */}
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
            <button
              onClick={() => setViewMode('org')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'org' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
              title="Sơ đồ tổ chức"
            >
              <GitBranch className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Active Filters Tags */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-gray-500">Đang lọc:</span>
          {departmentFilter !== 'all' && (
            <button
              onClick={() => setDepartmentFilter('all')}
              className="flex items-center gap-1 px-2 py-1 bg-primary-600/20 text-primary-400 rounded-lg text-xs hover:bg-primary-600/30"
            >
              <Building2 className="w-3 h-3" />
              {getDepartmentLabel(departmentFilter)}
              <X className="w-3 h-3" />
            </button>
          )}
          {roleFilter !== 'all' && (
            <button
              onClick={() => setRoleFilter('all')}
              className="flex items-center gap-1 px-2 py-1 bg-primary-600/20 text-primary-400 rounded-lg text-xs hover:bg-primary-600/30"
            >
              <Shield className="w-3 h-3" />
              {getRoleBadge(roleFilter).label}
              <X className="w-3 h-3" />
            </button>
          )}
          {statusFilter !== 'all' && (
            <button
              onClick={() => setStatusFilter('all')}
              className="flex items-center gap-1 px-2 py-1 bg-primary-600/20 text-primary-400 rounded-lg text-xs hover:bg-primary-600/30"
            >
              {getStatusConfig(statusFilter).label}
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Department Stats */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {Object.entries(departmentGroups).map(([dept, members]) => (
          <button
            key={dept}
            onClick={() => setDepartmentFilter(dept === 'other' ? '' : dept)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors shrink-0 ${
              departmentFilter === dept || (departmentFilter === '' && dept === 'other')
                ? 'bg-primary-600/20 border-primary-500 text-primary-400'
                : 'bg-dark-700 border-dark-600 text-gray-400 hover:border-gray-500'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span className="text-sm">{getDepartmentLabel(dept === 'other' ? '' : dept)}</span>
            <span className="text-xs bg-dark-600 px-1.5 py-0.5 rounded">{members.length}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginatedMembers.map((member) => {
            const roleBadge = getRoleBadge(member.role);
            const statusConfig = getStatusConfig(member.status);

            return (
              <Card 
                key={member.id} 
                hover 
                className="relative group cursor-pointer"
                onClick={() => handleOpenDetailModal(member)}
              >
                {/* Status indicator */}
                <div className={`absolute top-3 right-3 px-2 py-1 rounded-full text-xs ${statusConfig.bgColor}`}>
                  <span className={`inline-block w-1.5 h-1.5 rounded-full ${statusConfig.color} mr-1`} />
                  <span className={`${member.status === 'suspended' ? 'text-red-400' : 'text-gray-400'}`}>
                    {statusConfig.label}
                  </span>
                </div>

                {/* Action buttons - show on hover */}
                <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleOpenEditModal(member); }}
                    className="p-1.5 rounded bg-dark-600 hover:bg-primary-600 text-gray-400 hover:text-white transition-colors"
                    title="Sửa"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleSuspendMember(member); }}
                    className={`p-1.5 rounded bg-dark-600 text-gray-400 transition-colors ${
                      member.status === 'suspended' ? 'hover:bg-green-600 hover:text-white' : 'hover:bg-amber-600 hover:text-white'
                    }`}
                    title={member.status === 'suspended' ? 'Kích hoạt lại' : 'Đình chỉ'}
                  >
                    {member.status === 'suspended' ? <CheckCircle className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Avatar */}
                <div className="text-center mt-4">
                  <div className="relative inline-block mb-3">
                    <Avatar
                      src={member.avatar}
                      name={`${member.firstName} ${member.lastName}`}
                      size="xl"
                    />
                  </div>

                  {/* Name */}
                  <h3 className={`font-semibold ${member.status === 'suspended' ? 'text-gray-500' : 'text-white'}`}>
                    {member.firstName} {member.lastName}
                  </h3>

                  {/* Position */}
                  {member.position && (
                    <p className="text-sm text-gray-500 mt-0.5">{getPositionLabel(member.position)}</p>
                  )}

                  {/* Department */}
                  <div className="flex items-center justify-center gap-1 mt-2 text-xs text-gray-400">
                    <Building2 className="w-3 h-3" />
                    <span>{getDepartmentLabel(member.department)}</span>
                  </div>

                  {/* Role Badge */}
                  <div className="mt-3">
                    <Badge variant={roleBadge.variant}>{roleBadge.icon} {roleBadge.label}</Badge>
                  </div>

                  {/* Email */}
                  <div className="mt-3 flex items-center justify-center gap-1.5 text-sm text-gray-400">
                    <Mail className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[180px]">{member.email}</span>
                  </div>
                </div>
              </Card>
            );
          })}

          {/* Add New Card */}
          <Card
            hover
            className="flex flex-col items-center justify-center min-h-[280px] border-dashed cursor-pointer"
            onClick={handleOpenAddModal}
          >
            <div className="w-12 h-12 rounded-xl bg-dark-600 flex items-center justify-center mb-3">
              <Plus className="w-6 h-6 text-gray-400" />
            </div>
            <p className="font-medium text-white">Thêm thành viên</p>
            <p className="text-sm text-gray-500 text-center mt-1">
              Thêm nhân viên mới vào hệ thống
            </p>
          </Card>
        </div>
      )}

      {viewMode === 'list' && (
        /* List View */
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-600">
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">THÀNH VIÊN</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">BỘ PHẬN</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">VAI TRÒ</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">TRẠNG THÁI</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-400">LIÊN HỆ</th>
                  <th className="px-4 py-4 text-right text-sm font-medium text-gray-400">THAO TÁC</th>
                </tr>
              </thead>
              <tbody>
                {paginatedMembers.map((member) => {
                  const roleBadge = getRoleBadge(member.role);
                  const statusConfig = getStatusConfig(member.status);

                  return (
                    <tr 
                      key={member.id} 
                      className={`border-b border-dark-600 hover:bg-dark-700 cursor-pointer ${
                        member.status === 'suspended' ? 'opacity-60' : ''
                      }`}
                      onClick={() => handleOpenDetailModal(member)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={member.avatar}
                            name={`${member.firstName} ${member.lastName}`}
                            size="md"
                          />
                          <div>
                            <p className="font-medium text-white">{member.firstName} {member.lastName}</p>
                            <p className="text-sm text-gray-500">{getPositionLabel(member.position)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                          <Building2 className="w-4 h-4" />
                          <span>{getDepartmentLabel(member.department)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={roleBadge.variant} size="sm">
                          {roleBadge.icon} {roleBadge.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${statusConfig.color}`} />
                          <span className="text-sm text-gray-300">{statusConfig.label}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-sm text-gray-400">
                            <Mail className="w-3.5 h-3.5" />
                            <span>{member.email}</span>
                          </div>
                          {member.phone && (
                            <div className="flex items-center gap-1.5 text-sm text-gray-500">
                              <Phone className="w-3.5 h-3.5" />
                              <span>{member.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleOpenEditModal(member); }}
                            className="p-1.5 hover:bg-dark-600 rounded-lg text-gray-400 hover:text-primary-400"
                            title="Sửa"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleSuspendMember(member); }}
                            className={`p-1.5 hover:bg-dark-600 rounded-lg text-gray-400 ${
                              member.status === 'suspended' ? 'hover:text-green-400' : 'hover:text-amber-400'
                            }`}
                            title={member.status === 'suspended' ? 'Kích hoạt lại' : 'Đình chỉ'}
                          >
                            {member.status === 'suspended' ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteMember(member); }}
                            className="p-1.5 hover:bg-dark-600 rounded-lg text-gray-400 hover:text-red-400"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Org Chart View - Tree Structure */}
      {viewMode === 'org' && (
        <div className="space-y-8 overflow-x-auto">
          {/* Departments as Tree */}
          <div className="space-y-12">
            {departments.map((dept) => {
              const deptMembers = filteredMembers.filter(m => m.department === dept.code);
              
              if (deptMembers.length === 0) return null;

              // Nhóm theo cấp bậc (manager, deputy, staff)
              const managers = deptMembers.filter(m => getMemberLevel(m.position) === 'manager');
              const deputies = deptMembers.filter(m => getMemberLevel(m.position) === 'deputy');
              const staff = deptMembers.filter(m => getMemberLevel(m.position) === 'staff');

              // Tạo các level để hiển thị
              const positionLevels: { level: 'manager' | 'deputy' | 'staff'; members: typeof deptMembers }[] = [];
              if (managers.length > 0) positionLevels.push({ level: 'manager', members: managers });
              if (deputies.length > 0) positionLevels.push({ level: 'deputy', members: deputies });
              if (staff.length > 0) positionLevels.push({ level: 'staff', members: staff });

              return (
                <div key={dept.id} className="relative">
                  {/* Department Title */}
                  <div className="flex items-center justify-center gap-3 mb-6">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${dept.color || '#6366f1'}20` }}
                    >
                      <Building2 className="w-5 h-5" style={{ color: dept.color || '#6366f1' }} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">{dept.name}</h3>
                      <p className="text-xs text-gray-500">{deptMembers.length} thành viên</p>
                    </div>
                  </div>

                  {/* Tree Structure - Dynamic based on position level */}
                  <div className="flex flex-col items-center w-full">
                    {positionLevels.map((levelData, levelIndex) => {
                      const isFirstLevel = levelIndex === 0;
                      const isLastLevel = levelIndex === positionLevels.length - 1;
                      const hasNextLevel = levelIndex < positionLevels.length - 1;
                      const levelType = levelData.level;
                      
                      // Xác định màu sắc và style dựa trên level
                      let cardStyle = '';
                      let iconComponent = null;
                      let avatarSize: 'sm' | 'md' | 'lg' = 'md';
                      let textColorClass = '';
                      
                      if (levelType === 'manager') {
                        // Trưởng phòng - màu vàng
                        cardStyle = 'bg-gradient-to-b from-amber-500/20 to-amber-500/5 border-2 border-amber-500/40 hover:border-amber-500 min-w-[160px] p-4';
                        iconComponent = <Crown className="absolute -top-1 -right-1 w-5 h-5 text-amber-400" />;
                        avatarSize = 'lg';
                        textColorClass = 'text-amber-400';
                      } else if (levelType === 'deputy') {
                        // Phó phòng / Team Lead - màu tím
                        cardStyle = 'bg-gradient-to-b from-primary-500/20 to-primary-500/5 border-2 border-primary-500/40 hover:border-primary-500 min-w-[140px] p-3';
                        iconComponent = <Star className="absolute -top-1 -right-1 w-4 h-4 text-primary-400" />;
                        avatarSize = 'md';
                        textColorClass = 'text-primary-400';
                      } else {
                        // Nhân viên - màu xanh lá
                        cardStyle = 'bg-gradient-to-b from-emerald-500/15 to-emerald-500/5 border border-emerald-500/30 hover:border-emerald-500/60 min-w-[110px] p-2.5';
                        avatarSize = 'sm';
                        textColorClass = 'text-gray-500';
                      }

                      return (
                        <div key={levelType} className="w-full flex flex-col items-center">
                          {/* Horizontal line for multiple members */}
                          {levelData.members.length > 1 && !isFirstLevel && (
                            <div 
                              className="flex items-center justify-center w-full mb-4" 
                              style={{ maxWidth: `${Math.min(levelData.members.length * (levelType === 'manager' ? 180 : levelType === 'deputy' ? 160 : 130), 1200)}px` }}
                            >
                              <div className="flex-1 h-0.5 bg-dark-500" />
                              <div className="w-2 h-2 rounded-full bg-dark-500 mx-2" />
                              <div className="flex-1 h-0.5 bg-dark-500" />
                            </div>
                          )}

                          {/* Members at this level */}
                          <div className={`flex flex-wrap justify-center ${levelType !== 'staff' ? 'gap-4' : 'gap-3'} ${!isLastLevel ? 'mb-4' : ''} max-w-6xl`}>
                            {levelData.members.map((member) => (
                              <div 
                                key={member.id}
                                onClick={() => handleOpenDetailModal(member)}
                                className="relative cursor-pointer"
                              >
                                {/* Vertical connector from above */}
                                {!isFirstLevel && (
                                  <div className="absolute left-1/2 -top-8 w-0.5 h-8 bg-dark-500 -translate-x-1/2" />
                                )}
                                
                                <div className={`flex flex-col items-center rounded-xl transition-all ${cardStyle}`}>
                                  <div className="relative">
                                    <Avatar
                                      src={member.avatar}
                                      name={`${member.firstName} ${member.lastName}`}
                                      size={avatarSize}
                                    />
                                    {iconComponent}
                                  </div>
                                  <h4 className={`${levelType === 'manager' ? 'font-semibold' : 'font-medium'} text-white mt-2 text-center ${levelType === 'staff' ? 'text-xs truncate max-w-[100px]' : 'text-sm'}`}>
                                    {member.firstName} {member.lastName}
                                  </h4>
                                  <p className={`text-xs ${levelType === 'manager' ? 'mt-1' : 'mt-0.5'} ${textColorClass} ${levelType === 'staff' ? 'truncate max-w-[100px]' : ''}`}>
                                    {getPositionLabel(member.position)}
                                  </p>
                                  <div className={`${levelType === 'manager' ? 'mt-2 w-2 h-2' : levelType === 'deputy' ? 'mt-1.5 w-2 h-2' : 'mt-1 w-1.5 h-1.5'} rounded-full ${getStatusConfig(member.status).color}`} />
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Connector to next level */}
                          {hasNextLevel && (
                            <div className="flex flex-col items-center mb-4">
                              <div className="w-0.5 h-8 bg-dark-500" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Members without department */}
            {(() => {
              const unassigned = filteredMembers.filter(m => !m.department);
              
              if (unassigned.length === 0) return null;

              return (
                <div className="relative">
                  <div className="flex items-center justify-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gray-500/20 flex items-center justify-center">
                      <Users className="w-5 h-5 text-gray-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-400">Chưa phân bộ phận</h3>
                      <p className="text-xs text-gray-500">{unassigned.length} thành viên</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap justify-center gap-3 max-w-4xl mx-auto">
                    {unassigned.map((member) => (
                      <div 
                        key={member.id}
                        onClick={() => handleOpenDetailModal(member)}
                        className="cursor-pointer"
                      >
                        <div className="flex flex-col items-center p-3 rounded-lg bg-dark-700 border border-dashed border-dark-500 hover:border-gray-500 transition-all min-w-[120px]">
                          <Avatar
                            src={member.avatar}
                            name={`${member.firstName} ${member.lastName}`}
                            size="md"
                          />
                          <h4 className="font-medium text-white mt-2 text-sm text-center">{member.firstName} {member.lastName}</h4>
                          <p className="text-xs text-gray-500">{getPositionLabel(member.position)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Empty State */}
          {filteredMembers.length === 0 && (
            <div className="text-center py-12">
              <GitBranch className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">Chưa có dữ liệu</h3>
              <p className="text-gray-400">Thêm thành viên để xem sơ đồ tổ chức</p>
            </div>
          )}
        </div>
      )}

      {/* Pagination - only for grid/list views */}
      {totalPages > 1 && viewMode !== 'org' && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-400">
            Hiển thị <span className="text-white font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> đến{' '}
            <span className="text-white font-medium">{Math.min(currentPage * itemsPerPage, filteredMembers.length)}</span> trong{' '}
            <span className="text-white font-medium">{filteredMembers.length}</span> thành viên
          </p>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              icon={<ChevronLeft className="w-4 h-4" />}
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
            >
              Trước
            </Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                  currentPage === page
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-400 hover:bg-dark-600 hover:text-white'
                }`}
              >
                {page}
              </button>
            ))}
            <Button 
              variant="outline" 
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}
            >
              Sau
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Add/Edit Member Modal */}
      <Modal 
        isOpen={showAddModal} 
        onClose={() => { setShowAddModal(false); resetForm(); }} 
        title={editingMember ? 'Chỉnh sửa thành viên' : 'Thêm thành viên mới'}
        size="lg"
      >
        <div className="space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <Input 
              label="Họ" 
              placeholder="Nguyễn"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            />
            <Input 
              label="Tên" 
              placeholder="Văn A"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            />
          </div>

          <Input 
            label="Email" 
            type="email" 
            placeholder="email@company.com" 
            icon={<Mail className="w-5 h-5" />}
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />

          <Input 
            label="Số điện thoại" 
            placeholder="0912 345 678" 
            icon={<Phone className="w-5 h-5" />}
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Bộ phận</label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <select
                  value={formData.department}
                  onChange={(e) => {
                    const newDepartment = e.target.value;
                    
                    // Nếu đang chọn Trưởng phòng và bộ phận mới đã có trưởng phòng, reset position
                    if (managerPositionCode && formData.position === managerPositionCode && newDepartment) {
                      const existingManagers = members.filter(m => 
                        m.department === newDepartment && 
                        m.position === managerPositionCode
                      );
                      
                      const otherManagers = editingMember 
                        ? existingManagers.filter(m => String(m.id) !== String(editingMember.id))
                        : existingManagers;
                      
                      if (otherManagers.length > 0) {
                        const manager = otherManagers[0];
                        alert(`Bộ phận "${getDepartmentLabel(newDepartment)}" đã có trưởng phòng là "${manager.firstName} ${manager.lastName}". Chức vụ sẽ được đặt lại.`);
                        setFormData({ ...formData, department: newDepartment, position: '' });
                        return;
                      }
                    }
                    
                    setFormData({ ...formData, department: newDepartment });
                  }}
                  className="w-full pl-10 pr-4 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Chọn bộ phận...</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.code}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Chức vụ</label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <select
                  value={formData.position}
                  onChange={(e) => {
                    const selectedPosition = e.target.value;
                    
                    // Không cho phép chọn Trưởng phòng nếu chưa chọn bộ phận
                    if (managerPositionCode && selectedPosition === managerPositionCode && !formData.department) {
                      alert('Vui lòng chọn bộ phận trước khi chọn chức vụ Trưởng phòng.');
                      return;
                    }
                    
                    // Kiểm tra nếu chọn Trưởng phòng khi đã có trưởng phòng
                    if (managerPositionCode && selectedPosition === managerPositionCode && formData.department) {
                      // Tìm tất cả trưởng phòng trong bộ phận này
                      const existingManagers = members.filter(m => 
                        m.department === formData.department && 
                        m.position === managerPositionCode
                      );
                      
                      console.log('DEBUG - managerPositionCode:', managerPositionCode);
                      console.log('DEBUG - Checking managers:', {
                        department: formData.department,
                        existingManagers: existingManagers.map(m => ({ id: m.id, name: m.firstName + ' ' + m.lastName, position: m.position })),
                        editingMemberId: editingMember?.id,
                      });
                      
                      // Nếu đang chỉnh sửa, loại trừ chính thành viên đó (so sánh string)
                      const otherManagers = editingMember 
                        ? existingManagers.filter(m => String(m.id) !== String(editingMember.id))
                        : existingManagers;
                      
                      console.log('DEBUG - Other managers after filter:', otherManagers.length);
                      
                      if (otherManagers.length > 0) {
                        const manager = otherManagers[0];
                        alert(`Bộ phận "${getDepartmentLabel(formData.department)}" đã có trưởng phòng là "${manager.firstName} ${manager.lastName}". Vui lòng chọn chức vụ khác.`);
                        return; // Không cho phép set giá trị
                      }
                    }
                    
                    setFormData({ ...formData, position: selectedPosition });
                  }}
                  className="w-full pl-10 pr-4 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none"
                >
                  <option value="">Chọn chức vụ...</option>
                  {positions.map(p => {
                    // Disable option "Trưởng phòng" nếu:
                    // 1. Chưa chọn bộ phận
                    // 2. Bộ phận đã có trưởng phòng (và không phải đang chỉnh sửa chính trưởng phòng đó)
                    const isManagerPosition = managerPositionCode && p.code === managerPositionCode;
                    let isDisabled = false;
                    
                    if (isManagerPosition) {
                      if (!formData.department) {
                        isDisabled = true;
                      } else {
                        // Kiểm tra xem bộ phận đã có trưởng phòng chưa
                        const existingManagers = members.filter(m => 
                          m.department === formData.department && 
                          m.position === managerPositionCode
                        );
                        const otherManagers = editingMember 
                          ? existingManagers.filter(m => String(m.id) !== String(editingMember.id))
                          : existingManagers;
                        isDisabled = otherManagers.length > 0;
                      }
                    }
                    
                    return (
                      <option 
                        key={p.id} 
                        value={p.code}
                        disabled={isDisabled}
                      >
                        {p.name}{isDisabled ? (formData.department ? ' (Đã có trưởng phòng)' : ' (Chọn bộ phận trước)') : ''}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
              </div>
              {hasManagerInDepartment && formData.department && (
                <p className="text-xs text-amber-400 mt-1.5 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  Bộ phận này đã có trưởng phòng. Chỉ có thể chọn chức vụ khác.
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Vai trò trong hệ thống</label>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="member">Thành viên - Có thể xem và chỉnh sửa</option>
                <option value="admin">Quản trị viên - Toàn quyền quản lý</option>
                <option value="viewer">Người xem - Chỉ được xem</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Mô tả / Ghi chú</label>
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Thông tin thêm về thành viên..."
              className="w-full px-4 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              rows={3}
            />
          </div>

          {/* Account credentials */}
          <div className="pt-4 border-t border-dark-600">
            <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
              <Key className="w-4 h-4" />
              Thông tin đăng nhập
            </h4>
            <div className="relative">
              <Input 
                label="Mật khẩu" 
                type={showPassword ? 'text' : 'password'}
                placeholder={editingMember ? '••••••••' : 'Nhập mật khẩu...'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-9 text-gray-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {editingMember && (
              <p className="text-xs text-gray-500 mt-1">Để trống nếu không muốn đổi mật khẩu</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => { setShowAddModal(false); resetForm(); }}>
              Hủy bỏ
            </Button>
            <Button variant="primary" onClick={handleSaveMember}>
              {editingMember ? 'Cập nhật' : 'Thêm thành viên'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Member Detail Modal */}
      <Modal 
        isOpen={showDetailModal} 
        onClose={() => setShowDetailModal(false)} 
        title=""
        size="lg"
      >
        {selectedMember && (
          <div className="-mt-4">
            {/* Header */}
            <div className="flex items-start gap-4 pb-4 border-b border-dark-600">
              <Avatar
                src={selectedMember.avatar}
                name={`${selectedMember.firstName} ${selectedMember.lastName}`}
                size="xl"
              />
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white">
                  {selectedMember.firstName} {selectedMember.lastName}
                </h2>
                <p className="text-gray-400">{getPositionLabel(selectedMember.position)}</p>
                <div className="flex items-center gap-3 mt-2">
                  <Badge variant={getRoleBadge(selectedMember.role).variant}>
                    {getRoleBadge(selectedMember.role).icon} {getRoleBadge(selectedMember.role).label}
                  </Badge>
                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full ${getStatusConfig(selectedMember.status).bgColor}`}>
                    <span className={`w-2 h-2 rounded-full ${getStatusConfig(selectedMember.status).color}`} />
                    <span className="text-xs text-gray-300">{getStatusConfig(selectedMember.status).label}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="p-1 hover:bg-dark-600 rounded">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 mt-4 border-b border-dark-600">
              <button
                onClick={() => setActiveTab('info')}
                className={`pb-3 text-sm font-medium transition-colors relative ${
                  activeTab === 'info' ? 'text-primary-400' : 'text-gray-400 hover:text-white'
                }`}
              >
                <UserIcon className="w-4 h-4 inline mr-1.5" />
                Thông tin cá nhân
                {activeTab === 'info' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500" />
                )}
              </button>
              <button
                onClick={() => setActiveTab('account')}
                className={`pb-3 text-sm font-medium transition-colors relative ${
                  activeTab === 'account' ? 'text-primary-400' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Key className="w-4 h-4 inline mr-1.5" />
                Tài khoản
                {activeTab === 'account' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500" />
                )}
              </button>
            </div>

            {/* Tab Content */}
            <div className="mt-4">
              {activeTab === 'info' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-dark-700 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Email</p>
                      <p className="text-white flex items-center gap-2">
                        <Mail className="w-4 h-4 text-gray-400" />
                        {selectedMember.email}
                      </p>
                    </div>
                    <div className="bg-dark-700 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Số điện thoại</p>
                      <p className="text-white flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-400" />
                        {selectedMember.phone || 'Chưa cập nhật'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-dark-700 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Bộ phận</p>
                      <p className="text-white flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-gray-400" />
                        {getDepartmentLabel(selectedMember.department)}
                      </p>
                    </div>
                    <div className="bg-dark-700 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Chức vụ</p>
                      <p className="text-white flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-gray-400" />
                        {getPositionLabel(selectedMember.position)}
                      </p>
                    </div>
                  </div>

                  {selectedMember.bio && (
                    <div className="bg-dark-700 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Mô tả</p>
                      <p className="text-white">{selectedMember.bio}</p>
                    </div>
                  )}

                  <div className="bg-dark-700 rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-1">Hoạt động gần đây</p>
                    <p className="text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-gray-400" />
                      {selectedMember.lastActive 
                        ? new Date(selectedMember.lastActive).toLocaleString('vi-VN')
                        : 'Chưa có dữ liệu'}
                    </p>
                  </div>
                </div>
              )}

              {activeTab === 'account' && (
                <div className="space-y-4">
                  <div className="bg-dark-700 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white font-medium">Tài khoản đăng nhập</p>
                        <p className="text-sm text-gray-400 mt-1">Email: {selectedMember.email}</p>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setShowDetailModal(false);
                          handleOpenEditModal(selectedMember);
                        }}
                      >
                        <Key className="w-4 h-4 mr-1" />
                        Đổi mật khẩu
                      </Button>
                    </div>
                  </div>

                  <div className="bg-dark-700 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white font-medium">Trạng thái tài khoản</p>
                        <p className="text-sm text-gray-400 mt-1">
                          {selectedMember.status === 'suspended' 
                            ? 'Tài khoản đang bị đình chỉ' 
                            : 'Tài khoản đang hoạt động'}
                        </p>
                      </div>
                      <Button 
                        variant={selectedMember.status === 'suspended' ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => handleSuspendMember(selectedMember)}
                      >
                        {selectedMember.status === 'suspended' ? (
                          <>
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Kích hoạt lại
                          </>
                        ) : (
                          <>
                            <Ban className="w-4 h-4 mr-1" />
                            Đình chỉ
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-red-400 font-medium">Xóa tài khoản</p>
                        <p className="text-sm text-gray-400 mt-1">Xóa vĩnh viễn tài khoản này</p>
                      </div>
                      <Button 
                        variant="outline"
                        size="sm"
                        className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white"
                        onClick={() => handleDeleteMember(selectedMember)}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Xóa
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-dark-600">
              <Button variant="outline" onClick={() => setShowDetailModal(false)}>
                Đóng
              </Button>
              <Button 
                variant="primary" 
                onClick={() => {
                  setShowDetailModal(false);
                  handleOpenEditModal(selectedMember);
                }}
              >
                <Pencil className="w-4 h-4 mr-1" />
                Chỉnh sửa
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}




