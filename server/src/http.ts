import { list, type Env } from "./env";

/** Erro com status HTTP e um código estável que o front-end traduz para o usuário. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

const SECURITY_HEADERS: Record<string, string> = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "Cross-Origin-Resource-Policy": "cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

export function allowedOrigin(req: Request, env: Env): string | null {
  const origin = req.headers.get("Origin");
  if (!origin) return null;
  return list(env.ALLOWED_ORIGINS).includes(origin) ? origin : null;
}

export function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function json(data: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...SECURITY_HEADERS, ...corsHeaders(origin) },
  });
}

export function errorResponse(err: unknown, origin: string | null): Response {
  if (err instanceof HttpError) {
    return json({ error: { code: err.code, message: err.message, ...err.extra } }, err.status, origin);
  }
  // Nunca devolve detalhes internos (pilha, chave, resposta bruta) ao navegador.
  return json({ error: { code: "internal", message: "Erro interno. Tente de novo." } }, 500, origin);
}

const MAX_BODY = 256 * 1024;

/** Lê o corpo JSON com limite de tamanho, para não aceitar pedidos gigantes. */
export async function readJson(req: Request): Promise<unknown> {
  const type = req.headers.get("Content-Type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "bad_content_type", "Envie JSON.");
  }
  const declared = Number(req.headers.get("Content-Length") ?? "0");
  if (declared > MAX_BODY) throw new HttpError(413, "too_large", "Pedido grande demais.");
  const text = await req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, "too_large", "Pedido grande demais.");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "bad_json", "JSON inválido.");
  }
}
