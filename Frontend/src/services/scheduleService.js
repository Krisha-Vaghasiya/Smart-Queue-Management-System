
/**
 * services/scheduleService.js
 * Responsibility: manage doctor schedules and leaves.
 */
import api from './api';

// Regular doctor schedules
export const listSchedules = async (doctorId) =>
  (await api.get('/schedules', {
    params: doctorId ? { doctorId } : {},
  })).data;

export const createSchedule = async (payload) =>
  (await api.post('/schedules', payload)).data;

export const updateSchedule = async (id, payload) =>
  (await api.put(`/schedules/${id}`, payload)).data;

export const deleteSchedule = async (id) =>
  (await api.delete(`/schedules/${id}`)).data;

// Doctor leave management
export const listDoctorLeaves = async () =>
  (await api.get('/schedules/leave')).data;

export const createDoctorLeave = async (payload) =>
  (await api.post('/schedules/leave', payload)).data;

export const deleteDoctorLeave = async (id) =>
  (await api.delete(`/schedules/leave/${id}`)).data;

// Super Admin: get all doctor leave requests
export const listLeaveRequests = async (status = "") =>
  (
    await api.get("/schedules/leave/requests", {
      params: status ? { status } : {},
    })
  ).data;

// Super Admin: approve or reject a leave request
export const reviewLeaveRequest = async (id, payload) =>
  (await api.put(`/schedules/leave/${id}/review`, payload)).data;