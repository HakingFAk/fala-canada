import { render } from "../app.js";
import { LBL, LEVELS, LPT, MODS, PROGRAMS, SCEN, SKILLS } from "../content/data.js";
import { $, L, esc } from "../core/dom.js";
import { hasSession } from "../api/client";
import { weekOf } from "../core/days";
import { rotaHTML } from "../ui/rota";
import { guiaNext, openGuia } from "./guia";
import { aOnboarding, vOnboarding } from "./onboarding";
import { S, doneToday, save, streak } from "../core/state.js";
import { vidSeen } from "../video/player.js";
/* ======================================================================
   6. TELAS
   ====================================================================== */
/* ---------------- 6.1 Início ---------------- */
const plural=(n,um,varios)=>`${n} ${n===1?um:varios}`;
export const progs=()=>PROGRAMS.filter(p=>p.langs.includes(L()));
export const goal=()=>progs().find(p=>p.id===S.goal[L()])||progs()[0];
export function lessonNext(){const li=LEVELS.findIndex(l=>l.id===S.level);return MODS.find(m=>LEVELS.findIndex(l=>l.id===m.lv)>=Math.max(0,li-1)&&(S.lessons[L()][m.id]||0)<75)||MODS.find(m=>(S.lessons[L()][m.id]||0)<75)||MODS[0]}
export function srsDue(){const d=S.srs[L()],now=Date.now();return Object.keys(d).filter(k=>d[k].due<=now)}
/* o plano só traz o que a pessoa consegue fazer: conversa e pronúncia dependem do convite */
export function todayPlan(){const day=Math.floor(Date.now()/864e5),mod=lessonNext(),sc=SCEN[day%SCEN.length],due=srsDue().length,ses=hasSession(),t=[];
  if(due||doneToday("rev"))t.push({k:"rev",t:due?`Revisar ${plural(Math.min(due,20),"cartão","cartões")}`:"Revisão do dia",d:"Cerca de 5 minutos. Repetir no momento certo fixa o vocabulário.",cta:"Revisar agora",go:()=>{S.view="revisar";S.revTab="cartoes"}});
  const seen=vidSeen("m:"+mod.id);
  t.push({k:"lic",t:doneToday("lic")?"Lição do dia":`Lição: ${mod.t}`,d:doneToday("lic")?`Teste feito. A próxima é ${mod.t}.`:`Nível ${mod.lv}. ${seen?"Frases, diálogo e teste.":"Comece pela vídeo-aula, depois frases, diálogo e teste."}`,cta:"Começar lição",go:()=>{S.view="licoes";S.mod=mod.id;S.modTab=seen?"frases":"video"}});
  if(ses){t.push({k:"conv",t:"Ligar para a Clara",d:`Cinco minutos de conversa por voz. Sem assunto? Treine: ${sc[2].charAt(0).toLowerCase()+sc[2].slice(1)}.`,cta:"Ligar",go:()=>{S.view="conversar";S.convMode="call"}});
    t.push({k:"pron",t:"Pronúncia: 3 frases",d:"Grave, compare som por som e repita.",cta:"Treinar pronúncia",go:()=>{S.view="pronuncia"}})}
  else{const g=guiaNext();t.push({k:"guia",t:doneToday("guia")?"Tema do guia canadense":`Guia: ${g.t}`,d:"Leia as regras, ouça as frases e faça o teste do tema.",cta:"Abrir o guia",go:()=>{S.view="guia";openGuia(doneToday("guia")?undefined:g.id)}})}
  if(!due||doneToday("sim")){const q=ses?["Simulado de prova","Escrita, fala ou compreensão no formato oficial.","fala"]:L()==="fr"?["Compreensão: 8 questões","Escuta ou leitura no formato TEF e TCF.","comp"]:["Prova de cidadania: 15 perguntas","História, governo e símbolos do Canadá, em inglês.","cid"];
    t.push({k:"sim",t:q[0],d:q[1],cta:"Abrir simulado",go:()=>{S.view="provas";S.provaTab=q[2]}})}
  return t}
