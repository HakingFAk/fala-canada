/**
 * Fala Canadá – back-end (Cloudflare Workers).
 *
 * Rotas:
 *   GET  /health                       estado do servidor (sem dados)
 *   POST /v1/session  {code}           troca um convite por uma sessão de 30 dias
 *   GET  /v1/me                        uso de hoje e limite da pessoa
 *   POST /v1/messages                  chama a Claude com a chave do servidor (formato validado)
 *   GET  /v1/admin/invites             [dono] lista convites e uso de hoje
 *   POST /v1/admin/invites {label,dailyUsd}   [dono] cria convite (o código aparece só uma vez)
 *   POST /v1/admin/invites/:id/revoke  [dono] desativa um convite
 *
 * Privacidade: o servidor não grava conversas nem textos. Guarda só convites (hash do código,
 * apelido, limite) e o gasto do dia por convite, que expira sozinho em 3 dias.
 */
import { issueSession, loginWithInvite, requireAdmin, requireSession } from "./auth";
import { newInviteCode, normalizeCode, sha256Hex } from "./crypto";
import { money, type Env } from "./env";
import { allowedOrigin, corsHeaders, errorResponse, HttpError, json, readJson } from "./http";
import { costUsd, type AnthropicUsage } from "./pricing";
import { addUsage, getUsage, listInvites, putInvite, getInvite, today, type Invite } from "./store";
import { validateMessages } from "./validate";

const ANTHROPIC_VERSION = "2023-06-01";
const UPSTREAM_TIMEOUT_MS = 120_000;

function publicInvite(inv: Invite, usedUsd: number) {
  return {
    id: inv.id.slice(0, 12),
    label: inv.label,
    dailyUsd: inv.dailyUsd,
    createdAt: inv.createdAt,
    revoked: inv.revoked,
    usedTodayUsd: usedUsd,
  };
}

async function me(inv: Invite, env: Env) {
  const u = await getUsage(env, inv.id);
  return { label: inv.label, dailyUsd: inv.dailyUsd, usedTodayUsd: u.usd, requestsToday: u.requests, day: today() };
}

async function handleMessages(req: Request, env: Env): Promise<unknown> {
  const inv = await requireSession(req, env);
  if (!env.ANTHROPIC_API_KEY) {
    throw new HttpError(503, "not_configured", "O dono do app ainda não colocou a chave da Claude no servidor.");
  }
  const { body, betas } = validateMessages(await readJson(req), env);

  const [mine, global] = await Promise.all([getUsage(env, inv.id), getUsage(env, "global")]);
  if (mine.usd >= inv.dailyUsd) {
    throw new HttpError(429, "daily_limit", "Você chegou ao limite de uso de hoje. Volte amanhã.", {
      usedTodayUsd: mine.usd,
      dailyUsd: inv.dailyUsd,
    });
  }
  if (global.usd >= money(env.GLOBAL_DAILY_USD, 5)) {
    throw new HttpError(429, "global_limit", "O app chegou ao limite de uso de hoje. Volte amanhã.");
  }

  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-api-key": env.ANTHROPIC_API_KEY,
    "anthropic-version": ANTHROPIC_VERSION,
  };
  if (betas.length) headers["anthropic-beta"] = betas.join(",");
  const base = env.ANTHROPIC_BASE_URL || "https://api.anthropic.com";
  const path = betas.length ? "/v1/messages?beta=true" : "/v1/messages";

  let upstream: Response;
  try {
    upstream = await fetch(base + path, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    throw new HttpError(502, "upstream_unreachable", "Não foi possível falar com a Claude agora. Tente de novo.");
  }

  const data = (await upstream.json().catch(() => null)) as
    | { model?: string; usage?: AnthropicUsage; error?: { type?: string; message?: string } }
    | null;
  if (!upstream.ok || !data) {
    // Repassa só o tipo do erro; a mensagem da Anthropic pode citar detalhes da conta do dono.
    const type = data?.error?.type ?? "api_error";
    const status =
      upstream.status === 429 || upstream.status === 529 ? 503
      : upstream.status >= 500 || upstream.status === 401 || upstream.status === 403 ? 502
      : 400;
    const msg =
      upstream.status === 401 || upstream.status === 403
        ? "A chave da Claude do servidor foi recusada. Avise o dono do app."
        : upstream.status === 400 && /credit|billing/i.test(data?.error?.message ?? "")
          ? "A conta da Claude do dono do app está sem créditos. Avise o dono."
          : status === 503
            ? "A Claude está sobrecarregada agora. Tente de novo em instantes."
            : "A Claude recusou o pedido. Tente de novo.";
    throw new HttpError(status, `upstream_${type}`, msg);
  }

  const usd = costUsd(data.model ?? body.model, data.usage);
  await Promise.all([addUsage(env, inv.id, usd), addUsage(env, "global", usd)]);
  return data;
}

