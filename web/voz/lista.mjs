/**
 * Lista tudo o que o app fala e que pode ser gravado: `npm run vozes:lista` → voz/falas.json
 * Monta as mesmas aulas do app (sem navegador) e junta as falas de cada passo.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

/* o mínimo de navegador para os módulos do app carregarem no Node */
const nada = () => {};
const el = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : k === Symbol.iterator ? [][Symbol.iterator].bind([]) : el), set: () => true, apply: () => el, construct: () => el });
const mem = new Map();
Object.assign(globalThis, {
  document: { addEventListener: nada, removeEventListener: nada, querySelector: () => el, getElementById: () => el, querySelectorAll: () => [], createElement: () => el, body: el, documentElement: el, baseURI: "http://x/", hidden: true, title: "" },
  localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  location: { hash: "", href: "http://x/", protocol: "http:", host: "x", search: "", pathname: "/" }, history: { replaceState: nada, pushState: nada },
  Image: class { set src(_) {} addEventListener() {} }, addEventListener: nada, matchMedia: () => ({ matches: false, addEventListener: nada, addListener: nada }), requestAnimationFrame: nada, setInterval: () => 0,
});
globalThis.window = globalThis; globalThis.self = globalThis;

/* o app.js monta a tela ao carregar; aqui só interessam os nomes que ele exporta */
const semTela = { name: "sem-tela", enforce: "pre", load(id) {
  if (!id.endsWith("/src/app.js")) return null;
  return [...readFileSync(id, "utf8").matchAll(/export (?:async )?(?:function|const|let) (\w+)/g)].map((m) => `export const ${m[1]} = () => {};`).join("\n");
} };
const srv = await createServer({ configFile: false, plugins: [semTela], server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error" });
const mod = (p) => srv.ssrLoadModule(p);
const P = await mod("/src/video/player.js");
const D = await mod("/src/content/data.js");
const { AULAS } = await mod("/src/content/aulas.ts");
const { GUIA } = await mod("/src/content/guia.ts");
const { S } = await mod("/src/core/state.js");
const { vozId } = await mod("/src/speech/voz.ts");

const falas = new Map();
function junta(lang, alt, texto, onde) {
  const t = (lang === "pt" ? P.natText(texto) : texto).replace(/\s+/g, " ").trim();
  if (!t) return;
  const id = vozId(lang, t, alt), ja = falas.get(id);
  if (ja && (ja.t !== t || ja.lang !== lang || ja.alt !== !!alt)) throw new Error("dois textos com o mesmo id: " + t + " / " + ja.t);
  if (!ja) falas.set(id, { id, lang, alt: !!alt, t, onde });
}
const ANT = [["A", 0], ["B", 1], ["C", 2]];
for (const l of ["en", "fr"]) {
  S.lang = l;
  const ix = l === "en" ? 0 : 1;
  const video = (v, onde) => v.scenes.map(P.compileScene).forEach((c) => c.steps.forEach((s) => s.say && junta(s.lang === "pt" ? "pt" : l, s.alt, s.say, onde)));
  for (const m of D.MODS) {
    video(P.lessonVideo(m), "aula");
    m.i.forEach((x) => junta(l, false, x[ix], "aula"));
    (D.DLG[m.id] || []).forEach((d) => { junta(l, !!d[0], d[ix + 1], "aula"); });
    const a = AULAS[m.id][l];
    [a.good, ...a.ex.map((x) => x[0]), ...a.fill.map((f) => f[0].replace("___", f[1][0]).replace(/([’'])\s/g, "$1"))].forEach((t) => junta(l, false, t, "licao"));
  }
  D.SOUNDS[l].forEach((s, k) => video(P.soundVideo(s, k), "som"));
  (l === "en" ? D.EXAMS.en.map((_, k) => k) : ["tef", "tcf"]).forEach((k) => video(P.examVideo(k), "prova"));
  if (l === "fr") D.GRAM.forEach((g, k) => video(P.grammarVideo(g, k), "gramatica"));
  GUIA[l].forEach((t) => t.items.forEach((i) => junta(l, false, i.say, "guia")));
}
for (const [L] of ANT) junta("pt", false, `A resposta é a letra ${L}.`, "aula");
junta("en", false, "Hi there! Welcome to Canada. It's pretty cold out today, eh?", "aula");
junta("fr", false, "Bonjour ! Bienvenue au Canada. Il fait pas mal froid aujourd'hui, hein ?", "aula");
junta("pt", false, "Olá! Eu sou a Clara. Nesta aula, você vai aprender frases que vai usar de verdade no Canadá.", "aula");

const lista = [...falas.values()];
writeFileSync(new URL("./falas.json", import.meta.url), "[\n" + lista.map((x) => JSON.stringify(x)).join(",\n") + "\n]\n");
const soma = {};
for (const f of lista) { const k = `${f.lang}${f.alt ? " (2ª voz)" : ""} · ${f.onde}`; (soma[k] ??= { falas: 0, letras: 0 }).falas++; soma[k].letras += f.t.length; }
console.table(soma);
console.log(lista.length, "falas,", lista.reduce((n, f) => n + f.t.length, 0), "letras");
await srv.close();
process.exit(0);
