
import api from "./api";

export const board = async () =>
  (await api.get("/emergency")).data;

export const registerCase = async (payload) =>
  (await api.post("/emergency", payload)).data;

export const assessCase = async (id, payload) =>
  (await api.put(`/emergency/${id}/assess`, payload)).data;

/**
 * action: "status" (with status)
 * action: "transfer" (with toDepartmentId)
 */
export const updateCase = async (id, payload) =>
  (await api.put(`/emergency/${id}`, payload)).data;
