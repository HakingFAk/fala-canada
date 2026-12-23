import { describe, expect, it } from "vitest";
import FALAS from "../voz/falas.json";
import LISTA from "../src/content/vozes.json";
import { MODS } from "../src/content/data.js";
import { ROTEIROS } from "../src/content/roteiros";
import { letraEm, vozId } from "../src/speech/voz";

describe("roteiros das aulas", () => {
  it("toda lição tem uma explicação para cada frase, nos dois idiomas", () => {
    for (const m of MODS) {
      const r = ROTEIROS[m.id]!;
      expect(r, m.id).toBeTruthy();
      expect(r.f.length, m.id).toBe(m.i.length);
      for (const t of [r.ola, r.fim, ...Object.values(r.en), ...Object.values(r.fr), ...r.f.flat()]) {
        expect(t.trim().length, m.id).toBeGreaterThan(8);
        expect((t.match(/“/g) || []).length, t).toBe((t.match(/”/g) || []).length);
        expect(t, "números por extenso").not.toMatch(/\d/);
      }
    }
  });
});

describe("voz gravada", () => {
  it("o nome do arquivo vem do texto e não muda", () => {
    const f = FALAS as { id: string; lang: "pt" | "en" | "fr"; alt: boolean; t: string }[];
    for (const x of f) expect(vozId(x.lang, x.t, x.alt), x.t).toBe(x.id);
    expect(new Set(f.map((x) => x.id)).size).toBe(f.length);
  });
  it("a lista de gravações só tem falas que o app usa", () => {
    const ids = new Set((FALAS as { id: string }[]).map((x) => x.id));
    for (const id of LISTA.ids.split(" ").filter(Boolean)) expect(ids.has(id), id).toBe(true);
  });
  it("o destaque das palavras anda do começo ao fim", () => {
    const t = "Hi, how's it going?";
    expect(letraEm(t, 0)).toBe(0);
    expect(letraEm(t, 1)).toBe(t.length - 1);
    expect(letraEm(t, 0.5)).toBeGreaterThan(3);
  });
});
