import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react';
import { Button } from './Button';

interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  type?: 'error' | 'connection';
}

export function ErrorMessage({ 
  title = 'Đã xảy ra lỗi', 
  message, 
  onRetry,
  type = 'error'
}: ErrorMessageProps) {
  const Icon = type === 'connection' ? WifiOff : AlertCircle;
  
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="bg-red-500/10 p-4 rounded-full mb-4">
        <Icon className="w-12 h-12 text-red-500" />
      </div>
      <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
      <p className="text-gray-400 text-center max-w-md mb-6">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="primary">
          <RefreshCw className="w-4 h-4 mr-2" />
          Thử lại
        </Button>
      )}
    </div>
  );
}

export function ConnectionError({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="fixed inset-0 bg-dark-900 flex items-center justify-center z-50">
      <div className="text-center max-w-lg px-6">
        <div className="bg-red-500/10 p-6 rounded-full mb-6 inline-block">
          <WifiOff className="w-16 h-16 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Không thể kết nối đến Server</h2>
        <p className="text-gray-400 mb-6">
          Vui lòng kiểm tra:
        </p>
        <ul className="text-gray-400 text-left mb-8 space-y-2">
          <li className="flex items-start">
            <span className="text-primary-500 mr-2">•</span>
            Backend server đang chạy tại <code className="text-primary-400">localhost:3001</code>
          </li>
          <li className="flex items-start">
            <span className="text-primary-500 mr-2">•</span>
            SQL Server Docker container đang hoạt động
          </li>
          <li className="flex items-start">
            <span className="text-primary-500 mr-2">•</span>
            Kết nối mạng ổn định
          </li>
        </ul>
        {onRetry && (
          <Button onClick={onRetry} variant="primary" size="lg">
            <RefreshCw className="w-5 h-5 mr-2" />
            Thử kết nối lại
          </Button>
        )}
      </div>
    </div>
  );
}





