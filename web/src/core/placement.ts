/** Lógica do teste de nível (sem tela, para poder ser testada sozinha). */
import { CEFR, type Cefr } from "../content/nivel";

export const PER_LEVEL = 3;
export const PASS = 2;

export interface Step { done: boolean; level: Cefr }

/**
 * Decide o que vem depois de um bloco de perguntas.
 * Quem acerta 2 de 3 sobe um nível; quem erra mais que isso termina o teste.
 * O resultado é o nível mais alto em que a pessoa passou (no mínimo A1).
 */
export function nextStep(level: Cefr, right: number): Step {
  const i = CEFR.indexOf(level);
  if (right < PASS) return { done: true, level: CEFR[Math.max(0, i - 1)] ?? "A1" };
  const up = CEFR[i + 1];
  return up ? { done: false, level: up } : { done: true, level };
}
