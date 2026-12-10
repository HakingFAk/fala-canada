/**
 * Cliente do servidor do Fala Canadá.
 *
 * Segurança:
 * - O navegador nunca recebe nem guarda a chave da Claude: ela fica no servidor.
 * - O que fica salvo no aparelho é só um token de sessão assinado (30 dias), que o dono pode
 *   invalidar revogando o convite.
 * - A senha do dono fica só na memória desta aba (nunca é gravada).
 */
import { API_BASE } from "../config";

export interface Session {
  token: string;
  expiresAt: number;
  label: string;
  dailyUsd: number;
  usedTodayUsd: number;
}

export interface Me {
  label: string;
  dailyUsd: number;
  usedTodayUsd: number;
  requestsToday: number;
  day: string;
}

export interface InviteInfo {
  id: string;
  label: string;
  dailyUsd: number;
  createdAt: number;
  revoked: boolean;
  usedTodayUsd: number;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const SESSION_KEY = "fc_session";
let adminPassword = "";

function read(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<Session>;
    if (typeof s.token !== "string" || typeof s.expiresAt !== "number" || s.expiresAt < Date.now()) return null;
    return {
      token: s.token,
      expiresAt: s.expiresAt,
      label: String(s.label ?? ""),
      dailyUsd: Number(s.dailyUsd ?? 0),
      usedTodayUsd: Number(s.usedTodayUsd ?? 0),
    };
  } catch {
    return null;
  }
}

function write(s: Session | null): void {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* armazenamento indisponível (modo privado): a sessão vale só enquanto a aba estiver aberta */
  }
  memory = s;
}

let memory: Session | null = read();

export const session = (): Session | null => (memory && memory.expiresAt > Date.now() ? memory : null);
export const hasSession = (): boolean => session() !== null;
export const serverConfigured = (): boolean => API_BASE.startsWith("https://") || import.meta.env.VITE_TEST === "1";

type Auth = "session" | "admin" | "none";

async function request<T>(path: string, init: { method?: string; body?: unknown; auth?: Auth } = {}): Promise<T> {
  if (!serverConfigured()) throw new ApiError(0, "no_server", "O endereço do servidor não foi configurado.");
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.auth === "session") {
    const s = session();
    if (!s) throw new ApiError(401, "no_session", "Entre com seu convite.");
    headers.Authorization = `Bearer ${s.token}`;
  } else if (init.auth === "admin") {
    if (!adminPassword) throw new ApiError(401, "bad_admin", "Digite a senha do dono.");
    headers.Authorization = `Bearer ${adminPassword}`;
  }
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      headers,
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "network", "Sem conexão com o servidor do app. Confira a internet.");
  }
  const data = (await res.json().catch(() => null)) as
    | (T & { error?: { code?: string; message?: string } & Record<string, unknown> })
    | null;
  if (!res.ok || !data) {
    const e = data?.error;
    const code = e?.code ?? `http_${res.status}`;
    if (init.auth === "session" && ["bad_session", "expired", "revoked", "no_session"].includes(code)) write(null);
    if (init.auth === "admin" && code === "bad_admin") adminPassword = "";
    throw new ApiError(res.status, code, e?.message ?? "Erro do servidor. Tente de novo.", e ?? {});
  }
  return data;
}

export async function login(code: string): Promise<Session> {
  const s = await request<Session>("/v1/session", { body: { code: code.trim() }, auth: "none" });
  write(s);
  return s;
}

export function logout(): void {
  write(null);
}

export async function me(): Promise<Me> {
  const m = await request<Me>("/v1/me", { auth: "session" });
  const s = session();
  if (s) write({ ...s, label: m.label, dailyUsd: m.dailyUsd, usedTodayUsd: m.usedTodayUsd });
  return m;
}

/** Corpo no formato da API de mensagens (o servidor valida e recusa qualquer outro campo). */
export interface MessagesBody {
  model: string;
  max_tokens: number;
  system: { type: "text"; text: string; cache_control?: { type: "ephemeral" } }[];
  messages: { role: "user" | "assistant"; content: string }[];
  output_config?: { effort?: string; format?: { type: "json_schema"; schema: object } };
  betas?: string[];
  fallbacks?: "default";
}

export interface MessagesResult {
  model: string;
  stop_reason: string | null;
  content: { type: string; text?: string }[];
  usage?: Record<string, number>;
}

export async function messages(body: MessagesBody): Promise<MessagesResult> {
  return request<MessagesResult>("/v1/messages", { body, auth: "session" });
}

/* ---------- painel do dono ---------- */

export function setAdminPassword(pw: string): void {
  adminPassword = pw;
}
export const adminUnlocked = (): boolean => adminPassword !== "";
export function lockAdmin(): void {
  adminPassword = "";
}

export async function adminList(): Promise<{ invites: InviteInfo[]; globalTodayUsd: number; globalDailyUsd: number }> {
  return request("/v1/admin/invites", { auth: "admin" });
}

export async function adminCreate(label: string, dailyUsd: number): Promise<{ code: string; invite: InviteInfo }> {
  return request("/v1/admin/invites", { body: { label, dailyUsd }, auth: "admin" });
}

export async function adminSetRevoked(id: string, revoked: boolean): Promise<{ invite: InviteInfo }> {
  if (!/^[0-9a-f]{12}$/.test(id)) throw new ApiError(400, "invalid_request", "Convite inválido.");
  return request(`/v1/admin/invites/${id}/${revoked ? "revoke" : "restore"}`, { body: {}, auth: "admin" });
}

export async function health(): Promise<boolean> {
  try {
    await request<{ ok: boolean }>("/health");
    return true;
  } catch {
    return false;
  }
}
