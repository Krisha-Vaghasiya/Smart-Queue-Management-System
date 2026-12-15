
import api from './api';

export const listDoctors = async (params = {}) =>
  (await api.get('/doctors', { params })).data;

export const getDoctor = async (id) =>
  (await api.get(`/doctors/${id}`)).data;

export const createDoctor = async (payload) =>
  (await api.post('/doctors', payload)).data;

export const updateDoctor = async (id, payload) =>
  (await api.put(`/doctors/${id}`, payload)).data;

export const deleteDoctor = async (id) =>
  (await api.delete(`/doctors/${id}`)).data;

export const doctorQueue = async (doctorId) =>
  (await api.get('/doctors/queue', {
    params: doctorId ? { doctorId } : {},
  })).data;
