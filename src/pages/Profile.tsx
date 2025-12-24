import React, { useState } from 'react';
import {
  User,
  Shield,
  Palette,
  Bell,
  Camera,
  Trash2,
  Mail,
  Eye,
  EyeOff,
  Star,
  Save,
} from 'lucide-react';
import { Card, Button, Input, Toggle, Avatar } from '../components/ui';
import { useApp } from '../context/AppContext';

const profileTabs = [
  { id: 'profile', label: 'Hồ sơ', icon: User },
  { id: 'account', label: 'Tài khoản', icon: Shield },
  { id: 'appearance', label: 'Giao diện', icon: Palette },
  { id: 'notifications', label: 'Thông báo', icon: Bell },
];

export function Profile() {
  const { user, settings, updateSettings } = useApp();
  const [activeTab, setActiveTab] = useState('profile');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    bio: user?.bio || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  return (
    <div className="max-w-4xl mx-auto animate-fadeIn">
      {/* Sidebar Tabs */}
      <div className="flex gap-8">
        <div className="w-48 shrink-0">
          <h1 className="text-xl font-bold text-white mb-2">Cài đặt</h1>
          <p className="text-sm text-gray-400 mb-6">Quản lý tài khoản cá nhân</p>

          <nav className="space-y-1">
            {profileTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-600/20 text-primary-400'
                    : 'text-gray-400 hover:bg-dark-700 hover:text-white'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-6">
          {activeTab === 'profile' && (
            <>
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Hồ sơ của tôi</h2>
                <p className="text-gray-400">Quản lý thông tin cá nhân và bảo mật tài khoản.</p>
              </div>

              {/* Avatar Section */}
              <Card>
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <Avatar
                      src={user?.avatar}
                      name={`${user?.firstName} ${user?.lastName}`}
                      size="xl"
                    />
                    <button className="absolute bottom-0 right-0 p-1.5 bg-dark-600 rounded-full hover:bg-dark-500 transition-colors">
                      <Camera className="w-4 h-4 text-gray-400" />
                    </button>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      {user?.firstName} {user?.lastName}
                    </h3>
                    <p className="text-gray-400">{user?.email}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                      <span className="text-sm text-yellow-400">Thành viên Pro</span>
                    </div>
                  </div>
                  <div className="ml-auto flex gap-2">
                    <Button variant="outline" size="sm">Thay đổi ảnh</Button>
                    <Button variant="ghost" size="sm">Xóa ảnh</Button>
                  </div>
                </div>
              </Card>

              {/* Personal Info */}
              <Card>
                <div className="flex items-center gap-2 mb-6">
                  <div className="p-2 bg-primary-500/10 rounded-lg">
                    <User className="w-4 h-4 text-primary-400" />
                  </div>
                  <h3 className="font-semibold text-white">Thông tin cá nhân</h3>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Họ"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    />
                    <Input
                      label="Tên"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    />
                  </div>

                  <Input
                    label="Email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    icon={<Mail className="w-5 h-5" />}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Tiểu sử</label>
                    <div className="relative">
                      <textarea
                        rows={3}
                        value={formData.bio}
                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                        maxLength={500}
                        className="w-full bg-dark-700 border border-dark-500 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                        placeholder="Giới thiệu về bản thân..."
                      />
                      <span className="absolute bottom-2 right-3 text-xs text-gray-500">
                        {formData.bio.length} / 500 ký tự
                      </span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Notification Settings */}
              <Card>
                <div className="flex items-center gap-2 mb-6">
                  <div className="p-2 bg-yellow-500/10 rounded-lg">
                    <Bell className="w-4 h-4 text-yellow-400" />
                  </div>
                  <h3 className="font-semibold text-white">Cài đặt thông báo</h3>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-white">Thông báo qua Email</p>
                      <p className="text-sm text-gray-400">Nhận email về hoạt động tài khoản và cập nhật bảo mật.</p>
                    </div>
                    <Toggle
                      checked={settings.emailNotifications}
                      onChange={(checked) => updateSettings({ emailNotifications: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-white">Cập nhật công việc</p>
                      <p className="text-sm text-gray-400">Nhận thông báo khi có nhiệm vụ mới được giao.</p>
                    </div>
                    <Toggle
                      checked={settings.pushNotifications}
                      onChange={(checked) => updateSettings({ pushNotifications: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-white">Tin nhắn marketing</p>
                      <p className="text-sm text-gray-400">Nhận tin tức về tính năng mới và khuyến mãi.</p>
                    </div>
                    <Toggle
                      checked={settings.marketingEmails}
                      onChange={(checked) => updateSettings({ marketingEmails: checked })}
                    />
                  </div>
                </div>
              </Card>

              {/* Security */}
              <Card>
                <div className="flex items-center gap-2 mb-6">
                  <div className="p-2 bg-green-500/10 rounded-lg">
                    <Shield className="w-4 h-4 text-green-400" />
                  </div>
                  <h3 className="font-semibold text-white">Bảo mật & Mật khẩu</h3>
                </div>

                <div className="space-y-4">
                  <Input
                    label="Mật khẩu hiện tại"
                    type={showCurrentPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={formData.currentPassword}
                    onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                    rightIcon={
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="text-gray-500 hover:text-white"
                      >
                        {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    }
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Mật khẩu mới"
                      type={showNewPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={formData.newPassword}
                      onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                    />
                    <Input
                      label="Xác nhận mật khẩu mới"
                      type={showNewPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    />
                  </div>

                  <div className="flex items-center justify-between py-3 px-4 bg-dark-700 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <Shield className="w-4 h-4 text-blue-400" />
                      </div>
                      <div>
                        <p className="font-medium text-white">Xác thực 2 yếu tố (2FA)</p>
                        <p className="text-sm text-gray-400">Tăng cường bảo mật cho tài khoản của bạn.</p>
                      </div>
                    </div>
                    <button className="text-primary-400 hover:text-primary-300 text-sm font-medium">
                      Thiết lập
                    </button>
                  </div>
                </div>
              </Card>

              {/* Save Buttons */}
              <div className="flex justify-end gap-3">
                <Button variant="outline">Hủy bỏ</Button>
                <Button variant="primary" icon={<Save className="w-4 h-4" />}>
                  Lưu thay đổi
                </Button>
              </div>

              {/* Danger Zone */}
              <Card className="border-red-500/30">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-red-400">Xóa tài khoản</h3>
                    <p className="text-sm text-gray-400 mt-1">
                      Hành động này sẽ xóa vĩnh viễn dữ liệu của bạn và không thể hoàn tác.
                    </p>
                  </div>
                  <Button variant="danger" icon={<Trash2 className="w-4 h-4" />}>
                    Xóa tài khoản của tôi
                  </Button>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}





