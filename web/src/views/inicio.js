import { render } from "../app.js";
import { LBL, LEVELS, LPT, MODS, PROGRAMS, SCEN, SKILLS } from "../content/data.js";
import { $, L, esc } from "../core/dom.js";
import { PERSIST, S, doneToday, save, store, streak, today, validImport } from "../core/state.js";
import { vidSeen } from "../video/player.js";
/* ======================================================================
   6. TELAS
   ====================================================================== */
/* ---------------- 6.1 Início ---------------- */
export const progs=()=>PROGRAMS.filter(p=>p.langs.includes(L()));
export const goal=()=>progs().find(p=>p.id===S.goal[L()])||progs()[0];
export function lessonNext(){const li=LEVELS.findIndex(l=>l.id===S.level);return MODS.find(m=>LEVELS.findIndex(l=>l.id===m.lv)>=Math.max(0,li-1)&&(S.lessons[L()][m.id]||0)<75)||MODS.find(m=>(S.lessons[L()][m.id]||0)<75)||MODS[0]}
export function srsDue(){const d=S.srs[L()],now=Date.now();return Object.keys(d).filter(k=>d[k].due<=now)}
export function todayPlan(){const day=Math.floor(Date.now()/864e5);const mod=lessonNext();const sc=SCEN[day%SCEN.length];const due=srsDue().length;const t=[];
  if(due)t.push({k:"rev",t:`Revisar ${Math.min(due,20)} cartões`,d:"Cerca de 5 minutos. Repetir no momento certo fixa o vocabulário.",go:()=>{S.view="revisar";S.revTab="cartoes"}});
  t.push({k:"lic",t:`Lição: ${mod.t}`,d:`Nível ${mod.lv}. ${vidSeen("m:"+mod.id)?"Frases, diálogo e teste.":"Comece pela vídeo-aula, depois frases, diálogo e teste."}`,go:()=>{S.view="licoes";S.mod=mod.id;S.modTab=vidSeen("m:"+mod.id)?"frases":"video"}});
  t.push({k:"conv",t:`Conversar: ${sc[2]}`,d:"Fale com a tutora em voz alta e repita as correções.",go:()=>{S.view="conversar";if(S.scen!==sc[1]){S.scen=sc[1];S.msgs=[]}}});
  t.push({k:"pron",t:"Pronúncia: 3 frases",d:"Grave, compare som por som e repita.",go:()=>{S.view="pronuncia"}});
  if(!due)t.push({k:"sim",t:"Simulado de prova",d:"Escrita, fala ou compreensão no formato oficial.",go:()=>{S.view="provas";S.provaTab="fala"}});
  return t}