async function route(req: Request, env: Env): Promise<{ status: number; data: unknown }> {
  const url = new URL(req.url);
  const p = url.pathname.replace(/\/+$/, "") || "/";
  const m = req.method;

  if (m === "GET" && p === "/health") return { status: 200, data: { ok: true } };

  if (m === "POST" && p === "/v1/session") {
    const body = (await readJson(req)) as { code?: unknown };
    const inv = await loginWithInvite(req, env, body?.code);
    const s = await issueSession(env, inv.id);
    return { status: 200, data: { ...s, ...(await me(inv, env)) } };
  }
  if (m === "GET" && p === "/v1/me") return { status: 200, data: await me(await requireSession(req, env), env) };
  if (m === "POST" && p === "/v1/messages") return { status: 200, data: await handleMessages(req, env) };

  if (p.startsWith("/v1/admin/")) {
    await requireAdmin(req, env);
    if (m === "GET" && p === "/v1/admin/invites") {
      const all = await listInvites(env);
      const used = await Promise.all(all.map((i) => getUsage(env, i.id)));
      const g = await getUsage(env, "global");
      return {
        status: 200,
        data: {
          invites: all.map((i, k) => publicInvite(i, used[k]?.usd ?? 0)),
          globalTodayUsd: g.usd,
          globalDailyUsd: money(env.GLOBAL_DAILY_USD, 5),
        },
      };
    }
    if (m === "POST" && p === "/v1/admin/invites") {
      const b = (await readJson(req)) as { label?: unknown; dailyUsd?: unknown };
      const label = typeof b?.label === "string" ? b.label.trim().slice(0, 60) : "";
      if (!label) throw new HttpError(400, "invalid_request", "Dê um nome ao convite (ex.: Maria).");
      const dailyUsd = typeof b.dailyUsd === "number" ? b.dailyUsd : money(env.DEFAULT_DAILY_USD, 0.5);
      if (!(dailyUsd > 0 && dailyUsd <= 20)) throw new HttpError(400, "invalid_request", "Limite diário entre US$ 0,01 e US$ 20.");
      const code = newInviteCode();
      const inv: Invite = { id: await sha256Hex(normalizeCode(code)), label, dailyUsd, createdAt: Date.now(), revoked: false };
      await putInvite(env, inv);
      return { status: 201, data: { code, invite: publicInvite(inv, 0) } };
    }
    const rv = /^\/v1\/admin\/invites\/([0-9a-f]{12})\/(revoke|restore)$/.exec(p);
    if (m === "POST" && rv) {
      const all = await listInvites(env);
      const inv = all.find((i) => i.id.startsWith(rv[1] as string));
      if (!inv) throw new HttpError(404, "not_found", "Convite não encontrado.");
      inv.revoked = rv[2] === "revoke";
      await putInvite(env, inv);
      const fresh = (await getInvite(env, inv.id)) ?? inv;
      return { status: 200, data: { invite: publicInvite(fresh, (await getUsage(env, inv.id)).usd) } };
    }
  }
  throw new HttpError(404, "not_found", "Rota não encontrada.");
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = allowedOrigin(req, env);
    if (req.method === "OPTIONS") {
      return new Response(null, { status: origin ? 204 : 403, headers: corsHeaders(origin) });
    }
    // Pedidos de navegador vindos de outro site são recusados (o app só funciona no endereço oficial).
    if (req.headers.get("Origin") && !origin) {
      return errorResponse(new HttpError(403, "bad_origin", "Origem não permitida."), null);
    }
    try {
      const { status, data } = await route(req, env);
      return json(data, status, origin);
    } catch (err) {
      return errorResponse(err, origin);
    }
  },
} satisfies ExportedHandler<Env>;
