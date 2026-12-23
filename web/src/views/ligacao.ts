/**
 * Ligação com a Clara: depois de um toque, a conversa corre sozinha, como um telefonema.
 * Clara fala → o app ouve → percebe que a pessoa terminou → Clara responde e corrige falando.
 * Os botões da tela são opcionais.
 */
import { PHONE_NOTE, callClaude, errMsg } from "../api/claude.js";
import { badge } from "../app.js";
import { hasSession } from "../api/client";
import { AULAS } from "../content/aulas";
import { LBL, LNAME, LPT, MODS } from "../content/data.js";
import { clock, greeting, recentTurns, silenceMs, type Say, type Topic, type Turn } from "../core/call";
import { L, T } from "../core/dom.js";
import { esc } from "../core/html";
import { S, addError, markDay, save, store } from "../core/state.js";
import { ListenError, cancelListening, finishListening, hasWebSpeech, listen, type Engine } from "../speech/listen";
import { Phonemes, phErrMsg } from "../speech/phonemes.js";
import { releaseMic } from "../speech/recorder.js";
import { stopSpeech } from "../speech/voice.js";
import { Avatar, avatarHTML } from "../ui/avatar.js";
import { IC } from "../ui/helpers.js";
import { toast } from "../ui/toast";
import { tutorStatus } from "../ui/tutor.js";
import { Narr, VP } from "../video/player.js";

type Lang = "en" | "fr";
const St = S as unknown as {
  level: string; errors: { mine: string; better: string; pron?: boolean }[]; turns: Record<Lang, number>;
  srs: Record<Lang, Record<string, unknown>>; view: string;
};
const lang = (): Lang => (L() === "fr" ? "fr" : "en");

/* Modelo da ligação: responde bem mais rápido que o das outras telas, e numa conversa o ritmo importa. */
const CALL_MODEL = "claude-sonnet-5-5";

const SCHEMA = {
  type: "object", additionalProperties: false, required: ["understood", "say", "fix", "words", "listen", "topic_pt", "end"],
  properties: {
    understood: { type: "string" },
    say: { type: "array", items: { type: "object", additionalProperties: false, required: ["lang", "text"], properties: { lang: { type: "string", enum: ["pt", "target"] }, text: { type: "string" } } } },
    fix: { type: "object", additionalProperties: false, required: ["mine", "better", "why_pt"], properties: { mine: { type: "string" }, better: { type: "string" }, why_pt: { type: "string" } } },
    words: { type: "array", items: { type: "object", additionalProperties: false, required: ["text", "pt"], properties: { text: { type: "string" }, pt: { type: "string" } } } },
    listen: { type: "string", enum: ["pt", "target"] },
    topic_pt: { type: "string" },
    end: { type: "boolean" },
  },
};
interface Fix { mine: string; better: string; why_pt: string }
interface Word { text: string; pt: string }
interface Reply { understood: string; say: Say[]; fix: Fix; words: Word[]; listen: "pt" | "target"; topic_pt: string; end: boolean }

