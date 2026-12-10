import { errMsg } from "../api/claude.js";
import { render } from "../app.js";
import { EXAMS, FORMATS, GRAM, LNAME, LPT, MODS, SOUNDS } from "../content/data.js";
import { $, L, esc } from "../core/dom.js";
import { S, store } from "../core/state.js";
import { hasSession } from "../api/client";
import { IC, keyBanner } from "../ui/helpers.js";
import { aiVideo, examVideo, grammarVideo, lessonPrompt, lessonVideo, mountPlayer, soundVideo, vidCached, vidKey, vidSeen, vpPause } from "../video/player.js";
import { lessonNext } from "./inicio.js";
/* ---------------- 6.4b Vídeo-aulas ---------------- */
/* catálogo: lições, sons, provas e gramática (francês) + vídeos sob medida */
export function vidCatalog(){const c=[];
  MODS.forEach(m=>c.push({sec:"Lições",id:"m:"+m.id,t:m.t,d:`${m.lv} · ${m.i.length} frases`,make:()=>lessonVideo(m),prompt:()=>lessonPrompt(m),m}));
  SOUNDS[L()].forEach((s,k)=>c.push({sec:"Pronúncia",id:"s:"+k,t:`Som: ${s.s}`,d:`${s.w.length} palavras`,make:()=>soundVideo(s,k),prompt:()=>`Write a pronunciation video lesson about the sound "${s.s}" in ${LNAME[L()]} for Brazilians.\nApp note (pt): ${s.h}\nPractice words: ${s.w.join(", ")}\nExplain mouth position step by step, contrast with the Portuguese sound Brazilians substitute, use minimal pairs, then words and short sentences.`}));
  (L()==="en"?EXAMS.en.map((e,k)=>[k,e.n]):["tef","tcf"].map(k=>[k,FORMATS[k].name])).forEach(([k,n])=>c.push({sec:"Provas",id:"e:"+k,t:n,d:"formato e estratégia",make:()=>examVideo(k),
    prompt:()=>`Write a strategy video lesson about the ${n} exam for Canadian immigration (IRCC). Official facts to use:\n${JSON.stringify(L()==="en"?EXAMS.en[k]:FORMATS[k])}\nIRCC: results valid 2 years; Express Entry FSW needs level 7 in all 4 skills; citizenship needs level 4 in speaking and listening.\nExplain each part, what examiners reward, time management, the most common mistakes of Brazilian candidates, and include useful target-language phrases for the speaking/writing tasks.`}));
  if(L()==="fr")GRAM.forEach((g,k)=>c.push({sec:"Gramática",id:"g:"+k,t:g.t,d:g.lv,make:()=>grammarVideo(g,k),prompt:()=>`Write a grammar video lesson.\nLevel: ${g.lv}\nTopic: ${g.t}\nApp explanation (pt): ${g.x}\nExamples: ${g.e.map(e=>e[0]+" = "+e[1]).join(" / ")}\nGive the rule, the forms, when to use it, the typical Brazilian mistakes (compare with Portuguese), many Canadian everyday examples, and quizzes.`}));
  store.get("vidlib_"+L(),[]).forEach(v=>c.push({sec:"Seus vídeos",id:v.id,t:v.title,d:"criado pela tutora",make:()=>v,custom:true}));
  return c}
export const vidFind=id=>vidCatalog().find(x=>x.id===id);
export function vidPlayable(item){const ai=item.custom?null:vidCached(item.id);return ai||item.make()}
export function vidCardHTML(x){const ai=x.custom||vidCached(x.id);return `<button class="vcard" data-vid="${esc(x.id)}"><span class="th">${IC.play}<em>${ai?"completo":""}</em></span><span style="min-width:0"><b>${esc(x.t)}</b><small>${esc(x.d)}${vidSeen(x.id)?' · <span class="ok">✓ assistido</span>':""}</small></span></button>`}
/* barra de ações abaixo do player: versão completa com a tutora */
export function vidTools(item){if(item.custom)return `<p class="src">Vídeo criado pela tutora e guardado neste navegador.</p>`;const ai=vidCached(item.id);
  if(ai&&item.quick)return `<div class="row between" style="margin-top:4px"><p class="src">Versão rápida, montada com as frases do app.</p><button class="btn ghost" data-vfull>Ver versão completa</button></div><div data-vmsg></div>`;
  return `<div class="row between" style="margin-top:4px"><p class="src">${ai?"Você está vendo a <b>versão completa</b>, escrita pela tutora com explicações, erros comuns e testes.":"Versão rápida, montada com as frases do app. A <b>versão completa</b> é escrita pela tutora (Claude) com explicações de gramática, erros comuns de brasileiros e cultura do Canadá. Custa poucos centavos e fica guardada."}</p>
   <div class="row">${ai?`<button class="btn ghost" data-vquick>Ver versão rápida</button><button class="btn ghost" data-vgen>Gerar de novo</button>`:`<button class="btn primary" data-vgen>Gerar versão completa</button>`}</div></div><div data-vmsg></div>`}
