import { updCost } from "./api/claude.js";
import { $, L } from "./core/dom.js";
import { S, save, store } from "./core/state.js";
import { Rec, stopRecording } from "./speech/recorder.js";
import { stopSpeech } from "./speech/voice.js";
import { Narr, VP } from "./video/player.js";
import { aAjustes, vAjustes } from "./views/ajustes.js";
import { aConversar, vConversar } from "./views/conversar.js";
import { MODS } from "./content/data.js";
import { aGuia, guiaPath, openGuia, resetGuia, vGuia } from "./views/guia";
import { aNivel, vNivel } from "./views/nivel";
import { aInicio, isNew, srsDue, vInicio } from "./views/inicio.js";
import { callActive, clearCallSummary, endCall, isOwnBack } from "./views/ligacao";
import { LTABS, aLicoes, vLicoes } from "./views/licoes.js";
import { aPronuncia, vPronuncia } from "./views/pronuncia.js";
import { PTABS, aProvas, simTimer, vProvas } from "./views/provas.js";
import { aRevisar, vRevisar } from "./views/revisar.js";
import { aVideos, vVideos } from "./views/videos.js";
/* ======================================================================
   7. ROTEADOR, ATALHOS E INÍCIO
   ====================================================================== */
export const VIEWS={inicio:[vInicio,aInicio],conversar:[vConversar,aConversar],licoes:[vLicoes,aLicoes],guia:[vGuia,aGuia],pronuncia:[vPronuncia,aPronuncia],videos:[vVideos,aVideos],provas:[vProvas,aProvas],revisar:[vRevisar,aRevisar],ajustes:[vAjustes,aAjustes],nivel:[vNivel,aNivel]};
/* ---- endereço: cada tela tem o seu (#/licoes/m4/frases), então o botão Voltar do celular funciona ---- */
const TITLES={inicio:"Início",conversar:"Conversar",licoes:"Lições",guia:"Guia canadense",pronuncia:"Pronúncia",videos:"Vídeo-aulas",provas:"Provas",revisar:"Revisar",ajustes:"Ajustes",nivel:"Teste de nível"};
const pathOf=()=>{const p=[S.view];if(S.view==="licoes"&&S.mod)p.push(S.mod,S.modTab);else if(S.view==="guia")p.push(...guiaPath());else if(S.view==="provas"&&S.provaTab!=="info")p.push(S.provaTab);else if(S.view==="revisar"&&S.revTab==="erros")p.push("erros");return "#/"+p.join("/")};
/* sem a aba: trocar de aba não cria uma entrada nova no histórico */
const place=h=>h.split("/").slice(0,h.startsWith("#/licoes")||h.startsWith("#/guia")?3:2).join("/");
let shown="";
export function syncUrl(){const h=pathOf();if(h===location.hash){shown=h;return false}const moved=place(h)!==place(shown||location.hash);
  try{shown&&moved?history.pushState(null,"",h):history.replaceState(null,"",h)}catch(e){}shown=h;return moved}
function openUrl(){const [v,a,b]=location.hash.replace(/^#\/?/,"").split("/");if(!Object.prototype.hasOwnProperty.call(VIEWS,v))return false;S.view=v;
  if(v==="licoes"){S.mod=MODS.some(m=>m.id===a)?a:null;if(S.mod)S.modTab=LTABS.some(t=>t[0]===b)?b:"frases"}
  if(v==="guia")openGuia(a,b);if(v==="provas")S.provaTab=PTABS.some(t=>t[0]===a)?a:"info";if(v==="revisar")S.revTab=a==="erros"?"erros":"cartoes";return true}
addEventListener("popstate",()=>{if(isOwnBack())return;if(callActive()){endCall("",true);return}if(Rec.on){history.pushState(null,"",shown);return}if(openUrl()){shown=location.hash;render()}});
export function badge(){const n=srsDue().length;const dot=n?`<span class="dot">${n>99?"99+":n}</span>`:"";document.querySelectorAll('[data-view="revisar"]').forEach(b=>b.innerHTML="Revisar"+dot);const m=$("#bmore");if(m){const old=m.querySelector(".dot");if(old)old.remove();if(n)m.insertAdjacentHTML("beforeend",dot)}}
export function render(){Narr.stop();VP.run++;VP.playing=false;stopSpeech();clearInterval(simTimer);document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.lang===L()));
  document.querySelectorAll("[data-view]").forEach(b=>b.dataset.view===S.view?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));badge();
  const bm=$("#bmore");if(bm){bm.classList.toggle("on",["guia","pronuncia","revisar","ajustes"].includes(S.view));$("#bsheet").hidden=true;bm.setAttribute("aria-expanded","false")}
  const [v,a]=VIEWS[S.view];document.body.classList.toggle("welcome",(S.view==="inicio"&&isNew())||S.view==="nivel");
  const moved=syncUrl();document.title=(S.view==="inicio"?"":TITLES[S.view]+" | ")+"Fala Canadá";$("#app").innerHTML=v();a();updCost();if(moved)scrollTo(0,0)}
document.querySelectorAll("[data-lang]").forEach(b=>b.onclick=()=>{if(Rec.on)return;S.lang=b.dataset.lang;save("lang");S.msgs=[];clearCallSummary();S.pr={list:null,i:0};S.mod=null;resetGuia();render()});
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{if(Rec.on)return;S.view=b.dataset.view;clearCallSummary();if(S.view==="licoes")S.mod=null;if(S.view==="guia")resetGuia();render();scrollTo(0,0)});
$("#bmore").onclick=e=>{e.stopPropagation();const sh=$("#bsheet");sh.hidden=!sh.hidden;$("#bmore").setAttribute("aria-expanded",String(!sh.hidden))};
document.addEventListener("click",e=>{const sh=$("#bsheet");if(sh&&!sh.hidden&&!e.target.closest(".bnav")){sh.hidden=true;$("#bmore").setAttribute("aria-expanded","false")}});
/* segurar espaço para falar; Esc cancela a gravação */
export let ptt=false;
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&Rec.on){stopRecording("manual");return}if(e.code!=="Space"||e.repeat||callActive())return;const t=e.target;if(t&&t.closest&&t.closest("input,textarea,select,button,a,[contenteditable]"))return;
  const b=document.querySelector("[data-rmic]")||(S.view==="conversar"?$("#cmic"):S.view==="pronuncia"?$("#pm"):null);if(!b)return;e.preventDefault();if(!Rec.on){ptt=true;b.click()}});
document.addEventListener("keyup",e=>{if(e.code!=="Space"||!ptt)return;ptt=false;e.preventDefault();if(Rec.on)stopRecording("manual")});
if(!store.get("avf",0)){S.male=false;save("male");store.set("avf",1)}
if(!store.get("vq2",0)){S.voice={en:"",fr:"",pt:""};save("voice");store.set("vq2",1)}
openUrl();
render();
