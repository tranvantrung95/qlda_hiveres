import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Settings, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';

export function Header() {
  const { user, notifications, unreadCount, sidebarCollapsed } = useApp();
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  return (
    <header
      className={`
        fixed top-0 right-0 h-16 bg-dark-800/80 backdrop-blur-lg border-b border-dark-600
        flex items-center justify-end px-6 z-30
        transition-all duration-300
        ${sidebarCollapsed ? 'left-20' : 'left-64'}
      `}
    >
      {/* Right Actions */}
      <div className="flex items-center gap-4">
        {/* Add New Button */}
        <Button
          variant="primary"
          size="md"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => navigate('/projects/new')}
        >
          Việc mới
        </Button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-xl bg-dark-700 hover:bg-dark-600 transition-colors"
          >
            <Bell className="w-5 h-5 text-gray-400" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-xs text-white font-medium">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-dark-800 border border-dark-600 rounded-xl shadow-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-dark-600">
                <h3 className="font-semibold text-white">Thông báo</h3>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.slice(0, 5).map((notification) => (
                  <div
                    key={notification.id}
                    className={`px-4 py-3 hover:bg-dark-700 cursor-pointer ${!notification.read ? 'bg-primary-500/5' : ''}`}
                  >
                    <p className="text-sm font-medium text-white">{notification.title}</p>
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{notification.message}</p>
                  </div>
                ))}
              </div>
              <button
                onClick={() => {
                  setShowNotifications(false);
                  navigate('/notifications');
                }}
                className="w-full px-4 py-3 text-sm text-primary-400 hover:bg-dark-700 border-t border-dark-600"
              >
                Xem tất cả thông báo
              </button>
            </div>
          )}
        </div>

        {/* Settings */}
        <button
          onClick={() => navigate('/settings')}
          className="p-2 rounded-xl bg-dark-700 hover:bg-dark-600 transition-colors"
        >
          <Settings className="w-5 h-5 text-gray-400" />
        </button>

        {/* User Avatar */}
        {user && (
          <button
            onClick={() => navigate('/profile')}
            className="hover:ring-2 hover:ring-primary-500 rounded-full transition-all"
          >
            <Avatar
              src={user.avatar}
              name={`${user.firstName} ${user.lastName}`}
              size="md"
            />
          </button>
        )}
      </div>
    </header>
  );
}





