/** Datas no fuso da pessoa (AAAA-MM-DD). Em UTC, estudar à noite no Brasil contava para o dia seguinte. */
export function dayKey(d: Date = new Date()): string {
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function shift(d: Date, n: number): Date {
  // meio-dia evita erro na virada do horário de verão
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
}

/** Dias seguidos de estudo. Hoje ainda sem estudo não quebra a sequência. */
export function streakOf(days: readonly string[], now: Date = new Date()): number {
  const set = new Set(days);
  let d = shift(now, 0);
  if (!set.has(dayKey(d))) d = shift(d, -1);
  let n = 0;
  while (set.has(dayKey(d))) {
    n++;
    d = shift(d, -1);
  }
  return n;
}

export interface WeekDay { key: string; label: string; name: string; done: boolean; today: boolean; future: boolean }

/** Semana atual, de segunda a domingo. */
export function weekOf(days: readonly string[], now: Date = new Date()): WeekDay[] {
  const set = new Set(days);
  const monday = shift(now, -((now.getDay() + 6) % 7));
  const names = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
  const today = dayKey(now);
  return names.map((name, i) => {
    const key = dayKey(shift(monday, i));
    return { key, name, label: name.charAt(0).toUpperCase(), done: set.has(key), today: key === today, future: key > today };
  });
}
