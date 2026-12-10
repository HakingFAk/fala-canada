/** Escapa texto para inserir em HTML. Toda resposta da IA e todo dado do usuário passa por aqui. */
export const esc = (s: unknown): string =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** Atalho tipado para querySelector. */
export function $<T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T | null {
  return root.querySelector<T>(sel);
}

/** Formata dólares no padrão brasileiro (US$ 0,12). */
export const usd = (n: number): string => (n < 0.01 && n > 0 ? "menos de US$ 0,01" : "US$ " + n.toFixed(2).replace(".", ","));
