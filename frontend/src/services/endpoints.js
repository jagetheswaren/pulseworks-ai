import api from './api';

export const systemService = {
  health: () => api.get('/health').then((r) => r.data),
};

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  session: () => api.get('/auth/session').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  changePassword: (payload) => api.patch('/auth/password', payload).then((r) => r.data),
};

export const taskService = {
  list: (params) => api.get('/tasks', { params }).then((r) => r.data),
  stats: () => api.get('/tasks/stats').then((r) => r.data),
  assigned: () => api.get('/tasks/assigned').then((r) => r.data),
  get: (id) => api.get(`/tasks/${id}`).then((r) => r.data),
  create: (payload) => api.post('/tasks', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/tasks/${id}`, payload).then((r) => r.data),
  assign: (id, assignedTo) => api.post(`/tasks/${id}/assign`, { assignedTo }).then((r) => r.data),
  remove: (id) => api.delete(`/tasks/${id}`).then((r) => r.data),
};

export const userService = {
  directory: () => api.get('/users/directory').then((r) => r.data),
  list: (params) => api.get('/users', { params }).then((r) => r.data),
  get: (id) => api.get(`/users/${id}`).then((r) => r.data),
  tasks: (id) => api.get(`/users/${id}/tasks`).then((r) => r.data),
  updateRole: (id, role) => api.patch(`/users/${id}/role`, { role }).then((r) => r.data),
  updateStatus: (id, isActive) => api.patch(`/users/${id}/status`, { isActive }).then((r) => r.data),
  updateMe: (payload) => api.patch('/users/me', payload).then((r) => r.data),
};

export const uploadService = {
  uploadToTask: (taskId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post(`/uploads/task/${taskId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  removeAttachment: (attachmentId) => api.delete(`/uploads/${attachmentId}`).then((r) => r.data),
};

export const aiService = {
  summarizeTask: (taskId) => api.post(`/ai/tasks/${taskId}/summarize`).then((r) => r.data),
  askDocuments: (taskId, question) =>
    api.post(`/ai/tasks/${taskId}/ask-documents`, { question }).then((r) => r.data),
};

export const notificationService = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};

export const chatService = {
  conversations: () => api.get('/chat/conversations').then((r) => r.data),
  messages: (conversationId) => api.get(`/chat/${conversationId}/messages`).then((r) => r.data),
  send: (conversationId, content) =>
    api.post(`/chat/${conversationId}/messages`, { content }).then((r) => r.data),
};

export const activityService = {
  list: (params) => api.get('/activity', { params }).then((r) => r.data),
};
