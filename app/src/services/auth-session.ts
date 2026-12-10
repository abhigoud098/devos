import axios from "axios";

export type AuthUser = { id: string; name: string; email: string };

export type ClientSession = {
  user: AuthUser;
  expiresIn: number;
};

let session: ClientSession | null = null;
let sessionVersion = 0;
let pendingRefresh: Promise<ClientSession | null> | null = null;
let authQueue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

export function getSession() {
  return session;
}

export function getSessionVersion() {
  return sessionVersion;
}

export function setSession(value: ClientSession | null) {
  session = value;
  sessionVersion++;
  listeners.forEach((listener) => listener());
}

export function subscribeToSession(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function runAuthOperation<T>(operation: () => Promise<T>): Promise<T> {
  const next = authQueue.then(
    () => navigator.locks ? navigator.locks.request("devos-auth", operation) : operation(),
  );
  authQueue = next.catch(() => {});
  return next;
}

export function refreshSession(expectedUserId?: string) {
  if (!pendingRefresh) {
    pendingRefresh = runAuthOperation(async () => {
      if (expectedUserId && session?.user.id !== expectedUserId) return null;
      try {
        const response = await axios.post<ClientSession>("/api/auth/refresh", null, { timeout: 10000 });
        setSession(response.data);
        return response.data;
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          setSession(null);
          return null;
        }
        throw error;
      }
    }).finally(() => { pendingRefresh = null; });
  }
  return pendingRefresh;
}
