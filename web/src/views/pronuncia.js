import { GEN_SCHEMA, callClaude, checkPronunciation, errMsg } from "../api/claude.js";
import { render } from "../app.js";
import { ACCENT, LNAME, LPT, PR_DEFAULT, SOUNDS } from "../content/data.js";
import { $, L, esc } from "../core/dom.js";
import { S, addError, addPron, markDay } from "../core/state.js";
import { captureSpeech } from "../speech/recorder.js";
import { speak } from "../speech/voice.js";
import { Avatar } from "../ui/avatar.js";
import { IC, bindPh, keyBanner, phBanner, pronResultHTML } from "../ui/helpers.js";
import { tutorStatus, vcallHTML } from "../ui/tutor.js";
/* ---------------- 6.4 Pronúncia ---------------- */
export const prList=()=>S.pr.list||(S.pr.list=PR_DEFAULT[L()].map(([text,pt])=>({text,pt,focus_pt:""})));
export function vPronuncia(){const Ls=prList();const cur=Ls[S.pr.i]||Ls[0];const snd=(SOUNDS[L()]||[]).concat((ACCENT[L()]||[]).map(a=>({s:a.t,h:a.h,w:a.ex})));
  return `<section class="stack"><h1>Pronúncia em ${LPT[L()]}</h1><p class="lede">Ouça a frase, repita em voz alta e veja, som por som, o que saiu diferente. A análise compara os sons que você realmente produziu (não uma transcrição) com a pronúncia canadense.</p>${keyBanner()}${phBanner()}</section>
  <section class="panel"><div class="row between"><h2>Frase ${S.pr.i+1} de ${Ls.length}</h2><span class="src">Gasto desta sessão: <b class="cost"></b></span></div>
   ${vcallHTML(cur.text,cur.pt+(cur.focus_pt?" · "+cur.focus_pt:""),"static")}
   <div class="row"><button class="btn mic" id="pm">${IC.mic}Gravar minha pronúncia</button><button class="btn" id="pprev">Anterior</button><button class="btn" id="pnext">Próxima</button><span class="src" id="pst"></span></div><div id="pres" class="stack"></div></section>
  <section class="panel"><h2>Frases</h2><div class="stack" style="gap:6px">${Ls.map((x,i)=>`<button class="card" data-pi="${i}" aria-pressed="${i===S.pr.i}"><b>${esc(x.text)}</b><p>${esc(x.pt)}</p></button>`).join("")}</div>
   <div class="row" style="align-items:flex-end"><label class="f grow" for="ptopic">Gerar novas frases sobre<input type="text" id="ptopic" placeholder="Ex.: entrevista de emprego, médico, aluguel, sons do 'th'"></label><button class="btn" id="pgen">Gerar 6 frases</button></div><div id="pgout"></div></section>
  <section class="panel"><h2>Sons difíceis para brasileiros</h2><p class="src">Clique numa palavra para ouvir devagar.</p><div class="grid">${snd.map((s,k)=>`<div class="card" style="background:var(--sunk);border:0"><div class="row between"><b>${esc(s.s)}</b>${k<(SOUNDS[L()]||[]).length?`<button class="btn ghost" data-govid="s:${k}" style="min-height:0;padding:2px 6px">${IC.play}Vídeo-aula</button>`:""}</div><p>${esc(s.h)}</p><div class="words">${s.w.map(w=>`<button data-sayw="${esc(w)}">${esc(w)}</button>`).join("")}</div></div>`).join("")}</div></section>`}
export function aPronuncia(){Avatar.drawAll();bindPh();const Ls=prList(),cur=Ls[S.pr.i];
  $("#vrep").onclick=()=>speak(cur.text);$("#vslow").onclick=()=>speak(cur.text,true);$("#vtrb").onclick=()=>{$("#vtr").hidden=!$("#vtr").hidden};
  $("#pprev").onclick=()=>{S.pr.i=(S.pr.i-1+Ls.length)%Ls.length;render()};$("#pnext").onclick=()=>{S.pr.i=(S.pr.i+1)%Ls.length;render()};
  document.querySelectorAll("[data-pi]").forEach(b=>b.onclick=()=>{S.pr.i=+b.dataset.pi;render()});
  const pm=$("#pm");pm.onclick=async()=>{try{const cap=await captureSpeech({btn:pm,status:$("#pst"),level:$("#lvl")},{auto:true});if(!cap)return;tutorStatus("think");$("#pst").textContent="A tutora está avaliando…";
      const j=await checkPronunciation(cur.text,cap.ipa);tutorStatus("idle");$("#pst").textContent="";addPron(j.score);markDay("pron");
      $("#pres").innerHTML=pronResultHTML(j,cap)+`<div><button class="btn ghost" id="pmodel">${IC.spk}Ouvir o modelo</button></div>`;$("#pmodel").onclick=()=>speak(cur.text,true);
      j.issues.forEach(p=>addError({mine:p.word,better:p.word,why:`Pronúncia: esperado /${p.expected_ipa}/, você disse /${p.heard_ipa}/. ${p.tip_pt}`,pron:true}))}
    catch(e){tutorStatus("idle");$("#pst").textContent="";$("#pres").innerHTML=`<div class="note ${e&&e.code==="nokey"?"warn":"bad"}">${esc(errMsg(e))}</div>`}};
  $("#pgen").onclick=async()=>{const t=$("#ptopic").value.trim()||"situações dos primeiros meses no Canadá";const out=$("#pgout");out.innerHTML='<p class="note">Criando frases…</p>';
    try{const j=await callClaude(`You create pronunciation practice sentences in ${LNAME[L()]} for a Brazilian learner at CEFR ${S.level} preparing to live in Canada. Each sentence is natural, useful in real Canadian life, 5 to 14 words. "pt" is the Brazilian Portuguese translation and "focus_pt" names, in Portuguese, the sounds Brazilians usually get wrong in it.`,`Topic (in Portuguese): ${t}\nWrite 6 sentences.`,GEN_SCHEMA,"low");
      S.pr={list:j.sentences,i:0};render()}catch(e){out.innerHTML=`<div class="note bad">${esc(errMsg(e))}</div>`}}}
