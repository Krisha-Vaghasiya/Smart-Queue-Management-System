/**
 * services/departmentService.js
 * Responsibility: department list plus admin management.
 */
import api from './api';

export const listDepartments = async (activeOnly = false) =>
  (await api.get('/departments', { params: activeOnly ? { active: true } : {} })).data;

export const getDepartment = async (id) => (await api.get(`/departments/${id}`)).data;

export const createDepartment = async (payload) => (await api.post('/departments', payload)).data;

export const updateDepartment = async (id, payload) =>
  (await api.put(`/departments/${id}`, payload)).data;

export const deleteDepartment = async (id) => (await api.delete(`/departments/${id}`)).data;