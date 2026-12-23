/** Regras da ligação que não dependem da tela nem do microfone (testáveis sozinhas). */
export type Say = { lang: "pt" | "target"; text: string };
export type Topic = { kind: "free" } | { kind: "scen"; title: string; role: string; goal: string } | { kind: "lesson"; title: string; can: string; phrases: string[] };
export interface Turn { role: "user" | "assistant"; content: string }

/**
 * Junta os trechos do reconhecimento de voz do navegador.
 * No Android, cada resultado repete tudo o que veio antes; nos outros, são pedaços seguidos.
 */
export function mergeResults(parts: readonly string[]): string {
  const out: string[] = [];
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) continue;
    const last = out[out.length - 1];
    if (last !== undefined && p.toLowerCase().startsWith(last.toLowerCase())) out[out.length - 1] = p;
    else out.push(p);
  }
  return out.join(" ");
}

/** Quanto silêncio indica que a pessoa terminou: iniciantes pausam mais para pensar. */
export const silenceMs = (level: string): number => (level === "A1" || level === "A2" ? 2300 : 1700);

/** Últimos turnos enviados ao servidor; sempre começa por um turno da pessoa. */
export function recentTurns(turns: readonly Turn[], max = 24): Turn[] {
  const first = turns[0];
  if (turns.length <= max || !first) return [...turns];
  let tail = turns.slice(-(max - 1));
  while (tail.length && tail[0]!.role !== "assistant") tail = tail.slice(1);
  return [first, ...tail];
}

/** Primeira fala da Clara: sai na hora, sem esperar o servidor. */
export function greeting(level: string, lang: "en" | "fr", topic: Topic, last: string): Say[] {
  const pt = level === "A1" || level === "A2";
  const hi: Say = { lang: "target", text: lang === "en" ? "Hi! It's Clara." : "Allô ! C'est Clara." };
  if (topic.kind !== "free") {
    return [hi, { lang: "pt", text: topic.kind === "scen" ? `Vamos treinar: ${topic.title}. Eu faço a outra pessoa. Pode começar tranquilo, eu te ajudo.` : `Vamos usar o que você viu na lição ${topic.title}.` }];
  }
  if (pt) return [hi, { lang: "pt", text: last ? `Que bom falar com você de novo! Da última vez a gente falou de ${last}. Quer continuar ou prefere outro assunto?` : "Que bom que você ligou! O que você quer aprender ou conversar hoje?" }];
  if (lang === "en") return [hi, { lang: "target", text: last ? "Good to hear from you again! Should we pick up where we left off, or talk about something new?" : "I'm glad you called. What would you like to talk about today?" }];
  return [hi, { lang: "target", text: last ? "Contente de te reparler ! On continue où on était rendus, ou tu veux parler d'autre chose ?" : "Je suis contente que tu appelles. De quoi as-tu envie de parler aujourd'hui ?" }];
}

export const clock = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
