import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Bell,
  Link,
  Database,
  Globe,
  Moon,
  Sun,
  Monitor,
  Check,
  Download,
  Trash2,
} from 'lucide-react';
import { Card, Button, Toggle, Select } from '../components/ui';
import { useApp } from '../context/AppContext';

const settingsTabs = [
  { id: 'general', label: 'Chung', icon: SettingsIcon },
  { id: 'notifications', label: 'Thông báo', icon: Bell },
  { id: 'integrations', label: 'Tích hợp', icon: Link },
  { id: 'data', label: 'Dữ liệu', icon: Database },
];

export function Settings() {
  const { settings, updateSettings } = useApp();
  const [activeTab, setActiveTab] = useState('general');
  const [theme, setTheme] = useState<'system' | 'dark' | 'light'>('dark');

  return (
    <div className="max-w-4xl mx-auto animate-fadeIn">
      {/* Breadcrumb */}
      <div className="text-sm text-gray-400 mb-4">
        <span>Trang chủ</span>
        <span className="mx-2">/</span>
        <span className="text-white">Cài đặt</span>
      </div>

      <div className="flex gap-8">
        {/* Sidebar */}
        <div className="w-48 shrink-0">
          <h1 className="text-xl font-bold text-white mb-2">Cài đặt</h1>
          <p className="text-sm text-gray-400 mb-6">Quản lý tài khoản của bạn</p>

          <nav className="space-y-1">
            {settingsTabs.map((tab) => (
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

        {/* Content */}
        <div className="flex-1 space-y-6">
          {activeTab === 'general' && (
            <>
              {/* Language & Region */}
              <Card>
                <h2 className="text-lg font-semibold text-white mb-4">Giao diện & Ngôn ngữ</h2>
                <p className="text-sm text-gray-400 mb-6">Tùy chỉnh giao diện và khu vực của ứng dụng.</p>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-300">Ngôn ngữ</span>
                    <div className="w-64">
                      <Select
                        options={[
                          { value: 'vi', label: 'Tiếng Việt (Vietnam)' },
                          { value: 'en', label: 'English (US)' },
                          { value: 'ja', label: '日本語' },
                        ]}
                        value={settings.language}
                        onChange={(e) => updateSettings({ language: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-gray-300">Múi giờ</span>
                    <div className="w-64">
                      <Select
                        options={[
                          { value: 'Asia/Ho_Chi_Minh', label: '(GMT+07:00) Bangkok, Hanoi, Jakarta' },
                          { value: 'Asia/Tokyo', label: '(GMT+09:00) Tokyo' },
                          { value: 'America/New_York', label: '(GMT-05:00) New York' },
                        ]}
                        value={settings.timezone}
                        onChange={(e) => updateSettings({ timezone: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Theme */}
                <div className="mt-6">
                  <span className="text-gray-300 block mb-3">Chủ đề giao diện</span>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { id: 'system', label: 'Hệ thống', icon: Monitor },
                      { id: 'dark', label: 'Chế độ tối', icon: Moon },
                      { id: 'light', label: 'Chế độ sáng', icon: Sun },
                    ].map((option) => (
                      <button
                        key={option.id}
                        onClick={() => setTheme(option.id as any)}
                        className={`relative p-4 rounded-xl border transition-all ${
                          theme === option.id
                            ? 'border-primary-500 bg-primary-500/10'
                            : 'border-dark-500 hover:border-dark-400 bg-dark-700'
                        }`}
                      >
                        {theme === option.id && (
                          <div className="absolute top-2 right-2 w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                        <div className="h-12 bg-dark-600 rounded-lg mb-2 flex items-center justify-center">
                          <option.icon className="w-5 h-5 text-gray-400" />
                        </div>
                        <p className="text-sm text-center text-white">{option.label}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
            </>
          )}

          {activeTab === 'notifications' && (
            <Card>
              <h2 className="text-lg font-semibold text-white mb-2">Thông báo</h2>
              <p className="text-sm text-gray-400 mb-6">Quản lý cách chúng tôi liên lạc với bạn.</p>

              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 border-b border-dark-600">
                  <div>
                    <p className="font-medium text-white">Thông báo qua Email</p>
                    <p className="text-sm text-gray-400">Nhận tổng hợp hàng ngày và các cập nhật quan trọng.</p>
                  </div>
                  <Toggle
                    checked={settings.emailNotifications}
                    onChange={(checked) => updateSettings({ emailNotifications: checked })}
                  />
                </div>

                <div className="flex items-center justify-between py-3 border-b border-dark-600">
                  <div>
                    <p className="font-medium text-white">Thông báo trên màn hình</p>
                    <p className="text-sm text-gray-400">Hiển thị popup khi có nhiệm vụ mới được giao.</p>
                  </div>
                  <Toggle
                    checked={settings.pushNotifications}
                    onChange={(checked) => updateSettings({ pushNotifications: checked })}
                  />
                </div>

                <div className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium text-white">Tần suất báo cáo</p>
                    <p className="text-sm text-gray-400">Bao lâu chúng tôi nên gửi email tổng kết.</p>
                  </div>
                  <div className="w-32">
                    <Select
                      options={[
                        { value: 'daily', label: 'Hàng ngày' },
                        { value: 'weekly', label: 'Hàng tuần' },
                        { value: 'monthly', label: 'Hàng tháng' },
                      ]}
                      defaultValue="daily"
                    />
                  </div>
                </div>
              </div>
            </Card>
          )}

          {activeTab === 'integrations' && (
            <Card>
              <h2 className="text-lg font-semibold text-white mb-2">Tích hợp</h2>
              <p className="text-sm text-gray-400 mb-6">Kết nối ứng dụng với các công cụ làm việc khác.</p>

              <div className="grid grid-cols-2 gap-4">
                {/* Google Drive */}
                <div className="bg-dark-700 border border-dark-600 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-dark-600 rounded-xl flex items-center justify-center">
                        <svg className="w-6 h-6" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium text-white">Google Drive</p>
                        <p className="text-xs text-gray-500">Lưu trữ tài liệu</p>
                      </div>
                    </div>
                    <span className="text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded-full">Đã kết nối</span>
                  </div>
                  <p className="text-sm text-gray-400 mb-3">
                    Tự động đồng bộ hóa các tệp đính kèm trong nhiệm vụ vào thư mục dự án.
                  </p>
                  <Button variant="outline" size="sm" className="w-full">Cấu hình</Button>
                </div>

                {/* Slack */}
                <div className="bg-dark-700 border border-dark-600 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-dark-600 rounded-xl flex items-center justify-center text-lg">
                        💬
                      </div>
                      <div>
                        <p className="font-medium text-white">Slack</p>
                        <p className="text-xs text-gray-500">Giao tiếp</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400 bg-dark-600 px-2 py-1 rounded-full">Chưa kết nối</span>
                  </div>
                  <p className="text-sm text-gray-400 mb-3">
                    Nhận thông báo cập nhật nhiệm vụ trực tiếp trong các kênh Slack của team.
                  </p>
                  <Button variant="primary" size="sm" className="w-full">Kết nối</Button>
                </div>
              </div>
            </Card>
          )}

          {activeTab === 'data' && (
            <Card>
              <h2 className="text-lg font-semibold text-white mb-2">Quản lý dữ liệu</h2>
              <p className="text-sm text-gray-400 mb-6">Xuất dữ liệu cá nhân hoặc xóa tài khoản vĩnh viễn.</p>

              <div className="space-y-4">
                <div className="flex items-center justify-between py-4 border-b border-dark-600">
                  <div>
                    <p className="font-medium text-white">Xuất dữ liệu</p>
                    <p className="text-sm text-gray-400">Tải xuống bản sao lưu của tất cả các nhiệm vụ và dự án (JSON).</p>
                  </div>
                  <Button variant="outline" size="sm" icon={<Download className="w-4 h-4" />}>
                    Tải về
                  </Button>
                </div>

                <div className="flex items-center justify-between py-4">
                  <div>
                    <p className="font-medium text-red-400">Xóa tài khoản</p>
                    <p className="text-sm text-gray-400">Hành động này không thể hoàn tác. Tất cả dữ liệu sẽ bị xóa.</p>
                  </div>
                  <Button variant="danger" size="sm" icon={<Trash2 className="w-4 h-4" />}>
                    Xóa tài khoản
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Save Button */}
          <div className="flex items-center justify-end gap-4 pt-4">
            <span className="text-sm text-gray-500">Đã lưu thay đổi nháp</span>
            <Button variant="outline">Hủy bỏ</Button>
            <Button variant="primary">Lưu thay đổi</Button>
          </div>
        </div>
      </div>
    </div>
  );
}





