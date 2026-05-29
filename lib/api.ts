/**
 * OrchestriX PMO — Mobile API client
 * Mirrors the web app's lib/api.ts but uses SecureStore for token storage.
 */

import * as SecureStore from "expo-secure-store";

export const BASE_URL = "https://orchestrixpmo.com";

// ── Token helpers ────────────────────────────────────────────────────────────

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync("ken_token");
}

export async function saveToken(token: string): Promise<void> {
  await SecureStore.setItemAsync("ken_token", token);
}

export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync("ken_token");
  await SecureStore.deleteItemAsync("ken_user");
}

export async function getUser(): Promise<KenUser | null> {
  const raw = await SecureStore.getItemAsync("ken_user");
  if (!raw) return null;
  try { return JSON.parse(raw) as KenUser; } catch { return null; }
}

export async function saveUser(user: KenUser): Promise<void> {
  await SecureStore.setItemAsync("ken_user", JSON.stringify(user));
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface KenUser {
  user_id: string;
  user_name: string;
  user_role: string;
  org_id: string;
  org_name: string;
  org_slug: string;
  is_superadmin?: boolean;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: string;
  rag_status: string;
  framework: string;
  start_date?: string;
  end_date?: string;
  budget_aud?: number;
  health_score?: number;
  client_name?: string;
  project_manager?: string;
  created_at: string;
  updated_at: string;
}

export interface RaidItem {
  id: string;
  raid_type: "risk" | "assumption" | "issue" | "dependency";
  title: string;
  description?: string;
  status: string;
  severity?: string;
  owner?: string;
  due_date?: string;
}

export interface Artefact {
  id: string;
  title: string;
  status: string;
  agent: string;
  artefact_type?: string;
  review_priority?: string;
  created_at: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

// ── HTTP helper ──────────────────────────────────────────────────────────────

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });
  if (res.status === 401) {
    await clearToken();
    throw new Error("UNAUTHORISED");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { detail?: string }).detail ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export async function login(orgSlug: string, email: string, password: string): Promise<KenUser> {
  const data = await request<{
    access_token: string;
    user_id: string;
    user_name: string;
    user_role: string;
    org_id: string;
    org_name: string;
    org_slug: string;
    is_superadmin?: boolean;
  }>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ org_slug: orgSlug, email, password }),
  });
  const user: KenUser = {
    user_id: data.user_id,
    user_name: data.user_name,
    user_role: data.user_role,
    org_id: data.org_id,
    org_name: data.org_name,
    org_slug: data.org_slug,
    is_superadmin: data.is_superadmin,
  };
  await saveToken(data.access_token);
  await saveUser(user);
  return user;
}

// ── Dashboard ────────────────────────────────────────────────────────────────

export async function getDashboard() {
  return request<{
    total_projects: number;
    active_projects: number;
    pending_reviews: number;
    agents_online: number;
    artefacts_this_week: number;
    red_projects: number;
    amber_projects: number;
  }>("/api/v1/dashboard/overview");
}

// ── Projects ─────────────────────────────────────────────────────────────────

export async function getProjects(): Promise<Project[]> {
  const data = await request<{ projects: Project[] }>("/api/v1/projects");
  return data.projects;
}

export async function getProject(id: string): Promise<{ project: Project; agent_statuses: unknown[]; recent_artefacts: Artefact[] }> {
  return request(`/api/v1/projects/${id}`);
}

// ── RAID ──────────────────────────────────────────────────────────────────────

export async function getRaid(projectId: string): Promise<{ items: RaidItem[]; summary: Record<string, number> }> {
  return request(`/api/v1/projects/${projectId}/raid`);
}

export async function createRaidItem(projectId: string, item: Partial<RaidItem>): Promise<{ item: RaidItem }> {
  return request(`/api/v1/projects/${projectId}/raid`, {
    method: "POST",
    body: JSON.stringify(item),
  });
}

// ── Artefacts ────────────────────────────────────────────────────────────────

export async function getArtefacts(status?: string): Promise<{ items: Artefact[]; total: number }> {
  const qs = status ? `?status=${status}` : "";
  return request(`/api/v1/artefacts${qs}`);
}

export async function reviewArtefact(id: string, decision: "approved" | "rejected" | "revision_requested", notes?: string) {
  return request(`/api/v1/reviews/${id}`, {
    method: "POST",
    body: JSON.stringify({ decision, notes }),
  });
}

// ── Chat ─────────────────────────────────────────────────────────────────────

export async function sendMessage(projectId: string, message: string, conversationId?: string) {
  return request<{ reply: string; conversation_id: string; artefacts?: Artefact[] }>(
    "/api/v1/chat",
    {
      method: "POST",
      body: JSON.stringify({ project_id: projectId, message, conversation_id: conversationId }),
    }
  );
}
