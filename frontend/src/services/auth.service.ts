import axios from 'axios';

const api = axios.create({
  baseURL: '/api/login',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const userJson = localStorage.getItem('user');

  if (token && config.headers) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  if (userJson && config.headers) {
    try {
      const user = JSON.parse(userJson);
      if (user) {
        const uId = user._id || user.id;
        if (uId) config.headers['x-user-id'] = uId;
        if (user.email) config.headers['x-user-email'] = user.email;
        if (user.role) config.headers['x-user-role'] = user.role;
      }
    } catch (e) {}
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const login = (data: any) => api.post('/login', data);
export const register = (data: any) => api.post('/register', data);
export const verifyOTP = (data: any) => api.post('/verify-otp', data);
export const logout = () => api.post('/logout');
export const refresh = () => api.post('/refresh');
export const forgotPassword = (data: any) => api.post('/forgot-password', data);
export const resetPassword = (data: any) => api.post('/reset-password', data);
export const changePassword = (data: any) => api.post('/change-password', data);

export default api;
