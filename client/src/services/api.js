import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
};

export const albumAPI = {
  getAll: () => api.get('/albums'),
  getById: (id) => api.get(`/albums/${id}`),
  create: (data) => api.post('/albums', data),
  delete: (id) => api.delete(`/albums/${id}`),
  access: (accessCode, password) =>
    api.post(`/albums/access/${accessCode}`, { password }),
  getPhotos: (accessCode, password, page = 1, limit = 50) =>
    api.get(`/albums/${accessCode}/photos`, {
      params: { page, limit },
      headers: password ? { 'X-Album-Password': password } : {},
    }),
  uploadPhotos: (albumId, formData) =>
    api.post(`/albums/${albumId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getEditingSummary: (id) => api.get(`/albums/${id}/editing-summary`),
};

export const photoAPI = {
  updateStatus: (id, status) =>
    api.put(`/photos/${id}/status`, { status }),
  batchUpdateStatus: (photoIds, status) =>
    api.put('/photos/batch-status', { photoIds, status }),
  getById: (id) => api.get(`/photos/${id}`),
  delete: (id) => api.delete(`/photos/${id}`),
};

export const commentAPI = {
  create: (data) => api.post('/comments', data),
  getByPhotoId: (photoId) => api.get(`/comments/photo/${photoId}`),
  delete: (id) => api.delete(`/comments/${id}`),
};

export default api;
