
import api from "./api";

export const listPatients = async (search) =>
  (
    await api.get("/patients", {
      params: search ? { search } : {},
    })
  ).data;

export const getPatient = async (id) =>
  (await api.get(`/patients/${id}`)).data;

export const createPatient = async (payload) =>
  (await api.post("/patients", payload)).data;

export const updatePatient = async (id, payload) =>
  (await api.put(`/patients/${id}`, payload)).data;

export const deletePatient = async (id) =>
  (await api.delete(`/patients/${id}`)).data;
