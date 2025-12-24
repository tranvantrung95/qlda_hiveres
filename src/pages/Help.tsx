import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Rocket,
  CheckCircle2,
  CreditCard,
  User,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Mail,
  ArrowRight,
  Bell,
  Settings,
} from 'lucide-react';
import { Card, Button, Input, Select } from '../components/ui';

const categories = [
  { id: 'getting-started', label: 'Bắt đầu', icon: Rocket, description: 'Hướng dẫn thiết lập tài khoản và tạo dự án đầu tiên của bạn.' },
  { id: 'tasks', label: 'Quản lý tác vụ', icon: CheckCircle2, description: 'Cách tạo, gán và theo dõi tiến độ công việc hiệu quả.' },
  { id: 'billing', label: 'Thanh toán', icon: CreditCard, description: 'Quản lý gói đăng ký, hóa đơn và phương thức thanh toán.' },
  { id: 'account', label: 'Tài khoản', icon: User, description: 'Bảo mật, đăng nhập và quản lý thông tin cá nhân.' },
];

const faqs = [
  { question: 'Làm thế nào để tôi thay đổi mật khẩu?', answer: 'Vào Cài đặt > Bảo mật & Mật khẩu > Nhập mật khẩu hiện tại và mật khẩu mới > Lưu thay đổi.' },
  { question: 'Tôi có thể đồng bộ hóa với Google Calendar không?', answer: 'Có, bạn có thể kết nối Google Calendar trong phần Cài đặt > Tích hợp > Google Calendar.' },
  { question: 'Làm sao để thêm thành viên vào dự án?', answer: 'Mở dự án > Click vào biểu tượng "+" bên cạnh danh sách thành viên > Nhập email và gửi lời mời.' },
  { question: 'Chính sách hoàn tiền như thế nào?', answer: 'Chúng tôi cung cấp hoàn tiền 100% trong vòng 14 ngày đầu tiên nếu bạn không hài lòng với dịch vụ.' },
];

export function Help() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [contactForm, setContactForm] = useState({
    email: '',
    category: '',
    message: '',
  });

  return (
    <div className="max-w-4xl mx-auto animate-fadeIn">
      {/* Breadcrumb */}
      <div className="text-sm text-gray-400 mb-4">
        <span>Trang chủ</span>
        <span className="mx-2">/</span>
        <span className="text-white">Trung tâm hỗ trợ</span>
      </div>

      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-white mb-2">Trung tâm Hỗ trợ</h1>
        <p className="text-gray-400">Chúng tôi có thể giúp gì cho bạn hôm nay?</p>
      </div>

      {/* Search */}
      <div className="max-w-2xl mx-auto mb-12">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
          <input
            type="text"
            placeholder="Tìm kiếm câu hỏi, chủ đề hoặc từ khóa..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-dark-700 border border-dark-500 rounded-2xl pl-12 pr-4 py-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 text-lg"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="mb-12">
        <h2 className="text-lg font-semibold text-white mb-4">Duyệt theo chủ đề</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((category) => (
            <Card key={category.id} hover className="cursor-pointer">
              <div className="p-2 bg-primary-500/10 rounded-xl w-fit mb-3">
                <category.icon className="w-5 h-5 text-primary-400" />
              </div>
              <h3 className="font-semibold text-white mb-1">{category.label}</h3>
              <p className="text-sm text-gray-400">{category.description}</p>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* FAQs */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Câu hỏi thường gặp</h2>
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <Card key={index} padding="none">
                <button
                  onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                  className="w-full flex items-center justify-between p-4 text-left"
                >
                  <span className="font-medium text-white">{faq.question}</span>
                  {expandedFaq === index ? (
                    <ChevronUp className="w-5 h-5 text-gray-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400 shrink-0" />
                  )}
                </button>
                {expandedFaq === index && (
                  <div className="px-4 pb-4 pt-0">
                    <p className="text-gray-400 text-sm">{faq.answer}</p>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* Contact */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Vẫn cần trợ giúp?</h2>

          {/* Contact Options */}
          <div className="space-y-3 mb-6">
            <Card className="flex items-center gap-4">
              <div className="p-2 bg-primary-500/10 rounded-xl">
                <MessageSquare className="w-5 h-5 text-primary-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-white">Chat trực tuyến</h3>
                <p className="text-sm text-gray-400">Trò chuyện với đội ngũ hỗ trợ của chúng tôi.</p>
              </div>
              <button className="text-primary-400 hover:text-primary-300 text-sm flex items-center gap-1">
                Bắt đầu chat <ArrowRight className="w-4 h-4" />
              </button>
            </Card>

            <Card className="flex items-center gap-4">
              <div className="p-2 bg-blue-500/10 rounded-xl">
                <Mail className="w-5 h-5 text-blue-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-white">Gửi email</h3>
                <p className="text-sm text-gray-400">Chúng tôi thường phản hồi trong vòng 24h.</p>
              </div>
              <a href="mailto:support@taskflow.com" className="text-primary-400 hover:text-primary-300 text-sm">
                support@taskflow.com
              </a>
            </Card>
          </div>

          {/* Quick Contact Form */}
          <Card>
            <h3 className="font-semibold text-white mb-4">Gửi yêu cầu nhanh</h3>
            <div className="space-y-4">
              <Input
                placeholder="Email của bạn"
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              />
              <Select
                options={[
                  { value: '', label: 'Chọn loại vấn đề' },
                  { value: 'technical', label: 'Vấn đề kỹ thuật' },
                  { value: 'billing', label: 'Thanh toán' },
                  { value: 'feature', label: 'Yêu cầu tính năng' },
                  { value: 'other', label: 'Khác' },
                ]}
                value={contactForm.category}
                onChange={(e) => setContactForm({ ...contactForm, category: e.target.value })}
              />
              <textarea
                placeholder="Mô tả vấn đề..."
                rows={3}
                value={contactForm.message}
                onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                className="w-full bg-dark-700 border border-dark-500 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              />
              <Button variant="primary" className="w-full" icon={<ArrowRight className="w-4 h-4" />}>
                Gửi yêu cầu
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-sm text-gray-500 mt-12 pt-8 border-t border-dark-600">
        © 2023 TaskFlow. All rights reserved.
      </div>
    </div>
  );
}





