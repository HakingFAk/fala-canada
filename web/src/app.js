import { updCost } from "./api/claude.js";
import { $, L } from "./core/dom.js";
import { S, save, store } from "./core/state.js";
import { hasSession } from "./api/client";
import { Rec, stopRecording } from "./speech/recorder.js";
import { stopSpeech } from "./speech/voice.js";
import { Narr, VP } from "./video/player.js";
import { aAjustes, vAjustes } from "./views/ajustes.js";
import { aConversar, vConversar } from "./views/conversar.js";
import { aGuia, resetGuia, vGuia } from "./views/guia";
import { aInicio, srsDue, vInicio } from "./views/inicio.js";
import { aLicoes, vLicoes } from "./views/licoes.js";
import { aPronuncia, vPronuncia } from "./views/pronuncia.js";
import { aProvas, simTimer, vProvas } from "./views/provas.js";
import { aRevisar, vRevisar } from "./views/revisar.js";
import { aVideos, vVideos } from "./views/videos.js";
/* ======================================================================
   7. ROTEADOR, ATALHOS E INÍCIO
   ====================================================================== */
export const VIEWS={inicio:[vInicio,aInicio],conversar:[vConversar,aConversar],licoes:[vLicoes,aLicoes],guia:[vGuia,aGuia],pronuncia:[vPronuncia,aPronuncia],videos:[vVideos,aVideos],provas:[vProvas,aProvas],revisar:[vRevisar,aRevisar],ajustes:[vAjustes,aAjustes]};
export function badge(){const n=srsDue().length;const dot=n?`<span class="dot">${n>99?"99+":n}</span>`:"";document.querySelectorAll('[data-view="revisar"]').forEach(b=>b.innerHTML="Revisar"+dot);const m=$("#bmore");if(m){const old=m.querySelector(".dot");if(old)old.remove();if(n)m.insertAdjacentHTML("beforeend",dot)}}
export function render(){Narr.stop();VP.run++;VP.playing=false;stopSpeech();clearInterval(simTimer);document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.lang===L()));
  document.querySelectorAll("[data-view]").forEach(b=>b.dataset.view===S.view?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));badge();
  const bm=$("#bmore");if(bm){bm.classList.toggle("on",["guia","pronuncia","revisar","ajustes"].includes(S.view));$("#bsheet").hidden=true;bm.setAttribute("aria-expanded","false")}
  const [v,a]=VIEWS[S.view];$("#app").innerHTML=v();a();updCost()}
document.querySelectorAll("[data-lang]").forEach(b=>b.onclick=()=>{if(Rec.on)return;S.lang=b.dataset.lang;save("lang");S.msgs=[];S.pr={list:null,i:0};S.mod=null;resetGuia();render()});
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{if(Rec.on)return;S.view=b.dataset.view;render();scrollTo(0,0)});
$("#bmore").onclick=e=>{e.stopPropagation();const sh=$("#bsheet");sh.hidden=!sh.hidden;$("#bmore").setAttribute("aria-expanded",String(!sh.hidden))};
document.addEventListener("click",e=>{const sh=$("#bsheet");if(sh&&!sh.hidden&&!e.target.closest(".bnav")){sh.hidden=true;$("#bmore").setAttribute("aria-expanded","false")}});
/* segurar espaço para falar; Esc cancela a gravação */
export let ptt=false;
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&Rec.on){stopRecording("manual");return}if(e.code!=="Space"||e.repeat)return;const t=e.target;if(t&&t.closest&&t.closest("input,textarea,select,button,a,[contenteditable]"))return;
  const b=document.querySelector("[data-rmic]")||(S.view==="conversar"?$("#cmic"):S.view==="pronuncia"?$("#pm"):null);if(!b)return;e.preventDefault();if(!Rec.on){ptt=true;b.click()}});
document.addEventListener("keyup",e=>{if(e.code!=="Space"||!ptt)return;ptt=false;e.preventDefault();if(Rec.on)stopRecording("manual")});
if(!store.get("avf",0)){S.male=false;save("male");store.set("avf",1)}
if(!store.get("vq2",0)){S.voice={en:"",fr:"",pt:""};save("voice");store.set("vq2",1)}
if(!hasSession()&&S.onb&&!store.get("seenacct",0)){S.view="ajustes";store.set("seenacct",1)}
render();
