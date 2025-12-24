import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Building2,
  Users,
  X,
  Palette,
  Code,
  Package,
  Megaphone,
  TrendingUp,
  DollarSign,
  Settings,
  Headphones,
  Crown,
  RefreshCw,
  Shield,
  Briefcase,
  FolderKanban,
  Flag,
  CheckCircle,
  Award,
  Tag,
  Folder,
  Circle,
  ChevronRight,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  Minus,
  Clock,
  Play,
  Eye,
  Pause,
  XCircle,
  UserCog,
  User,
  UserPlus,
} from 'lucide-react';
import { Card, Button, Badge, Avatar, Input, Modal, Loading } from '../components/ui';
import { useApp } from '../context/AppContext';

// Icon mapping
const ICONS: Record<string, any> = {
  Building2, Users, Code, Palette, Package, Megaphone, TrendingUp, DollarSign,
  Settings, Headphones, Crown, Shield, Briefcase, FolderKanban, Flag, CheckCircle,
  Award, Tag, Folder, Circle, AlertTriangle, ArrowUp, ArrowDown, Minus, Clock,
  Play, Eye, Pause, XCircle, UserCog, User, UserPlus,
};

// Màu sắc có sẵn
const COLORS = [
  { value: '#3b82f6', label: 'Xanh dương' },
  { value: '#8b5cf6', label: 'Tím' },
  { value: '#06b6d4', label: 'Cyan' },
  { value: '#22c55e', label: 'Xanh lá' },
  { value: '#f59e0b', label: 'Cam' },
  { value: '#ec4899', label: 'Hồng' },
  { value: '#14b8a6', label: 'Teal' },
  { value: '#f97316', label: 'Cam đậm' },
  { value: '#6366f1', label: 'Indigo' },
  { value: '#dc2626', label: 'Đỏ' },
  { value: '#6b7280', label: 'Xám' },
  { value: '#eab308', label: 'Vàng' },
];

// Icon options
const ICON_OPTIONS = Object.keys(ICONS).map(key => ({ value: key, label: key }));

