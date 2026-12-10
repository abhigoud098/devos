import { isAxiosError, isCancel, type AxiosRequestConfig } from "axios";
import type { RevisionEntry } from "@/interface/types";
import { axiosClient } from "@/lib/axios";
import type { ClientSession } from "@/services/auth-session";
import { toast } from "sonner";

type RequestOptions = AxiosRequestConfig & {
  feedback?: readonly [pending: string, success: string];
};

async function request<T>(
  endpoint: string,
  { feedback, ...options }: RequestOptions = {},
): Promise<{ data?: T; error?: string; status: number }> {
  const notice = feedback && typeof window !== "undefined" ? toast.loading(feedback[0]) : undefined;
  try {
    const { data, status } = await axiosClient.request<T>({ ...options, url: endpoint });
    if (notice !== undefined && feedback) {
      const result = data as { success?: boolean; error?: string; message?: string } | null;
      if (result?.success === false) {
        toast.error(result.error || result.message || "The action could not be completed.", { id: notice });
      } else {
        toast.success(feedback[1], { id: notice });
      }
    }
    return { data, status };
  } catch (error) {
    if (isCancel(error)) {
      if (notice !== undefined) toast.dismiss(notice);
      throw error;
    }
    const response = isAxiosError<{ error?: unknown }>(error) ? error.response : undefined;
    const message = response
      ? typeof response.data?.error === "string" ? response.data.error : `Request failed with status ${response.status}`
      : "Network error. Please check your connection.";
    if (notice !== undefined) toast.error(message, { id: notice });
    return { error: message, status: response?.status ?? 0 };
  }
}

