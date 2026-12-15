
import api from './api';

// Super Admin: download hospital report for selected date range.
export const downloadSuperAdminReport = async (fromDate, toDate) =>
  (
    await api.get('/reports/superadmin', {
      params: { fromDate, toDate },
      responseType: 'blob',
    })
  ).data;

// Receptionist: download daily report.
export const downloadReceptionistReport = async (date) =>
  (
    await api.get('/reports/receptionist', {
      params: { date },
      responseType: 'blob',
    })
  ).data;
