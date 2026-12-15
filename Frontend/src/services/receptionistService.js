
import api from './api';

// Get all receptionist accounts
export const listReceptionists = async () =>
  (await api.get('/receptionists')).data;

// Activate or deactivate a receptionist
export const updateReceptionistStatus = async (id, isActive) =>
  (
    await api.put(`/receptionists/${id}/status`, {
      isActive,
    })
  ).data;

// Delete a receptionist account
export const deleteReceptionist = async (id) =>
  (await api.delete(`/receptionists/${id}`)).data;