export function Categories() {
  const { 
    categoryTypes,
    categories,
    refreshCategories, 
    getCategoriesByType,
    createCategory, 
    updateCategory, 
    deleteCategory,
    createCategoryType,
    updateCategoryType,
    deleteCategoryType,
    members,
    user,
    isLoading 
  } = useApp();

  const [activeTypeId, setActiveTypeId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [editingType, setEditingType] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<any>(null);

  // Form state for category
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#6366f1',
    icon: 'Circle',
  });

  // Form state for category type
  const [typeFormData, setTypeFormData] = useState({
    name: '',
    code: '',
    description: '',
    icon: 'Folder',
    prefix: 'DM',
  });

  // Kiểm tra quyền admin
  const isAdmin = user?.role === 'admin';

  // Set active type mặc định khi load
  React.useEffect(() => {
    if (categoryTypes.length > 0 && !activeTypeId) {
      setActiveTypeId(categoryTypes[0].id);
    }
  }, [categoryTypes, activeTypeId]);

  const activeType = useMemo(() => {
    return categoryTypes.find(t => t.id === activeTypeId);
  }, [categoryTypes, activeTypeId]);

  const filteredCategories = useMemo(() => {
    return categories
      .filter(c => c.typeId === activeTypeId)
      .filter(c => 
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.code.toLowerCase().includes(searchQuery.toLowerCase())
      );
  }, [categories, activeTypeId, searchQuery]);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      color: '#6366f1',
      icon: 'Circle',
    });
    setEditingItem(null);
  };

  const resetTypeForm = () => {
    setTypeFormData({
      name: '',
      code: '',
      description: '',
      icon: 'Folder',
      prefix: 'DM',
    });
    setEditingType(null);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const handleOpenEditModal = (item: any) => {
    setFormData({
      name: item.name || '',
      description: item.description || '',
      color: item.color || '#6366f1',
      icon: item.icon || 'Circle',
    });
    setEditingItem(item);
    setShowModal(true);
  };

  const handleOpenAddTypeModal = () => {
    resetTypeForm();
    setShowTypeModal(true);
  };

  const handleOpenEditTypeModal = (type: any) => {
    setTypeFormData({
      name: type.name || '',
      code: type.code || '',
      description: type.description || '',
      icon: type.icon || 'Folder',
      prefix: type.prefix || 'DM',
    });
    setEditingType(type);
    setShowTypeModal(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      alert('Vui lòng nhập tên danh mục');
      return;
    }

    try {
      if (editingItem) {
        await updateCategory(editingItem.id, formData);
      } else {
        await createCategory({
          ...formData,
          typeId: activeTypeId,
        });
      }
      setShowModal(false);
      resetForm();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleSaveType = async () => {
    if (!typeFormData.name.trim()) {
      alert('Vui lòng nhập tên loại danh mục');
      return;
    }

    try {
      if (editingType) {
        await updateCategoryType(editingType.id, typeFormData);
      } else {
        const newType = await createCategoryType(typeFormData);
        setActiveTypeId(newType.id);
      }
      setShowTypeModal(false);
      resetTypeForm();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleDelete = async () => {
    if (!showDeleteConfirm) return;
    
    try {
      if (showDeleteConfirm.isType) {
        await deleteCategoryType(showDeleteConfirm.id);
        if (activeTypeId === showDeleteConfirm.id && categoryTypes.length > 1) {
          setActiveTypeId(categoryTypes.find(t => t.id !== showDeleteConfirm.id)?.id || '');
        }
      } else {
        await deleteCategory(showDeleteConfirm.id);
      }
      setShowDeleteConfirm(null);
    } catch (error: any) {
      alert(error.message || 'Không thể xóa');
    }
  };

  const getIconComponent = (iconName: string) => {
    return ICONS[iconName] || Circle;
  };

  if (isLoading && categoryTypes.length === 0) {
    return <Loading message="Đang tải danh mục..." />;
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Quản lý danh mục</h1>
          <p className="text-gray-400 mt-1">
            Quản lý {categoryTypes.length} loại danh mục với tổng cộng {categories.length} mục
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => refreshCategories()}
          >
            Làm mới
          </Button>
          {isAdmin && (
            <Button
              variant="outline"
              icon={<Plus className="w-4 h-4" />}
              onClick={handleOpenAddTypeModal}
            >
              Thêm loại
            </Button>
          )}
        </div>
      </div>

      {/* Category Types Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {categoryTypes.map((type) => {
          const IconComp = getIconComponent(type.icon);
          const count = categories.filter(c => c.typeId === type.id).length;
          
          return (
            <div
              key={type.id}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all shrink-0 cursor-pointer group ${
                activeTypeId === type.id
                  ? 'bg-primary-600 text-white shadow-lg'
                  : 'bg-dark-700 text-gray-400 hover:text-white hover:bg-dark-600'
              }`}
              onClick={() => setActiveTypeId(type.id)}
            >
              <IconComp className="w-4 h-4" />
              <span className="font-medium">{type.name}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded ${
                activeTypeId === type.id ? 'bg-white/20' : 'bg-dark-600'
              }`}>
                {count}
              </span>
              {isAdmin && !type.isSystem && (
                <span
                  onClick={(e) => { e.stopPropagation(); handleOpenEditTypeModal(type); }}
                  className="p-0.5 hover:bg-white/20 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Active Type Info & Search */}
      {activeType && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 max-w-md">
              <Input
                placeholder={`Tìm kiếm trong ${activeType.name}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="w-5 h-5" />}
              />
            </div>
            {activeType.description && (
              <p className="text-sm text-gray-500 hidden lg:block">{activeType.description}</p>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {!isAdmin && (
              <div className="flex items-center gap-2 text-amber-400 text-sm bg-amber-400/10 px-3 py-2 rounded-lg">
                <Shield className="w-4 h-4" />
                <span>Chỉ admin có thể chỉnh sửa</span>
              </div>
            )}
            {isAdmin && activeType.canAdd && (
              <Button
                variant="primary"
                icon={<Plus className="w-4 h-4" />}
                onClick={handleOpenAddModal}
              >
                Thêm {activeType.name.split('/')[0].trim()}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredCategories.map((item) => {
          const IconComponent = getIconComponent(item.icon);

          return (
            <Card key={item.id} hover className="relative group">
              {/* Actions */}
              {isAdmin && activeType?.canEdit && (
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                  <button
                    onClick={() => handleOpenEditModal(item)}
                    className="p-1.5 rounded bg-dark-600 hover:bg-primary-600 text-gray-400 hover:text-white transition-colors"
                    title="Sửa"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {activeType?.canDelete && (
                    <button
                      onClick={() => setShowDeleteConfirm(item)}
                      className="p-1.5 rounded bg-dark-600 hover:bg-red-600 text-gray-400 hover:text-white transition-colors"
                      title="Xóa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-start gap-4">
                {/* Icon */}
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${item.color}20` }}
                >
                  <IconComponent className="w-6 h-6" style={{ color: item.color }} />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">{item.name}</h3>
                  <p className="text-sm text-gray-500 mt-0.5">Mã: {item.code}</p>
                  {item.description && (
                    <p className="text-sm text-gray-400 mt-2 line-clamp-2">{item.description}</p>
                  )}
                </div>
              </div>

              {/* Color indicator */}
              <div 
                className="absolute bottom-0 left-0 right-0 h-1 rounded-b-xl"
                style={{ backgroundColor: item.color }}
              />
            </Card>
          );
        })}

        {/* Add New Card */}
        {isAdmin && activeType?.canAdd && (
          <Card
            hover
            className="flex flex-col items-center justify-center min-h-[140px] border-dashed cursor-pointer"
            onClick={handleOpenAddModal}
          >
            <div className="w-10 h-10 rounded-xl bg-dark-600 flex items-center justify-center mb-2">
              <Plus className="w-5 h-5 text-gray-400" />
            </div>
            <p className="font-medium text-white text-sm">Thêm mới</p>
          </Card>
        )}
      </div>

      {/* Empty State */}
      {filteredCategories.length === 0 && activeType && (
        <div className="text-center py-12">
          {(() => {
            const IconComp = getIconComponent(activeType.icon);
            return <IconComp className="w-16 h-16 text-gray-600 mx-auto mb-4" />;
          })()}
          <h3 className="text-lg font-medium text-white mb-2">Chưa có dữ liệu</h3>
          <p className="text-gray-400 mb-4">
            {searchQuery ? 'Không tìm thấy kết quả phù hợp' : `Hãy thêm ${activeType.name} đầu tiên`}
          </p>
          {isAdmin && activeType.canAdd && !searchQuery && (
            <Button variant="primary" onClick={handleOpenAddModal}>
              <Plus className="w-4 h-4 mr-2" />
              Thêm mới
            </Button>
          )}
        </div>
      )}

      {/* Add/Edit Category Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); resetForm(); }}
        title={editingItem ? `Chỉnh sửa ${activeType?.name}` : `Thêm ${activeType?.name} mới`}
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="Tên *"
            placeholder="Nhập tên..."
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Mô tả</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Mô tả..."
              className="w-full px-4 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              rows={3}
            />
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Màu sắc</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((color) => (
                <button
                  key={color.value}
                  onClick={() => setFormData({ ...formData, color: color.value })}
                  className={`w-8 h-8 rounded-lg transition-all ${
                    formData.color === color.value ? 'ring-2 ring-white ring-offset-2 ring-offset-dark-800 scale-110' : ''
                  }`}
                  style={{ backgroundColor: color.value }}
                  title={color.label}
                />
              ))}
            </div>
          </div>

          {/* Icon Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Biểu tượng</label>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
              {ICON_OPTIONS.slice(0, 24).map((icon) => {
                const IconComp = ICONS[icon.value];
                return (
                  <button
                    key={icon.value}
                    onClick={() => setFormData({ ...formData, icon: icon.value })}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
                      formData.icon === icon.value 
                        ? 'bg-primary-600 text-white' 
                        : 'bg-dark-600 text-gray-400 hover:text-white'
                    }`}
                    title={icon.label}
                  >
                    <IconComp className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preview */}
          <div className="border border-dark-600 rounded-lg p-4 bg-dark-700/50">
            <p className="text-xs text-gray-500 mb-2">Xem trước:</p>
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${formData.color}20` }}
              >
                {(() => {
                  const IconComp = ICONS[formData.icon] || Circle;
                  return <IconComp className="w-5 h-5" style={{ color: formData.color }} />;
                })()}
              </div>
              <div>
                <p className="font-medium text-white">{formData.name || 'Tên danh mục'}</p>
                <p className="text-sm text-gray-500">
                  Mã: {editingItem?.code || 'Tự động tạo'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => { setShowModal(false); resetForm(); }}>
              Hủy bỏ
            </Button>
            <Button variant="primary" onClick={handleSave}>
              {editingItem ? 'Cập nhật' : 'Thêm mới'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add/Edit Category Type Modal */}
      <Modal
        isOpen={showTypeModal}
        onClose={() => { setShowTypeModal(false); resetTypeForm(); }}
        title={editingType ? 'Chỉnh sửa loại danh mục' : 'Thêm loại danh mục mới'}
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="Tên loại danh mục *"
            placeholder="VD: Bộ phận / Phòng ban"
            value={typeFormData.name}
            onChange={(e) => setTypeFormData({ ...typeFormData, name: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Mã (code)"
              placeholder="VD: department"
              value={typeFormData.code}
              onChange={(e) => setTypeFormData({ ...typeFormData, code: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
              disabled={!!editingType}
            />
            <Input
              label="Prefix mã tự động"
              placeholder="VD: BP"
              value={typeFormData.prefix}
              onChange={(e) => setTypeFormData({ ...typeFormData, prefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Mô tả</label>
            <textarea
              value={typeFormData.description}
              onChange={(e) => setTypeFormData({ ...typeFormData, description: e.target.value })}
              placeholder="Mô tả loại danh mục..."
              className="w-full px-4 py-2.5 bg-dark-700 border border-dark-500 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              rows={2}
            />
          </div>

          {/* Icon Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Biểu tượng</label>
            <div className="flex flex-wrap gap-2">
              {ICON_OPTIONS.slice(0, 16).map((icon) => {
                const IconComp = ICONS[icon.value];
                return (
                  <button
                    key={icon.value}
                    onClick={() => setTypeFormData({ ...typeFormData, icon: icon.value })}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
                      typeFormData.icon === icon.value 
                        ? 'bg-primary-600 text-white' 
                        : 'bg-dark-600 text-gray-400 hover:text-white'
                    }`}
                    title={icon.label}
                  >
                    <IconComp className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => { setShowTypeModal(false); resetTypeForm(); }}>
              Hủy bỏ
            </Button>
            <Button variant="primary" onClick={handleSaveType}>
              {editingType ? 'Cập nhật' : 'Thêm loại'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        title="Xác nhận xóa"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-gray-300">
            Bạn có chắc muốn xóa <span className="text-white font-medium">"{showDeleteConfirm?.name}"</span>?
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowDeleteConfirm(null)}>
              Hủy
            </Button>
            <Button 
              variant="primary" 
              className="bg-red-600 hover:bg-red-500"
              onClick={handleDelete}
            >
              Xóa
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}





