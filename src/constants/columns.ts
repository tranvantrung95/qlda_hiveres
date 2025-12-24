import { Column } from '../types';

export const defaultColumns: Column[] = [
  { id: 'backlog', name: 'Cần làm', color: '#6b7280', order: 0 },
  { id: 'in_progress', name: 'Đang thực hiện', color: '#3b82f6', order: 1 },
  { id: 'review', name: 'Đang review', color: '#f59e0b', order: 2 },
  { id: 'done', name: 'Hoàn thành', color: '#22c55e', order: 3 },
];

export const defaultTags = [
  { id: '1', name: 'DESIGN', color: '#8b5cf6' },
  { id: '2', name: 'FRONTEND', color: '#3b82f6' },
  { id: '3', name: 'BACKEND', color: '#22c55e' },
  { id: '4', name: 'DEVOPS', color: '#f59e0b' },
  { id: '5', name: 'MOBILE', color: '#ec4899' },
  { id: '6', name: 'ƯU TIÊN CAO', color: '#ef4444' },
];





