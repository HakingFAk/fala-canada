import { describe, expect, it } from "vitest";
import { AULAS } from "../src/content/aulas";
import { CEFR, NIVEL } from "../src/content/nivel";
import { greeting, mergeResults, recentTurns, silenceMs, type Turn } from "../src/core/call";
import { dayKey, streakOf, weekOf } from "../src/core/days";
import { canBuild, pieces } from "../src/core/phrase";
import { nextStep } from "../src/core/placement";

describe("teste de nível", () => {
  it("sobe com 2 de 3, para com menos e nunca sai da escala", () => {
    expect(nextStep("A1", 2)).toEqual({ done: false, level: "A2" });
    expect(nextStep("B1", 1)).toEqual({ done: true, level: "A2" });
    expect(nextStep("A1", 0)).toEqual({ done: true, level: "A1" });
    expect(nextStep("C1", 3)).toEqual({ done: true, level: "C1" });
  });
  it("todo item tem uma lacuna e três opções diferentes", () => {
    for (const l of ["en", "fr"] as const) for (const lv of CEFR) {
      expect(NIVEL[l][lv].length).toBeGreaterThanOrEqual(3);
      for (const q of NIVEL[l][lv]) {
        expect(q.q.split("___").length, q.q).toBe(2);
        expect(new Set(q.o).size, q.q).toBe(3);
      }
    }
  });
});

describe("dias de estudo", () => {
  const now = new Date(2026, 11, 23, 22, 30);
  it("usa o dia do fuso local", () => expect(dayKey(now)).toBe("2026-12-23"));
  it("conta a sequência mesmo sem ter estudado hoje", () => {
    expect(streakOf(["2026-12-21", "2026-12-22"], now)).toBe(2);
    expect(streakOf(["2026-12-20", "2026-12-23"], now)).toBe(1);
    expect(streakOf([], now)).toBe(0);
  });
  it("a semana começa na segunda", () => {
    const w = weekOf(["2026-12-21"], now);
    expect(w[0]).toMatchObject({ key: "2026-12-21", done: true });
    expect(w.filter((d) => d.future).length).toBe(4);
  });
});

describe("ligação", () => {
  it("não repete texto quando o navegador devolve resultados acumulados", () => {
    expect(mergeResults(["I", "I want", "I want a coffee"])).toBe("I want a coffee");
    expect(mergeResults(["I want a coffee", "please"])).toBe("I want a coffee please");
    expect(mergeResults(["", " "])).toBe("");
  });
  it("o histórico enviado começa pela pessoa e alterna os papéis", () => {
    const t: Turn[] = Array.from({ length: 61 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: String(i) }));
    const r = recentTurns(t);
    expect(r.length).toBeLessThanOrEqual(24);
    expect(r[0]!.content).toBe("0");
    expect(r.at(-1)!.content).toBe("60");
    r.forEach((x, i) => expect(x.role).toBe(i % 2 ? "assistant" : "user"));
  });
  it("cumprimenta em português só quem está no começo", () => {
    expect(greeting("A1", "en", { kind: "free" }, "").at(-1)!.lang).toBe("pt");
    expect(greeting("B2", "fr", { kind: "free" }, "").at(-1)!.lang).toBe("target");
    expect(silenceMs("A1")).toBeGreaterThan(silenceMs("B2"));
  });
});

describe("conteúdo das lições", () => {
  it("as 15 lições têm explicação nos dois idiomas", () => expect(Object.keys(AULAS)).toHaveLength(15));
  for (const [id, a] of Object.entries(AULAS)) for (const l of ["en", "fr"] as const) {
    it(`${id} ${l}`, () => {
      const x = a[l];
      expect(x.ex.length).toBe(3);
      expect(x.fill.length).toBe(3);
      for (const [q, o] of x.fill) {
        expect(q.split("___").length, q).toBe(2);
        expect(new Set(o).size, q).toBe(3);
      }
      for (const t of [x.x, x.why, x.cult]) expect(t.split("“").length, t).toBe(t.split("”").length);
    });
  }
});

describe("monte a frase", () => {
  it("mantém a pontuação solta do francês junto da palavra", () => expect(pieces("C'est combien ?")).toEqual(["C'est", "combien ?"]));
  it("só usa frases de tamanho médio", () => {
    expect(canBuild("Hello there")).toBe(false);
    expect(canBuild("How much is this jacket?")).toBe(true);
  });
});
