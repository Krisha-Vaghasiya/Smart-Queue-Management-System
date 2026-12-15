const sendResponse = (res, status, data, message = '') => {
  const body = message ? { message, ...(data || {}) } : data;
  return res.status(status).json(body);
};

const ok = (res, data, message) => sendResponse(res, 200, data, message);
const created = (res, data, message) => sendResponse(res, 201, data, message);
const badRequest = (res, message) => sendResponse(res, 400, null, message);
const unauthorised = (res, message) => sendResponse(res, 401, null, message);
const forbidden = (res, message) => sendResponse(res, 403, null, message);
const notFound = (res, message) => sendResponse(res, 404, null, message);
const conflict = (res, message) => sendResponse(res, 409, null, message);

module.exports = {
  sendResponse,
  ok,
  created,
  badRequest,
  unauthorised,
  forbidden,
  notFound,
  conflict,
};