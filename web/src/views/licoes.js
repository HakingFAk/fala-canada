import { checkPronunciation, errMsg } from "../api/claude.js";
import { badge, render } from "../app.js";
import { DLG, LBL, LEVELS, LPT, MODS } from "../content/data.js";
import { $, L, T, esc, shuffle } from "../core/dom.js";
import { S, addError, addPron, markDay, save } from "../core/state.js";
import { captureSpeech } from "../speech/recorder.js";
import { speak, stopSpeech } from "../speech/voice.js";
import { IC, bindPh, keyBanner, phBanner, pronResultHTML } from "../ui/helpers.js";
import { tutorStatus } from "../ui/tutor.js";
import { Narr, VP, vidSeen } from "../video/player.js";
import { vidFind, vidPanel } from "./videos.js";
/* ---------------- 6.3 Lições ---------------- */
export function vLicoes(){if(S.mod)return vLesson();const P=S.lessons[L()];
  return `<section class="stack"><h1>Lições de ${LPT[L()]} canadense</h1><p class="lede">15 lições do A1 ao C1 com frases que você vai usar de verdade no Canadá, notas culturais, diálogo com duas vozes, treino de fala com correção e teste. A lição conta como concluída com 75% no teste.</p>${keyBanner()}</section>
  ${LEVELS.map(lv=>`<section class="level"><div class="tag">${lv.id}<small>${LBL[L()]} ${lv.lvl}</small></div><div class="stack" style="gap:8px"><h2>${lv.name}</h2><p class="src">${esc(lv.desc)}</p>
   <div class="grid">${MODS.filter(m=>m.lv===lv.id).map(m=>{const sc=P[m.id];return `<button class="card" data-mod="${m.id}"><div class="row between"><b>${esc(m.t)}</b>${sc!=null?`<span class="chip ${sc>=75?"ok":""}">${sc}%</span>`:""}</div><p>${esc(m.d)}</p><span class="src">vídeo-aula · ${m.i.length} frases · diálogo · teste${vidSeen("m:"+m.id)?" · ✓ vídeo":""}</span></button>`}).join("")}</div></div></section>`).join("")}`}
export function vLesson(){const m=MODS.find(x=>x.id===S.mod);
  return `<section class="stack"><div><button class="btn ghost" id="lback">← Todas as lições</button></div><div class="row"><span class="chip acc">${m.lv}</span>${S.lessons[L()][m.id]!=null?`<span class="chip">teste: ${S.lessons[L()][m.id]}%</span>`:""}</div><h1>${esc(m.t)}</h1><p class="lede">${esc(m.d)}</p>
   <div class="row between"><div class="subnav" role="group" aria-label="Partes da lição">${[["video","Vídeo-aula"],["frases","Frases"],["dialogo","Diálogo"],["teste","Teste"]].map(([k,t])=>`<button data-mt="${k}" aria-pressed="${S.modTab===k}">${t}</button>`).join("")}</div><button class="btn" id="lsrs">Adicionar frases à revisão</button></div>${phBanner()}</section><div id="lbody"></div>`}
export function aLicoes(){document.querySelectorAll("[data-mod]").forEach(b=>b.onclick=()=>{S.mod=b.dataset.mod;S.modTab=vidSeen("m:"+b.dataset.mod)?"frases":"video";render();scrollTo(0,0)});if(!S.mod)return;bindPh();
  const m=MODS.find(x=>x.id===S.mod);$("#lback").onclick=()=>{S.mod=null;render()};
  $("#lsrs").onclick=()=>{srsAddLesson(m);$("#lsrs").textContent="Adicionadas à revisão";badge()};
  document.querySelectorAll("[data-mt]").forEach(b=>b.onclick=()=>{S.modTab=b.dataset.mt;Narr.stop();VP.run++;VP.playing=false;stopSpeech();document.querySelectorAll("[data-mt]").forEach(x=>x.setAttribute("aria-pressed",x===b));lessonBody(m)});lessonBody(m)}
export function srsAddLesson(m){const d=S.srs[L()];m.i.forEach((it,k)=>{const key=m.id+":"+k;if(!d[key])d[key]={b:0,due:Date.now(),front:it[2],back:T(it),note:it[3]||""}});save("srs")}
export function lessonBody(m){const box=$("#lbody");
  if(S.modTab==="video"){vidPanel(box,vidFind("m:"+m.id),true);return}
  if(S.modTab==="frases"){box.innerHTML=`<div class="phrases">${m.i.map((it,k)=>`<div class="ph"><div style="min-width:0"><div class="t">${esc(T(it))}</div><div class="pt">${esc(it[2])}</div>${it[3]?`<div class="nt">${esc(it[3])}</div>`:""}</div><div class="acts"><button class="btn ghost" data-ps="${k}">${IC.spk}Ouvir</button><button class="btn ghost" data-pl="${k}">${IC.slow}Devagar</button><button class="btn mic" data-pm="${k}">${IC.mic}Falar</button></div><div class="res" data-pr="${k}"></div></div>`).join("")}</div>`;
    box.onclick=async e=>{const t=e.target.closest("button");if(!t)return;const d=t.dataset;if(d.ps)speak(T(m.i[+d.ps]));if(d.pl)speak(T(m.i[+d.pl]),true);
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
  else{box.innerHTML='<section class="panel" id="quiz"></section>';quiz(m)}}
export function quiz(m){const box=$("#quiz");const qs=shuffle(m.i.map((_,k)=>k)).slice(0,6).map(k=>({k,audio:Math.random()<.4,opts:shuffle([k,...shuffle(m.i.map((_,j)=>j).filter(j=>j!==k)).slice(0,3)])}));let qi=0,right=0;
  const draw=()=>{if(qi>=qs.length){const sc=Math.round(right/qs.length*100);S.lessons[L()][m.id]=Math.max(S.lessons[L()][m.id]||0,sc);save("lessons");srsAddLesson(m);markDay("lic");badge();
      box.innerHTML=`<h2>Resultado</h2><span class="score">${right} de ${qs.length}</span><p class="lede">${sc>=75?"Lição concluída! As frases entraram na sua revisão.":"Você precisa de 75%. Ouça as frases de novo e refaça."}</p><div class="row"><button class="btn primary" id="qagain">Refazer teste</button></div>`;$("#qagain").onclick=()=>quiz(m);return}
    const q=qs[qi],it=m.i[q.k];
    box.innerHTML=`<div class="row between"><h2>Teste rápido</h2><span class="src">${qi+1} / ${qs.length}</span></div><div class="progress"><i style="width:${qi/qs.length*100}%"></i></div>
     ${q.audio?`<div class="row"><p>Ouça e escolha a frase certa</p><button class="btn" id="qp">${IC.spk}Tocar</button></div>`:`<p>Como se diz: <b>${esc(it[2])}</b></p>`}
     <div class="stack" style="gap:6px">${q.opts.map((o,j)=>`<button class="opt" data-o="${o}"><span class="k">${"ABCD"[j]}</span><span>${esc(T(m.i[o]))}</span></button>`).join("")}</div>`;
    if(q.audio){$("#qp").onclick=()=>speak(T(it));speak(T(it))}
    box.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const ok=+b.dataset.o===q.k;if(ok)right++;box.querySelectorAll("[data-o]").forEach(x=>{x.disabled=true;if(+x.dataset.o===q.k)x.classList.add("right")});if(!ok)b.classList.add("wrong");speak(T(it));setTimeout(()=>{qi++;draw()},1300)})};draw()}