/* quem já estudou antes desta versão não refaz as boas-vindas */
export const isNew=()=>!S.onb&&!S.days.length;
export function vInicio(){if(isNew())return vOnboarding();
  const g=goal(),lb=LBL[L()],plan=todayPlan(),n=plan.filter(x=>doneToday(x.k)).length,nx=plan.find(x=>!doneToday(x.k));
  const days=S.examDate?Math.ceil((new Date(S.examDate+"T12:00")-new Date())/864e5):null;
  const last10=S.pron.filter(p=>p.lang===L()).slice(-10),avg=last10.length?Math.round(last10.reduce((a,b)=>a+b.s,0)/last10.length):null;
  const lessonsDone=Object.values(S.lessons[L()]).filter(v=>v>=75).length,st=streak(),est=S.est[L()],hasEst=SKILLS.some(([k])=>est[k]);
  const facts=[lessonsDone?plural(lessonsDone,"lição concluída","lições concluídas"):"",S.turns[L()]?plural(S.turns[L()],"fala com a tutora","falas com a tutora"):"",avg!=null?`pronúncia média ${avg}/100`:""].filter(Boolean);
  return `<section class="hero"><div class="hero-t"><h1>${nx?esc(nx.t):"Plano de hoje concluído"}</h1>
    <p>${nx?esc(nx.d):"Amanhã tem um plano novo. Se quiser continuar, siga para a próxima lição."}</p>
    <div class="row"><button class="btn primary" id="hgo">${nx?nx.cta:"Ir para a próxima lição"}</button><button class="btn" data-go="licoes">Ver todas as lições</button></div></div>
    ${rotaHTML(g,lessonNext().id)}</section>
  <div class="home"><div class="stack" style="gap:22px">
   <section class="panel"><div class="row between"><h2>Plano de hoje</h2><span class="src">${n} de ${plan.length} feitas</span></div>
    <ol class="tasks">${plan.map((x,i)=>`<li class="${doneToday(x.k)?"done":""}"><button data-task="${i}"><span class="ck">${doneToday(x.k)?"✓":i+1}</span><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></button></li>`).join("")}</ol></section>
   <section class="stack" style="gap:8px"><h2>Para explorar</h2><div class="links">
    <button data-go="guia"><b>${L()==="fr"?"Guia do francês do Québec":"Guia do inglês canadense"}</b><span>${L()==="fr"?"Tu ou vous, souper, dépanneur, courriel formal":"Washroom, toonie, e-mails, impostos e gorjeta"}</span></button>
    <button data-go="pronuncia"><b>Sons difíceis para brasileiros</b><span>Ouça, grave e compare som por som</span></button>
    <button data-go="provas"><b>Provas e requisitos</b><span>${L()==="fr"?"TEF e TCF":"CELPIP, IELTS e PTE"}, calculadora e simulados</span></button></div></section></div>
   <div class="stack" style="gap:22px">
   ${hasSession()?"":`<section class="panel invite"><h2>Ligue para a Clara</h2><p>Ela conversa por voz e corrige você na hora, como num telefonema. Para liberar, use o código de convite que você recebeu.</p><div><button class="btn" data-go="ajustes">Usar meu convite</button></div></section>`}
   <section class="panel"><h2>${st?`${plural(st,"dia","dias")} seguido${st===1?"":"s"}`:"Sua semana"}</h2>
    <ul class="week">${weekOf(S.days).map(d=>`<li class="${d.done?"done":""} ${d.today?"today":""} ${d.future?"future":""}"><span aria-hidden="true">${d.label}</span><i></i><span class="sr-only">${d.name}: ${d.done?"estudou":d.future?"ainda não chegou":"sem estudo"}</span></li>`).join("")}</ul>
    <p class="src">${facts.length?facts.join(", ")+".":"Complete uma tarefa do plano para marcar o dia de hoje."}</p></section>
   <section class="panel"><h2>Seu objetivo</h2><p><b>${esc(g.t)}</b><br><span class="src">${esc(g.note)}</span></p>
    ${days!=null&&days>0?`<p class="src">Faltam <b>${plural(days,"dia","dias")}</b> para a sua prova.</p>`:""}
    <div class="stack" style="gap:8px">${SKILLS.filter(([k])=>g.req[k]||est[k]).map(([k,nm])=>{const e=est[k],r=g.req[k];return `<div class="sk"><span>${nm}</span><div class="bar">${e?`<i style="width:${Math.min(100,e.lvl/12*100)}%"></i>`:""}${r?`<b style="left:${r/12*100}%"></b>`:""}</div><span class="src">${e?(e.lvl<4?"&lt;4":e.lvl)+(r?" de "+r:""):lb+" "+r}</span></div>`}).join("")}</div>
    <p class="src">${hasEst?"A barra é a sua estimativa nos simulados. O traço vermelho é o mínimo do objetivo.":"O traço vermelho é o mínimo do objetivo. Faça um simulado para ver onde você está."}</p>
    ${hasEst?"":`<div><button class="btn" id="hsim">${hasSession()||L()==="fr"?"Fazer um simulado":"Já tenho notas de prova"}</button></div>`}
    <details class="more"><summary>Mudar objetivo, nível ou data da prova</summary><div class="stack">
     <label class="f" for="gsel">Objetivo com o ${LPT[L()]}<select id="gsel">${progs().map(p=>`<option value="${p.id}" ${p.id===g.id?"selected":""}>${esc(p.t)}</option>`).join("")}</select></label>
     <label class="f" for="lvsel">Seu nível hoje<select id="lvsel">${LEVELS.map(l=>`<option value="${l.id}" ${S.level===l.id?"selected":""}>${l.id}, ${esc(l.name.toLowerCase())}</option>`).join("")}</select></label>
     <div><button class="btn" data-go="nivel">Fazer o teste de nível</button></div>
     <label class="f" for="edate">Data da prova<input type="date" id="edate" value="${esc(S.examDate)}"></label></div></details></section></div></div>`}
export function aInicio(){if(isNew()){aOnboarding();return}
  const plan=todayPlan(),nx=plan.find(x=>!doneToday(x.k));
  const lic=()=>{const m=lessonNext();S.view="licoes";S.mod=m.id;S.modTab=vidSeen("m:"+m.id)?"frases":"video"};
  $("#hgo").onclick=()=>{nx?nx.go():lic();render()};
  document.querySelectorAll("[data-task]").forEach(b=>b.onclick=()=>{plan[+b.dataset.task].go();render()});
  const hs=$("#hsim");if(hs)hs.onclick=()=>{S.view="provas";S.provaTab=hasSession()||L()==="fr"?"comp":"calc";render()};
  $("#gsel").onchange=e=>{S.goal[L()]=e.target.value;save("goal");render()};$("#lvsel").onchange=e=>{S.level=e.target.value;save("level");render()};$("#edate").onchange=e=>{S.examDate=e.target.value;save("examDate");render()}}
