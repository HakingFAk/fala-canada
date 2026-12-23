/**
 * Guia canadense: como os canadenses falam e escrevem (inglês do Canadá / francês do Québec).
 * Conteúdo estático e confiável (content/guia.ts); tudo o que vem de dados é escapado com esc().
 */
import { GUIA, type GuideItem, type GuideTopic } from "../content/guia";
import { $, esc } from "../core/html";
import { L } from "../core/dom.js";
import { S, markDay, save } from "../core/state.js";
import { speak, stopSpeech } from "../speech/voice.js";
import { IC } from "../ui/helpers.js";
import { badge, render, syncUrl } from "../app.js";
import { toast } from "../ui/toast";

type Lang = "en" | "fr";
type Tab = "regras" | "frases" | "teste";
/** "x": qual forma soa canadense; "pt": o que a frase quer dizer. */
interface Question { kind: "x" | "pt"; item: GuideItem; opts: string[]; answer: string }
interface Quiz { qs: Question[]; i: number; right: number; answered: boolean }

/** Parte do estado global usada aqui (state.js é JavaScript; os tipos ficam declarados neste ponto). */
const St = S as unknown as { guia: Record<Lang, Record<string, number>>; srs: Record<Lang, Record<string, unknown>> };

const ui: { topic: string | null; tab: Tab; quiz: Quiz | null } = { topic: null, tab: "regras", quiz: null };

const lang = (): Lang => (L() === "fr" ? "fr" : "en");
const topics = (): GuideTopic[] => GUIA[lang()];
const scores = (): Record<string, number> => {
  return (St.guia[lang()] ??= {});
};
const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j] as T, r[i] as T];
  }
  return r;
};

/** Primeiro tema ainda não concluído (ou o primeiro de todos). */
export const guiaNext = (): GuideTopic => topics().find((t) => (scores()[t.id] ?? 0) < 75) ?? topics()[0]!;

/** Estado da tela para o endereço (#/guia/tema/aba). */
export const guiaPath = (): string[] => (ui.topic ? [ui.topic, ui.tab] : []);
export function openGuia(topic?: string, tab?: string): void {
  ui.topic = topic && topics().some((t) => t.id === topic) ? topic : null;
  ui.tab = tab === "frases" || tab === "teste" ? tab : "regras";
  ui.quiz = null;
}

export function resetGuia(): void {
  ui.topic = null;
  ui.quiz = null;
}

export function vGuia(): string {
  const t = topics().find((x) => x.id === ui.topic);
  return t ? topicHTML(t) : listHTML();
}

function listHTML(): string {
  const fr = lang() === "fr";
  const sc = scores();
  return `<section class="stack"><h1>${fr ? "Guia do francês do Québec" : "Guia do inglês canadense"}</h1>
  <p class="lede">${fr
    ? "Como os quebequenses falam e escrevem de verdade. Cada tema tem regras, frases com áudio e um teste."
    : "Como os canadenses falam e escrevem de verdade. Cada tema tem regras, frases com áudio e um teste."}</p>
  <div class="grid">${topics().map((t) => {
    const s = sc[t.id];
    return `<button class="card" data-gt="${esc(t.id)}"><div class="row between"><b>${esc(t.t)}</b>${s != null ? `<span class="chip ${s >= 75 ? "ok" : ""}">${s}%</span>` : ""}</div><p>${esc(t.d)}</p><span class="src">${t.items.length} frases com áudio</span></button>`;
  }).join("")}</div></section>`;
}

function topicHTML(t: GuideTopic): string {
  const tabs: [Tab, string][] = [["regras", "Como eles fazem"], ["frases", "Frases"], ["teste", "Teste"]];
  const s = scores()[t.id];
  return `<section class="stack"><div><button class="btn ghost" id="gback">Todos os temas</button></div>
  ${s != null ? `<div class="row"><span class="chip">teste: ${s}%</span></div>` : ""}
  <h1>${esc(t.t)}</h1><p class="lede">${esc(t.d)}</p>
  <div class="row between"><div class="subnav" role="group" aria-label="Partes do tema">${tabs.map(([k, n]) => `<button data-gtab="${k}" aria-pressed="${ui.tab === k}">${n}</button>`).join("")}</div>
  <button class="btn" id="gsrs">Adicionar frases à revisão</button></div></section><div id="gbody"></div>`;
}

