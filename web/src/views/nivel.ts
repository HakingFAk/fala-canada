/** Teste de nível: blocos de 3 perguntas, do A1 ao C1, até a pessoa parar de acertar. */
import { render } from "../app.js";
import { LEVELS, LPT } from "../content/data.js";
import { NIVEL, type Cefr, type PlacementItem } from "../content/nivel";
import { L, shuffle } from "../core/dom.js";
import { $, esc } from "../core/html";
import { PER_LEVEL, nextStep } from "../core/placement";
import { S, save } from "../core/state.js";

interface Q { it: PlacementItem; opts: string[] }
interface Run { level: Cefr; qs: Q[]; i: number; right: number; asked: number; result: Cefr | null }

const St = S as unknown as { level: string; view: string; onb: boolean };
let run: Run | null = null;

const block = (level: Cefr): Q[] => {
  const bank = NIVEL[L() === "fr" ? "fr" : "en"][level];
  return (shuffle(bank) as PlacementItem[]).slice(0, PER_LEVEL).map((it) => ({ it, opts: shuffle([...it.o]) as string[] }));
};

export function resetNivel(): void {
  run = null;
}

export function vNivel(): string {
  return `<section class="stack narrow"><div><button class="btn ghost" data-go="inicio">Sair do teste</button></div><h1>Teste de nível de ${LPT[L() as "en" | "fr"]}</h1>
    <p class="lede">Até 15 perguntas curtas de gramática e vocabulário. Fica mais difícil enquanto você acerta. Se não souber, toque em “Não sei”.</p></section><section class="panel narrow" id="nbox"></section>`;
}

export function aNivel(): void {
  run = { level: "A1", qs: block("A1"), i: 0, right: 0, asked: 0, result: null };
  draw();
}

function draw(): void {
  const box = $("#nbox");
  if (!box || !run) return;
  const r = run;
  if (r.result) {
    drawResult(box, r.result);
    return;
  }
  const q = r.qs[r.i]!;
  box.innerHTML = `<p class="src">Pergunta ${r.asked + 1}</p><p class="nq">${esc(q.it.q).replace("___", '<span class="gap" role="img" aria-label="lacuna"></span>')}</p>
    <div class="stack" style="gap:8px">${q.opts.map((o, k) => `<button class="opt" data-n="${k}"><span class="k">${"ABC"[k]}</span><span>${esc(o)}</span></button>`).join("")}</div>
    <div id="nfb" aria-live="polite"><button class="btn ghost" data-n="-1">Não sei</button></div>`;
  box.querySelectorAll<HTMLButtonElement>("[data-n]").forEach((b) => (b.onclick = () => answer(box, q, Number(b.dataset.n))));
}

function answer(box: HTMLElement, q: Q, k: number): void {
  if (!run) return;
  const r = run;
  const ok = q.opts[k] === q.it.o[0];
  if (ok) r.right++;
  r.asked++;
  box.querySelectorAll<HTMLButtonElement>(".opt").forEach((b) => {
    b.disabled = true;
    const j = Number(b.dataset.n);
    if (q.opts[j] === q.it.o[0]) b.classList.add("right");
    else if (j === k) b.classList.add("wrong");
  });
  const fb = $("#nfb");
  if (!fb) return;
  fb.innerHTML = `<div class="note ${ok ? "good" : "warn"}">${esc(q.it.ex)}</div><button class="btn primary" id="nnext" style="margin-top:12px">Continuar</button>`;
  const n = $<HTMLButtonElement>("#nnext");
  if (n) {
    n.onclick = () => {
      r.i++;
      if (r.i >= r.qs.length) {
        const s = nextStep(r.level, r.right);
        if (s.done) r.result = s.level;
        else {
          r.level = s.level;
          r.qs = block(s.level);
          r.i = 0;
          r.right = 0;
        }
      }
      draw();
    };
    n.focus();
  }
}

function drawResult(box: HTMLElement, level: Cefr): void {
  const lv = (LEVELS as { id: string; name: string; desc: string }[]).find((x) => x.id === level);
  St.level = level;
  St.onb = true;
  save("level", "onb");
  box.innerHTML = `<h2>Seu nível: ${level}, ${esc((lv?.name ?? "").toLowerCase())}</h2><p class="lede">${esc(lv?.desc ?? "")}</p>
    <p class="note">Este teste mede gramática e vocabulário. Para estimar fala, escuta, leitura e escrita no padrão das provas, faça os simulados em Provas.</p>
    <div class="row"><button class="btn primary" id="nok">Ver meu plano de estudo</button><button class="btn" id="nagain">Refazer o teste</button></div>`;
  const ok = $<HTMLButtonElement>("#nok");
  if (ok) {
    ok.onclick = () => {
      St.view = "inicio";
      render();
    };
    ok.focus();
  }
  const again = $<HTMLButtonElement>("#nagain");
  if (again) again.onclick = () => aNivel();
}
