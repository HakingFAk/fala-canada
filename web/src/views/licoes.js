import { checkPronunciation, errMsg } from "../api/claude.js";
import { badge, render, syncUrl } from "../app.js";
import { DLG, LBL, LEVELS, LPT, MODS } from "../content/data.js";
import { $, L, T, esc, shuffle } from "../core/dom.js";
import { S, addError, addPron, markDay, save } from "../core/state.js";
import { captureSpeech } from "../speech/recorder.js";
import { speak, stopSpeech } from "../speech/voice.js";
import { IC, bindPh, phBanner, pronResultHTML } from "../ui/helpers.js";
import { tutorStatus } from "../ui/tutor.js";
import { Narr, VP, vidSeen } from "../video/player.js";
import { AULAS } from "../content/aulas";
import { hasSession } from "../api/client";
import { Avatar, avatarHTML } from "../ui/avatar.js";
import { goCall } from "./conversar.js";
import { lessonTopic } from "./ligacao";
import { canBuild, pieces } from "../core/phrase";
import { toast } from "../ui/toast";
import { lessonNext } from "./inicio.js";
import { vidFind, vidPanel } from "./videos.js";
/* ---------------- 6.3 Lições ---------------- */
export const LTABS=[["video","Vídeo-aula"],["aula","Explicação"],["frases","Frases"],["dialogo","Diálogo"],["falar","Falar"],["teste","Teste"]];
export function vLicoes(){if(S.mod)return vLesson();const P=S.lessons[L()],nx=lessonNext().id;
  return `<section class="stack"><h1>Lições de ${LPT[L()]}</h1><p class="lede">Cada lição tem vídeo-aula, explicação, frases, diálogo, uma ligação sobre o tema e um teste. Com 75% no teste, ela conta como concluída.</p></section>
  <div class="trilha">${LEVELS.map(lv=>`<section class="tr-lv"><div class="tr-h"><h2><span>${lv.id}</span> ${lv.name}</h2><p class="src">${esc(lv.desc)} Equivale a ${LBL[L()]} ${lv.lvl}.</p></div>
   <ol>${MODS.filter(m=>m.lv===lv.id).map(m=>{const sc=P[m.id],ok=sc>=75,st=ok?"done":m.id===nx?"next":"";const seen=vidSeen("m:"+m.id);return `<li class="${st}"><button data-mod="${m.id}"><span class="stop" aria-hidden="true">${ok?"✓":""}</span><span><b>${esc(m.t)}</b><small>${esc(m.d)}</small></span><span class="st">${ok?`Concluída, ${sc}%`:sc!=null?`Teste: ${sc}%`:seen?"Em andamento":st==="next"?"Próxima":""}</span></button></li>`}).join("")}</ol></section>`).join("")}</div>`}
export function vLesson(){const m=MODS.find(x=>x.id===S.mod);
  return `<section class="stack"><div><button class="btn ghost" id="lback">Todas as lições</button></div><div class="row"><span class="chip acc">${m.lv}</span>${S.lessons[L()][m.id]!=null?`<span class="chip">teste: ${S.lessons[L()][m.id]}%</span>`:""}</div><h1>${esc(m.t)}</h1><p class="lede"><b>Você vai conseguir:</b> ${esc(AULAS[m.id].can.charAt(0).toLowerCase()+AULAS[m.id].can.slice(1))}</p>
   <div class="row between"><div class="subnav" role="group" aria-label="Partes da lição">${LTABS.map(([k,t])=>`<button data-mt="${k}" aria-pressed="${S.modTab===k}">${t}</button>`).join("")}</div><button class="btn" id="lsrs">Adicionar frases à revisão</button></div></section><div id="lbody"></div>`}
export function aLicoes(){document.querySelectorAll("[data-mod]").forEach(b=>b.onclick=()=>{S.mod=b.dataset.mod;S.modTab=vidSeen("m:"+b.dataset.mod)?"frases":"video";render();scrollTo(0,0)});if(!S.mod)return;bindPh();
  const m=MODS.find(x=>x.id===S.mod);$("#lback").onclick=()=>{S.mod=null;render()};
  $("#lsrs").onclick=()=>{srsAddLesson(m);$("#lsrs").textContent="Na sua revisão";$("#lsrs").disabled=true;toast("Frases adicionadas à revisão");badge()};
  document.querySelectorAll("[data-mt]").forEach(b=>b.onclick=()=>openTab(m,b.dataset.mt));lessonBody(m)}
