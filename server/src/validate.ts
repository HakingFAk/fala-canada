import { list, type Env } from "./env";
import { HttpError } from "./http";

/**
 * Só deixa passar o formato que o app usa. Qualquer outro campo (ferramentas, streaming,
 * metadados, etc.) é recusado: a chave do dono não vira um "proxy" genérico da Claude.
 */
export interface TextBlock {
  type: "text";
  text: string;
  cache_control?: { type: "ephemeral" };
}

export interface MessagesRequest {
  model: string;
  max_tokens: number;
  system?: string | TextBlock[];
  messages: { role: "user" | "assistant"; content: string | TextBlock[] }[];
  output_config?: {
    effort?: "low" | "medium" | "high";
    format?: { type: "json_schema"; schema: Record<string, unknown> };
  };
  fallbacks?: "default";
}

export interface ValidatedRequest {
  body: MessagesRequest;
  betas: string[];
}

const ALLOWED_TOP = new Set(["model", "max_tokens", "system", "messages", "output_config", "fallbacks", "betas"]);
const ALLOWED_BETAS = new Set(["server-side-fallback-2026-07-01"]);
const MAX_TOKENS = 16000;
const MAX_SYSTEM_CHARS = 40_000;
const MAX_MESSAGES_CHARS = 60_000;
const MAX_MESSAGES = 60;
const MAX_SCHEMA_CHARS = 30_000;

const bad = (msg: string) => new HttpError(400, "invalid_request", msg);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function textBlocks(v: unknown, where: string, allowCache: boolean): { blocks: string | TextBlock[]; chars: number } {
  if (typeof v === "string") return { blocks: v, chars: v.length };
  if (!Array.isArray(v) || v.length === 0 || v.length > 8) throw bad(`${where}: formato inválido.`);
  let chars = 0;
  const blocks = v.map((b): TextBlock => {
    if (!isObj(b) || b.type !== "text" || typeof b.text !== "string") throw bad(`${where}: só texto é aceito.`);
    for (const k of Object.keys(b)) if (!["type", "text", "cache_control"].includes(k)) throw bad(`${where}: campo ${k} não é aceito.`);
    chars += b.text.length;
    const out: TextBlock = { type: "text", text: b.text };
    if (b.cache_control !== undefined) {
      if (!allowCache || !isObj(b.cache_control) || b.cache_control.type !== "ephemeral") throw bad(`${where}: cache inválido.`);
      out.cache_control = { type: "ephemeral" };
    }
    return out;
  });
  return { blocks, chars };
}

export function validateMessages(input: unknown, env: Env): ValidatedRequest {
  if (!isObj(input)) throw bad("Corpo inválido.");
  for (const k of Object.keys(input)) if (!ALLOWED_TOP.has(k)) throw bad(`Campo "${k}" não é aceito.`);

  const models = list(env.ALLOWED_MODELS);
  if (typeof input.model !== "string" || !models.includes(input.model)) throw bad("Modelo não permitido.");
  const maxTokens = input.max_tokens;
  if (typeof maxTokens !== "number" || !Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > MAX_TOKENS) {
    throw bad(`max_tokens deve ficar entre 1 e ${MAX_TOKENS}.`);
  }
  const body: MessagesRequest = { model: input.model, max_tokens: maxTokens, messages: [] };

  if (input.system !== undefined) {
    const s = textBlocks(input.system, "system", true);
    if (s.chars > MAX_SYSTEM_CHARS) throw bad("Instruções longas demais.");
    body.system = s.blocks;
  }

  if (!Array.isArray(input.messages) || input.messages.length === 0 || input.messages.length > MAX_MESSAGES) {
    throw bad("Mensagens inválidas.");
  }
  let total = 0;
  body.messages = input.messages.map((m, i) => {
    if (!isObj(m) || (m.role !== "user" && m.role !== "assistant")) throw bad(`Mensagem ${i + 1} inválida.`);
    for (const k of Object.keys(m)) if (k !== "role" && k !== "content") throw bad(`Mensagem ${i + 1}: campo ${k} não é aceito.`);
    const c = textBlocks(m.content, `Mensagem ${i + 1}`, false);
    total += c.chars;
    return { role: m.role, content: c.blocks };
  });
  if (total > MAX_MESSAGES_CHARS) throw bad("Conversa longa demais.");
  if (body.messages[0]?.role !== "user") throw bad("A conversa deve começar pelo usuário.");

  if (input.output_config !== undefined) {
    const oc = input.output_config;
    if (!isObj(oc)) throw bad("output_config inválido.");
    for (const k of Object.keys(oc)) if (k !== "effort" && k !== "format") throw bad(`output_config.${k} não é aceito.`);
    const out: NonNullable<MessagesRequest["output_config"]> = {};
    if (oc.effort !== undefined) {
      if (oc.effort !== "low" && oc.effort !== "medium" && oc.effort !== "high") throw bad("effort inválido.");
      out.effort = oc.effort;
    }
    if (oc.format !== undefined) {
      const f = oc.format;
      if (!isObj(f) || f.type !== "json_schema" || !isObj(f.schema) || Object.keys(f).some((k) => k !== "type" && k !== "schema")) {
        throw bad("format inválido.");
      }
      if (JSON.stringify(f.schema).length > MAX_SCHEMA_CHARS) throw bad("Esquema grande demais.");
      out.format = { type: "json_schema", schema: f.schema };
    }
    body.output_config = out;
  }

  const betas: string[] = [];
  if (input.betas !== undefined) {
    if (!Array.isArray(input.betas) || input.betas.some((b) => typeof b !== "string" || !ALLOWED_BETAS.has(b))) {
      throw bad("Recurso beta não permitido.");
    }
    betas.push(...(input.betas as string[]));
  }
  if (input.fallbacks !== undefined) {
    if (input.fallbacks !== "default" || betas.length === 0) throw bad("fallbacks inválido.");
    body.fallbacks = "default";
  }
  return { body, betas };
}
