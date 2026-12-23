/** Utilidades do exercício "monte a frase". */

/** Separa a frase em peças; sinais soltos (francês: "?" com espaço) ficam com a palavra anterior. */
export function pieces(text: string): string[] {
  const out: string[] = [];
  for (const w of text.trim().split(/\s+/)) {
    if (out.length && /^[?!:;.,»]+$/.test(w)) out[out.length - 1] += " " + w;
    else out.push(w);
  }
  return out;
}

/** Só frases de tamanho médio viram exercício de montar. */
export const canBuild = (text: string): boolean => {
  const n = pieces(text).length;
  return n >= 3 && n <= 9;
};
