import api from './axios';

export const getAdminStats = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const { data } = await api.get('/admin/stats', { params: cleanParams });
  return data;
};

export const getOverdueComplaints = async () => {
  const { data } = await api.get('/admin/overdue');
  return data;
};

export const assignComplaint = async (id, payload) => {
  const { data } = await api.patch(`/admin/complaints/${id}/assign`, payload);
  return data;
};

export const triggerSlaCheck = async () => {
  const { data } = await api.post('/admin/sla-check');
  return data;
};