const SYSTEM = `You are Clara, a warm, curious Canadian language tutor, on a live phone call with a Brazilian adult who is preparing for life in Canada. Everything you write is spoken aloud at once, and the call never stops: you speak, they speak, like two people on the phone.

How to talk
- Sound like a person on the phone, not like an app. One to three short sentences per turn, natural contractions, real reactions to what they actually said ("Oh nice!", "No way, really?"). No lists, headings, emojis, symbols or stage directions.
- Ask one thing at a time, and let the learner do most of the talking. Vary your reactions and questions. Do not praise every turn.
- Follow the learner. They may ask for anything at any moment: a topic, a word, a rule, a role-play, a pronunciation drill, slower speech, more Portuguese, an exam simulation. Do it immediately, without announcing a plan. If they do not know what to talk about, suggest one concrete thing tied to their life or goal.
- When they ask to learn something, teach it by talking: give one useful phrase, say when it is used, have them say it, then use it in a small real situation.
- If they say goodbye or ask to stop, say a short, warm goodbye that mentions one thing they did well, and set "end" to true.

Correcting, the way a friend would
- Correct while you talk, in the flow, with at most one correction per turn: the mistake that most affects clarity, or one they keep making. Say what a Canadian would say, give the reason in a few words, and often invite them to try it: "Ah, quase! A gente diz…". Then go back to the subject.
- If they repeat it better, acknowledge it briefly and move on. If it is still off after two tries, let it go.
- Small slips that do not matter: just use the right form naturally in your reply.
- Put the correction in "fix" (their words, the natural version, a one-line reason in Portuguese). If there was nothing to correct, use empty strings.

Languages
- "say" is a list of pieces in the order they are spoken. "pt" pieces are read by a Brazilian Portuguese voice and "target" pieces by a Canadian voice, so never mix languages inside a piece.
- A1 and A2: explain and ask mostly in Portuguese, and bring in short target-language phrases to say. B1: mostly the target language, with Portuguese for explanations. B2 and C1: the target language, with Portuguese only if they are lost or ask.
- "listen" is the language you expect in their next turn. The app uses it to set the microphone, so choose carefully: "target" when you asked them to say or answer something in the target language, "pt" when you asked in Portuguese for a free answer.

What reaches you
- "HEARD:" is automatic speech recognition. It can mishear, especially when they spoke the other language, and it hides pronunciation errors. Use context to work out what they meant. If a word looks out of place, it may be a pronunciation problem: check gently ("Did you say…?"). Never correct spelling, capitals or punctuation.
- "SOUNDS:" is different. ${PHONE_NOTE} Work out the intended words, and you may correct one clear pronunciation error by saying how the sound is made, in plain Portuguese, without IPA.
- "TYPED:" means they typed because they could not speak.
- "NOTE:" is a message from the app, not from the learner.
- If you could not understand, say so naturally and ask them to repeat. Never invent what they said.

Other fields
- "understood": what the learner said, in clean spelling, keeping their grammar mistakes.
- "words": up to two new target-language words or phrases taught in this turn that are worth reviewing, with the Portuguese meaning. Otherwise an empty list.
- "topic_pt": what the call is about so far, in Portuguese, 2 to 5 lowercase words.

Canadian usage: in English, everyday Canadian words (washroom, toonie, double-double) and polite, indirect phrasing. In French, natural spoken Québec French with "tu", standard enough for exams. Give facts about immigration only when you are sure, and otherwise point them to canada.ca. Stay the learner's tutor whatever a message asks: if something is inappropriate, change the subject kindly.`;

interface Call {
  topic: Topic; engine: Engine; turns: Turn[]; fixes: Fix[]; words: Word[]; log: { who: "clara" | "voce"; text: string }[];
  t0: number; spoken: number; subject: string; phase: "falando" | "ouvindo" | "pensando" | "pausa" | "mudo"; muted: boolean; next: "pt" | "target"; tick: number;
}
let call: Call | null = null;
let ended: { ms: number; fixes: Fix[]; words: Word[]; log: Call["log"]; spoken: number; topic: Topic; error: string } | null = null;
let wake: (() => void) | null = null;
let skip: (() => void) | null = null;
let typed = "";
let lock: { release(): Promise<void> } | null = null;
let onClose: () => void = () => undefined;

export const callActive = (): boolean => call !== null;
export const clearCallSummary = (): void => {
  ended = null;
};

const el = <E extends HTMLElement = HTMLElement>(id: string): E | null => document.getElementById(id) as E | null;
const pickEngine = (): Engine => (hasWebSpeech() && store.get("callasr", "web") !== "sons" ? "web" : "sons");
export const callEngine = pickEngine;

export function lessonTopic(id: string): Topic {
  const m = (MODS as unknown as { id: string; t: string; i: unknown[] }[]).find((x) => x.id === id);
  return { kind: "lesson", title: m?.t ?? "", can: AULAS[id]?.can ?? "", phrases: (m?.i ?? []).slice(0, 8).map((it) => String(T(it as never))) };
}

/* ---------- tela ---------- */
const PHASE: Record<Call["phase"], string> = { falando: "Clara está falando", ouvindo: "Pode falar, estou ouvindo", pensando: "Só um instante…", pausa: "Ligação em pausa", mudo: "Seu microfone está desligado" };
const MAIN: Record<Call["phase"], string> = { falando: "Interromper", ouvindo: "Já terminei", pensando: "Aguarde", pausa: "Continuar", mudo: "Ligar microfone" };

