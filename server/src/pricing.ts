/** Preço em US$ por milhão de tokens [entrada, saída]. Ajuste aqui se a tabela da Anthropic mudar. */
export const PRICES: Record<string, readonly [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};

export interface AnthropicUsage {
  input_tokens?: number;
  output_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
}

export function costUsd(model: string, usage: AnthropicUsage | undefined): number {
  const p = PRICES[model] ?? [4, 20];
  const u = usage ?? {};
  const input =
    (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) * 1.25 + (u.cache_read_input_tokens ?? 0) * 0.1;
  return (input / 1e6) * p[0] + ((u.output_tokens ?? 0) / 1e6) * p[1];
}

