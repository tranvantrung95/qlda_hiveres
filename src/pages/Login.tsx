import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, CheckSquare, ArrowRight, Star, User, AlertCircle } from 'lucide-react';
import { Button, Input } from '../components/ui';
import { useApp } from '../context/AppContext';
import { authAPI } from '../services/api';

export function Login() {
  const navigate = useNavigate();
  const { login } = useApp();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        // Login
        await login(email, password);
        navigate('/');
      } else {
        // Register
        if (!firstName || !lastName) {
          setError('Vui lòng điền đầy đủ họ và tên');
          setLoading(false);
          return;
        }
        
        const result = await authAPI.register({
          email,
          password,
          firstName,
          lastName,
        });
        
        if (result.success) {
          // Auto login after register
          await login(email, password);
          navigate('/');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Đã xảy ra lỗi. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await authAPI.forgotPassword(forgotEmail);
      setForgotSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Không thể gửi email khôi phục');
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password Modal
  if (showForgotPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 bg-dark-900">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Quên mật khẩu?</h2>
            <p className="text-gray-400">
              Nhập email của bạn và chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu.
            </p>
          </div>

          {forgotSuccess ? (
            <div className="text-center">
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-6 mb-6">
                <CheckSquare className="w-12 h-12 text-green-500 mx-auto mb-3" />
                <p className="text-green-400">
                  Nếu email tồn tại, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu trong vài phút.
                </p>
              </div>
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowForgotPassword(false);
                  setForgotSuccess(false);
                  setForgotEmail('');
                }}
              >
                Quay lại đăng nhập
              </Button>
            </div>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <Input
                label="Email"
                type="email"
                placeholder="name@example.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                icon={<Mail className="w-5 h-5" />}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                loading={loading}
              >
                Gửi hướng dẫn
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                onClick={() => {
                  setShowForgotPassword(false);
                  setError('');
                }}
              >
                Quay lại
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex flex-col justify-center items-center w-1/2 bg-dark-800 p-12">
        <div className="max-w-md text-center">
          {/* Logo */}
          <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <CheckSquare className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-3xl font-bold text-white mb-4">
            Quản lý công việc,<br />nâng tầm hiệu suất.
          </h1>

          <p className="text-gray-400 mb-12">
            Tham gia cùng hàng ngàn chuyên gia đang sử dụng TaskFlow để tổ chức dự án và hoàn thành mục tiêu mỗi ngày.
          </p>

          {/* Testimonial */}
          <div className="bg-dark-700 rounded-2xl p-6 text-left border border-dark-600">
            <div className="flex gap-1 mb-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
              ))}
            </div>
            <p className="text-gray-300 mb-4">
              "Giao diện Dark Mode tuyệt đẹp giúp tôi tập trung cao độ vào ban đêm. Không thể thiếu nó cho công việc lập trình."
            </p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center">
                <span className="text-white font-medium">MH</span>
              </div>
              <div>
                <p className="font-medium text-white">Minh Hoàng</p>
                <p className="text-sm text-gray-500">Senior Developer</p>
              </div>
            </div>
          </div>

          {/* Demo hint */}
          <div className="mt-8 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-left">
            <p className="text-amber-400 text-sm font-medium mb-1">💡 Tài khoản demo:</p>
            <p className="text-gray-400 text-sm">Email: bui.h@example.com</p>
            <p className="text-gray-400 text-sm">Mật khẩu: 123456</p>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-dark-900">
        <div className="w-full max-w-md">
          <h2 className="text-3xl font-bold text-white mb-2">
            {isLogin ? 'Chào mừng trở lại' : 'Tạo tài khoản'}
          </h2>
          <p className="text-gray-400 mb-8">
            {isLogin ? 'Nhập thông tin đăng nhập của bạn để tiếp tục.' : 'Đăng ký để bắt đầu sử dụng TaskFlow.'}
          </p>

          {/* Toggle */}
          <div className="flex bg-dark-700 rounded-xl p-1 mb-8">
            <button
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isLogin ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Đăng nhập
            </button>
            <button
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                !isLogin ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Đăng ký
            </button>
          </div>

          {/* Error message */}
          {error && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name fields for registration */}
            {!isLogin && (
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Họ"
                  type="text"
                  placeholder="Nguyễn"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  icon={<User className="w-5 h-5" />}
                  required={!isLogin}
                />
                <Input
                  label="Tên"
                  type="text"
                  placeholder="Văn A"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required={!isLogin}
                />
              </div>
            )}

            <Input
              label="Email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<Mail className="w-5 h-5" />}
              required
            />

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-300">Mật khẩu</label>
                {isLogin && (
                  <button 
                    type="button" 
                    onClick={() => setShowForgotPassword(true)}
                    className="text-sm text-primary-400 hover:text-primary-300"
                  >
                    Quên mật khẩu?
                  </button>
                )}
              </div>
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={<Lock className="w-5 h-5" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-gray-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                }
                required
              />
              {!isLogin && (
                <p className="text-xs text-gray-500 mt-1">Mật khẩu phải có ít nhất 6 ký tự</p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              loading={loading}
            >
              {isLogin ? 'Đăng nhập' : 'Đăng ký'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-dark-600"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-dark-900 text-gray-500">HOẶC TIẾP TỤC VỚI</span>
            </div>
          </div>

          {/* Social Login */}
          <div className="grid grid-cols-2 gap-4">
            <button className="flex items-center justify-center gap-2 px-4 py-3 bg-dark-700 border border-dark-500 rounded-xl hover:bg-dark-600 transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span className="text-white font-medium">Google</span>
            </button>
            <button className="flex items-center justify-center gap-2 px-4 py-3 bg-dark-700 border border-dark-500 rounded-xl hover:bg-dark-600 transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#F25022" d="M1 1h10v10H1z"/>
                <path fill="#00A4EF" d="M1 13h10v10H1z"/>
                <path fill="#7FBA00" d="M13 1h10v10H13z"/>
                <path fill="#FFB900" d="M13 13h10v10H13z"/>
              </svg>
              <span className="text-white font-medium">Microsoft</span>
            </button>
          </div>

          {/* Footer */}
          <p className="mt-8 text-center text-sm text-gray-500">
            {isLogin ? 'Bạn chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
              className="text-primary-400 hover:text-primary-300"
            >
              {isLogin ? 'Đăng ký ngay' : 'Đăng nhập'}
            </button>
          </p>

          <p className="mt-4 text-center text-xs text-gray-600">
            Bằng việc tiếp tục, bạn đồng ý với{' '}
            <a href="#" className="text-gray-400 underline">Điều khoản</a>
            {' '}và{' '}
            <a href="#" className="text-gray-400 underline">Chính sách bảo mật</a>.
          </p>
        </div>
      </div>
    </div>
  );
}




