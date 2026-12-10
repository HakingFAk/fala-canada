import type { Env } from "./env";

/** Convite guardado no KV. O código em si nunca é salvo, só o hash SHA-256 dele. */
export interface Invite {
  id: string; // hash SHA-256 do código normalizado
  label: string;
  dailyUsd: number;
  createdAt: number;
  revoked: boolean;
}

export interface Usage {
  usd: number;
  requests: number;
}

const DAY_TTL = 3 * 24 * 3600;
export const today = (): string => new Date().toISOString().slice(0, 10);

export async function getInvite(env: Env, id: string): Promise<Invite | null> {
  return env.FC_KV.get<Invite>(`inv:${id}`, "json");
}

export async function putInvite(env: Env, inv: Invite): Promise<void> {
  await env.FC_KV.put(`inv:${inv.id}`, JSON.stringify(inv));
}

export async function listInvites(env: Env): Promise<Invite[]> {
  const out: Invite[] = [];
  let cursor: string | undefined;
  do {
    const page: KVNamespaceListResult<unknown, string> = await env.FC_KV.list(
      cursor ? { prefix: "inv:", cursor } : { prefix: "inv:" },
    );
    for (const k of page.keys) {
      const inv = await env.FC_KV.get<Invite>(k.name, "json");
      if (inv) out.push(inv);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

const usageKey = (who: string, day = today()) => `use:${who}:${day}`;

export async function getUsage(env: Env, who: string): Promise<Usage> {
  return (await env.FC_KV.get<Usage>(usageKey(who), "json")) ?? { usd: 0, requests: 0 };
}

/**
 * Soma o custo de um pedido ao uso do dia. O KV é eventualmente consistente, então o limite
 * é "macio": em rajadas simultâneas pode passar um pouco. O teto global protege o dono.
 */
export async function addUsage(env: Env, who: string, usd: number): Promise<Usage> {
  const cur = await getUsage(env, who);
  const next = { usd: Math.round((cur.usd + usd) * 1e6) / 1e6, requests: cur.requests + 1 };
  await env.FC_KV.put(usageKey(who), JSON.stringify(next), { expirationTtl: DAY_TTL });
  return next;
}

/** Contador de tentativas erradas (senha do dono ou convite) por IP, para impedir força bruta. */
export async function tooManyFailures(env: Env, scope: string, ip: string): Promise<boolean> {
  const n = Number((await env.FC_KV.get(`fail:${scope}:${ip}`)) ?? "0");
  return n >= 8;
}

export async function recordFailure(env: Env, scope: string, ip: string): Promise<void> {
  const key = `fail:${scope}:${ip}`;
  const n = Number((await env.FC_KV.get(key)) ?? "0");
  await env.FC_KV.put(key, String(n + 1), { expirationTtl: 15 * 60 });
}