export function vInicio(){const g=goal(),lb=LBL[L()],plan=todayPlan(),n=plan.filter(x=>doneToday(x.k)).length;const days=S.examDate?Math.ceil((new Date(S.examDate)-new Date())/864e5):null;
  const pr=S.pron.filter(p=>p.lang===L());const last10=pr.slice(-10);const avg=last10.length?Math.round(last10.reduce((a,b)=>a+b.s,0)/last10.length):null;const prev10=pr.slice(-20,-10);const pavg=prev10.length?Math.round(prev10.reduce((a,b)=>a+b.s,0)/prev10.length):null;
  const lessonsDone=Object.values(S.lessons[L()]).filter(v=>v>=75).length;
  return `${S.onb?"":`<section class="panel" style="border:2px solid var(--ink)"><h2>Bem-vindo ao Fala Canadá</h2><p class="lede">Em três passos você começa: 1) em Ajustes, entre com o código de convite que você recebeu (e, no celular, toque em “Baixar o app”); 2) escolha o idioma no topo e seu objetivo abaixo; 3) clique em “Baixar agora” para o reconhecedor de sons e converse com a tutora.</p><div class="row"><button class="btn primary" data-go="ajustes">Ir para Ajustes</button><button class="btn ghost" id="onbok">Entendi</button></div></section>`}
  <h1 class="sr-only">Seu painel de ${LPT[L()]}</h1><section class="hero"><div class="stack" style="gap:14px">
    <label class="f" for="gsel" style="color:var(--on-passport-muted)">Seu objetivo com o ${LPT[L()]}<select id="gsel">${progs().map(p=>`<option value="${p.id}" ${p.id===g.id?"selected":""}>${esc(p.t)}</option>`).join("")}</select></label>
    <div class="row" style="align-items:baseline;gap:14px"><span class="big">${lb} ${[...new Set(Object.values(g.req))].join("/")}</span><span style="font-family:var(--display);font-weight:700;font-size:1.15rem">${Object.keys(g.req).length===4?"nas 4 habilidades":"em "+Object.keys(g.req).map(k=>SKILLS.find(s=>s[0]===k)[1].toLowerCase()).join(" e ")}</span></div>
    <p class="lede">${esc(g.note)}</p>
    <div class="row" style="align-items:flex-end"><label class="f" for="lvsel" style="color:var(--on-passport-muted);width:170px">Seu nível hoje<select id="lvsel">${LEVELS.map(l=>`<option ${S.level===l.id?"selected":""}>${l.id}</option>`).join("")}</select></label><label class="f" for="edate" style="color:var(--on-passport-muted);width:190px">Data da prova<input type="date" id="edate" value="${esc(S.examDate)}"></label></div>
  </div>
  <div class="stack" style="justify-content:center"><b>Seu ${lb} estimado × exigido</b>
    ${SKILLS.map(([k,n])=>{const e=S.est[L()][k],r=g.req[k];return `<div class="sk"><span>${n}</span><div class="bar">${e?`<i style="width:${Math.min(100,e.lvl/12*100)}%"></i>`:""}${r?`<b style="left:${r/12*100}%"></b>`:""}</div><span class="src" style="text-align:right">${e?(e.lvl<4?"<4":e.lvl):"–"}${r?" / "+r:""}</span></div>`}).join("")}
    <span class="src">Barra amarela: seu nível nos simulados de Provas. Traço vermelho: mínimo do objetivo.</span></div></section>
  <section class="strip"><div><b>${streak()}</b><span>dias seguidos</span></div><div><b>${S.turns[L()]}</b><span>falas com a tutora</span></div><div><b>${avg??"–"}${avg!=null&&pavg!=null?`<span style="font-size:1rem;color:${avg>=pavg?"var(--good)":"var(--red)"}"> ${avg>=pavg?"▲":"▼"}</span>`:""}</b><span>média de pronúncia (últimas 10)</span></div><div><b>${lessonsDone}/${MODS.length}</b><span>lições concluídas</span></div><div><b>${days!=null&&days>0?days:"–"}</b><span>${days!=null&&days>0?"dias até a prova":"sem data de prova"}</span></div></section>
  <section class="panel"><div class="row between"><h2>Seu plano de hoje</h2><span class="chip ${n===plan.length?"ok":"acc"}">${n===plan.length?"Tudo feito hoje!":n+" de "+plan.length+" feitas"}</span></div>
   <ol class="tasks">${plan.map((x,i)=>`<li class="${doneToday(x.k)?"done":""}"><button data-task="${i}"><span class="ck">${doneToday(x.k)?"✓":i+1}</span><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></button></li>`).join("")}</ol>
   <p class="src">As tarefas se marcam sozinhas quando você as conclui e mudam todo dia.</p></section>
  <section class="panel"><div class="row between"><h2>${L()==="fr"?"Guia do francês do Québec":"Guia do inglês canadense"}</h2><span class="chip acc">novo</span></div><p class="lede">${L()==="fr"?"Tu ou vous, dépanneur, souper, 12,50 $, 13 h 30, courriel formel: como os quebequenses realmente falam e escrevem.":"Colour e centre, washroom, toonie, “sorry”, “just following up”, HST e gorjeta: como os canadenses realmente falam e escrevem."}</p><div><button class="btn" data-go="guia">Abrir o guia</button></div></section>
  <section class="panel"><h2>Seu progresso fica neste aparelho</h2><p class="lede">Salve uma cópia para não perder ao trocar de aparelho ou limpar o navegador. Seu convite e sua sessão não vão na cópia.</p>
   <div class="row"><button class="btn" id="bkexp">Salvar cópia do progresso</button><label class="btn" for="bkimp">Restaurar cópia</label><input type="file" id="bkimp" accept=".json,application/json" hidden><span class="src" id="bkmsg"></span></div>
   <p class="src">Uso estimado da tutora neste aparelho: ≈ US$ ${S.costTotal.toFixed(2).replace(".",",")}</p></section>`}
export function aInicio(){const o=$("#onbok");if(o)o.onclick=()=>{S.onb=true;save("onb");render()};
  $("#gsel").onchange=e=>{S.goal[L()]=e.target.value;save("goal");render()};$("#lvsel").onchange=e=>{S.level=e.target.value;save("level");render()};$("#edate").onchange=e=>{S.examDate=e.target.value;save("examDate");render()};
  const plan=todayPlan();document.querySelectorAll("[data-task]").forEach(b=>b.onclick=()=>{plan[+b.dataset.task].go();render()});
  $("#bkexp").onclick=()=>{const data=Object.fromEntries(PERSIST.map(k=>[k,S[k]]));const url=URL.createObjectURL(new Blob([JSON.stringify({app:"fala-canada",v:2,saved:new Date().toISOString(),data},null,1)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=`fala-canada-progresso-${today()}.json`;document.body.appendChild(a);a.click();a.remove();$("#bkmsg").textContent="Arquivo salvo na pasta de downloads."};
  $("#bkimp").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(j.app!=="fala-canada"||!j.data)throw 0;let n=0;PERSIST.forEach(k=>{if(validImport(k,j.data[k])){S[k]=j.data[k];store.set(k,S[k]);n++}});if(!n)throw 0;render();$("#bkmsg").textContent="Progresso restaurado."}catch(x){$("#bkmsg").textContent="Este arquivo não é uma cópia do Fala Canadá."}};r.readAsText(f)}}
