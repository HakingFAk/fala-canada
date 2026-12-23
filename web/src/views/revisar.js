import { checkPronunciation, errMsg } from "../api/claude.js";
import { badge, render } from "../app.js";
import { LPT, PR_DEFAULT } from "../content/data.js";
import { $, L, esc, shuffle } from "../core/dom.js";
import { S, addPron, markDay, save } from "../core/state.js";
import { captureSpeech } from "../speech/recorder.js";
import { speak } from "../speech/voice.js";
import { IC, pronResultHTML } from "../ui/helpers.js";
import { srsDue } from "./inicio.js";
/* ---------------- 6.6 Revisar ---------------- */
export const IV=[0,1,3,7,16,35,90];
const emptyHTML=(t,d,go="licoes",cta="Ir para as lições")=>`<div class="panel empty"><h2>${t}</h2><p class="lede">${d}</p><button class="btn primary" data-go="${go}">${cta}</button></div>`;
export function vRevisar(){const due=srsDue().length,total=Object.keys(S.srs[L()]).length;
  return `<section class="stack"><h1>Revisar</h1><p class="lede">${total?`${due?`${due} ${due===1?"cartão":"cartões"} para hoje`:"Nenhum cartão para hoje"}, de ${total} no total. `:""}As frases voltam no momento em que você está prestes a esquecer.</p></section>
  <div class="subnav" role="group"><button data-rt="cartoes" aria-pressed="${S.revTab==="cartoes"}">Cartões</button><button data-rt="erros" aria-pressed="${S.revTab==="erros"}">Caderno de erros</button></div><div id="rbody" class="stack"></div>`}
export function aRevisar(){document.querySelectorAll("[data-rt]").forEach(b=>b.onclick=()=>{S.revTab=b.dataset.rt;render()});const box=$("#rbody");
  if(S.revTab==="erros"){const Ls=S.errors.filter(e=>e.lang===L());
    box.innerHTML=Ls.length?`<div class="tbl"><table><thead><tr><th>Você disse</th><th>Forma certa</th><th>Por quê</th><th></th></tr></thead><tbody>${Ls.slice(0,200).map(e=>`<tr><td>${e.pron?esc(e.mine):`<s style="color:var(--red)">${esc(e.mine)}</s>`}</td><td><b>${esc(e.better)}</b></td><td>${esc(e.why)}</td><td style="white-space:nowrap"><button class="btn ghost" data-sayw="${esc(e.better)}">${IC.spk}Ouvir</button><button class="btn ghost" data-ep="${esc(e.better)}">Treinar</button></td></tr>`).join("")}</tbody></table></div><div><button class="btn ghost" id="eclr">Apagar caderno de ${LPT[L()]}</button></div>`:emptyHTML("Suas correções aparecem aqui","Quando a tutora corrigir uma frase sua, ela fica guardada para você treinar.","conversar","Conversar com a tutora");
    box.querySelectorAll("[data-ep]").forEach(b=>b.onclick=()=>{S.pr={list:[{text:b.dataset.ep,pt:"Frase do seu caderno de erros",focus_pt:""}].concat(PR_DEFAULT[L()].map(([text,pt])=>({text,pt,focus_pt:""}))),i:0};S.view="pronuncia";render()});
    const c=$("#eclr");if(c)c.onclick=()=>{c.outerHTML=`<span class="row">Apagar todo o caderno de ${LPT[L()]}? <button class="btn" id="eno">Cancelar</button><button class="btn mic" id="eyes">Apagar</button></span>`;$("#eno").onclick=render;$("#eyes").onclick=()=>{S.errors=S.errors.filter(e=>e.lang!==L());save("errors");render()}};return}
  const due=shuffle(srsDue()).slice(0,20);let i=0,okc=0;const d=S.srs[L()];
  if(!Object.keys(d).length){box.innerHTML=emptyHTML("Seus cartões aparecem aqui","Faça o teste de uma lição: as frases entram na revisão sozinhas.");return}
  const draw=()=>{if(i>=due.length){box.innerHTML=`<div class="panel"><h2>${due.length?"Revisão do dia concluída!":"Nada para revisar agora"}</h2><p class="lede">${due.length?`Você lembrou de ${okc} de ${due.length}. `:""}Volte amanhã para os próximos cartões.</p><div><button class="btn primary" data-go="inicio">Voltar ao plano de hoje</button></div></div>`;badge();return}
    const key=due[i],c=d[key];const isErr=key.startsWith("er:");
    box.innerHTML=`<div class="row between"><span class="src">Cartão ${i+1} de ${due.length}</span></div>
     <div class="flash"><span class="src">${isErr?"Corrija esta frase que você disse":"Diga em "+LPT[L()]}</span><div class="q" ${isErr?'style="text-decoration:line-through;text-decoration-color:var(--red)"':""}>${esc(c.front)}</div><div class="a" id="fa" hidden>${esc(c.back)}</div><p class="src" id="fn" hidden>${esc(c.note||"")}</p></div>
     <div class="row" id="fb1"><button class="btn primary" id="fshow">Mostrar resposta</button><button class="btn mic" id="fmic">${IC.mic}Responder falando</button><span class="src" id="fst"></span></div><div id="fres"></div>
     <div class="row" id="fb2" hidden><button class="btn" id="fsay">${IC.spk}Ouvir</button><span class="grow"></span><button class="btn" data-g="0">Errei</button><button class="btn" data-g="1">Difícil</button><button class="btn primary" data-g="2">Lembrei</button></div>`;
    const show=()=>{$("#fa").hidden=false;$("#fn").hidden=false;$("#fb1").hidden=true;$("#fb2").hidden=false;speak(c.back)};
    $("#fshow").onclick=show;$("#fsay").onclick=()=>speak(c.back);
    $("#fmic").onclick=async()=>{try{const cap=await captureSpeech({btn:$("#fmic"),status:$("#fst")},{auto:true});if(!cap)return;$("#fst").textContent="Conferindo…";const j=await checkPronunciation(c.back,cap.ipa);$("#fst").textContent="";addPron(j.score);show();$("#fres").innerHTML=`<div class="panel" style="padding:12px;background:var(--sunk);border:0">${pronResultHTML(j,cap)}</div>`}catch(e){$("#fst").textContent=errMsg(e)}};
    box.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{const g=+b.dataset.g;if(g)okc++;if(g===0){c.b=0;c.due=Date.now()+6e5}else if(g===1){c.due=Date.now()+Math.max(1,IV[c.b])*864e5*.6}else{c.b=Math.min(c.b+1,IV.length-1);c.due=Date.now()+IV[c.b]*864e5}save("srs");markDay("rev");i++;draw()})};draw()}
