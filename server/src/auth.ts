import { hmacSign, hmacVerify, normalizeCode, safeEqual, sha256Hex, b64url, fromB64url } from "./crypto";
import type { Env } from "./env";
import { HttpError } from "./http";
import { getInvite, recordFailure, tooManyFailures, type Invite } from "./store";

const SESSION_DAYS = 30;
const dec = new TextDecoder();
const enc = new TextEncoder();

interface SessionPayload {
  sub: string; // id do convite
  iat: number;
  exp: number;
  v: 1;
}

export const clientIp = (req: Request): string => req.headers.get("CF-Connecting-IP") ?? "local";

function requireSecret(env: Env): string {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    throw new HttpError(503, "not_configured", "O servidor ainda não foi configurado (SESSION_SECRET).");
  }
  return env.SESSION_SECRET;
}

export async function issueSession(env: Env, inviteId: string): Promise<{ token: string; expiresAt: number }> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = { sub: inviteId, iat: now, exp: now + SESSION_DAYS * 86400, v: 1 };
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = await hmacSign(requireSecret(env), body);
  return { token: `${body}.${sig}`, expiresAt: payload.exp * 1000 };
}

/** Valida o token e confere se o convite ainda existe e não foi revogado. */
export async function requireSession(req: Request, env: Env): Promise<Invite> {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const [body, sig, rest] = token.split(".");
  if (!body || !sig || rest !== undefined) throw new HttpError(401, "no_session", "Entre com seu convite.");
  if (!(await hmacVerify(requireSecret(env), body, sig))) {
    throw new HttpError(401, "bad_session", "Sessão inválida. Entre de novo com seu convite.");
  }
  let payload: SessionPayload;
  try {
    payload = JSON.parse(dec.decode(fromB64url(body))) as SessionPayload;
  } catch {
    throw new HttpError(401, "bad_session", "Sessão inválida. Entre de novo com seu convite.");
  }
  if (payload.v !== 1 || typeof payload.sub !== "string" || payload.exp * 1000 < Date.now()) {
    throw new HttpError(401, "expired", "Sua sessão expirou. Entre de novo com seu convite.");
  }
  const inv = await getInvite(env, payload.sub);
  if (!inv || inv.revoked) throw new HttpError(403, "revoked", "Este convite foi desativado pelo dono do app.");
  return inv;
}

/** Troca um código de convite por uma sessão, com limite de tentativas por IP. */
export async function loginWithInvite(req: Request, env: Env, code: unknown): Promise<Invite> {
  const ip = clientIp(req);
  if (await tooManyFailures(env, "invite", ip)) {
    throw new HttpError(429, "locked", "Muitas tentativas. Espere 15 minutos.");
  }
  const norm = typeof code === "string" ? normalizeCode(code) : "";
  if (norm.length !== 16) {
    await recordFailure(env, "invite", ip);
    throw new HttpError(400, "bad_invite", "Código de convite inválido.");
  }
  const inv = await getInvite(env, await sha256Hex(norm));
  if (!inv || inv.revoked) {
    await recordFailure(env, "invite", ip);
    throw new HttpError(403, "bad_invite", "Código de convite inválido ou desativado.");
  }
  return inv;
}

export async function requireAdmin(req: Request, env: Env): Promise<void> {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 10) {
    throw new HttpError(503, "not_configured", "Defina ADMIN_PASSWORD (10+ caracteres) no painel da Cloudflare.");
  }
  const ip = clientIp(req);
  if (await tooManyFailures(env, "admin", ip)) {
    throw new HttpError(429, "locked", "Muitas tentativas. Espere 15 minutos.");
  }
  const auth = req.headers.get("Authorization") ?? "";
  const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!(await safeEqual(given, env.ADMIN_PASSWORD))) {
    await recordFailure(env, "admin", ip);
    throw new HttpError(401, "bad_admin", "Senha do dono incorreta.");
  }
}
