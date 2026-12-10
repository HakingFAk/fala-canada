/** Ligações e variáveis do Worker. Segredos chegam pelo painel da Cloudflare ou `wrangler secret put`. */
export interface Env {
  FC_KV: KVNamespace;
  /** Chave da Claude do dono do app. Nunca é enviada ao navegador. */
  ANTHROPIC_API_KEY: string;
  /** Senha do painel do dono (criar e revogar convites). */
  ADMIN_PASSWORD: string;
  /** Segredo aleatório que assina os tokens de sessão. */
  SESSION_SECRET: string;
  /** Origens com permissão de chamar a API, separadas por vírgula. */
  ALLOWED_ORIGINS: string;
  ALLOWED_MODELS: string;
  DEFAULT_DAILY_USD: string;
  GLOBAL_DAILY_USD: string;
  /** Só para testes locais: aponta para um servidor falso no lugar da Anthropic. */
  ANTHROPIC_BASE_URL?: string;
}

export const list = (v: string | undefined): string[] =>
  (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export const money = (v: string | undefined, fallback: number): number => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
