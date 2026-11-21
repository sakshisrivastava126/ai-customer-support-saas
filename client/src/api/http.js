const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const HTTP_NO_CONTENT = 204;
const HTTP_UNAUTHORIZED = 401;
const NETWORK_ERROR_MESSAGE = 'Could not reach the server. Check your connection and try again.';
const UNEXPECTED_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const MISSING_BASE_URL_MESSAGE = 'VITE_API_BASE_URL is not set. Copy client/.env.example to client/.env.';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = Array.isArray(details) ? details : [];
  }
}

let authToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  authToken = token;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function buildRequestInit(method, body, signal, token) {
  const headers = { Accept: 'application/json' };
  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const payload = body === undefined || isFormData ? body : JSON.stringify(body);
  return { method, headers, body: payload, signal };
}

export async function request(path, { method = 'GET', body, signal } = {}) {
  if (!API_BASE_URL) throw new ApiError(0, 'CONFIG_ERROR', MISSING_BASE_URL_MESSAGE);

  const token = authToken;
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, buildRequestInit(method, body, signal, token));
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE);
  }

  if (response.status === HTTP_NO_CONTENT) return null;
  const data = await readJson(response);
  if (response.ok) return data;

  if (response.status === HTTP_UNAUTHORIZED && token && token === authToken) unauthorizedHandler?.();

  const error = data?.error;
  throw new ApiError(
    response.status,
    error?.code ?? 'UNEXPECTED_ERROR',
    error?.message ?? UNEXPECTED_ERROR_MESSAGE,
    error?.details,
  );
}

export const http = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