function openTab(m,k){S.modTab=k;syncUrl();Narr.stop();VP.run++;VP.playing=false;stopSpeech();document.querySelectorAll("[data-mt]").forEach(x=>{const on=x.dataset.mt===k;x.setAttribute("aria-pressed",on);if(on)x.scrollIntoView({block:"nearest",inline:"center"})});lessonBody(m)}
export function srsAddLesson(m){const d=S.srs[L()];m.i.forEach((it,k)=>{const key=m.id+":"+k;if(!d[key])d[key]={b:0,due:Date.now(),front:it[2],back:T(it),note:it[3]||""}});save("srs")}
/* passo seguinte da lição, no fim de cada parte */
function nextStep(m,box){const i=LTABS.findIndex(t=>t[0]===S.modTab),n=LTABS[i+1];if(!n)return;const d=document.createElement("div");d.className="row lnext";d.innerHTML=`<button class="btn primary">Continuar: ${n[1].toLowerCase()}</button>`;d.firstChild.onclick=()=>{openTab(m,n[0]);const b=document.querySelector(`[data-mt="${n[0]}"]`);b.focus({preventScroll:true});scrollTo({top:Math.max(0,b.getBoundingClientRect().top+scrollY-140)})};box.appendChild(d)}
export function lessonBody(m){const box=$("#lbody");partBody(m,box);nextStep(m,box)}
function aulaBody(m,box){const a=AULAS[m.id][L()],tl=`lang="${L()}-CA"`,rich=t=>esc(t).replace(/“([^”]*)”/g,`<i class="tw" ${tl}>$1</i>`);
  box.innerHTML=`<div class="aula"><section class="panel"><h2>${esc(a.g)}</h2><p class="prose">${rich(a.x)}</p><ul class="exs">${a.ex.map((e,k)=>`<li><div><b ${tl}>${esc(e[0])}</b><span>${esc(e[1])}</span></div><button class="btn ghost" data-ex="${k}" aria-label="Ouvir: ${esc(e[0])}">${IC.spk}Ouvir</button></li>`).join("")}</ul></section>
   <section class="panel err"><h2>Erro comum de brasileiros</h2><p class="no"><span>Evite</span><s ${tl}>${esc(a.bad)}</s></p><p class="ok"><span>Diga</span><b ${tl}>${esc(a.good)}</b><button class="btn ghost" data-good aria-label="Ouvir a forma certa">${IC.spk}Ouvir</button></p><p class="prose">${rich(a.why)}</p></section>
   <section class="panel cult"><h2>Como funciona no Canadá</h2><p class="prose">${rich(a.cult)}</p></section>
   <section class="panel"><h2>Complete as frases</h2><div class="stack" style="gap:22px">${a.fill.map((f,k)=>`<div class="fl" data-f="${k}"><p class="nq" ${tl}>${esc(f[0]).replace("___",'<span class="gap" role="img" aria-label="lacuna"></span>')}</p><div class="row">${shuffle(f[1]).map(o=>`<button class="tile" data-fo="${esc(o)}">${esc(o)}</button>`).join("")}</div><div class="flr" aria-live="polite"></div></div>`).join("")}</div></section></div>`;
  box.querySelectorAll("[data-ex]").forEach(b=>b.onclick=()=>speak(a.ex[+b.dataset.ex][0]));box.querySelector("[data-good]").onclick=()=>speak(a.good);
  box.querySelectorAll(".fl").forEach(d=>{const f=a.fill[+d.dataset.f];d.querySelectorAll("[data-fo]").forEach(b=>b.onclick=()=>{const ok=b.dataset.fo===f[1][0];b.classList.add(ok?"right":"wrong");
    if(ok){d.querySelectorAll("[data-fo]").forEach(x=>x.disabled=true);d.querySelector(".gap").outerHTML=`<b class="filled">${esc(f[1][0])}</b>`;speak(f[0].replace("___",f[1][0]).replace("' ","'"))}else b.disabled=true;
    d.querySelector(".flr").innerHTML=`<div class="note ${ok?"good":"warn"}">${ok?"Certo. ":"Ainda não. "}${rich(f[2])}</div>`})})}
