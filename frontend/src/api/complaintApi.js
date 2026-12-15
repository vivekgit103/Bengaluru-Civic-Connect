import api from './axios';

export const checkDuplicateComplaint = async ({ category, lat, lng }) => {
  const { data } = await api.post('/complaints/check-duplicate', {
    category,
    lat,
    lng,
  });
  return data;
};

export const createComplaint = async (formData) => {
  const { data } = await api.post('/complaints', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const getComplaints = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const { data } = await api.get('/complaints', { params: cleanParams });
  return data;
};

export const getMapComplaints = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const { data } = await api.get('/complaints/map', { params: cleanParams });
  return data;
};

export const getComplaintById = async (id) => {
  const { data } = await api.get(`/complaints/${id}`);
  return data;
};

export const updateComplaintStatus = async (id, payload) => {
  const { data } = await api.patch(`/complaints/${id}/status`, payload);
  return data;
};

export const supportComplaint = async (id) => {
  const { data } = await api.post(`/complaints/${id}/support`);
  return data;
};

export const submitFeedback = async (id, payload) => {
  const { data } = await api.post(`/complaints/${id}/feedback`, payload);
  return data;
};

