import axios from 'axios';
import type {
  AuthResponse, User, Document, DocumentListResponse,
  ChatSession, Message, ChatResponse, SearchResponse, SummaryResponse
} from '../types';

const apiClient = axios.create({
  baseURL: 'http://localhost:8000/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 - redirect to login
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const auth = {
  register: (name: string, email: string, password: string) =>
    apiClient.post<AuthResponse>('/auth/register', { name, email, password }),

  login: (email: string, password: string) =>
    apiClient.post<AuthResponse>('/auth/login', { email, password }),
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const users = {
  getProfile: () =>
    apiClient.get<User>('/users/me'),

  updateProfile: (data: { name?: string; email?: string }) =>
    apiClient.put<User>('/users/me', data),

  changePassword: (data: { current_password: string; new_password: string }) =>
    apiClient.put('/users/me/password', data),

  deleteAccount: () =>
    apiClient.delete('/users/me'),
};

// ─── Documents ────────────────────────────────────────────────────────────────
export const documents = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post<Document>('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  list: () =>
    apiClient.get<DocumentListResponse>('/documents/'),

  get: (id: number) =>
    apiClient.get<Document>(`/documents/${id}`),

  rename: (id: number, original_filename: string) =>
    apiClient.put<Document>(`/documents/${id}`, { original_filename }),

  delete: (id: number) =>
    apiClient.delete(`/documents/${id}`),

  download: (id: number) =>
    apiClient.get(`/documents/${id}/download`, { responseType: 'blob' }),

  generateSummary: (id: number, summary_type: string) =>
    apiClient.post<SummaryResponse>(`/summary/documents/${id}/summary`, { summary_type }),
};

// ─── Chat ─────────────────────────────────────────────────────────────────────
export const chat = {
  createSession: (title?: string) =>
    apiClient.post<ChatSession>('/chat/sessions', { title }),

  listSessions: () =>
    apiClient.get<ChatSession[]>('/chat/sessions'),

  sendMessage: (sessionId: number, content: string) =>
    apiClient.post<ChatResponse>(`/chat/sessions/${sessionId}/messages`, { content }),

  getMessages: (sessionId: number) =>
    apiClient.get<Message[]>(`/chat/sessions/${sessionId}/messages`),

  deleteSession: (sessionId: number) =>
    apiClient.delete(`/chat/sessions/${sessionId}`),
};

// ─── Search ───────────────────────────────────────────────────────────────────
export const search = {
  search: (query: string, top_k = 5) =>
    apiClient.post<SearchResponse>('/search/', { query, top_k }),
};

export default apiClient;
