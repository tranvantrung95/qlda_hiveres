import React, { useState } from 'react';
import {
  Search,
  Bell,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Settings,
  Clock,
  ChevronDown,
  Trash2,
  Reply,
} from 'lucide-react';
import { Card, Button, Badge, Avatar, Input, Loading } from '../components/ui';
import { useApp } from '../context/AppContext';

const filterTabs = [
  { id: 'all', label: 'Tất cả', icon: Bell },
  { id: 'unread', label: 'Chưa đọc', icon: MessageSquare, count: 3 },
  { id: 'task', label: 'Công việc', icon: CheckCircle2 },
  { id: 'system', label: 'Hệ thống', icon: Settings },
  { id: 'deadline', label: 'Deadline', icon: Clock },
];

const sortOptions = [
  { id: 'newest', label: 'Mới nhất' },
  { id: 'priority', label: 'Độ ưu tiên cao' },
  { id: 'saved', label: 'Đã lưu' },
  { id: 'archived', label: 'Lưu trữ' },
];

export function Notifications() {
  const { notifications, markAsRead, markAllAsRead, unreadCount, members, isLoading } = useApp();
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeSort, setActiveSort] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'deadline':
        return { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-400/10' };
      case 'task_assigned':
        return { icon: CheckCircle2, color: 'text-blue-400', bg: 'bg-blue-400/10' };
      case 'system':
        return { icon: Settings, color: 'text-gray-400', bg: 'bg-gray-400/10' };
      case 'mention':
        return { icon: MessageSquare, color: 'text-purple-400', bg: 'bg-purple-400/10' };
      case 'task_completed':
        return { icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-400/10' };
      default:
        return { icon: Bell, color: 'text-gray-400', bg: 'bg-gray-400/10' };
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays === 1) return 'Hôm qua, ' + date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  };

  const groupedNotifications = {
    today: notifications.filter(n => {
      const date = new Date(n.createdAt);
      const today = new Date();
      return date.toDateString() === today.toDateString();
    }),
    yesterday: notifications.filter(n => {
      const date = new Date(n.createdAt);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      return date.toDateString() === yesterday.toDateString();
    }),
  };

  return (
    <div className="max-w-4xl mx-auto animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Trung tâm thông báo</h1>
          <p className="text-gray-400 mt-1">Theo dõi cập nhật công việc và các cảnh báo quan trọng từ hệ thống.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={markAllAsRead}>
            Đánh dấu tất cả đã đọc
          </Button>
          <Button variant="primary">Cài đặt thông báo</Button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Filters */}
        <div className="w-56 shrink-0">
          <div className="mb-4">
            <p className="text-sm font-medium text-gray-400 mb-2">BỘ LỌC</p>
            <p className="text-xs text-gray-500">Phân loại thông báo của bạn</p>
          </div>

          <nav className="space-y-1">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeFilter === tab.id
                    ? 'bg-primary-600/20 text-primary-400'
                    : 'text-gray-400 hover:bg-dark-700 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <tab.icon className="w-5 h-5" />
                  {tab.label}
                </div>
                {tab.count && (
                  <span className="px-2 py-0.5 text-xs bg-primary-600 text-white rounded-full">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="mt-8 pt-6 border-t border-dark-600">
            <button className="flex items-center gap-2 text-sm text-gray-400 hover:text-white">
              <Trash2 className="w-4 h-4" />
              Xóa tất cả đã đọc
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {/* Search & Sort */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                placeholder="Tìm kiếm thông báo, dự án hoặc người gửi..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-dark-700 border border-dark-500 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex items-center bg-dark-700 rounded-lg p-1">
              {sortOptions.slice(0, 4).map((option) => (
                <button
                  key={option.id}
                  onClick={() => setActiveSort(option.id)}
                  className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                    activeSort === option.id
                      ? 'bg-dark-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Today's Notifications */}
          {groupedNotifications.today.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center">
                <span className="bg-dark-600 h-px flex-1 mr-3"></span>
                HÔM NAY
                <span className="bg-dark-600 h-px flex-1 ml-3"></span>
              </h3>

              <div className="space-y-3">
                {groupedNotifications.today.map((notification) => {
                  const iconConfig = getNotificationIcon(notification.type);
                  const IconComponent = iconConfig.icon;

                  return (
                    <Card
                      key={notification.id}
                      className={`${!notification.read ? 'bg-primary-500/5 border-primary-500/20' : ''}`}
                      onClick={() => markAsRead(notification.id)}
                    >
                      <div className="flex gap-4">
                        <div className={`p-2 rounded-xl shrink-0 ${iconConfig.bg}`}>
                          <IconComponent className={`w-5 h-5 ${iconConfig.color}`} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="font-medium text-white">{notification.title}</p>
                              <p className="text-sm text-gray-400 mt-1">{notification.message}</p>
                            </div>
                            <span className="text-xs text-gray-500 shrink-0">
                              {formatTime(notification.createdAt)}
                            </span>
                          </div>

                          {/* Action Buttons */}
                          {notification.type === 'deadline' && (
                            <div className="flex items-center gap-2 mt-3">
                              <Button variant="primary" size="sm">Nộp báo cáo ngay</Button>
                              <Button variant="ghost" size="sm">Xem chi tiết</Button>
                            </div>
                          )}

                          {notification.type === 'task_assigned' && (
                            <div className="flex items-center gap-2 mt-3">
                              <Button variant="outline" size="sm">Xem công việc</Button>
                              <Button variant="ghost" size="sm">Đánh dấu đã đọc</Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* Yesterday's Notifications */}
          {groupedNotifications.yesterday.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center">
                <span className="bg-dark-600 h-px flex-1 mr-3"></span>
                HÔM QUA
                <span className="bg-dark-600 h-px flex-1 ml-3"></span>
              </h3>

              <div className="space-y-3">
                {groupedNotifications.yesterday.map((notification) => {
                  const iconConfig = getNotificationIcon(notification.type);
                  const IconComponent = iconConfig.icon;
                  const sender = members.find(m => notification.message?.includes(m.firstName));

                  return (
                    <Card key={notification.id}>
                      <div className="flex gap-4">
                        {sender ? (
                          <Avatar src={sender.avatar} name={`${sender.firstName} ${sender.lastName}`} size="md" />
                        ) : (
                          <div className={`p-2 rounded-xl shrink-0 ${iconConfig.bg}`}>
                            <IconComponent className={`w-5 h-5 ${iconConfig.color}`} />
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="font-medium text-white">{notification.title}</p>
                              <p className="text-sm text-gray-400 mt-1">{notification.message}</p>
                            </div>
                            <span className="text-xs text-gray-500 shrink-0">
                              {formatTime(notification.createdAt)}
                            </span>
                          </div>

                          {notification.type === 'mention' && (
                            <div className="mt-3 p-3 bg-dark-700 rounded-lg">
                              <p className="text-sm text-gray-300 italic">"File: Design_System_v2.fig"</p>
                            </div>
                          )}

                          {notification.type === 'mention' && (
                            <button className="flex items-center gap-2 text-sm text-gray-400 hover:text-white mt-2">
                              <Reply className="w-4 h-4" />
                              Trả lời
                            </button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* Load More */}
          <div className="text-center pt-4">
            <button className="text-gray-400 hover:text-white flex items-center justify-center gap-2 mx-auto">
              Xem thêm thông báo cũ
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}