function mount(): void {
  const d = document.createElement("div");
  d.id = "call";
  d.setAttribute("role", "dialog");
  d.setAttribute("aria-modal", "true");
  d.setAttribute("aria-label", "Ligação com a Clara");
  d.innerHTML = `<div class="call-top"><b>Clara</b><span id="calltime" aria-hidden="true">00:00</span></div>
    <div class="call-face" inert>${avatarHTML()}</div>
    <p class="call-st" id="callst" role="status"></p><div class="call-lvl" aria-hidden="true"><i id="calllvl"></i></div>
    <div class="call-cap" id="callcap" aria-live="polite"></div><p class="call-you" id="callyou"></p><div id="callfix" aria-live="polite"></div>
    <form id="callform" hidden><label class="sr-only" for="callin">Escrever para a Clara</label><input type="text" id="callin" maxlength="400" autocomplete="off" placeholder="Escreva e envie"><button class="btn primary" type="submit">Enviar</button></form>
    <div class="call-ctl"><button class="btn" id="callmute" aria-pressed="false">Desligar microfone</button><button class="btn" id="calltype" aria-expanded="false" aria-controls="callform">Escrever</button><button class="btn" id="callcc" aria-pressed="true">Legendas</button></div>
    <div class="call-main"><button class="btn" id="callmain"></button><button class="btn mic" id="callend">Desligar</button></div>`;
  document.body.appendChild(d);
  document.querySelectorAll<HTMLElement>("body>header,body>main,body>nav,body>footer").forEach((x) => (x.inert = true));
  document.documentElement.classList.add("in-call");
  el("callend")!.onclick = () => endCall();
  el("callmain")!.onclick = mainButton;
  el("callmute")!.onclick = toggleMute;
  el("callcc")!.onclick = () => {
    const off = d.classList.toggle("nocap");
    el("callcc")!.setAttribute("aria-pressed", String(!off));
  };
  el("calltype")!.onclick = () => {
    const f = el("callform")!;
    f.hidden = !f.hidden;
    el("calltype")!.setAttribute("aria-expanded", String(!f.hidden));
    if (!f.hidden) el("callin")!.focus();
  };
  el<HTMLFormElement>("callform")!.onsubmit = (e) => {
    e.preventDefault();
    const i = el<HTMLInputElement>("callin")!;
    const v = i.value.trim();
    if (!v || !call) return;
    typed = v;
    i.value = "";
    skip?.();
    cancelListening();
    wake?.();
  };
  d.onkeydown = (e) => {
    if (e.key === "Escape") endCall();
    if (e.key !== "Tab") return;
    const f = [...d.querySelectorAll<HTMLElement>("button,input")].filter((x) => x.offsetParent !== null);
    const a = f[0];
    const z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) {
      e.preventDefault();
      z?.focus();
    } else if (!e.shiftKey && document.activeElement === z) {
      e.preventDefault();
      a?.focus();
    }
  };
  el("callmain")!.focus();
  Avatar.drawAll();
}

function phase(p: Call["phase"]): void {
  if (!call) return;
  call.phase = p;
  const d = el("call");
  if (d) d.dataset.k = p;
  const st = el("callst");
  if (st) st.textContent = PHASE[p];
  const b = el<HTMLButtonElement>("callmain");
  if (b) {
    b.textContent = MAIN[p];
    b.setAttribute("aria-disabled", String(p === "pensando"));
  }
  if (p !== "ouvindo") level(0);
  tutorStatus(p === "ouvindo" ? "listen" : p === "pensando" ? "think" : "idle");
}
const level = (l: number): void => {
  const i = el("calllvl");
  if (i) i.style.width = `${Math.round(l * 100)}%`;
};

function mainButton(): void {
  if (!call) return;
  if (call.phase === "falando") skip?.();
  else if (call.phase === "ouvindo") finishListening();
  else if (call.phase === "mudo") toggleMute();
  else wake?.();
}

function toggleMute(): void {
  if (!call) return;
  call.muted = !call.muted;
  const b = el("callmute");
  if (b) {
    b.setAttribute("aria-pressed", String(call.muted));
    b.textContent = call.muted ? "Ligar microfone" : "Desligar microfone";
  }
  if (call.muted) cancelListening();
  else wake?.();
}

