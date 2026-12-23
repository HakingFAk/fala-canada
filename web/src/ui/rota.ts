/**
 * A rota: as 15 lições como paradas de uma estrada, do A1 ao C1, com a placa
 * do objetivo fincada no nível que ele exige.
 */
import { LBL, LEVELS, MODS } from "../content/data.js";
import { L } from "../core/dom.js";
import { S } from "../core/state.js";
import { esc } from "../core/html";

interface Goal { t: string; req: Record<string, number> }

/** Nível CEFR que corresponde a um CLB/NCLC (5–6 = B1, 7–8 = B2…). */
export function levelForClb(n: number): string {
  return n <= 2 ? "A1" : n <= 4 ? "A2" : n <= 6 ? "B1" : n <= 8 ? "B2" : "C1";
}

export function rotaHTML(goal: Goal, nextId: string): string {
  const scores = (S as unknown as { lessons: Record<string, Record<string, number>> }).lessons[L()] ?? {};
  const mods = MODS as unknown as { id: string; lv: string; t: string }[];
  const max = Math.max(...Object.values(goal.req));
  const at = levelForClb(max);
  const unit = (LBL as Record<string, string>)[L()] ?? "CLB";
  const done = mods.filter((m) => (scores[m.id] ?? 0) >= 75).length;
  const label = `${done} de ${mods.length} lições concluídas. Seu objetivo, ${goal.t}, pede ${unit} ${max}, no nível ${at}.`;
  return `<div class="rota" role="img" aria-label="${esc(label)}">${(LEVELS as { id: string }[]).map((lv) => `<div class="rota-lv">
    ${lv.id === at ? `<span class="placa">${unit} ${max}</span>` : ""}
    <span class="rota-line">${mods.filter((m) => m.lv === lv.id).map((m) => `<i class="${(scores[m.id] ?? 0) >= 75 ? "done" : m.id === nextId ? "next" : ""}"></i>`).join("")}</span>
    <span class="rota-id">${lv.id}</span></div>`).join("")}</div>`;
}
