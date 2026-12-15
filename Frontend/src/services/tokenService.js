
import api from "./api";

/**
 * Token booking, queue reads, status transitions,
 * and 30-minute late-arrival endpoints.
 */

export const bookToken = async (payload) =>
  (await api.post("/tokens", payload)).data;

export const listTokens = async (filters = {}) =>
  (await api.get("/tokens", { params: filters })).data;

export const getToken = async (id) =>
  (await api.get(`/tokens/${id}`)).data;

export const myQueue = async () =>
  (await api.get("/tokens/my-queue")).data;

// Doctors load their queue through doctorService.doctorQueue() (/doctors/queue).
export const doctorQueue = async (doctorId) =>
  (await api.get(`/tokens/doctor/${doctorId}`)).data;

/**
 * action: "start" | "complete" | "cancel"
 */
export const updateTokenStatus = async (id, action) =>
  (await api.put(`/tokens/${id}/status`, { action })).data;

/**
 * action: "checkin" | "rejoin"
 * arrivalAt: ISO date string
 */
export const recordArrival = async (id, payload) =>
  (await api.put(`/tokens/${id}/arrival`, payload)).data;
