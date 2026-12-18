// Typed client for the authenticated AETHER API (packages/contracts/openapi.json).
// All calls go through the same-origin /api/aether rewrite so the HttpOnly session cookie is sent
// automatically; the browser never sees the token.
import { API_BASE } from "./api";

export type ApiErrorBody = {
  error: { code: string; message: string; request_id: string | null; details?: unknown };
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly requestId: string | null = null,
  ) {
    super(message);
  }
}

export type User = { id: string; email: string; created_at: string };
export type Workspace = { id: string; name: string; created_at: string };
export type Brand = {
  id: string;
  workspace_id: string;
  name: string;
  profile_version: number | null;
  created_at: string;
};
export type FontOption = { family: string; weights: number[]; licence: string };
export type ColorRoles = {
  primary: string;
  secondary?: string | null;
  background: string;
  text: string;
  accents?: string[];
  neutrals?: string[];
};
export type Typography = { role: "display" | "body"; family: string; weight: number };
export type VisualIdentity = { color_roles: ColorRoles; typography: Typography[] };
export type Tokens = {
  colors: Record<string, string>;
  fonts: Record<string, { family: string; weight: number }>;
};
export type Profile = {
  brand_id: string;
  version: number;
  created_at: string;
  profile: { visual_identity: VisualIdentity; facts: unknown[] } & Record<string, unknown>;
  tokens: Tokens;
  warnings: string[];
};
export type Job = {
  id: string;
  kind: string;
  status: "queued" | "running" | "succeeded" | "failed";
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  result: Record<string, unknown> | null;
  created_at: string;
  finished_at: string | null;
};
export type DocumentVersion = {
  version: number;
  created_at: string;
  document: unknown;
  generation: Record<string, unknown>;
  tokens: Tokens;
};
export type Project = {
  id: string;
  workspace_id: string;
  brand_id: string;
  task: string;
  format: "square" | "portrait";
  status: "draft" | "generating" | "ready" | "failed";
  brief: Record<string, unknown> & { message: { headline: string } };
  document: DocumentVersion | null;
  created_at: string;
};
export type Export = {
  id: string;
  project_id: string;
  format: "png" | "svg" | "json";
  status: "queued" | "succeeded" | "failed";
  document_version: number;
  download_url: string | null;
  job: Job | null;
  created_at: string;
};

function isErrorBody(v: unknown): v is ApiErrorBody {
  return typeof v === "object" && v !== null && "error" in v;
}

/** Map an API path (/api/v1/...) to the same-origin proxy URL. */
export function proxied(path: string): string {
  return `${API_BASE}${path}`;
}

export async function request<T>(
  method: "GET" | "POST" | "PATCH",
  path: string,
  body?: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const res = await fetchImpl(proxied(`/api/v1${path}`), {
    method,
    credentials: "same-origin",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    if (isErrorBody(data)) {
      throw new ApiError(res.status, data.error.code, data.error.message, data.error.request_id);
    }
    throw new ApiError(res.status, "unexpected", `Unexpected response (HTTP ${res.status})`);
  }
  return data as T;
}

export const api = {
  me: () => request<User>("GET", "/auth/me"),
  register: (email: string, password: string) =>
    request<User>("POST", "/auth/register", { email, password }),
  login: (email: string, password: string) =>
    request<{ user: User }>("POST", "/auth/login", { email, password }),
  logout: () => request<void>("POST", "/auth/logout"),
  workspaces: () => request<Workspace[]>("GET", "/workspaces"),
  createWorkspace: (name: string) => request<Workspace>("POST", "/workspaces", { name }),
  brands: (workspaceId: string) => request<Brand[]>("GET", `/workspaces/${workspaceId}/brands`),
  createBrand: (workspace_id: string, name: string, visual_identity: VisualIdentity) =>
    request<Brand>("POST", "/brands", { workspace_id, name, visual_identity }),
  brand: (id: string) => request<Brand>("GET", `/brands/${id}`),
  fonts: () => request<FontOption[]>("GET", "/fonts"),
  profile: (brandId: string) => request<Profile>("GET", `/brands/${brandId}/profile`),
  updateProfile: (brandId: string, visual_identity: VisualIdentity) =>
    request<Profile>("PATCH", `/brands/${brandId}/profile`, { visual_identity }),
  projects: (brandId: string) => request<Project[]>("GET", `/brands/${brandId}/design-projects`),
  createProject: (
    brandId: string,
    format: Project["format"],
    message: { headline: string; body?: string; call_to_action?: string },
  ) => request<Project>("POST", `/brands/${brandId}/design-projects`, { format, message }),
  project: (id: string) => request<Project>("GET", `/design-projects/${id}`),
  generate: (id: string) => request<Job>("POST", `/design-projects/${id}/generate`),
  job: (id: string) => request<Job>("GET", `/jobs/${id}`),
  exportProject: (id: string, format: Export["format"]) =>
    request<Export>("POST", `/design-projects/${id}/export`, { format }),
  getExport: (id: string) => request<Export>("GET", `/exports/${id}`),
};

/** Poll `load` until `done` returns true; resolves with the final value. */
export async function pollUntil<T>(
  load: () => Promise<T>,
  done: (v: T) => boolean,
  { intervalMs = 500, timeoutMs = 60_000, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)) } = {},
): Promise<T> {
  const start = Date.now();
  for (;;) {
    const v = await load();
    if (done(v)) return v;
    if (Date.now() - start > timeoutMs) throw new Error("timed out waiting for the worker");
    await sleep(intervalMs);
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return String(e);
}