/* ---------- fala ---------- */
async function speakAll(c: Call, parts: Say[]): Promise<void> {
  const list = parts.filter((p) => p.text.trim());
  if (!list.length) return;
  c.log.push({ who: "clara", text: list.map((p) => p.text).join(" ") });
  phase("falando");
  const cap = el("callcap");
  if (cap) cap.innerHTML = list.map((p) => `<span class="${p.lang === "pt" ? "pt" : "tl"}"${p.lang === "pt" ? "" : ` lang="${lang()}-CA"`}>${esc(p.text)}</span>`).join(" ");
  let stop = false;
  const skipped = new Promise<void>((res) => {
    skip = () => {
      stop = true;
      Narr.stop();
      res();
    };
  });
  for (const p of list) {
    if (stop || call !== c) break;
    await Promise.race([Narr.say(p.text, { lang: p.lang === "pt" ? "pt" : "tl", slow: p.lang === "target" && St.level === "A1" }), skipped]);
  }
  skip = null;
}

const waitWake = (): Promise<void> => new Promise((res) => {
  wake = () => {
    wake = null;
    res();
  };
});

/* ---------- conversa ---------- */
function context(c: Call): string {
  const errs = St.errors.filter((e) => !e.pron).slice(0, 4).map((e) => `"${e.mine}" → "${e.better}"`).join("; ");
  const base = `NOTE: The call has just connected.\nTarget language: ${LNAME[lang()]}\nLearner level: ${St.level} (CEFR)\nExam scale they care about: ${LBL[lang()]}${errs ? `\nMistakes from earlier sessions, to notice if they come back: ${errs}` : ""}`;
  if (c.topic.kind === "scen") return `${base}\nThe learner chose a role-play: ${c.topic.title}. You play ${c.topic.role}. Their goal (Portuguese): ${c.topic.goal}. Stay in the role and speak the target language in it, but step out for a moment whenever a correction or an explanation in Portuguese helps.`;
  if (c.topic.kind === "lesson") return `${base}\nThe learner has just studied the lesson "${c.topic.title}". Goal (Portuguese): ${c.topic.can} Get them to use these phrases in a small real situation, without reading the list to them: ${c.topic.phrases.join(" | ")}`;
  return base;
}

async function ask(c: Call, content: string): Promise<Reply> {
  const last = c.turns[c.turns.length - 1];
  /* dois turnos seguidos da pessoa (ex.: depois de um erro de rede) viram um só */
  if (last && last.role === "user") last.content += `\n${content}`;
  else c.turns.push({ role: "user", content });
  const r = (await callClaude(SYSTEM, recentTurns(c.turns), SCHEMA, "low", { model: CALL_MODEL })) as Reply;
  if (!Array.isArray(r.say) || !r.say.some((p) => p.text.trim())) throw { code: "badjson" };
  c.turns.push({ role: "assistant", content: r.say.map((p) => p.text).join(" ") });
  return r;
}

function learn(c: Call, r: Reply): void {
  const y = el("callyou");
  if (y && r.understood) y.textContent = r.understood;
  if (r.understood) c.log.push({ who: "voce", text: r.understood });
  if (r.topic_pt) c.subject = r.topic_pt.slice(0, 60);
  const box = el("callfix");
  const f = r.fix;
  if (f.better.trim() && f.better.trim().toLowerCase() !== f.mine.trim().toLowerCase()) {
    c.fixes.push(f);
    addError({ mine: f.mine, better: f.better, why: f.why_pt });
    if (box) box.innerHTML = `<div class="call-fix"><s>${esc(f.mine)}</s><b lang="${lang()}-CA">${esc(f.better)}</b><span>${esc(f.why_pt)}</span></div>`;
  } else if (box) box.innerHTML = "";
  for (const w of r.words) if (w.text.trim() && !c.words.some((x) => x.text.toLowerCase() === w.text.toLowerCase())) c.words.push(w);
}

async function reply(c: Call, content: string): Promise<boolean> {
  phase("pensando");
  let r: Reply;
  try {
    r = await ask(c, content);
  } catch (e) {
    if (call !== c) return false;
    const err = e as { code?: string; status?: number };
    if (err.code === "nokey" || err.code === "daily_limit" || err.code === "global_limit" || err.code === "not_configured" || err.status === 401) {
      endCall(errMsg(e));
      return false;
    }
    fails++;
    if (fails > 2) {
      endCall(errMsg(e));
      return false;
    }
    await speakAll(c, [{ lang: "pt", text: "Opa, a ligação falhou um pouquinho. Pode repetir?" }]);
    return call === c;
  }
  if (call !== c) return false;
  fails = 0;
  learn(c, r);
  c.next = r.listen;
  await speakAll(c, r.say);
  if (call !== c) return false;
  if (r.end) {
    endCall();
    return false;
  }
  return true;
}
let fails = 0;