function rulesHTML(t: GuideTopic): string {
  // t.pts é conteúdo fixo do app (com <b>); não vem de usuário nem da IA.
  return `<section class="panel"><ul class="stack" style="gap:10px;padding-left:1.2em;margin:0">${t.pts.map((p) => `<li>${p}</li>`).join("")}</ul></section>`;
}

function phrasesHTML(t: GuideTopic): string {
  return `<div class="phrases">${t.items.map((it, k) => `<div class="ph"><div style="min-width:0"><div class="t">${esc(it.say)}</div><div class="pt">${esc(it.pt)}</div>${it.note ? `<div class="nt">${esc(it.note)}</div>` : ""}${it.x ? `<div class="src">Menos natural no Canadá: <s>${esc(it.x)}</s></div>` : ""}</div><div class="acts"><button class="btn ghost" data-gs="${k}">${IC.spk}Ouvir</button><button class="btn ghost" data-gl="${k}">${IC.slow}Devagar</button></div></div>`).join("")}</div>`;
}

const QUIZ_LEN = 8;
function newQuiz(t: GuideTopic): Quiz {
  const xs: Question[] = shuffle(t.items.filter((i) => i.x)).slice(0, 5)
    .map((item) => ({ kind: "x", item, opts: shuffle([item.say, item.x as string]), answer: item.say }));
  const used = new Set(xs.map((q) => q.item));
  const pts: Question[] = shuffle(t.items.filter((i) => !used.has(i))).slice(0, QUIZ_LEN - xs.length).map((item) => {
    const wrong = shuffle(t.items.filter((o) => o !== item && o.pt !== item.pt)).slice(0, 2).map((o) => o.pt);
    return { kind: "pt", item, opts: shuffle([item.pt, ...wrong]), answer: item.pt };
  });
  return { qs: shuffle([...xs, ...pts]), i: 0, right: 0, answered: false };
}

