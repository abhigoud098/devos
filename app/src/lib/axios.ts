import axios, { type InternalAxiosRequestConfig } from "axios";
import { getSession, getSessionVersion, refreshSession } from "@/services/auth-session";

type AuthRequest = InternalAxiosRequestConfig & {
  authUserId?: string;
  authVersion?: number;
  authRetried?: boolean;
};

const publicRoutes = new Set([
  "/api/auth/login", "/api/auth/signup", "/api/auth/reset-password", "/api/auth/forgot-password",
]);

export const axiosClient = axios.create({
  headers: { "Content-Type": "application/json" },
});

axiosClient.interceptors.request.use((config: AuthRequest) => {
  const session = getSession();
  if (session && !publicRoutes.has(config.url ?? "")) {
    if (config.authRetried && config.authUserId !== session.user.id) throw new axios.CanceledError();
    config.authUserId = session.user.id;
    config.headers.set("X-DevOS-User", session.user.id);
    config.authVersion = getSessionVersion();
  } else if (config.authRetried) {
    throw new axios.CanceledError();
  }
  return config;
});

axiosClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401) throw error;

  const config: AuthRequest | undefined = error.config;
  const current = getSession();
  if (!config || config.authRetried || config.url === "/api/auth/logout" ||
      !current || config.authUserId !== current.user.id || config.signal?.aborted) {
    throw error;
  }

  const active = config.authVersion === getSessionVersion()
    ? await refreshSession(current.user.id)
    : current;
  if (!active || active.user.id !== config.authUserId || config.signal?.aborted) throw error;

  config.authRetried = true;
  return axiosClient.request(config);
});
