import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import type { Env } from "../src/env";

/** KV em memória com a mesma interface usada pelo Worker. */
function memoryKV(): KVNamespace {
  const m = new Map<string, string>();
  return {
    async get(key: string, type?: string) {
      const v = m.get(key);
      if (v === undefined) return null;
      return type === "json" ? JSON.parse(v) : v;
    },
    async put(key: string, value: string) {
      m.set(key, value);
    },
    async delete(key: string) {
      m.delete(key);
    },
    async list(opts?: { prefix?: string }) {
      const keys = [...m.keys()].filter((k) => k.startsWith(opts?.prefix ?? "")).map((name) => ({ name }));
      return { keys, list_complete: true, cacheStatus: null };
    },
  } as unknown as KVNamespace;
}

const ORIGIN = "https://hakingfak.github.io";
const ADMIN = "senha-do-dono-123";
let env: Env;

const call = (path: string, init: RequestInit & { token?: string; origin?: string | null } = {}) => {
  const headers = new Headers(init.headers);
  if (init.origin !== null) headers.set("Origin", init.origin ?? ORIGIN);
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);
  if (init.body) headers.set("Content-Type", "application/json");
  return worker.fetch(new Request(`https://api.test${path}`, { ...init, headers }), env);
};
const post = (path: string, body: unknown, token?: string) =>
  call(path, { method: "POST", body: JSON.stringify(body), ...(token ? { token } : {}) });

async function newInvite(dailyUsd = 0.5): Promise<string> {
  const r = await post("/v1/admin/invites", { label: "Maria", dailyUsd }, ADMIN);
  expect(r.status).toBe(201);
  return ((await r.json()) as { code: string }).code;
}
async function login(code: string): Promise<string> {
  const r = await post("/v1/session", { code });
  expect(r.status).toBe(200);
  return ((await r.json()) as { token: string }).token;
}
const okBody = {
  model: "claude-sonnet-5-5",
  max_tokens: 1000,
  system: [{ type: "text", text: "Você é uma tutora.", cache_control: { type: "ephemeral" } }],
  messages: [{ role: "user", content: "Hi!" }],
  output_config: { effort: "low", format: { type: "json_schema", schema: { type: "object" } } },
};

beforeEach(() => {
  env = {
    FC_KV: memoryKV(),
    ANTHROPIC_API_KEY: "sk-ant-segredo-do-servidor",
    ADMIN_PASSWORD: ADMIN,
    SESSION_SECRET: "x".repeat(48),
    ALLOWED_ORIGINS: ORIGIN,
    ALLOWED_MODELS: "claude-opus-5-5,claude-sonnet-5-5,claude-haiku-5-5",
    DEFAULT_DAILY_USD: "0.50",
    GLOBAL_DAILY_USD: "5",
  };
});
afterEach(() => vi.unstubAllGlobals());