export function bindVidTools(box,item,mount){const g=box.querySelector("[data-vgen]"),q=box.querySelector("[data-vquick]"),msg=box.querySelector("[data-vmsg]");
  if(q)q.onclick=()=>mount(item.make(),true);const f=box.querySelector("[data-vfull]");if(f)f.onclick=()=>mount(vidCached(item.id));
  if(g)g.onclick=async()=>{if(!hasSession()){msg.innerHTML=`<div class="note warn">${errMsg({code:"nokey"})}</div>`;return}vpPause();g.disabled=true;msg.innerHTML='<p class="note">A tutora está escrevendo o roteiro (cerca de 1 minuto)…</p>';
    try{const base=item.make();const v=await aiVideo(base,item.prompt());store.set(vidKey(item.id),v);document.querySelectorAll(`[data-vid="${item.id}"] em`).forEach(e=>e.textContent="completo");mount(v)}catch(e){msg.innerHTML=`<div class="note bad">${esc(errMsg(e))}</div>`;g.disabled=false}}}
export function vVideos(){const cat=vidCatalog();const secs=[...new Set(cat.map(x=>x.sec))];
  return `<section class="stack"><h1>Vídeo-aulas</h1><p class="lede">Aulas em vídeo apresentadas pela sua tutora, a Clara: explicação em português, frases em ${LPT[L()]} com voz canadense, palavras destacadas enquanto ela fala, pausas para você repetir e testes no meio. <span class="kbd-only">Use as setas para pular cenas e o espaço para pausar.</span><span class="touch-only">Toque em ‹ › para pular cenas e use “Tela cheia” com o celular deitado.</span></p></section>
   <div id="vbox" class="stack"></div>
   <section class="panel"><h2>Criar um vídeo sob medida</h2><p class="lede">Escreva o tema e a tutora monta uma vídeo-aula completa para você.</p>${keyBanner()}
    <div class="row" style="align-items:flex-end"><label class="f grow" for="vtopic">Tema<input id="vtopic" maxlength="160" placeholder="${L()==="en"?"Ex.: phrasal verbs no trabalho, entrevista de emprego, falar do clima":"Ex.: passé composé ou imparfait, entrevista de emprego, expressões do Québec"}"></label><button class="btn primary" id="vmake">Criar vídeo</button></div><div id="vmmsg"></div></section>
   ${secs.map(s=>`<section class="stack" style="gap:8px"><h2>${s}</h2><div class="vgrid">${cat.filter(x=>x.sec===s).map(vidCardHTML).join("")}</div></section>`).join("")}`}
/* player + ferramentas dentro de um contêiner (usado em Vídeo-aulas e na aba Vídeo da lição) */
export function vidPanel(box,item,inLesson){const mount=(v,quick)=>{box.innerHTML=`<section class="panel"><div class="vplayer"></div>${vidTools(quick?{...item,quick:1}:item)}</section>`;
    mountPlayer(box.querySelector(".vplayer"),v,{onEnd:item.m?{buttons:inLesson?`<button class="btn primary" data-vgo="frases">Praticar as frases</button><button class="btn" data-vgo="teste">Fazer o teste</button>`:`<button class="btn primary" data-vgo="frases">Ir para a lição</button>`,
      bind:r=>r.querySelectorAll("[data-vgo]").forEach(b=>b.onclick=()=>{vpPause();S.view="licoes";S.mod=item.m.id;S.modTab=b.dataset.vgo;render();scrollTo(0,0)})}:null});
    bindVidTools(box,item,mount)};
  mount(vidPlayable(item))}
export function aVideos(){const open=(id,scroll)=>{const item=vidFind(id);if(!item)return;S.vid=id;const box=$("#vbox");vidPanel(box,item);if(scroll)box.scrollIntoView({behavior:"smooth",block:"start"})};
  document.querySelectorAll("[data-vid]").forEach(b=>b.onclick=()=>open(b.dataset.vid,true));
  $("#vmake").onclick=async()=>{const t=$("#vtopic").value.trim();const msg=$("#vmmsg");if(!t){msg.innerHTML='<p class="note warn">Escreva um tema.</p>';return}
    if(!hasSession()){msg.innerHTML=`<div class="note warn">${errMsg({code:"nokey"})}</div>`;return}
    $("#vmake").disabled=true;msg.innerHTML='<p class="note">A tutora está escrevendo o roteiro (cerca de 1 minuto)…</p>';
    try{const id="u:"+Date.now().toString(36);const v=await aiVideo({id,title:t,kicker:`${S.level} · Vídeo-aula`},`Write a video lesson on this topic chosen by the learner: "${t}".\nLearner level: ${S.level} (CEFR). Keep it practical for life, work and exams in Canada.`);
      const lib=store.get("vidlib_"+L(),[]);lib.unshift(v);store.set("vidlib_"+L(),lib.slice(0,30));render();open(id,true)}
    catch(e){msg.innerHTML=`<div class="note bad">${esc(errMsg(e))}</div>`;$("#vmake").disabled=false}};
  const first=S.vid&&vidFind(S.vid)?S.vid:"m:"+lessonNext().id;open(first,false)}