function falarBody(m,box){const ses=hasSession();box.innerHTML=`<section class="callhome small"><div class="ch-face">${avatarHTML()}</div><div class="ch-t"><h2>Use o que você aprendeu numa ligação</h2><p>A Clara cria uma situação com as frases desta lição e conversa com você por voz. Se travar, peça ajuda em português.</p><div>${ses?`<button class="btn primary big" id="lcall">${IC.phone}Ligar para a Clara</button>`:`<button class="btn primary big" data-go="ajustes">Usar meu convite</button>`}</div>${ses?"":'<p class="fine">A ligação usa a tutora de IA. Sem convite, treine repetindo as frases em voz alta e siga para o teste.</p>'}</div></section>`;
  Avatar.drawAll();const b=$("#lcall");if(b)b.onclick=()=>{const t=lessonTopic(m.id);S.view="conversar";S.convMode="call";render();goCall(t)}}
function partBody(m,box){box.onclick=null;
  if(S.modTab==="aula"){aulaBody(m,box);return}
  if(S.modTab==="falar"){falarBody(m,box);return}
  if(S.modTab==="video"){vidPanel(box,vidFind("m:"+m.id),true);return}
  if(S.modTab==="frases"){box.innerHTML=`${phBanner()}<div class="phrases" style="margin-top:12px">${m.i.map((it,k)=>`<div class="ph"><div style="min-width:0"><div class="t">${esc(T(it))}</div><div class="pt">${esc(it[2])}</div>${it[3]?`<div class="nt">${esc(it[3])}</div>`:""}</div><div class="acts"><button class="btn ghost" data-ps="${k}">${IC.spk}Ouvir</button><button class="btn ghost" data-pl="${k}">${IC.slow}Devagar</button><button class="btn mic" data-pm="${k}">${IC.mic}Falar</button></div><div class="res" data-pr="${k}"></div></div>`).join("")}</div>`;
    bindPh();box.onclick=async e=>{const t=e.target.closest("button");if(!t)return;const d=t.dataset;if(d.ps)speak(T(m.i[+d.ps]));if(d.pl)speak(T(m.i[+d.pl]),true);
      if(d.pm){const k=+d.pm,res=box.querySelector(`[data-pr="${k}"]`);res.innerHTML='<span class="src" data-st></span>';
        try{const cap=await captureSpeech({btn:t,status:res.querySelector("[data-st]")},{auto:true});if(!cap)return;res.innerHTML='<span class="src">A tutora está avaliando…</span>';tutorStatus("think");
          const j=await checkPronunciation(T(m.i[k]),cap.ipa);tutorStatus("idle");addPron(j.score);markDay("pron");res.innerHTML=`<div class="panel" style="padding:12px;background:var(--sunk);border:0">${pronResultHTML(j,cap)}</div>`;
          j.issues.forEach(p=>addError({mine:p.word,better:p.word,why:`Pronúncia: esperado /${p.expected_ipa}/, você disse /${p.heard_ipa}/. ${p.tip_pt}`,pron:true}))}
        catch(err){tutorStatus("idle");res.innerHTML=`<div class="note ${err&&err.code==="nokey"?"warn":"bad"}">${esc(errMsg(err))}</div>`}}}}
  else if(S.modTab==="dialogo"){const dl=DLG[m.id]||[];const ix=L()==="en"?1:2;
    box.innerHTML=`<section class="panel"><div class="row between"><h2>Diálogo</h2><div class="row"><button class="btn primary" id="dplay">${IC.play}Ouvir tudo</button><button class="btn" id="decho">Modo eco</button><button class="btn ghost" id="dtr">Ocultar tradução</button></div></div>
     <p class="src">Modo eco (shadowing): o app fala uma linha e pausa para você repetir em voz alta.</p><div id="dlg">${dl.map((l,i)=>`<div class="line ${l[0]?"b":""}" data-i="${i}"><div class="who">${l[0]?"B":"A"}</div><div><div style="font-weight:700">${esc(l[ix])}</div><div class="tr">${esc(l[3])}</div></div><button class="btn ghost" data-dl="${i}" aria-label="Ouvir">${IC.spk}</button></div>`).join("")}</div></section>`;
    const hl=i=>box.querySelectorAll(".line").forEach(x=>x.classList.toggle("playing",+x.dataset.i===i));
    const run=echo=>{stopSpeech();let i=0;const step=()=>{if(i>=dl.length){hl(-1);return}const c=i++;hl(c);speak(dl[c][ix],false,()=>setTimeout(step,echo?Math.max(1800,dl[c][ix].length*90):300),!!dl[c][0])};step()};
    $("#dplay").onclick=()=>run(false);$("#decho").onclick=()=>run(true);$("#dtr").onclick=e=>{const h=$("#dlg").classList.toggle("hidetr");e.target.textContent=h?"Mostrar tradução":"Ocultar tradução"};
    box.querySelectorAll("[data-dl]").forEach(b=>b.onclick=()=>{const l=dl[+b.dataset.dl];speak(l[ix],false,null,!!l[0])})}
  else{box.innerHTML='<section class="panel narrow" id="quiz"></section>';quiz(m)}}
