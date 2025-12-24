import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Filter,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  Trash2,
  Edit,
  Bell,
  Repeat,
  CheckCircle,
  Flag,
  CalendarDays,
} from 'lucide-react';
import { Card, Button, Badge, Modal, Input, Select } from '../components/ui';
import { useApp } from '../context/AppContext';
import { CalendarEvent } from '../types';

type ViewType = 'month' | 'week' | 'day';
type EventType = 'all' | 'meeting' | 'deadline' | 'reminder' | 'event' | 'task';

const eventTypeLabels: Record<string, string> = {
  all: 'Tất cả',
  meeting: 'Cuộc họp',
  deadline: 'Deadline',
  reminder: 'Nhắc nhở',
  event: 'Sự kiện',
  task: 'Công việc',
};

const eventTypeColors: Record<string, string> = {
  meeting: '#8b5cf6',
  deadline: '#ef4444',
  reminder: '#f59e0b',
  event: '#ec4899',
  task: '#22c55e',
};

const recurrenceLabels: Record<string, string> = {
  none: 'Không lặp',
  daily: 'Hàng ngày',
  weekly: 'Hàng tuần',
  monthly: 'Hàng tháng',
};

export function Calendar() {
  const { 
    calendarEvents, 
    addCalendarEvent, 
    updateCalendarEvent, 
    deleteCalendarEvent,
    members,
    projects,
    user 
  } = useApp();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<ViewType>('month');
  const [filterType, setFilterType] = useState<EventType>('all');
  const [showFilter, setShowFilter] = useState(false);
  
  // Modal states
  const [showEventModal, setShowEventModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'meeting' as CalendarEvent['type'],
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    isAllDay: false,
    location: '',
    participants: [] as string[],
    projectId: '',
    recurrence: 'none' as CalendarEvent['recurrence'],
    reminder: 15,
  });

  const monthNames = [
    'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
    'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
  ];

  const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  // Filter events
  const filteredEvents = useMemo(() => {
    if (filterType === 'all') return calendarEvents;
    return calendarEvents.filter(e => e.type === filterType);
  }, [calendarEvents, filterType]);

  // Get days for month view
  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();

    const days = [];
    
    // Previous month days
    for (let i = startingDay - 1; i >= 0; i--) {
      const prevDate = new Date(year, month, -i);
      days.push({ date: prevDate, isCurrentMonth: false });
    }
    
    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    
    // Next month days
    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }

    return days;
  };

  // Get week days
  const getWeekDays = () => {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      days.push(date);
    }
    return days;
  };

  // Get hours for day/week view
  const hours = Array.from({ length: 24 }, (_, i) => i);

  // Get events for a specific date
  const getEventsForDate = (date: Date) => {
    return filteredEvents.filter(event => {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      const dateStart = new Date(date);
      dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(date);
      dateEnd.setHours(23, 59, 59, 999);
      
      return eventStart <= dateEnd && eventEnd >= dateStart;
    });
  };

  // Get events for a specific hour
  const getEventsForHour = (date: Date, hour: number) => {
    return filteredEvents.filter(event => {
      if (event.isAllDay) return false;
      const eventStart = new Date(event.start);
      const eventDate = new Date(date);
      eventDate.setHours(0, 0, 0, 0);
      const eventDateEnd = new Date(date);
      eventDateEnd.setHours(23, 59, 59, 999);
      
      return eventStart >= eventDate && eventStart <= eventDateEnd && eventStart.getHours() === hour;
    });
  };

  // Navigation
  const navigate = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (view === 'month') {
        newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
      } else if (view === 'week') {
        newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
      } else {
        newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
      }
      return newDate;
    });
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get header text based on view
  const getHeaderText = () => {
    if (view === 'month') {
      return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    } else if (view === 'week') {
      const weekDays = getWeekDays();
      const start = weekDays[0];
      const end = weekDays[6];
      if (start.getMonth() === end.getMonth()) {
        return `${start.getDate()} - ${end.getDate()} ${monthNames[start.getMonth()]} ${start.getFullYear()}`;
      }
      return `${start.getDate()}/${start.getMonth() + 1} - ${end.getDate()}/${end.getMonth() + 1} ${end.getFullYear()}`;
    } else {
      return formatDate(currentDate);
    }
  };

  // Event handlers
  const handleDateClick = (date: Date) => {
    setIsEditing(false);
    resetForm();
    setFormData(prev => ({
      ...prev,
      startDate: date.toISOString().split('T')[0],
      endDate: date.toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '10:00',
    }));
    setShowEventModal(true);
  };

  const handleEventClick = (event: CalendarEvent, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedEvent(event);
    setShowDetailModal(true);
  };

  const handleEditEvent = () => {
    if (!selectedEvent) return;
    
    const startDate = new Date(selectedEvent.start);
    const endDate = new Date(selectedEvent.end);
    
    setFormData({
      title: selectedEvent.title,
      description: selectedEvent.description || '',
      type: selectedEvent.type,
      startDate: startDate.toISOString().split('T')[0],
      startTime: selectedEvent.isAllDay ? '' : `${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}`,
      endDate: endDate.toISOString().split('T')[0],
      endTime: selectedEvent.isAllDay ? '' : `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`,
      isAllDay: selectedEvent.isAllDay || false,
      location: selectedEvent.location || '',
      participants: selectedEvent.participants || [],
      projectId: selectedEvent.projectId || '',
      recurrence: selectedEvent.recurrence || 'none',
      reminder: selectedEvent.reminder || 15,
    });
    
    setIsEditing(true);
    setShowDetailModal(false);
    setShowEventModal(true);
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent) return;
    
    if (confirm('Bạn có chắc chắn muốn xóa sự kiện này?')) {
      try {
        await deleteCalendarEvent(selectedEvent.id);
        setShowDetailModal(false);
        setSelectedEvent(null);
      } catch (error) {
        console.error('Error deleting event:', error);
        alert('Có lỗi xảy ra khi xóa sự kiện');
      }
    }
  };

  const handleSaveEvent = async () => {
    if (!formData.title.trim()) {
      alert('Vui lòng nhập tiêu đề sự kiện');
      return;
    }

    setIsSaving(true);

    try {
      const startDateTime = formData.isAllDay
        ? new Date(formData.startDate)
        : new Date(`${formData.startDate}T${formData.startTime}`);
      
      const endDateTime = formData.isAllDay
        ? new Date(formData.endDate)
        : new Date(`${formData.endDate}T${formData.endTime}`);

      const eventData = {
        title: formData.title,
        description: formData.description,
        type: formData.type,
        startDate: startDateTime.toISOString(),
        endDate: endDateTime.toISOString(),
        color: eventTypeColors[formData.type],
        isAllDay: formData.isAllDay,
        location: formData.location,
        participants: formData.participants,
        projectId: formData.projectId || null,
        recurrence: formData.recurrence,
        reminder: formData.reminder,
      };

      if (isEditing && selectedEvent) {
        await updateCalendarEvent(selectedEvent.id, eventData);
      } else {
        await addCalendarEvent(eventData);
      }

      setShowEventModal(false);
      resetForm();
      setSelectedEvent(null);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving event:', error);
      alert('Có lỗi xảy ra khi lưu sự kiện');
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'meeting',
      startDate: '',
      startTime: '',
      endDate: '',
      endTime: '',
      isAllDay: false,
      location: '',
      participants: [],
      projectId: '',
      recurrence: 'none',
      reminder: 15,
    });
  };

  // Statistics
  const stats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const thisMonthEvents = calendarEvents.filter(e => {
      const eventDate = new Date(e.start);
      return eventDate.getMonth() === currentMonth && eventDate.getFullYear() === currentYear;
    });

    return {
      total: thisMonthEvents.length,
      meetings: thisMonthEvents.filter(e => e.type === 'meeting').length,
      deadlines: thisMonthEvents.filter(e => e.type === 'deadline').length,
      events: thisMonthEvents.filter(e => e.type === 'event').length,
      tasks: thisMonthEvents.filter(e => e.type === 'task').length,
      reminders: thisMonthEvents.filter(e => e.type === 'reminder').length,
    };
  }, [calendarEvents]);

  // Upcoming events (next 7 days)
  const upcomingEvents = useMemo(() => {
    const now = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    return filteredEvents
      .filter(e => {
        const eventStart = new Date(e.start);
        return eventStart >= now && eventStart <= nextWeek;
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
      .slice(0, 5);
  }, [filteredEvents]);

  const days = getDaysInMonth();
  const weekDays = getWeekDays();

  // Get participant names
  const getParticipantName = (id: string) => {
    const member = members.find(m => m.id === id);
    return member ? `${member.firstName} ${member.lastName}` : 'Unknown';
  };

  // Get project name
  const getProjectName = (id: string) => {
    const project = projects.find(p => p.id === id);
    return project?.name || 'Không có dự án';
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Lịch biểu</h1>
          <p className="text-gray-400 mt-1">Quản lý lịch trình công việc của bạn</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Button 
              variant="outline" 
              icon={<Filter className="w-4 h-4" />}
              onClick={() => setShowFilter(!showFilter)}
            >
              {filterType === 'all' ? 'Lọc' : eventTypeLabels[filterType]}
            </Button>
            {showFilter && (
              <div className="absolute right-0 mt-2 w-48 bg-dark-700 rounded-xl shadow-lg border border-dark-600 py-2 z-50">
                {(Object.keys(eventTypeLabels) as EventType[]).map(type => (
                  <button
                    key={type}
                    onClick={() => {
                      setFilterType(type);
                      setShowFilter(false);
                    }}
                    className={`w-full px-4 py-2 text-left text-sm hover:bg-dark-600 transition-colors flex items-center gap-2 ${
                      filterType === type ? 'text-primary-500' : 'text-gray-300'
                    }`}
                  >
                    {type !== 'all' && (
                      <span 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: eventTypeColors[type] }}
                      />
                    )}
                    {eventTypeLabels[type]}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button 
            variant="primary" 
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              resetForm();
              const today = new Date();
              setFormData(prev => ({
                ...prev,
                startDate: today.toISOString().split('T')[0],
                endDate: today.toISOString().split('T')[0],
                startTime: '09:00',
                endTime: '10:00',
              }));
              setIsEditing(false);
              setShowEventModal(true);
            }}
          >
            Thêm sự kiện
          </Button>
        </div>
      </div>

      {/* Calendar Card */}
      <Card padding="none">
        {/* Calendar Header */}
        <div className="flex items-center justify-between p-4 border-b border-dark-600">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('prev')}
              className="p-2 hover:bg-dark-600 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-400" />
            </button>
            <button
              onClick={() => navigate('next')}
              className="p-2 hover:bg-dark-600 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>
            <h2 className="text-lg font-semibold text-white min-w-[250px]">
              {getHeaderText()}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={goToToday} icon={<CalendarIcon className="w-4 h-4" />}>
              Hôm nay
            </Button>

            <div className="flex bg-dark-700 rounded-lg p-1">
              <button
                onClick={() => setView('month')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  view === 'month' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Tháng
              </button>
              <button
                onClick={() => setView('week')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  view === 'week' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Tuần
              </button>
              <button
                onClick={() => setView('day')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  view === 'day' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Ngày
              </button>
            </div>
          </div>
        </div>

        {/* Month View */}
        {view === 'month' && (
          <div className="grid grid-cols-7">
            {/* Day Headers */}
            {dayNames.map((day) => (
              <div
                key={day}
                className="p-3 text-center text-sm font-medium text-gray-500 border-b border-dark-600"
              >
                {day}
              </div>
            ))}

            {/* Days */}
            {days.map((day, index) => {
              const isToday = day.date.toDateString() === new Date().toDateString();
              const dayEvents = getEventsForDate(day.date);

              return (
                <div
                  key={index}
                  onClick={() => handleDateClick(day.date)}
                  className={`min-h-[120px] p-2 border-b border-r border-dark-600 cursor-pointer hover:bg-dark-700/50 transition-colors ${
                    !day.isCurrentMonth ? 'bg-dark-900/50' : ''
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-sm mb-1 ${
                      isToday
                        ? 'bg-primary-600 text-white font-medium'
                        : day.isCurrentMonth
                        ? 'text-white'
                        : 'text-gray-600'
                    }`}
                  >
                    {day.date.getDate()}
                  </span>

                  <div className="space-y-1">
                    {dayEvents.slice(0, 2).map((event) => (
                      <div
                        key={event.id}
                        onClick={(e) => handleEventClick(event, e)}
                        className="px-2 py-1 rounded text-xs font-medium truncate cursor-pointer hover:opacity-80 transition-opacity"
                        style={{ backgroundColor: event.color, color: 'white' }}
                      >
                        {event.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <p className="text-xs text-gray-500 pl-2">+{dayEvents.length - 2} thêm</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Week View */}
        {view === 'week' && (
          <div className="overflow-auto max-h-[600px]">
            {/* Day Headers */}
            <div className="grid grid-cols-8 sticky top-0 bg-dark-800 z-10 border-b border-dark-600">
              <div className="p-3 text-center text-sm font-medium text-gray-500 border-r border-dark-600 w-20" />
              {weekDays.map((day, index) => {
                const isToday = day.toDateString() === new Date().toDateString();
                return (
                  <div
                    key={index}
                    className={`p-3 text-center border-r border-dark-600 ${isToday ? 'bg-primary-600/20' : ''}`}
                  >
                    <p className="text-sm text-gray-500">{dayNames[index]}</p>
                    <p className={`text-lg font-medium ${isToday ? 'text-primary-500' : 'text-white'}`}>
                      {day.getDate()}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* All day events */}
            <div className="grid grid-cols-8 border-b border-dark-600">
              <div className="p-2 text-xs text-gray-500 border-r border-dark-600 text-center">
                Cả ngày
              </div>
              {weekDays.map((day, index) => {
                const allDayEvents = getEventsForDate(day).filter(e => e.isAllDay);
                return (
                  <div key={index} className="p-1 border-r border-dark-600 min-h-[50px]">
                    {allDayEvents.slice(0, 2).map(event => (
                      <div
                        key={event.id}
                        onClick={(e) => handleEventClick(event, e)}
                        className="px-1 py-0.5 rounded text-xs font-medium truncate cursor-pointer hover:opacity-80 mb-1"
                        style={{ backgroundColor: event.color, color: 'white' }}
                      >
                        {event.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

            {/* Hours */}
            {hours.map((hour) => (
              <div key={hour} className="grid grid-cols-8 border-b border-dark-600">
                <div className="p-2 text-xs text-gray-500 border-r border-dark-600 text-center">
                  {String(hour).padStart(2, '0')}:00
                </div>
                {weekDays.map((day, dayIndex) => {
                  const hourEvents = getEventsForHour(day, hour);
                  const isToday = day.toDateString() === new Date().toDateString();
                  return (
                    <div
                      key={dayIndex}
                      onClick={() => {
                        const clickedDate = new Date(day);
                        clickedDate.setHours(hour, 0, 0, 0);
                        handleDateClick(clickedDate);
                      }}
                      className={`p-1 border-r border-dark-600 min-h-[50px] cursor-pointer hover:bg-dark-700/50 transition-colors ${
                        isToday ? 'bg-primary-600/5' : ''
                      }`}
                    >
                      {hourEvents.map(event => (
                        <div
                          key={event.id}
                          onClick={(e) => handleEventClick(event, e)}
                          className="px-1 py-0.5 rounded text-xs font-medium truncate cursor-pointer hover:opacity-80"
                          style={{ backgroundColor: event.color, color: 'white' }}
                        >
                          {formatTime(event.start)} {event.title}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* Day View */}
        {view === 'day' && (
          <div className="overflow-auto max-h-[600px]">
            {/* All day events */}
            <div className="grid grid-cols-[80px_1fr] border-b border-dark-600">
              <div className="p-2 text-xs text-gray-500 border-r border-dark-600 text-center">
                Cả ngày
              </div>
              <div className="p-2 min-h-[60px]">
                {getEventsForDate(currentDate).filter(e => e.isAllDay).map(event => (
                  <div
                    key={event.id}
                    onClick={(e) => handleEventClick(event, e)}
                    className="px-2 py-1 rounded text-sm font-medium cursor-pointer hover:opacity-80 mb-1 inline-block mr-2"
                    style={{ backgroundColor: event.color, color: 'white' }}
                  >
                    {event.title}
                  </div>
                ))}
              </div>
            </div>

            {/* Hours */}
            {hours.map((hour) => {
              const hourEvents = getEventsForHour(currentDate, hour);
              const isCurrentHour = new Date().getHours() === hour && currentDate.toDateString() === new Date().toDateString();
              
              return (
                <div key={hour} className="grid grid-cols-[80px_1fr] border-b border-dark-600">
                  <div className={`p-2 text-xs border-r border-dark-600 text-center ${isCurrentHour ? 'text-primary-500 font-medium' : 'text-gray-500'}`}>
                    {String(hour).padStart(2, '0')}:00
                  </div>
                  <div
                    onClick={() => {
                      const clickedDate = new Date(currentDate);
                      clickedDate.setHours(hour, 0, 0, 0);
                      handleDateClick(clickedDate);
                    }}
                    className={`p-2 min-h-[60px] cursor-pointer hover:bg-dark-700/50 transition-colors ${
                      isCurrentHour ? 'bg-primary-600/10' : ''
                    }`}
                  >
                    {hourEvents.map(event => (
                      <div
                        key={event.id}
                        onClick={(e) => handleEventClick(event, e)}
                        className="px-3 py-2 rounded text-sm font-medium cursor-pointer hover:opacity-80"
                        style={{ backgroundColor: event.color, color: 'white' }}
                      >
                        <div className="font-medium">{event.title}</div>
                        <div className="text-xs opacity-80">
                          {formatTime(event.start)} - {formatTime(event.end)}
                          {event.location && ` • ${event.location}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Events */}
        <Card className="lg:col-span-2">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary-500" />
            Sự kiện sắp tới
          </h3>
          <div className="space-y-3">
            {upcomingEvents.length === 0 ? (
              <p className="text-gray-500 text-center py-4">Không có sự kiện nào trong 7 ngày tới</p>
            ) : (
              upcomingEvents.map((event) => (
                <div
                  key={event.id}
                  onClick={(e) => handleEventClick(event, e)}
                  className="flex items-center gap-4 p-3 bg-dark-700 rounded-xl cursor-pointer hover:bg-dark-600 transition-colors"
                >
                  <div
                    className="w-1 h-12 rounded-full flex-shrink-0"
                    style={{ backgroundColor: event.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-white truncate">{event.title}</p>
                      <Badge 
                        variant={event.type === 'deadline' ? 'error' : event.type === 'meeting' ? 'primary' : 'default'}
                        className="text-xs"
                      >
                        {eventTypeLabels[event.type]}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-400 mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(event.start).toLocaleDateString('vi-VN', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                        {!event.isAllDay && ` ${formatTime(event.start)}`}
                      </span>
                      {event.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {event.location}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge variant="default">
                    {event.isAllDay ? 'Cả ngày' : formatTime(event.start)}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Statistics */}
        <Card>
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <Flag className="w-5 h-5 text-primary-500" />
            Thống kê tháng này
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Tổng sự kiện</span>
              <span className="text-white font-medium">{stats.total}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: eventTypeColors.meeting }} />
                Cuộc họp
              </span>
              <span className="text-white font-medium">{stats.meetings}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: eventTypeColors.deadline }} />
                Deadline
              </span>
              <span className="text-white font-medium">{stats.deadlines}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: eventTypeColors.task }} />
                Công việc
              </span>
              <span className="text-white font-medium">{stats.tasks}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: eventTypeColors.event }} />
                Sự kiện nhóm
              </span>
              <span className="text-white font-medium">{stats.events}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: eventTypeColors.reminder }} />
                Nhắc nhở
              </span>
              <span className="text-white font-medium">{stats.reminders}</span>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-6 pt-4 border-t border-dark-600">
            <p className="text-sm text-gray-500 mb-2">Chú thích màu</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(eventTypeColors).map(([type, color]) => (
                <div key={type} className="flex items-center gap-2">
                  <span 
                    className="w-3 h-3 rounded"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-xs text-gray-400">{eventTypeLabels[type]}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Event Form Modal */}
      <Modal
        isOpen={showEventModal}
        onClose={() => {
          setShowEventModal(false);
          resetForm();
          setIsEditing(false);
        }}
        title={isEditing ? 'Chỉnh sửa sự kiện' : 'Thêm sự kiện mới'}
        size="lg"
      >
        <div className="space-y-4">
          <Input
            label="Tiêu đề *"
            placeholder="Nhập tiêu đề sự kiện"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Loại sự kiện"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as CalendarEvent['type'] })}
              options={[
                { value: 'meeting', label: 'Cuộc họp' },
                { value: 'deadline', label: 'Deadline' },
                { value: 'reminder', label: 'Nhắc nhở' },
                { value: 'event', label: 'Sự kiện' },
                { value: 'task', label: 'Công việc' },
              ]}
            />
            <Select
              label="Lặp lại"
              value={formData.recurrence || 'none'}
              onChange={(e) => setFormData({ ...formData, recurrence: e.target.value as CalendarEvent['recurrence'] })}
              options={[
                { value: 'none', label: 'Không lặp' },
                { value: 'daily', label: 'Hàng ngày' },
                { value: 'weekly', label: 'Hàng tuần' },
                { value: 'monthly', label: 'Hàng tháng' },
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isAllDay"
              checked={formData.isAllDay}
              onChange={(e) => setFormData({ ...formData, isAllDay: e.target.checked })}
              className="w-4 h-4 rounded border-dark-500 bg-dark-700 text-primary-600 focus:ring-primary-500"
            />
            <label htmlFor="isAllDay" className="text-sm text-gray-300">Sự kiện cả ngày</label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ngày bắt đầu"
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            />
            {!formData.isAllDay && (
              <Input
                label="Giờ bắt đầu"
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ngày kết thúc"
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            />
            {!formData.isAllDay && (
              <Input
                label="Giờ kết thúc"
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              />
            )}
          </div>

          <Input
            label="Địa điểm"
            placeholder="Nhập địa điểm (tùy chọn)"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          />

          <Select
            label="Dự án liên quan"
            value={formData.projectId}
            onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
            options={[
              { value: '', label: 'Không có dự án' },
              ...projects.map(p => ({ value: p.id, label: p.name })),
            ]}
          />

          <Select
            label="Nhắc nhở trước"
            value={String(formData.reminder)}
            onChange={(e) => setFormData({ ...formData, reminder: Number(e.target.value) })}
            options={[
              { value: '0', label: 'Không nhắc' },
              { value: '15', label: '15 phút' },
              { value: '30', label: '30 phút' },
              { value: '60', label: '1 giờ' },
              { value: '120', label: '2 giờ' },
              { value: '1440', label: '1 ngày' },
              { value: '2880', label: '2 ngày' },
            ]}
          />

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Mô tả</label>
            <textarea
              className="w-full px-4 py-2.5 bg-dark-700 border border-dark-500 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all resize-none"
              rows={3}
              placeholder="Nhập mô tả sự kiện (tùy chọn)"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-dark-600">
            <Button variant="outline" onClick={() => {
              setShowEventModal(false);
              resetForm();
              setIsEditing(false);
            }}>
              Hủy
            </Button>
            <Button variant="primary" onClick={handleSaveEvent} disabled={isSaving}>
              {isSaving ? 'Đang lưu...' : (isEditing ? 'Cập nhật' : 'Tạo sự kiện')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Event Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedEvent(null);
        }}
        title="Chi tiết sự kiện"
        size="md"
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div 
                className="w-4 h-4 rounded mt-1 flex-shrink-0"
                style={{ backgroundColor: selectedEvent.color }}
              />
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white">{selectedEvent.title}</h3>
                <Badge 
                  variant={selectedEvent.type === 'deadline' ? 'error' : selectedEvent.type === 'meeting' ? 'primary' : 'default'}
                  className="mt-2"
                >
                  {eventTypeLabels[selectedEvent.type]}
                </Badge>
              </div>
            </div>

            {selectedEvent.description && (
              <p className="text-gray-400">{selectedEvent.description}</p>
            )}

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3 text-gray-300">
                <Clock className="w-5 h-5 text-gray-500" />
                <div>
                  <p className="font-medium">
                    {new Date(selectedEvent.start).toLocaleDateString('vi-VN', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  {!selectedEvent.isAllDay && (
                    <p className="text-sm text-gray-500">
                      {formatTime(selectedEvent.start)} - {formatTime(selectedEvent.end)}
                    </p>
                  )}
                  {selectedEvent.isAllDay && (
                    <p className="text-sm text-gray-500">Sự kiện cả ngày</p>
                  )}
                </div>
              </div>

              {selectedEvent.location && (
                <div className="flex items-center gap-3 text-gray-300">
                  <MapPin className="w-5 h-5 text-gray-500" />
                  <span>{selectedEvent.location}</span>
                </div>
              )}

              {selectedEvent.participants && selectedEvent.participants.length > 0 && (
                <div className="flex items-start gap-3 text-gray-300">
                  <Users className="w-5 h-5 text-gray-500 mt-0.5" />
                  <div className="flex flex-wrap gap-2">
                    {selectedEvent.participants.map(id => (
                      <Badge key={id} variant="default">{getParticipantName(id)}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedEvent.projectId && (
                <div className="flex items-center gap-3 text-gray-300">
                  <CheckCircle className="w-5 h-5 text-gray-500" />
                  <span>Dự án: {getProjectName(selectedEvent.projectId)}</span>
                </div>
              )}

              {selectedEvent.recurrence && selectedEvent.recurrence !== 'none' && (
                <div className="flex items-center gap-3 text-gray-300">
                  <Repeat className="w-5 h-5 text-gray-500" />
                  <span>{recurrenceLabels[selectedEvent.recurrence]}</span>
                </div>
              )}

              {selectedEvent.reminder && selectedEvent.reminder > 0 && (
                <div className="flex items-center gap-3 text-gray-300">
                  <Bell className="w-5 h-5 text-gray-500" />
                  <span>
                    Nhắc nhở trước {selectedEvent.reminder >= 1440 
                      ? `${selectedEvent.reminder / 1440} ngày` 
                      : selectedEvent.reminder >= 60 
                        ? `${selectedEvent.reminder / 60} giờ`
                        : `${selectedEvent.reminder} phút`
                    }
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-dark-600">
              <Button 
                variant="outline" 
                icon={<Trash2 className="w-4 h-4" />}
                onClick={handleDeleteEvent}
                className="text-red-400 border-red-400/30 hover:bg-red-400/10"
              >
                Xóa
              </Button>
              <Button 
                variant="primary" 
                icon={<Edit className="w-4 h-4" />}
                onClick={handleEditEvent}
              >
                Chỉnh sửa
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}




