/** Configuração central do app (valores públicos; nenhum segredo fica no front-end). */

/** Endereço do servidor do app (Cloudflare Worker). Definido no build por VITE_API_BASE. */
export const API_BASE: string = (import.meta.env.VITE_API_BASE ?? "").replace(/\/+$/, "");

/** Modelo de reconhecimento de fonemas (roda no aparelho, sem enviar áudio). */
export const PH_MODEL = "onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX";

/** Origem dos arquivos do modelo. Em testes locais pode apontar para um servidor falso. */
export const HF_BASE: string = (() => {
  if (import.meta.env.VITE_TEST === "1") {
    try {
      return localStorage.getItem("fc_hfbase") || "https://huggingface.co";
    } catch {
      /* armazenamento indisponível */
    }
  }
  return "https://huggingface.co";
})();

/** Preço em US$ por milhão de tokens [entrada, saída]: só para mostrar estimativa de gasto. */
export const PRICE: Record<string, readonly [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};