describe("CORS e origem", () => {
  it("responde ao preflight só para a origem oficial", async () => {
    const ok = await call("/v1/me", { method: "OPTIONS" });
    expect(ok.status).toBe(204);
    expect(ok.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
    const bad = await call("/v1/me", { method: "OPTIONS", origin: "https://evil.example" });
    expect(bad.status).toBe(403);
    expect(bad.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
  it("recusa pedidos de navegador vindos de outro site", async () => {
    const r = await call("/health", { origin: "https://evil.example" });
    expect(r.status).toBe(403);
  });
  it("envia cabeçalhos de segurança", async () => {
    const r = await call("/health");
    expect(r.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(r.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("dono e convites", () => {
  it("exige a senha do dono e bloqueia força bruta", async () => {
    for (let i = 0; i < 8; i++) expect((await call("/v1/admin/invites", { token: "errada" })).status).toBe(401);
    expect((await call("/v1/admin/invites", { token: "errada" })).status).toBe(429);
  });
  it("cria convite, guarda só o hash e permite revogar", async () => {
    const code = await newInvite();
    expect(code).toMatch(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/);
    const raw = JSON.stringify(await env.FC_KV.list({ prefix: "" }));
    expect(raw).not.toContain(code.replace(/-/g, ""));
    const token = await login(code.toLowerCase().replace(/-/g, " "));
    expect((await call("/v1/me", { token })).status).toBe(200);
    const list = (await (await call("/v1/admin/invites", { token: ADMIN })).json()) as { invites: { id: string }[] };
    const id = list.invites[0]!.id;
    expect((await post(`/v1/admin/invites/${id}/revoke`, {}, ADMIN)).status).toBe(200);
    expect((await call("/v1/me", { token })).status).toBe(403);
  });
  it("recusa convite errado e bloqueia depois de muitas tentativas", async () => {
    for (let i = 0; i < 8; i++) expect((await post("/v1/session", { code: "AAAA-BBBB-CCCC-DDDD" })).status).toBe(403);
    expect((await post("/v1/session", { code: "AAAA-BBBB-CCCC-DDDD" })).status).toBe(429);
  });
});

describe("sessão", () => {
  it("recusa token adulterado", async () => {
    const token = await login(await newInvite());
    const [body, sig] = token.split(".");
    const forged = `${body}x.${sig}`;
    expect((await call("/v1/me", { token: forged })).status).toBe(401);
    expect((await call("/v1/me")).status).toBe(401);
  });
});

describe("/v1/messages", () => {
  it("usa a chave do servidor, não devolve a chave e contabiliza o gasto", async () => {
    const token = await login(await newInvite());
    const seen: { url: string; headers: Headers; body: string }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      seen.push({ url, headers: new Headers(init.headers), body: String(init.body) });
      return new Response(
        JSON.stringify({ model: "claude-sonnet-5-5", content: [{ type: "text", text: "{}" }], stop_reason: "end_turn",
          usage: { input_tokens: 1000, output_tokens: 1000 } }),
        { status: 200 },
      );
    });
    const r = await post("/v1/messages", { ...okBody, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }, token);
    expect(r.status).toBe(200);
    const text = await r.text();
    expect(text).not.toContain("sk-ant");
    expect(seen[0]!.headers.get("x-api-key")).toBe("sk-ant-segredo-do-servidor");
    expect(seen[0]!.headers.get("anthropic-beta")).toBe("server-side-fallback-2026-07-01");
    expect(JSON.parse(seen[0]!.body).betas).toBeUndefined();
    const me = (await (await call("/v1/me", { token })).json()) as { usedTodayUsd: number; requestsToday: number };
    expect(me.requestsToday).toBe(1);
    expect(me.usedTodayUsd).toBeCloseTo(0.012, 6); // 1000*2/1e6 + 1000*10/1e6
  });

  it("recusa campos fora do formato do app (ferramentas, streaming, modelos não permitidos)", async () => {
    const token = await login(await newInvite());
    vi.stubGlobal("fetch", () => {
      throw new Error("não deveria chamar a Anthropic");
    });
    for (const body of [
      { ...okBody, tools: [{ name: "x" }] },
      { ...okBody, stream: true },
      { ...okBody, model: "claude-3-opus" },
      { ...okBody, max_tokens: 100000 },
      { ...okBody, messages: [{ role: "user", content: [{ type: "image", source: {} }] }] },
      { ...okBody, betas: ["computer-use-2025-01-24"] },
    ]) {
      const r = await post("/v1/messages", body, token);
      expect(r.status).toBe(400);
    }
  });

  it("para quando a pessoa passa do limite diário", async () => {
    const token = await login(await newInvite(0.01));
    vi.stubGlobal("fetch", async () =>
      new Response(JSON.stringify({ model: "claude-opus-5-5", usage: { input_tokens: 1000, output_tokens: 2000 } }), { status: 200 }),
    );
    expect((await post("/v1/messages", okBody, token)).status).toBe(200);
    const r = await post("/v1/messages", okBody, token);
    expect(r.status).toBe(429);
    expect(((await r.json()) as { error: { code: string } }).error.code).toBe("daily_limit");
  });

  it("não repassa a mensagem de erro bruta da Anthropic", async () => {
    const token = await login(await newInvite());
    vi.stubGlobal("fetch", async () =>
      new Response(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key sk-ant-123" } }), { status: 401 }),
    );
    const r = await post("/v1/messages", okBody, token);
    const t = await r.text();
    expect(r.status).toBe(502);
    expect(t).not.toContain("sk-ant");
    expect(t).toContain("upstream_authentication_error");
  });

  it("avisa quando o servidor não está configurado", async () => {
    env.ANTHROPIC_API_KEY = "";
    const token = await login(await newInvite());
    expect((await post("/v1/messages", okBody, token)).status).toBe(503);
  });
});
