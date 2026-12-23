/**
 * Escuta uma fala da pessoa durante a ligação e decide sozinha quando ela terminou.
 *
 * Dois caminhos:
 * - "web": reconhecimento de voz do navegador. Rápido e sem download, mas o áudio é processado
 *   pelo fabricante do navegador (Google, Apple, Microsoft).
 * - "sons": reconhecedor de fonemas do app. O áudio não sai do aparelho e a tutora ouve a
 *   pronúncia real, mas exige baixar 240 MB e responde mais devagar.
 */
import { mergeResults } from "../core/call";
import { Phonemes } from "./phonemes.js";
import { Rec, blobTo16k, record, releaseMic, stopRecording } from "./recorder.js";

export type Engine = "web" | "sons";
export type Heard = { kind: "text" | "ipa"; text: string } | { kind: "none" };
export interface ListenOpts {
  engine: Engine;
  lang: string;
  silence: number;
  onText?: (t: string) => void;
  onLevel?: (l: number) => void;
}
export class ListenError extends Error {
  constructor(readonly code: "mic" | "unavailable") {
    super(code);
  }
}

interface SRResult { readonly length: number; readonly isFinal: boolean; [i: number]: { transcript: string } }
interface SR {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<SRResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SRCtor = new () => SR;
const ctor = (): SRCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const hasWebSpeech = (): boolean => !!ctor();
export const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Tempo máximo esperando a pessoa começar a falar. */
const WAIT_MS = 12000;
const MAX_MS = 60000;

let current: { finish: () => void; cancel: () => void } | null = null;
/** Encerra a escuta e aproveita o que já foi dito. */
export const finishListening = (): void => current?.finish();
/** Encerra a escuta e descarta o que foi dito. */
export const cancelListening = (): void => current?.cancel();

function listenWeb(o: ListenOpts): Promise<Heard> {
  const C = ctor();
  if (!C) return Promise.reject(new ListenError("unavailable"));
  return new Promise((resolve, reject) => {
    const r = new C();
    r.lang = o.lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    let text = "";
    let done = false;
    let quiet = 0;
    const settle = (fn: () => void): void => {
      if (done) return;
      done = true;
      clearTimeout(quiet);
      clearTimeout(cap);
      current = null;
      r.onresult = r.onerror = r.onend = null;
      try {
        r.abort();
      } catch {
        /* já encerrado */
      }
      fn();
    };
    const end = (): void => settle(() => resolve(text ? { kind: "text", text } : { kind: "none" }));
    const cap = window.setTimeout(end, MAX_MS);
    quiet = window.setTimeout(end, WAIT_MS);
    current = { finish: end, cancel: () => settle(() => resolve({ kind: "none" })) };
    r.onresult = (e) => {
      const next = mergeResults(Array.from(e.results, (x) => x[0]?.transcript ?? ""));
      if (!next || next === text) return;
      text = next;
      o.onText?.(text);
      clearTimeout(quiet);
      quiet = window.setTimeout(end, o.silence);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "audio-capture") settle(() => reject(new ListenError("mic")));
      else if (e.error === "no-speech" || e.error === "aborted") end();
      else settle(() => reject(new ListenError("unavailable")));
    };
    r.onend = end;
    try {
      r.start();
    } catch {
      settle(() => reject(new ListenError("unavailable")));
    }
  });
}

async function listenSounds(o: ListenOpts): Promise<Heard> {
  let dropped = false;
  current = {
    finish: () => stopRecording("manual"),
    cancel: () => {
      dropped = true;
      stopRecording("manual");
    },
  };
  let res: { blob: Blob; reason: string };
  try {
    res = (await record({ auto: true, max: MAX_MS / 1000, silence: o.silence, wait: WAIT_MS, onLevel: o.onLevel })) as typeof res;
  } catch {
    throw new ListenError("mic");
  } finally {
    current = null;
    if (isIOS) releaseMic();
  }
  if (dropped || res.reason === "nothing") return { kind: "none" };
  const samples = await blobTo16k(res.blob);
  if (samples.length < 16000 * 0.4) return { kind: "none" };
  const ipa = await Phonemes.recognize(samples);
  return ipa ? { kind: "ipa", text: ipa } : { kind: "none" };
}

export function listen(o: ListenOpts): Promise<Heard> {
  if (Rec.on) stopRecording("manual");
  return o.engine === "web" ? listenWeb(o) : listenSounds(o);
}
