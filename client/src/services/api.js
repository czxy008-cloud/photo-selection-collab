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
  getById: (id, page = 1, limit = 50) =>
    api.get(`/albums/${id}`, { params: { page, limit } }),
  getPhotographerPhotos: (albumId, page = 1, limit = 50) =>
    api.get(`/albums/${albumId}/photographer-photos`, {
      params: { page, limit },
    }),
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

const buildPhotoHeaders = (accessCode, password) => {
  const headers = {};
  if (accessCode) headers['X-Album-AccessCode'] = accessCode;
  if (password) headers['X-Album-Password'] = password;
  return headers;
};

export const photoAPI = {
  updateStatus: (id, status, albumPassword, albumAccessCode) =>
    api.put(`/photos/${id}/status`, {
      status,
      albumPassword: albumPassword || undefined,
      albumAccessCode: albumAccessCode || undefined,
    }, {
      headers: buildPhotoHeaders(albumAccessCode, albumPassword)
    }),
  batchUpdateStatus: (photoIds, status, albumPassword, albumAccessCode) =>
    api.put('/photos/batch-status', {
      photoIds,
      status,
      albumPassword: albumPassword || undefined,
      albumAccessCode: albumAccessCode || undefined,
    }, {
      headers: buildPhotoHeaders(albumAccessCode, albumPassword)
    }),
  getById: (id, albumAccessCode, albumPassword) =>
    api.get(`/photos/${id}`, {
      headers: buildPhotoHeaders(albumAccessCode, albumPassword),
    }),
  delete: (id) => api.delete(`/photos/${id}`),
};

export const commentAPI = {
  create: (data, albumAccessCode, albumPassword) =>
    api.post('/comments', data, {
      headers: buildPhotoHeaders(albumAccessCode, albumPassword)
    }),
  getByPhotoId: (photoId, albumAccessCode, albumPassword) =>
    api.get(`/comments/photo/${photoId}`, {
      headers: buildPhotoHeaders(albumAccessCode, albumPassword),
    }),
  delete: (id, albumAccessCode, albumPassword) =>
    api.delete(`/comments/${id}`, {
      headers: buildPhotoHeaders(albumAccessCode, albumPassword),
    }),
};

export default api;