/* teste da lição: traduzir, ouvir e montar a frase; quem erra vê a explicação antes de seguir */
export function quiz(m){const box=$("#quiz"),N=8;const ks=shuffle(m.i.map((_,k)=>k)).slice(0,N);
  const qs=ks.map((k,i)=>{const kind=i%3===1&&canBuild(T(m.i[k]))?"build":i%3===2?"audio":"pick";return{k,kind,opts:shuffle([k,...shuffle(m.i.map((_,j)=>j).filter(j=>j!==k)).slice(0,3)])}});shuffle(AULAS[m.id][L()].fill).slice(0,2).forEach((f,i)=>qs.splice(3+i*3,0,{kind:"fill",f,opts:shuffle(f[1])}));let qi=0,right=0;const miss=[];
  const end=()=>{const sc=Math.round(right/qs.length*100),ok=sc>=75;S.lessons[L()][m.id]=Math.max(S.lessons[L()][m.id]||0,sc);save("lessons");srsAddLesson(m);markDay("lic");badge();const nx=lessonNext();
    box.innerHTML=`<h2>${ok?"Lição concluída":sc>=50?"Quase lá":"Vale rever antes de seguir"}</h2><p><span class="score">${right} de ${qs.length}</span></p><p class="lede">${ok?"As frases entraram na sua revisão e voltam nos próximos dias, no momento de lembrar.":"A lição conta como concluída com 75%. Ouça as frases abaixo e refaça o teste."}</p>
     ${miss.length?`<div class="stack" style="gap:6px"><h3>Para rever</h3><div class="phrases">${miss.map(k=>`<div class="ph"><div><div class="t">${esc(T(m.i[k]))}</div><div class="pt">${esc(m.i[k][2])}</div></div><div class="acts"><button class="btn ghost" data-ps="${k}">${IC.spk}Ouvir</button></div></div>`).join("")}</div></div>`:""}
     <div class="row">${ok&&nx.id!==m.id?`<button class="btn primary" id="qnext">Próxima: ${esc(nx.t)}</button><button class="btn" id="qagain">Refazer teste</button>`:`<button class="btn primary" id="qagain">Refazer teste</button>`}</div>`;
    $("#qagain").onclick=()=>quiz(m);const q=$("#qnext");if(q)q.onclick=()=>{S.mod=nx.id;S.modTab=vidSeen("m:"+nx.id)?"frases":"video";render()};
    box.querySelectorAll("[data-ps]").forEach(b=>b.onclick=()=>speak(T(m.i[+b.dataset.ps])))};
  const done=(q,ok)=>{const it=q.kind==="fill"?null:m.i[q.k];if(!it){const full=q.f[0].replace("___",q.f[1][0]).replace(/([’'])\s/g,"$1");if(ok)right++;speak(full);$("#qfb").innerHTML=`<div class="note ${ok?"good":"bad"}"><b>${ok?"Certo!":"A resposta é: "+esc(full)}</b><br>${esc(q.f[2])}</div><div><button class="btn primary" id="qgo">${qi+1<qs.length?"Continuar":"Ver resultado"}</button></div>`;const g=$("#qgo");g.onclick=()=>{qi++;draw()};g.focus();return}if(ok)right++;else miss.push(q.k);speak(T(it));
    $("#qfb").innerHTML=`<div class="note ${ok?"good":"bad"}"><b>${ok?"Certo!":"A resposta é: "+esc(T(it))}</b>${it[3]?`<br>${esc(it[3])}`:""}</div><div><button class="btn primary" id="qgo">${qi+1<qs.length?"Continuar":"Ver resultado"}</button></div>`;
    const g=$("#qgo");g.onclick=()=>{qi++;draw()};g.focus()};
  const draw=()=>{if(qi>=qs.length){end();return}
    const q=qs[qi],it=q.kind==="fill"?null:m.i[q.k],txt=it?T(it):"";
    const top=`<div class="row between"><h2>${q.kind==="build"?"Monte a frase":q.kind==="audio"?"Ouça e escolha":q.kind==="fill"?"Complete a frase":"Escolha a tradução"}</h2><span class="src">${qi+1} de ${qs.length}</span></div><div class="progress" aria-hidden="true"><i style="width:${qi/qs.length*100}%"></i></div>`;
    if(!it){box.innerHTML=`${top}<p class="nq">${esc(q.f[0]).replace("___",'<span class="gap" role="img" aria-label="lacuna"></span>')}</p><div class="stack" style="gap:8px">${q.opts.map((o,j)=>`<button class="opt" data-w="${j}"><span class="k">${"ABC"[j]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="qfb" class="stack" aria-live="polite"></div>`;
      box.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{const ok=q.opts[+b.dataset.w]===q.f[1][0];box.querySelectorAll("[data-w]").forEach(x=>{x.disabled=true;if(q.opts[+x.dataset.w]===q.f[1][0])x.classList.add("right")});if(!ok)b.classList.add("wrong");done(q,ok)});return}
    if(q.kind==="build"){const ps=pieces(txt);let order=shuffle(ps.map((_,i)=>i));if(order.length>1&&order.every((x,i)=>x===i))order=order.reverse();const pick=[];
      box.innerHTML=`${top}<p class="nq">${esc(it[2])}</p><div class="bld-out" id="bo" aria-live="polite"></div><div class="bld" id="bi"></div><div id="qfb" class="stack"><div><button class="btn primary" id="qchk" disabled>Conferir</button></div></div>`;
      const dr=()=>{const tile=(i,where)=>`<button class="tile" data-${where}="${i}">${esc(ps[i])}</button>`;$("#bo").innerHTML=pick.map(i=>tile(i,"out")).join("")||'<span class="src">Toque nas palavras, na ordem certa.</span>';$("#bi").innerHTML=order.map(i=>pick.includes(i)?`<span class="tile gone" aria-hidden="true">${esc(ps[i])}</span>`:tile(i,"in")).join("");const c=$("#qchk");if(c)c.disabled=pick.length!==ps.length;
        box.querySelectorAll("[data-in]").forEach(b=>b.onclick=()=>{pick.push(+b.dataset.in);dr();const f=box.querySelector("[data-in]")||$("#qchk");if(f)f.focus()});box.querySelectorAll("[data-out]").forEach(b=>b.onclick=()=>{pick.splice(pick.indexOf(+b.dataset.out),1);dr()})};dr();
      $("#qchk").onclick=()=>{const ok=pick.map(i=>ps[i]).join(" ")===txt.trim().split(/\s+/).join(" ");$("#bo").classList.add(ok?"right":"wrong");$("#bi").innerHTML="";box.querySelectorAll(".tile").forEach(x=>x.disabled=true);done(q,ok)};return}
    box.innerHTML=`${top}${q.kind==="audio"?`<div><button class="btn" id="qp">${IC.spk}Tocar de novo</button></div>`:`<p class="nq">${esc(it[2])}</p>`}
     <div class="stack" style="gap:8px">${q.opts.map((o,j)=>`<button class="opt" data-o="${o}"><span class="k">${"ABCD"[j]}</span><span>${esc(T(m.i[o]))}</span></button>`).join("")}</div><div id="qfb" class="stack" aria-live="polite"></div>`;
    if(q.kind==="audio"){$("#qp").onclick=()=>speak(txt);speak(txt)}
    box.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const ok=+b.dataset.o===q.k;box.querySelectorAll("[data-o]").forEach(x=>{x.disabled=true;if(+x.dataset.o===q.k)x.classList.add("right")});if(!ok)b.classList.add("wrong");done(q,ok)})};draw()}
