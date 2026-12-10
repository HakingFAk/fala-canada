import { esc } from "../core/dom.js";
import { Avatar, avatarHTML } from "./avatar.js";
import { IC } from "./helpers.js";
/* ---- 4.5 Tutor em vídeo (estado) ---- */
export let curStatus="idle",afterSpeak=null;
/** O módulo de conversa define o que a tutora faz depois de falar (ES modules não permitem atribuir a imports). */
export const setAfterSpeak=v=>{afterSpeak=v};
export const STATUS={idle:"Pronto para ouvir você",listen:"Ouvindo você…",analyze:"Analisando os sons da sua fala…",think:"Pensando na resposta…",speak:"Falando",repeat:"Sua vez: repita a frase certa"};
export function tutorStatus(k){curStatus=k;Avatar.mood(k);document.querySelectorAll(".vstatus").forEach(e=>{e.dataset.k=k;e.textContent=STATUS[k]})}
export const vcallHTML=(cap,tr,cls="")=>`<div class="vcall ${cls}"><div class="vface">${avatarHTML()}</div>
 <div class="stack" style="gap:6px"><p class="vstatus" data-k="${curStatus}" aria-live="polite">${STATUS[curStatus]}</p><p class="vcap" id="vcap">${esc(cap||"")}</p><p class="vtr" id="vtr" ${tr?"":"hidden"}>${esc(tr||"")}</p><div class="meterbar"><i id="lvl"></i></div>
 <div class="row" style="gap:0"><button class="btn ghost" id="vrep">${IC.spk}Ouvir</button><button class="btn ghost" id="vslow">${IC.slow}Devagar</button><button class="btn ghost" id="vtrb">Traduzir</button></div></div></div>`;
