import { NextResponse } from "next/server";
import * as aiChatRoute from "./ai/chat-route";
import * as authForgotPasswordRoute from "./auth/forgot-password-route";
import * as authLoginRoute from "./auth/login-route";
import * as authLogoutRoute from "./auth/logout-route";
import * as authMeRoute from "./auth/me-route";
import * as authPasswordRoute from "./auth/password-route";
import * as authProfileRoute from "./auth/profile-route";
import * as authRefreshRoute from "./auth/refresh-route";
import * as authResetPasswordRoute from "./auth/reset-password-route";
import * as authSignupRoute from "./auth/signup-route";
import * as cronStudyRemindersRoute from "./cron/study-reminders-route";
import * as dsaByIdRoute from "./dsa/by-id-route";
import * as dsaCollectionRoute from "./dsa/collection-route";
import * as learningByIdRevisionRoute from "./learning/by-id-revision-route";
import * as learningByIdRoute from "./learning/by-id-route";
import * as learningEmailTodayRoute from "./learning/email-today-route";
import * as learningCollectionRoute from "./learning/collection-route";
import * as notesByIdRoute from "./notes/by-id-route";
import * as notesCollectionRoute from "./notes/collection-route";
import * as plannerByIdRoute from "./planner/by-id-route";
import * as plannerCollectionRoute from "./planner/collection-route";
import * as preferencesCollectionRoute from "./preferences/collection-route";
import * as projectsByIdRoute from "./projects/by-id-route";
import * as projectsCollectionRoute from "./projects/collection-route";
import * as resourcesByIdRoute from "./resources/by-id-route";
import * as resourcesCollectionRoute from "./resources/collection-route";
import * as revisionGoalsRoute from "./revision/goals-route";
import * as settingsEmailRoute from "./settings/email-route";
import * as syncCollectionRoute from "./sync/collection-route";
import * as timerSessionsRoute from "./timer/sessions-route";
import * as timerSettingsRoute from "./timer/settings-route";
import * as workspaceRoute from "./workspace/collection-route";

type Method = "GET" | "HEAD" | "OPTIONS" | "POST" | "PUT" | "PATCH" | "DELETE";
type Handler = (request: Request, context: { params: { id: string } }) => Promise<Response>;

const routes = new Map<string, Partial<Record<Method, Handler>>>([
  ["ai/chat", aiChatRoute],
  ["auth/forgot-password", authForgotPasswordRoute],
  ["auth/login", authLoginRoute],
  ["auth/logout", authLogoutRoute],
  ["auth/me", authMeRoute],
  ["auth/password", authPasswordRoute],
  ["auth/profile", authProfileRoute],
  ["auth/refresh", authRefreshRoute],
  ["auth/reset-password", authResetPasswordRoute],
  ["auth/signup", authSignupRoute],
  ["cron/study-reminders", cronStudyRemindersRoute],
  ["dsa/:id", dsaByIdRoute],
  ["dsa", dsaCollectionRoute],
  ["learning/:id/revision", learningByIdRevisionRoute],
  ["learning/:id", learningByIdRoute],
  ["learning/email-today", learningEmailTodayRoute],
  ["learning", learningCollectionRoute],
  ["notes/:id", notesByIdRoute],
  ["notes", notesCollectionRoute],
  ["planner/:id", plannerByIdRoute],
  ["planner", plannerCollectionRoute],
  ["preferences", preferencesCollectionRoute],
  ["projects/:id", projectsByIdRoute],
  ["projects", projectsCollectionRoute],
  ["resources/:id", resourcesByIdRoute],
  ["resources", resourcesCollectionRoute],
  ["revision/goals", revisionGoalsRoute],
  ["settings/email", settingsEmailRoute],
  ["sync", syncCollectionRoute],
  ["timer/sessions", timerSessionsRoute],
  ["timer/settings", timerSettingsRoute],
  ["workspace", workspaceRoute],
]);

export async function handleApiRequest(request: Request, path: string[]) {
  const key = path.join("/");
  const route = routes.get(key) ??
    (path.length > 1 ? routes.get([path[0], ":id", ...path.slice(2)].join("/")) : undefined);
  if (!route) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const method = request.method as Method;
  const handler = method === "HEAD" ? route.HEAD ?? route.GET : route[method];
  if (handler) {
    const response = await handler(request, { params: { id: path[1] ?? "" } });
    return method === "HEAD"
      ? new Response(null, { status: response.status, headers: response.headers })
      : response;
  }

  const allowed = new Set(["OPTIONS", ...Object.keys(route)]);
  if (route.GET) allowed.add("HEAD");
  const headers = { Allow: [...allowed].sort().join(", ") };
  return method === "OPTIONS"
    ? new Response(null, { status: 204, headers })
    : NextResponse.json({ error: "Method not allowed" }, { status: 405, headers });
}
