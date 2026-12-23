/**
 * Voz gravada das aulas.
 *
 * As falas fixas do app (vídeo-aulas, frases, diálogos, guia) já vêm gravadas em `public/voz`.
 * Cada arquivo tem o nome do hash do próprio texto, então basta o texto para achar o áudio. O que
 * não tem gravação (ligação com a Clara, vídeos criados na hora) usa a voz do aparelho.
 */
import LISTA from "../content/vozes.json";
import { S } from "../core/state.js";

export type VozLang = "pt" | "en" | "fr";
const FEITAS = new Set<string>((LISTA as { ids: string }).ids.split(" "));
const VERSAO = (LISTA as { v: number }).v;

/** Hash curto (FNV-1a, 2 × 32 bits) do texto já normalizado. */
export function vozId(lang: VozLang, texto: string, alt = false): string {
  const s = `${lang}${alt ? "2" : ""}|${texto.replace(/\s+/g, " ").trim()}`;
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x85ebca6b) >>> 0;
    b = (b ^ (b >>> 13)) >>> 0;
  }
  return a.toString(36) + b.toString(36);
}

/** Endereço da gravação, ou vazio se não existe (ou se a pessoa preferiu a voz do aparelho). */
export function vozUrl(lang: VozLang, texto: string, alt = false): string {
  if (!(S as { gravada?: boolean }).gravada || !texto) return "";
  const id = vozId(lang, texto, alt);
  return FEITAS.has(id) ? `./voz/${lang}/${id}.mp3?v=${VERSAO}` : "";
}

/* ---- arquivos: baixados inteiros (o Safari pede pedaços, e pedaço não sai do modo offline) ---- */
const guardados = new Map<string, Promise<string>>();
const MAX = 60;
export function prepararVoz(url: string): Promise<string> {
  let p = guardados.get(url);
  if (!p) {
    p = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: "audio/mpeg" }));
    });
    p.catch(() => guardados.delete(url));
    guardados.set(url, p);
    if (guardados.size > MAX) {
      const [velha, blob] = guardados.entries().next().value as [string, Promise<string>];
      guardados.delete(velha);
      blob.then((u) => { if (u !== tocando) URL.revokeObjectURL(u); }, () => undefined);
    }
  }
  return p;
}

/* ---- um único tocador: no iPhone, o elemento liberado por um toque continua liberado ---- */
let audio: HTMLAudioElement | null = null;
let liberado = false;
let tentando = false;
let tocando = "";
let encerrar: ((r: Fim) => void) | null = null;
export type Fim = "ok" | "parou" | "erro";
const MUDO = "data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQgAAAAAAAAAAAAAAA==";

function tocador(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = "auto";
    const a = audio as HTMLAudioElement & { webkitPreservesPitch?: boolean };
    a.preservesPitch = true;
    a.webkitPreservesPitch = true;
  }
  return audio;
}

/** Chamar dentro de um toque ou clique: libera o som para o que vier depois. */
export function liberarSom(): void {
  if (liberado || tentando || encerrar) return;
  tentando = true;
  const a = tocador();
  a.src = MUDO;
  a.play().then(() => { liberado = true; }, () => undefined).then(() => { tentando = false; });
}
if (typeof document !== "undefined") {
  const soltar = () => { liberarSom(); if (liberado) document.removeEventListener("click", soltar, true); };
  document.addEventListener("click", soltar, true);
}

export interface Tocar { rate?: number; inicio?: () => void; andamento?: (fracao: number) => void }

export async function tocarVoz(url: string, o: Tocar = {}): Promise<Fim> {
  pararVoz();
  let cancelado = false;
  let fim!: (r: Fim) => void;
  const acabou = new Promise<Fim>((r) => { fim = r; });
  const meu = (r: Fim) => { cancelado = true; if (encerrar === meu) encerrar = null; fim(r); };
  encerrar = meu;
  let blob: string;
  try { blob = await Promise.race([prepararVoz(url), new Promise<never>((_, no) => setTimeout(() => no(new Error("demorou")), 9000))]); }
  catch { if (!cancelado) meu("erro"); return acabou; }
  if (cancelado) return acabou;
  const a = tocador();
  let relogio = 0;
  let guarda = 0;
  const limpar = () => {
    clearInterval(relogio); clearTimeout(guarda);
    a.onended = a.onerror = a.onplaying = null;
    tocando = "";
  };
  a.onended = () => meu("ok");
  a.onerror = () => meu("erro");
  a.onplaying = () => {
    a.onplaying = null;
    liberado = true;
    o.inicio?.();
    clearTimeout(guarda);
    if (Number.isFinite(a.duration)) guarda = window.setTimeout(() => meu("ok"), (a.duration / a.playbackRate) * 1000 + 4000);
  };
  tocando = blob;
  a.src = blob;
  a.defaultPlaybackRate = a.playbackRate = Math.min(2, Math.max(0.5, o.rate ?? 1));
  guarda = window.setTimeout(() => meu("erro"), 6000);
  if (o.andamento) relogio = window.setInterval(() => { if (a.duration > 0) o.andamento?.(a.currentTime / a.duration); }, 60);
  a.play().catch(() => meu("erro"));
  const r = await acabou;
  limpar();
  if (r !== "ok") a.pause();
  return r;
}

export function pararVoz(): void {
  encerrar?.("parou");
}

/** Letra que está sendo dita, estimada pelo tempo: palavras longas e pausas pesam mais. */
export function letraEm(texto: string, fracao: number): number {
  const peso = (c: string) => (/[.!?…]/.test(c) ? 5 : /[,;:]/.test(c) ? 3 : c === " " ? 0.4 : 1);
  let total = 0;
  for (const c of texto) total += peso(c);
  const f = Math.min(1, Math.max(0, (fracao - 0.03) / 0.92)) * total;
  let soma = 0;
  for (let i = 0; i < texto.length; i++) { soma += peso(texto[i]!); if (soma >= f) return i; }
  return texto.length - 1;
}