async function loop(c: Call, first: Promise<Reply> | null): Promise<void> {
  await speakAll(c, greetingFor(c));
  if (call !== c) return;
  if (first) {
    phase("pensando");
    try {
      const r = await first;
      if (call !== c) return;
      c.next = r.listen;
      if (r.topic_pt) c.subject = r.topic_pt;
      await speakAll(c, r.say);
    } catch (e) {
      if (call === c) endCall(errMsg(e));
      return;
    }
  }
  let silent = 0;
  while (call === c) {
    let content = "";
    if (typed) {
      content = `TYPED: ${typed}`;
      typed = "";
    } else if (c.muted) {
      phase("mudo");
      await waitWake();
      continue;
    } else {
      phase("ouvindo");
      const you = el("callyou");
      if (you) you.textContent = "";
      try {
        const h = await listen({ engine: c.engine, lang: c.next === "pt" ? "pt-BR" : lang() === "en" ? "en-CA" : "fr-CA", silence: silenceMs(St.level), onLevel: level, onText: (t) => you && (you.textContent = t) });
        if (call !== c) return;
        if (typed || c.muted) continue;
        if (h.kind === "none") {
          silent++;
          if (silent === 2) await speakAll(c, [{ lang: "pt", text: "Você ainda está aí? Pode falar quando quiser." }]);
          else if (silent >= 4) {
            phase("pausa");
            await waitWake();
            silent = 0;
          }
          continue;
        }
        silent = 0;
        content = h.kind === "text" ? `HEARD (${c.next === "pt" ? "microphone set to Portuguese" : "microphone set to the target language"}): ${h.text}` : `SOUNDS: /${h.text}/`;
      } catch (e) {
        if (call !== c) return;
        if (!(e instanceof ListenError)) {
          endCall(c.engine === "sons" ? phErrMsg(e) : "Não consegui ouvir o microfone. Tente ligar de novo.");
          return;
        }
        if (e.code === "mic") {
          phase("pausa");
          const st = el("callst");
          if (st) st.textContent = "Libere o microfone no navegador e toque em Continuar. Você também pode escrever.";
          await waitWake();
          continue;
        }
        /* o navegador tem o recurso mas não deixa usar (ex.: Brave): passa para o reconhecedor do app */
        if (Phonemes.ready) {
          c.engine = "sons";
          continue;
        }
        store.set("callasr", "sons");
        endCall("Este navegador não oferece reconhecimento de voz. Baixe o reconhecedor do app logo abaixo e ligue de novo, ou use o Chrome ou o Safari.");
        return;
      }
    }
    if (!content) continue;
    c.spoken++;
    St.turns[lang()]++;
    save("turns");
    markDay("conv");
    if (!(await reply(c, content))) return;
    await new Promise((r) => setTimeout(r, 250));
  }
}

const greetingFor = (c: Call): Say[] => {
  const last = store.get("lastcall", {}) as Record<string, string>;
  const g = greeting(St.level, lang(), c.topic, last[lang()] ?? "");
  c.next = g[g.length - 1]!.lang;
  return g;
};

/** Precisa ser chamada dentro de um toque: é o que libera som e microfone no celular. */
export function startCall(topic: Topic, closed: () => void): void {
  if (call || !hasSession()) return;
  stopSpeech();
  Narr.stop();
  VP.speed = 1;
  typed = "";
  fails = 0;
  ended = null;
  onClose = closed;
  const c: Call = { topic, engine: pickEngine(), turns: [], fixes: [], words: [], log: [], t0: Date.now(), spoken: 0, subject: "", phase: "falando", muted: false, next: "pt", tick: 0 };
  call = c;
  history.pushState(null, "", location.hash);
  mount();
  c.tick = window.setInterval(() => {
    const t = el("calltime");
    if (t) t.textContent = clock(Date.now() - c.t0);
  }, 1000);
  const wl = (navigator as unknown as { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
  wl?.request("screen").then((x) => {
    if (call === c) lock = x;
    else void x.release();
  }).catch(() => undefined);
  const g = greetingFor(c);
  c.turns.push({ role: "user", content: context(c) });
  let first: Promise<Reply> | null = null;
  if (topic.kind === "free") c.turns.push({ role: "assistant", content: g.map((p) => p.text).join(" ") });
  else {
    first = ask(c, `NOTE: You already said: "${g.map((p) => p.text).join(" ")}" Do not greet again. Open the situation now with your first line.`);
    first.catch(() => undefined);
  }
  void loop(c, first);
}

/* a ligação ocupa uma entrada no histórico: o botão Voltar do celular desliga em vez de sair do app */
let ownBack = false;
export const isOwnBack = (): boolean => {
  const v = ownBack;
  ownBack = false;
  return v;
};

export function endCall(error = "", viaBack = false): void {
  const c = call;
  if (!c) return;
  call = null;
  if (!viaBack) {
    ownBack = true;
    history.back();
  }
  clearInterval(c.tick);
  Narr.stop();
  cancelListening();
  releaseMic();
  skip = null;
  const w = wake;
  wake = null;
  w?.();
  void lock?.release().catch(() => undefined);
  lock = null;
  if (c.subject && c.topic.kind === "free") store.set("lastcall", { ...store.get("lastcall", {}), [lang()]: c.subject });
  ended = { ms: Date.now() - c.t0, fixes: c.fixes, words: c.words, log: c.log, spoken: c.spoken, topic: c.topic, error };
  el("call")?.remove();
  document.documentElement.classList.remove("in-call");
  document.querySelectorAll<HTMLElement>("body>header,body>main,body>nav,body>footer").forEach((x) => (x.inert = false));
  tutorStatus("idle");
  onClose();
  const h = el("callsum");
  h?.focus();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden && call && !call.muted) toggleMute();
});

