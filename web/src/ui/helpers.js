import { render } from "../app.js";
import { esc } from "../core/dom.js";
import { S } from "../core/state.js";
import { hasSession } from "../api/client";
import { Phonemes, phErrMsg } from "../speech/phonemes.js";
import { speak } from "../speech/voice.js";
import { Avatar } from "./avatar.js";
/* ======================================================================
   5. UTILIDADES DE INTERFACE
   ====================================================================== */
export const IC={spk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
 slow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/></svg>',
 mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
 send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
 play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>'};
export const IS_MOBILE=matchMedia("(pointer:coarse)").matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
export const keyBanner=()=>hasSession()?"":`<div class="note warn">Para conversar com a tutora de IA, entre com seu <b>código de convite</b> em <button class="btn ghost" data-go="ajustes" style="display:inline;padding:0;min-height:0">Ajustes</button>. Lições, vídeo-aulas e revisão funcionam sem convite.</div>`;
export const phBanner=()=>Phonemes.ready?"":`<div class="note" data-ph><b>Primeira vez com o microfone:</b> o app baixa o reconhecedor de sons (cerca de 240 MB, fica guardado no navegador).${IS_MOBILE?" <b>No celular, use Wi-Fi.</b> Funciona melhor em aparelhos com 4 GB de memória ou mais.":""} Ele roda no seu computador e transforma sua voz em sons, sem converter em palavras e sem corrigir nada. <span class="row" style="margin-top:8px"><button class="btn" data-phdl>Baixar agora</button><span class="src" data-phtxt></span></span><div class="progress" data-phprog hidden style="margin-top:8px"><i></i></div></div>`;
export function bindPh(){document.querySelectorAll("[data-phdl]").forEach(b=>b.onclick=()=>{b.disabled=true;const box=b.closest("[data-ph]");box.querySelector("[data-phprog]").hidden=false;
  const off=Phonemes.onProgress((f,l,t)=>{box.querySelector("[data-phprog] i").style.width=Math.round(f*100)+"%";box.querySelector("[data-phtxt]").textContent=t?`${Math.round(l/1e6)} de ${Math.round(t/1e6)} MB`:"preparando…"});
  Phonemes.load().then(()=>{off();box.outerHTML='<div class="note good">Reconhecedor de sons pronto.</div>'}).catch(e=>{off();box.querySelector("[data-phtxt]").innerHTML=esc(phErrMsg(e))+(S.view==="ajustes"?"":' <button class="btn ghost" data-go="ajustes" style="min-height:0;padding:0 4px">Abrir Ajustes</button>');box.querySelector("[data-phprog]").hidden=true;b.disabled=false;b.textContent="Tentar de novo"})})}
export const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[’']/g,"'").replace(/[^a-z0-9' ]/g," ").replace(/\s+/g," ").trim();
export const strikeMine=(mine,better)=>{const b=new Set(norm(better).split(" "));return String(mine).split(/\s+/).map(w=>b.has(norm(w))?esc(w):`<s>${esc(w)}</s>`).join(" ")};
export const hiBetter=(better,mine)=>{const m=new Set(norm(mine||"").split(" "));return String(better).split(/\s+/).map(w=>m.has(norm(w))?esc(w):`<mark>${esc(w)}</mark>`).join(" ")};
export const pronHTML=p=>p&&p.length?`<div class="stack" style="gap:5px"><b style="color:var(--red)">Pronúncia</b>${p.map(x=>`<div class="prow"><b>${esc(x.word)}</b><span>esperado <span class="ipa">/${esc(x.expected_ipa)}/</span> · você disse <span class="ipa">/${esc(x.heard_ipa)}/</span></span><span></span><span>${esc(x.tip_pt)} <button class="btn ghost" data-sayw="${esc(x.word)}" style="min-height:0;padding:0 4px" aria-label="Ouvir devagar">${IC.slow}</button></span></div>`).join("")}</div>`:"";
export const scoreChip=s=>`<span class="chip ${s>=80?"ok":s>=60?"warn":"no"}">${s}/100</span>`;
document.addEventListener("click",e=>{const gv=e.target.closest("[data-govid]");if(gv){S.view="videos";S.vid=gv.dataset.govid;render();scrollTo(0,0);return}const g=e.target.closest("[data-go]");if(g){S.view=g.dataset.go;render();return}const w=e.target.closest("[data-sayw]");if(w)speak(w.dataset.sayw,true)});
/* resultado de pronúncia reaproveitável */
export function pronResultHTML(j,cap){Avatar.react(j.passed,j.passed?"Muito bem!":"Quase lá! Tente de novo.");return `<div class="row">${scoreChip(j.score)}<span class="chip ${j.passed?"ok":"warn"}">${j.passed?"Muito bem!":"Vamos melhorar"}</span>${cap&&cap.audio?`<button class="btn ghost" data-play="${cap.audio}">${IC.play}Minha gravação</button>`:""}</div><p>${esc(j.feedback_pt)}</p>${pronHTML(j.issues)}${cap?`<p class="src">Sons que o app ouviu: <span class="ipa">/${esc(cap.ipa)}/</span></p>`:""}`}
document.addEventListener("click",e=>{const p=e.target.closest("[data-play]");if(p)new Audio(p.dataset.play).play()});
