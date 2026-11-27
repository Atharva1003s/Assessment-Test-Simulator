import axios from 'axios';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api')
).replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'talentassess_recruiter_token';
export const AUTH_REQUIRED_EVENT = 'talentassess:auth-required';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Separate unauthenticated client for candidate portal token-based requests
export const portalApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let sessionPromise: Promise<string | null> | null = null;

export async function loginWithAccessCode(
  accessCode: string,
  recruiterName = 'Recruiter Admin'
): Promise<string> {
  const res = await axios.post(`${API_BASE_URL}/auth/login`, {
    accessCode,
    recruiterName,
  });
  const token = res.data.token as string;
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  return token;
}

export async function ensureRecruiterSession(): Promise<string | null> {
  const existing = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (existing) {
    return existing;
  }
  if (!sessionPromise) {
    sessionPromise = axios
      .post(`${API_BASE_URL}/auth/demo-session`, {})
      .then((res) => {
        const token = res.data.token as string;
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        return token;
      })
      .catch((err) => {
        if (err?.response?.status === 403) {
          return null;
        }
        throw err;
      })
      .finally(() => {
        sessionPromise = null;
      });
  }
  return sessionPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      try {
        const newToken = await ensureRecruiterSession();
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
        window.dispatchEvent(new CustomEvent(AUTH_REQUIRED_EVENT));
      } catch (_authErr) {
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

export function clearRecruiterSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}