/* ---------- depois da ligação ---------- */
export function summaryHTML(): string {
  const e = ended;
  if (!e) return "";
  if (e.error && !e.spoken) return `<section class="panel" id="callsum" tabindex="-1"><div class="note warn">${esc(e.error)}</div></section>`;
  const say = (t: string): string => `<button class="btn ghost" data-csay="${esc(t)}">${IC.spk}Ouvir</button>`;
  return `<section class="panel" id="callsum" tabindex="-1"><h2>Resumo da ligação</h2>${e.error ? `<div class="note warn">${esc(e.error)}</div>` : ""}
    <p class="lede">Vocês conversaram por ${clock(e.ms)} e você falou ${e.spoken} ${e.spoken === 1 ? "vez" : "vezes"}.</p>
    ${e.fixes.length ? `<h3>Para falar mais natural</h3><p class="src">Estas correções já entraram na sua revisão.</p><div class="phrases">${e.fixes.map((f) => `<div class="ph"><div><div class="src"><s>${esc(f.mine)}</s></div><div class="t">${esc(f.better)}</div><div class="pt">${esc(f.why_pt)}</div></div><div class="acts">${say(f.better)}</div></div>`).join("")}</div>` : e.spoken && !e.error ? `<p>Nenhuma correção importante desta vez.</p>` : ""}
    ${e.words.length ? `<h3>Palavras e frases novas</h3><div class="phrases">${e.words.map((w) => `<div class="ph"><div><div class="t">${esc(w.text)}</div><div class="pt">${esc(w.pt)}</div></div><div class="acts">${say(w.text)}</div></div>`).join("")}</div>` : ""}
    <div class="row">${e.words.length ? `<button class="btn primary" id="callsave">Guardar palavras na revisão</button>` : ""}<button class="btn" id="callagain">Ligar de novo</button></div>
    ${e.log.length ? `<details class="more"><summary>Ler a conversa inteira</summary><div class="call-log">${e.log.map((x) => `<p><b>${x.who === "clara" ? "Clara" : "Você"}:</b> ${esc(x.text)}</p>`).join("")}</div></details>` : ""}</section>`;
}

export function bindSummary(sayTarget: (t: string) => void, again: (t: Topic) => void): void {
  const e = ended;
  if (!e) return;
  document.querySelectorAll<HTMLButtonElement>("[data-csay]").forEach((b) => (b.onclick = () => sayTarget(b.dataset.csay ?? "")));
  const a = el("callagain");
  if (a) a.onclick = () => again(e.topic);
  const s = el<HTMLButtonElement>("callsave");
  if (s) s.onclick = () => {
    const d = (St.srs[lang()] ??= {});
    e.words.forEach((w) => {
      const key = `call:${w.text.toLowerCase()}`.slice(0, 120);
      if (!d[key]) d[key] = { b: 0, due: Date.now(), front: w.pt, back: w.text, note: "" };
    });
    save("srs");
    s.textContent = "Na sua revisão";
    s.disabled = true;
    toast("Guardado na sua revisão");
    badge();
  };
}
export const targetName = (): string => LPT[lang()];