export const api = {
  workspace: {
    async get(key?: string) {
      return request<{ values: Record<string, unknown> }>("/api/workspace", { params: { key } });
    },
    async save(key: string, value: object | null) {
      return request<{ success: boolean }>("/api/workspace", {
        method: "PATCH",
        data: { key, value },
      });
    },
  },
  // Auth
  auth: {
    async signup(name: string, email: string, password: string) {
      return request<ClientSession>("/api/auth/signup", {
        method: "POST",
        feedback: ["Creating account…", "Account created"],
        data: { name, email, password },
      });
    },
    async login(email: string, password: string, rememberMe: boolean) {
      return request<ClientSession>("/api/auth/login", {
        method: "POST",
        feedback: ["Signing in…", "Signed in"],
        data: { email, password, rememberMe },
      });
    },
    async logout() {
      return request<{ success: boolean }>("/api/auth/logout", { method: "POST", feedback: ["Signing out…", "Signed out"], timeout: 10000 });
    },
    async me() {
      return request<{ user: any }>("/api/auth/me");
    },
    async getProfile() {
      return request<{ user: any; preferences: any }>("/api/auth/profile");
    },
    async updateProfile(dataOrName: any, email?: string) {
      const payload = typeof dataOrName === "object" ? dataOrName : { name: dataOrName, email };
      return request<{ success: boolean; user: any; preferences?: any; message?: string }>("/api/auth/profile", {
        method: "PUT",
        feedback: ["Saving profile…", "Profile updated"],
        data: payload,
      });
    },
    async deleteAccount(password: string) {
      return request<{ success: boolean; message?: string }>("/api/auth/profile", {
        method: "DELETE",
          feedback: ["Deleting account…", "Account deleted"],
        data: { password },
      });
    },
    async changePassword(currentPassword: string, newPassword: string) {
      return request<{ success: boolean }>("/api/auth/password", {
        method: "PUT",
        feedback: ["Updating password…", "Password updated"],
        data: { currentPassword, newPassword },
      });
    },
    async forgotPassword(email: string) {
      return request<{ success: boolean; message: string }>("/api/auth/forgot-password", {
        method: "POST",
        feedback: ["Requesting a reset link…", "Password reset requested"],
        data: { email },
      });
    },
    async resetPassword(token: string, password: string) {
      return request<{ success: boolean; message: string }>("/api/auth/reset-password", {
        method: "POST",
        feedback: ["Resetting password…", "Password reset"],
        data: { token, password },
      });
    },
  },

  // Learning Topics
  learning: {
    async list(signal?: AbortSignal) {
      return request<{ topics: any[] }>("/api/learning", { signal });
    },
    async get(id: string) {
      return request<{ topic: any }>(`/api/learning/${id}`);
    },
    async create(data: any) {
      return request<{ success: boolean; topic: any }>("/api/learning", {
        method: "POST",
        data,
      });
    },
    async update(id: string, data: any) {
      return request<{ success: boolean; topic: any }>(`/api/learning/${id}`, {
        method: "PATCH",
        data,
      });
    },
    async delete(id: string) {
      return request<{ success: boolean }>(`/api/learning/${id}`, {
        method: "DELETE",
      });
    },
    async addRevision(topicId: string, revision: RevisionEntry) {
      return request<{ success: boolean }>(`/api/learning/${topicId}/revision`, {
        method: "POST",
        data: revision,
      });
    },
    async markRevisionDone(topicId: string, revisionDate: string, notes?: string) {
      return request<{ success: boolean }>(`/api/learning/${topicId}/revision`, {
        method: "PUT",
        data: { revisionDate, done: true, notes },
      });
    },
    async sendTodayEmail() {
      return request<{ success: boolean; count: number; email: string; message: string }>(
        "/api/learning/email-today",
        {
          method: "POST",
        feedback: ["Sending study email…", "Study email sent"],
        },
      );
    },
  },

  // Notes
  notes: {
    async get(id: string) {
      return request<{ note: any }>(`/api/notes/${id}`);
    },
    async list() {
      return request<{ notes: any[] }>("/api/notes");
    },
    async create(data: { title: string; content: string; type?: string; image?: string }) {
      return request<{ success: boolean; note: any }>("/api/notes", {
        method: "POST",
        feedback: ["Creating note…", "Note created"],
        data,
      });
    },
    async update(id: string, data: Partial<{ title: string; content: string; type: string; image: string }>) {
      return request<{ success: boolean; note: any }>(`/api/notes/${id}`, {
        method: "PATCH",
        feedback: ["Saving note…", "Note updated"],
        data,
      });
    },
    async delete(id: string) {
      return request<{ success: boolean }>(`/api/notes/${id}`, {
        method: "DELETE",
        feedback: ["Deleting note…", "Note deleted"],
      });
    },
  },

  // Projects
  projects: {
    async get(id: string) {
      return request<{ project: any }>(`/api/projects/${id}`);
    },
    async list() {
      return request<{ projects: any[] }>("/api/projects");
    },
    async create(data: {
      title: string;
      description: string;
      tech: string;
      github?: string;
      live?: string;
      status?: string;
      image?: string;
    }) {
      return request<{ success: boolean; project: any }>("/api/projects", {
        method: "POST",
        feedback: ["Creating project…", "Project created"],
        data,
      });
    },
    async update(id: string, data: any) {
      return request<{ success: boolean; project: any }>(`/api/projects/${id}`, {
        method: "PATCH",
        feedback: ["Saving project…", "Project updated"],
        data,
      });
    },
    async delete(id: string) {
      return request<{ success: boolean }>(`/api/projects/${id}`, {
        method: "DELETE",
        feedback: ["Deleting project…", "Project deleted"],
      });
    },
  },

  // Resources
  resources: {
    async get(id: string) {
      return request<{ resource: any }>(`/api/resources/${id}`);
    },
    async list() {
      return request<{ resources: any[] }>("/api/resources");
    },
    async create(data: {
      title: string;
      url: string;
      description: string;
      type?: string;
      image?: string;
    }) {
      return request<{ success: boolean; resource: any }>("/api/resources", {
        method: "POST",
        feedback: ["Adding resource…", "Resource added"],
        data,
      });
    },
    async update(id: string, data: any) {
      return request<{ success: boolean; resource: any }>(`/api/resources/${id}`, {
        method: "PATCH",
        feedback: ["Saving resource…", "Resource updated"],
        data,
      });
    },
    async delete(id: string) {
      return request<{ success: boolean }>(`/api/resources/${id}`, {
        method: "DELETE",
        feedback: ["Deleting resource…", "Resource deleted"],
      });
    },
  },

  // Planner
  planner: {
    async get(id: string) {
      return request<{ task: any }>(`/api/planner/${id}`);
    },
    async list() {
      return request<{ tasks: any[] }>("/api/planner");
    },
    async create(data: {
      title: string;
      description: string;
      date: string;
      hours?: string;
      status?: string;
      image?: string;
    }) {
      return request<{ success: boolean; task: any }>("/api/planner", {
        method: "POST",
        feedback: ["Creating task…", "Task created"],
        data,
      });
    },
    async update(id: string, data: any) {
      return request<{ success: boolean; task: any }>(`/api/planner/${id}`, {
        method: "PATCH",
        feedback: ["Saving task…", "Task updated"],
        data,
      });
    },
    async delete(id: string) {
      return request<{ success: boolean }>(`/api/planner/${id}`, {
        method: "DELETE",
        feedback: ["Deleting task…", "Task deleted"],
      });
    },
  },

  // DSA
  dsa: {
    async get(id: string) {
      return request<{ problem: any }>(`/api/dsa/${id}`);
    },
    async list() {
      return request<{ problems: any[] }>("/api/dsa");
    },
    async create(data: any) {
      return request<{ success: boolean; problem: any }>("/api/dsa", {
        method: "POST",
        feedback: ["Adding problem…", "Problem added"],
        data,
      });
    },
    async update(id: string, data: any) {
      return request<{ success: boolean; problem: any }>(`/api/dsa/${id}`, {
        method: "PATCH",
        feedback: ["Saving problem…", "Problem updated"],
        data,
      });
    },
    async delete(id: string) {
      return request<{ success: boolean }>(`/api/dsa/${id}`, {
        method: "DELETE",
        feedback: ["Deleting problem…", "Problem deleted"],
      });
    },
  },

  // Timer & Sessions
  timer: {
    async getSessions() {
      return request<{ sessions: any[] }>("/api/timer/sessions");
    },
    async addSession(type: string, duration: number, completedAt?: string) {
      return request<{ success: boolean; session: any }>("/api/timer/sessions", {
        method: "POST",
        feedback: ["Recording study session…", "Study session complete"],
        data: { type, duration, completedAt },
      });
    },
    async clearHistory() {
      return request<{ success: boolean }>("/api/timer/sessions", {
        method: "DELETE",
        feedback: ["Clearing study history…", "Study history cleared"],
      });
    },
    async getSettings() {
      return request<{ settings: any }>("/api/timer/settings");
    },
    async updateSettings(settings: {
      focusDuration?: number;
      shortBreakDuration?: number;
      longBreakDuration?: number;
    }) {
      return request<{ success: boolean; settings: any }>("/api/timer/settings", {
        method: "PUT",
        feedback: ["Saving timer settings…", "Timer settings saved"],
        data: settings,
      });
    },
  },

  // Revision Goals
  revision: {
    async getGoals() {
      return request<{ goals: { dailyTarget: number; weeklyTarget: number } }>(
        "/api/revision/goals",
      );
    },
    async updateGoals(goals: { dailyTarget?: number; weeklyTarget?: number }) {
      return request<{ success: boolean; goals: any }>("/api/revision/goals", {
        method: "PUT",
        feedback: ["Saving revision goals…", "Revision goals saved"],
        data: goals,
      });
    },
  },

  // Preferences
  preferences: {
    async get() {
      return request<{ preferences: any }>("/api/preferences");
    },
    async update(data: { theme?: string; dimMode?: boolean }) {
      return request<{ success: boolean; preferences: any }>(
        "/api/preferences",
        {
          method: "PUT",
          feedback: ["Saving preferences…", "Preferences saved"],
          data,
        },
      );
    },
  },

  // Sync
  sync: {
    async backup() {
      return request<{ version: number; exportedAt: string }>("/api/sync");
    },
    async syncAll(data: any) {
      return request<{ success: boolean; message: string }>("/api/sync", {
        method: "POST",
        feedback: ["Restoring backup…", "Backup imported"],
        data,
      });
    },
  },

  // Settings & Email Notifications
  settings: {
    async getEmailSettings() {
      return request<{ email: string; enabled: boolean; reminderMinutes: number }>(
        "/api/settings/email",
      );
    },
    async updateEmailSettings(data: {
      email?: string;
      enabled?: boolean;
      reminderMinutes?: number;
    }) {
      return request<{
        success: boolean;
        email: string;
        enabled: boolean;
        reminderMinutes: number;
        message: string;
      }>("/api/settings/email", {
        method: "PATCH",
        feedback: ["Saving email settings…", "Email settings saved"],
        data,
      });
    },
  },

  // AI Assistant
  ai: {
    async chat(message: string, history: Array<{ role: string; content: string }> = []) {
      return request<{ response: string; intent: string }>("/api/ai/chat", {
        method: "POST",
        feedback: ["Asking the assistant…", "AI response ready"],
        data: { message, history },
      });
    },
  },
};
