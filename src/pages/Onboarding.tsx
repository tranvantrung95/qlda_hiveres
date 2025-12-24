import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  ChevronLeft,
  ArrowRight,
  Building,
  Rocket,
  Check,
  Sun,
  Moon,
  Monitor,
  Lightbulb,
  HelpCircle,
} from 'lucide-react';
import { Button, Input } from '../components/ui';

const steps = [
  { id: 'account', label: 'Tài khoản', description: 'Thông tin cá nhân & ảnh' },
  { id: 'workspace', label: 'Không gian làm việc', description: 'Thiết lập dự án đầu tiên' },
  { id: 'invite', label: 'Mời đội nhóm', description: 'Mời thành viên' },
  { id: 'complete', label: 'Hoàn tất', description: '' },
];

export function Onboarding() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [workspaceName, setWorkspaceName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>('dark');

  const progress = (currentStep / steps.length) * 100;

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    } else {
      navigate('/');
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-dark-900 flex">
      {/* Left Sidebar */}
      <div className="w-80 bg-dark-800 border-r border-dark-600 p-6 flex flex-col">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
            <CheckSquare className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-white">TaskMaster</span>
        </div>

        {/* Steps */}
        <div className="space-y-2 flex-1">
          {steps.map((step, index) => {
            const stepNumber = index + 1;
            const isActive = stepNumber === currentStep;
            const isCompleted = stepNumber < currentStep;

            return (
              <div
                key={step.id}
                className={`flex items-start gap-3 p-3 rounded-xl transition-colors ${
                  isActive ? 'bg-dark-700' : ''
                }`}
              >
                <div className={`
                  w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5
                  ${isCompleted ? 'bg-primary-600' : isActive ? 'bg-primary-600/30 border-2 border-primary-600' : 'bg-dark-600'}
                `}>
                  {isCompleted ? (
                    <Check className="w-4 h-4 text-white" />
                  ) : (
                    <span className={`text-xs font-medium ${isActive ? 'text-primary-400' : 'text-gray-500'}`}>
                      {stepNumber}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <p className={`font-medium ${isActive ? 'text-primary-400' : isCompleted ? 'text-white' : 'text-gray-500'}`}>
                    {step.label}
                  </p>
                  {step.description && (
                    <p className="text-xs text-gray-500 mt-0.5">{step.description}</p>
                  )}
                </div>
                {stepNumber < steps.length - 1 && (
                  <div className="absolute left-[26px] top-[36px] w-0.5 h-8 bg-dark-600" />
                )}
              </div>
            );
          })}
        </div>

        {/* Tip Box */}
        <div className="bg-dark-700 rounded-xl p-4 border border-dark-600">
          <div className="flex items-center gap-2 text-primary-400 mb-2">
            <Lightbulb className="w-4 h-4" />
            <span className="text-sm font-medium">MẸO NHỎ</span>
          </div>
          <p className="text-sm text-gray-400">
            Bạn có thể tạo nhiều không gian làm việc sau này. Hiện tại, hãy tập trung vào dự án quan trọng nhất của bạn.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Progress Bar */}
        <div className="p-6 flex items-center justify-end">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span>Đã hoàn thành {Math.round(progress)}%</span>
            <div className="w-24 h-2 bg-dark-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-600 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-xl">
            {currentStep === 1 && (
              <div className="animate-fadeIn">
                <h2 className="text-3xl font-bold text-white mb-2">Hoàn thiện hồ sơ của bạn</h2>
                <p className="text-gray-400 mb-8">Thông tin này giúp đội nhóm nhận diện bạn dễ dàng hơn.</p>

                <div className="space-y-6">
                  <div className="flex items-center gap-6">
                    <div className="w-24 h-24 rounded-2xl bg-dark-700 flex items-center justify-center border-2 border-dashed border-dark-500">
                      <span className="text-4xl text-gray-500">👤</span>
                    </div>
                    <div>
                      <Button variant="outline" size="sm">Tải ảnh lên</Button>
                      <p className="text-xs text-gray-500 mt-2">PNG, JPG tối đa 5MB</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Input label="Họ" placeholder="Nguyễn" />
                    <Input label="Tên" placeholder="Văn A" />
                  </div>

                  <Input label="Chức danh" placeholder="Product Manager" />
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="animate-fadeIn">
                <h2 className="text-3xl font-bold text-white mb-2">Thiết lập không gian của bạn</h2>
                <p className="text-gray-400 mb-8">
                  Hãy đặt tên cho không gian làm việc và dự án đầu tiên để bắt đầu quản lý công việc hiệu quả hơn.
                </p>

                <div className="space-y-6">
                  <Input
                    label="Tên Không gian làm việc"
                    placeholder="Ví dụ: Công ty Acme"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    icon={<Building className="w-5 h-5" />}
                  />

                  <Input
                    label="Tên dự án đầu tiên"
                    placeholder="Ví dụ: Ra mắt sản phẩm Q4"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    icon={<Rocket className="w-5 h-5" />}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-3">
                      Chọn giao diện ưa thích
                    </label>
                    <div className="grid grid-cols-3 gap-4">
                      {[
                        { id: 'dark', label: 'Tối (Mặc định)', icon: Moon },
                        { id: 'light', label: 'Sáng', icon: Sun },
                        { id: 'system', label: 'Hệ thống', icon: Monitor },
                      ].map((option) => (
                        <button
                          key={option.id}
                          onClick={() => setTheme(option.id as any)}
                          className={`
                            relative p-4 rounded-xl border-2 transition-all
                            ${theme === option.id
                              ? 'border-primary-500 bg-primary-500/10'
                              : 'border-dark-500 hover:border-dark-400 bg-dark-700'
                            }
                          `}
                        >
                          {theme === option.id && (
                            <div className="absolute top-2 right-2 w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center">
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          )}
                          <div className="h-16 bg-dark-600 rounded-lg mb-3 flex items-center justify-center">
                            <option.icon className="w-6 h-6 text-gray-400" />
                          </div>
                          <p className="text-sm font-medium text-center text-white">{option.label}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="animate-fadeIn">
                <h2 className="text-3xl font-bold text-white mb-2">Mời đội nhóm của bạn</h2>
                <p className="text-gray-400 mb-8">
                  Thêm thành viên để cùng nhau làm việc hiệu quả hơn.
                </p>

                <div className="space-y-4">
                  <Input
                    label="Email thành viên"
                    placeholder="email@example.com"
                    icon={<span className="text-gray-500">✉️</span>}
                  />
                  <Input
                    placeholder="email@example.com"
                    icon={<span className="text-gray-500">✉️</span>}
                  />
                  <Input
                    placeholder="email@example.com"
                    icon={<span className="text-gray-500">✉️</span>}
                  />

                  <button className="text-primary-400 text-sm hover:text-primary-300">
                    + Thêm email khác
                  </button>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="animate-fadeIn text-center">
                <div className="w-20 h-20 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Check className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-2">Hoàn tất!</h2>
                <p className="text-gray-400 mb-8">
                  Không gian làm việc của bạn đã sẵn sàng. Bắt đầu tạo công việc và quản lý dự án ngay bây giờ.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-dark-600">
          <div className="max-w-xl mx-auto flex items-center justify-between">
            <button
              onClick={handleBack}
              className={`flex items-center gap-2 text-gray-400 hover:text-white ${
                currentStep === 1 ? 'invisible' : ''
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-4">
              {currentStep < steps.length && (
                <button
                  onClick={handleSkip}
                  className="text-gray-400 hover:text-white"
                >
                  Bỏ qua bước này
                </button>
              )}
              <Button
                variant="primary"
                onClick={handleNext}
              >
                {currentStep === steps.length ? 'Bắt đầu sử dụng' : 'Tiếp tục'}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>

          <p className="text-center text-sm text-gray-500 mt-6">
            Bạn cần giúp đỡ?{' '}
            <a href="#" className="text-primary-400 hover:underline">Liên hệ hỗ trợ</a>
            {' '}hoặc xem{' '}
            <a href="#" className="text-primary-400 hover:underline">hướng dẫn nhanh</a>.
          </p>
        </div>
      </div>
    </div>
  );
}