function quizHTML(t: GuideTopic): string {
  const q = ui.quiz;
  if (!q || !q.qs.length) return `<p class="note">Este tema ainda não tem teste.</p>`;
  if (q.i >= q.qs.length) {
    const pct = Math.round((q.right / q.qs.length) * 100);
    return `<section class="panel stack"><h2>Resultado: ${q.right} de ${q.qs.length} (${pct}%)</h2>
      <p class="note ${pct >= 75 ? "good" : "warn"}">${pct >= 75 ? "Ótimo! Você já escreve e fala como quem mora no Canadá." : "Revise as frases deste tema e tente de novo."}</p>
      <div class="row"><button class="btn" id="gagain">Fazer de novo</button><button class="btn ghost" data-gtab="frases">Ver as frases</button></div></section>`;
  }
  const cur = q.qs[q.i]!;
  return `<section class="panel stack"><div class="row between"><b>Pergunta ${q.i + 1} de ${q.qs.length}</b>${cur.kind === "x" ? `<span class="src">${esc(cur.item.pt)}</span>` : ""}</div>
    ${cur.kind === "x"
      ? `<h2 style="font-size:1.1rem">Qual opção soa mais natural no Canadá?</h2>`
      : `<h2 style="font-size:1.1rem">O que quer dizer: “${esc(cur.item.say)}”?</h2><div><button class="btn ghost" data-gsay>${IC.spk}Ouvir</button></div>`}
    <div class="stack" style="gap:8px">${cur.opts.map((o, k) => `<button class="btn ghost" style="justify-content:flex-start;text-align:left" data-gq="${k}" ${q.answered ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>
    <div id="gfb" aria-live="polite"></div></section>`;
}

function body(t: GuideTopic): void {
  const box = $("#gbody");
  if (!box) return;
  if (ui.tab === "regras") box.innerHTML = rulesHTML(t);
  else if (ui.tab === "frases") box.innerHTML = phrasesHTML(t);
  else {
    if (!ui.quiz) ui.quiz = newQuiz(t);
    box.innerHTML = quizHTML(t);
  }
  box.querySelectorAll<HTMLButtonElement>("[data-gtab]").forEach((b) => (b.onclick = () => setTab(t, b.dataset.gtab as Tab)));
  box.onclick = (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("button");
    if (!b) return;
    const d = b.dataset;
    if (d.gs) speak(t.items[+d.gs]!.say);
    if (d.gl) speak(t.items[+d.gl]!.say, true);
    if (d.gq) answer(t, b, +d.gq);
    if (b.hasAttribute("data-gsay") && ui.quiz) speak(ui.quiz.qs[ui.quiz.i]!.item.say);
    if (b.id === "gagain") { ui.quiz = newQuiz(t); body(t); }
  };
}

function answer(t: GuideTopic, btn: HTMLButtonElement, k: number): void {
  const q = ui.quiz;
  if (!q || q.answered) return;
  const cur = q.qs[q.i]!;
  const ok = cur.opts[k] === cur.answer;
  q.answered = true;
  if (ok) q.right++;
  document.querySelectorAll<HTMLButtonElement>("[data-gq]").forEach((b) => {
    b.disabled = true;
    const right = cur.opts[+b.dataset.gq!] === cur.answer;
    if (right) b.style.borderColor = "var(--good)";
    else if (b === btn) b.style.borderColor = "var(--red)";
  });
  const fb = $("#gfb");
  if (fb) {
    fb.innerHTML = `<p class="note ${ok ? "good" : "warn"}">${ok ? "Correto!" : cur.kind === "x" ? `A forma canadense é: <b>${esc(cur.item.say)}</b>` : `Quer dizer: <b>${esc(cur.item.pt)}</b>`}${cur.item.note ? ` ${esc(cur.item.note)}` : ""}</p><button class="btn" id="gnext">${q.i + 1 < q.qs.length ? "Próxima" : "Ver resultado"}</button>`;
    const n = $<HTMLButtonElement>("#gnext");
    if (n) { n.onclick = () => next(t); n.focus(); }
  }
  speak(cur.item.say);
}

function next(t: GuideTopic): void {
  const q = ui.quiz;
  if (!q) return;
  q.i++;
  q.answered = false;
  if (q.i >= q.qs.length) {
    const pct = Math.round((q.right / q.qs.length) * 100);
    const sc = scores();
    sc[t.id] = Math.max(sc[t.id] ?? 0, pct);
    save("guia");
    markDay("guia");
  }
  body(t);
}

function setTab(t: GuideTopic, tab: Tab): void {
  stopSpeech();
  ui.tab = tab;
  syncUrl();
  if (tab === "teste") ui.quiz = newQuiz(t);
  document.querySelectorAll("[data-gtab]").forEach((x) => x.setAttribute("aria-pressed", String((x as HTMLElement).dataset.gtab === tab)));
  body(t);
}

function addToReview(t: GuideTopic): void {
  const d = St.srs[lang()];
  t.items.forEach((it, k) => {
    const key = `g:${t.id}:${k}`;
    if (!d[key]) d[key] = { b: 0, due: Date.now(), front: it.pt, back: it.say, note: it.note ?? "" };
  });
  save("srs");
}

export function aGuia(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-gt]").forEach((b) => (b.onclick = () => {
    ui.topic = b.dataset.gt ?? null;
    ui.tab = "regras";
    ui.quiz = null;
    render();
    scrollTo(0, 0);
  }));
  const t = topics().find((x) => x.id === ui.topic);
  if (!t) return;
  const back = $<HTMLButtonElement>("#gback");
  if (back) back.onclick = () => { resetGuia(); render(); };
  const srs = $<HTMLButtonElement>("#gsrs");
  if (srs) srs.onclick = () => { addToReview(t); srs.textContent = "Na sua revisão"; srs.disabled = true; toast("Frases adicionadas à revisão"); badge(); };
  document.querySelectorAll<HTMLButtonElement>("#app > section [data-gtab]").forEach((b) => (b.onclick = () => setTab(t, b.dataset.gtab as Tab)));
  body(t);
}
