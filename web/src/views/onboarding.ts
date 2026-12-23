/** Primeira visita: idioma, objetivo e nível, uma pergunta por vez. */
import { render } from "../app.js";
import { LEVELS, LPT, PROGRAMS } from "../content/data.js";
import { L } from "../core/dom.js";
import { esc } from "../core/html";
import { S, save } from "../core/state.js";

const St = S as unknown as { lang: "en" | "fr"; goal: Record<string, string>; level: string; onb: boolean; view: string };
let step = 0;

const back = `<button class="btn ghost" data-ob="back">Voltar</button>`;
const choice = (key: string, val: string, t: string, d: string): string =>
  `<button class="choice" data-ob="${key}" data-v="${esc(val)}"><b>${esc(t)}</b><span>${esc(d)}</span></button>`;

export function vOnboarding(): string {
  const dots = `<div class="obdots" role="img" aria-label="Passo ${step + 1} de 3">${[0, 1, 2].map((i) => `<i class="${i <= step ? "on" : ""}"></i>`).join("")}</div>`;
  if (step === 0) {
    return `<section class="ob">${dots}<h1>Qual idioma você quer estudar primeiro?</h1><p class="lede">Você pode trocar quando quiser, no topo da tela.</p><div class="choices">
      ${choice("lang", "en", "Inglês", "O do Canadá. Para CELPIP, IELTS e PTE, trabalho e o dia a dia na maior parte do país.")}
      ${choice("lang", "fr", "Francês", "O do Québec. Para TEF e TCF, sorteios para francófonos e a vida em Montréal ou Québec.")}</div></section>`;
  }
  if (step === 1) {
    const ps = (PROGRAMS as { id: string; langs: string; t: string; note: string }[]).filter((p) => p.langs.includes(L()));
    return `<section class="ob">${dots}<h1>Qual é o seu objetivo?</h1><p class="lede">Ele define a nota que você precisa atingir. Se ainda não sabe, escolha o primeiro.</p><div class="choices">
      ${ps.map((p) => choice("goal", p.id, p.t, p.note)).join("")}</div>${back}</section>`;
  }
  return `<section class="ob">${dots}<h1>Como está o seu ${LPT[L() as "en" | "fr"]} hoje?</h1><p class="lede">Isso define por qual lição começar.</p><div class="choices">
    ${choice("test", "", "Fazer o teste de nível", "Até 15 perguntas curtas. Leva uns 3 minutos.")}
    ${choice("level", "A1", "Estou começando do zero", "Você começa pelas saudações e pela apresentação.")}</div>
    <label class="f" for="oblv" style="max-width:360px">Já sei meu nível<select id="oblv"><option value="">Escolher…</option>${(LEVELS as { id: string; name: string }[]).map((l) => `<option value="${l.id}">${l.id}, ${esc(l.name.toLowerCase())}</option>`).join("")}</select></label>${back}</section>`;
}

function finish(level: string): void {
  St.level = level;
  St.onb = true;
  save("level", "onb");
  step = 0;
  render();
}

export function aOnboarding(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-ob]").forEach((b) => (b.onclick = () => {
    const v = b.dataset.v ?? "";
    switch (b.dataset.ob) {
      case "lang":
        St.lang = v === "fr" ? "fr" : "en";
        save("lang");
        step = 1;
        break;
      case "goal":
        St.goal[L()] = v;
        save("goal");
        step = 2;
        break;
      case "back":
        step = Math.max(0, step - 1);
        break;
      case "test":
        St.view = "nivel";
        break;
      case "level":
        finish(v);
        return;
    }
    render();
    scrollTo(0, 0);
  }));
  const s = document.querySelector<HTMLSelectElement>("#oblv");
  if (s) s.onchange = () => s.value && finish(s.value);
}
