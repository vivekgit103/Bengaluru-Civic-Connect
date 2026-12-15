import api from './axios';

export const registerUser = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const loginUser = async (payload) => {
  const { data } = await api.post('/auth/login', payload);
  return data;
};

export const fetchGoogleAuthConfig = async () => {
  const { data } = await api.get('/auth/google/config');
  return data;
};

export const loginWithGoogle = async (credential) => {
  const { data } = await api.post('/auth/google', { credential });
  return data;
};

export const loginWithGoogleDemo = async (payload) => {
  const { data } = await api.post('/auth/google/demo', payload);
  return data;
};

export const requestPasswordReset = async (email) => {
  const { data } = await api.post('/auth/forgot-password', { email });
  return data;
};

export const resetUserPassword = async (payload) => {
  const { data } = await api.post('/auth/reset-password', payload);
  return data;
};

export const fetchCurrentUser = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const updateProfile = async (payload) => {
  const { data } = await api.put('/auth/me', payload);
  return data;
};
