import { CONV_SCHEMA, OPEN_SCHEMA, REPORT_SCHEMA, SYS_TUTOR, callClaude, checkPronunciation, errMsg } from "../api/claude.js";
import { render } from "../app.js";
import { AIRPORT, CATS, CITY, EXAMNAME, LBL, LEVELS, LNAME, LPT, SCEN } from "../content/data.js";
import { $, L, esc } from "../core/dom.js";
import { S, addError, addPron, markDay, save, store } from "../core/state.js";
import { hasSession } from "../api/client";
import { hasWebSpeech } from "../speech/listen";
import { Phonemes } from "../speech/phonemes.js";
import { toast } from "../ui/toast";
import { bindSummary, callEngine, startCall, summaryHTML } from "./ligacao";
import { Rec, captureSpeech } from "../speech/recorder.js";
import { speak, stopSpeech } from "../speech/voice.js";
import { Avatar, avatarHTML } from "../ui/avatar.js";
import { IC, bindPh, hiBetter, keyBanner, phBanner, pronHTML, pronResultHTML, strikeMine } from "../ui/helpers.js";
import { setAfterSpeak, tutorStatus, vcallHTML } from "../ui/tutor.js";
/* ---------------- 6.2 Conversar ---------------- */
export const scen=()=>SCEN.find(x=>x[1]===S.scen)||SCEN[0];
export const roleOf=c=>c[4].replace("{city}",CITY[L()]).replace("{airport}",AIRPORT[L()]).replace("{exam}",EXAMNAME[L()]);
export const header=()=>{const c=scen();return `Target language: ${LNAME[L()]}\nLearner CEFR level: ${S.level}\nScenario: you are ${roleOf(c)}.\nThe learner's goal in this scenario (in Portuguese): ${c[3]}`};
export const transcript=()=>S.msgs.filter(m=>m.r==="bot"||m.r==="me").slice(-20).map(m=>m.r==="bot"?"PARTNER: "+m.t:"LEARNER: "+(m.understood||m.typed||"[spoken: /"+m.ipa+"/]")).join("\n");
export const lastBot=()=>{const v=S.msgs.filter(m=>m.r==="bot"&&!m.hidden);return v[v.length-1]};
/* tela inicial: ligar para a Clara (a conversa por mensagem continua disponível) */
const callTopic=id=>{const c=SCEN.find(x=>x[1]===id);return c?{kind:"scen",title:c[2],role:roleOf(c),goal:c[3]}:{kind:"free"}};
export function goCall(topic){if(callEngine()==="sons"&&!Phonemes.ready){const o=$("#callopt");if(o){o.open=true;o.scrollIntoView({block:"center"})}toast("Baixe o reconhecedor de sons antes de ligar");return}startCall(topic,()=>{if(S.view==="conversar")render()})}
function vCall(){const ses=hasSession(),eng=callEngine(),web=hasWebSpeech();
  return `<section class="callhome"><div class="ch-face">${avatarHTML()}</div><div class="ch-t"><h1>Ligue para a Clara</h1>
    <p>Uma conversa por voz, como um telefonema. Ela puxa assunto, ouve você e corrige falando. Diga o que quer aprender ou só converse.</p>
    ${ses?`<div><button class="btn primary big" id="callgo">${IC.phone}Iniciar conversa</button></div>
    <label class="f lv" for="calllv">Meu ${LPT[L()]} está em<select id="calllv">${LEVELS.map(l=>`<option value="${l.id}" ${S.level===l.id?"selected":""}>${l.id}, ${esc(l.name.toLowerCase())}</option>`).join("")}</select></label>
    ${eng==="web"?`<p class="fine">Sua voz é convertida em texto pelo reconhecimento do navegador (Google, Apple ou Microsoft). <button class="lk" id="callhow">Outra opção</button></p>`:""}`
    :`<p><b>Para ligar, entre com o seu código de convite.</b></p><div><button class="btn primary big" data-go="ajustes">Usar meu convite</button></div>`}</div></section>
  ${summaryHTML()}
  <section class="stack"><h2>Treinar uma situação</h2><p class="lede">Toque em uma delas e a Clara já atende no papel da outra pessoa.</p>
   <div class="sits">${CATS.filter(([k])=>k!=="livre").map(([k,t])=>`<div><h3>${t}</h3>${SCEN.filter(x=>x[0]===k).map(x=>`<button data-callsc="${x[1]}" ${ses?"":"disabled"}>${esc(x[2])}</button>`).join("")}</div>`).join("")}</div></section>
  ${ses?`<section class="panel"><details class="more" id="callopt" ${eng==="sons"&&!Phonemes.ready?"open":""}><summary>Como o app ouve você</summary><div class="stack" role="radiogroup" aria-label="Como o app ouve você">
    <label class="ra"><input type="radio" name="asr" value="web" ${eng==="web"?"checked":""} ${web?"":"disabled"}><span><b>Rápido</b><small>${web?"Usa o reconhecimento de voz do navegador. O áudio é processado pela empresa do navegador.":"Este navegador não oferece. Tente o Chrome ou o Safari."}</small></span></label>
    <label class="ra"><input type="radio" name="asr" value="sons" ${eng==="sons"?"checked":""}><span><b>Atento à pronúncia</b><small>Analisa os sons no próprio aparelho, e o áudio não sai daqui. Baixa 240 MB uma vez e demora mais para responder.</small></span></label>
    ${eng==="sons"?phBanner():""}</div></details>
    <div><button class="btn ghost" id="tochat">Prefiro conversar por mensagem</button></div></section>`:""}`}
function aCall(){bindPh();Avatar.drawAll();const go=$("#callgo");if(go)go.onclick=()=>goCall({kind:"free"});
  document.querySelectorAll("[data-callsc]").forEach(b=>b.onclick=()=>goCall(callTopic(b.dataset.callsc)));
  const lv=$("#calllv");if(lv)lv.onchange=e=>{S.level=e.target.value;save("level")};
  const how=$("#callhow");if(how)how.onclick=()=>{const o=$("#callopt");o.open=true;o.scrollIntoView({block:"center"});o.querySelector("summary").focus()};
  document.querySelectorAll("[name=asr]").forEach(r=>r.onchange=()=>{store.set("callasr",r.value);render();const o=$("#callopt");if(o){o.open=true;o.querySelector(`[value="${r.value}"]`).focus()}});
  const tc=$("#tochat");if(tc)tc.onclick=()=>{S.convMode="chat";render();scrollTo(0,0)};
  bindSummary(t=>speak(t),goCall)}
export function vConversar(){return S.convMode==="chat"&&hasSession()?vChat():vCall()}
export function aConversar(){S.convMode==="chat"&&hasSession()?aChat():aCall()}
function vChat(){const c=scen();
  return `<section class="stack"><div><button class="btn ghost" id="tocall">Voltar para a ligação</button></div><h1>Conversa por mensagem</h1>
   <p class="lede">Escolha uma situação e fale em voz alta. A Clara responde e corrige sua gramática e sua pronúncia.</p>${keyBanner()}${phBanner()}</section>
  <label class="f sitsel" for="scsel">Situação<select id="scsel">${CATS.map(([k,t])=>`<optgroup label="${esc(t)}">${SCEN.filter(x=>x[0]===k).map(x=>`<option value="${x[1]}" ${x[1]===c[1]?"selected":""}>${esc(x[2])}</option>`).join("")}</optgroup>`).join("")}</select></label>
  <div class="cv"><div class="list" role="group" aria-label="Situações">${CATS.map(([k,t])=>`<div class="g"><h2>${t}</h2>${SCEN.filter(x=>x[0]===k).map(x=>`<button class="sit" data-sc="${x[1]}" aria-pressed="${x[1]===c[1]}">${esc(x[2])}</button>`).join("")}</div>`).join("")}</div>
   <section class="panel"><div class="row between"><h2>${esc(c[2])}</h2><div class="subnav" role="group" aria-label="Seu nível">${["A2","B1","B2","C1"].map(l=>`<button data-lv="${l}" aria-pressed="${S.level===l}">${l}</button>`).join("")}</div></div>
    ${vcallHTML("Oi! Eu sou a Clara. Vamos conversar?","")}
    <p class="src"><b>Seu objetivo:</b> ${esc(c[3])}</p>
    <div class="chat" id="chat" aria-live="polite"></div><div id="cerr"></div>
    <div id="cbar" class="stack" ${S.msgs.length?"":"hidden"}><div class="composer"><textarea id="cin" placeholder="Ou escreva aqui" aria-label="Escrever para a tutora"></textarea><button class="btn mic bigmic" id="cmic" aria-label="Falar">${IC.mic}</button><button class="btn primary bigmic" id="csend" aria-label="Enviar texto">${IC.send}</button></div>
    <p class="src" id="cst"><span class="kbd-only">Clique no microfone, ou segure a barra de espaço, e fale.</span><span class="touch-only">Toque no microfone e fale. Ele para sozinho quando você terminar.</span></p></div>
    <div class="row" id="cctl" ${S.msgs.length?"":"hidden"}><button class="btn" id="cstart">Recomeçar</button><button class="btn" id="creport">Encerrar e ver relatório</button></div>
    <details class="more"><summary>Opções da conversa</summary><div class="toggles"><label><input type="checkbox" id="o_fix" ${S.opts.fix?"checked":""}> Corrigir cada fala</label><label><input type="checkbox" id="o_rep" ${S.opts.rep?"checked":""}> Repetir a correção</label><label><input type="checkbox" id="o_tr" ${S.opts.tr?"checked":""}> Mostrar tradução</label><label><input type="checkbox" id="o_auto" ${S.opts.auto?"checked":""}> Parar de gravar quando eu parar de falar</label></div></details><div id="crep"></div></section></div>`}
export function drawChat(){const c=$("#chat");if(!c)return;const ctl=$("#cctl");if(ctl)ctl.hidden=!S.msgs.length;const bar=$("#cbar");if(bar)bar.hidden=!S.msgs.length;
  if(!S.msgs.length){c.innerHTML=`<div class="empty"><p>A Clara fala primeiro. Depois é a sua vez, falando ou escrevendo.</p><button class="btn primary" data-begin>Começar conversa</button></div>`;return}
  c.innerHTML=S.msgs.map((m,i)=>{if(m.hidden)return"";
    if(m.r==="bot")return `<div class="botrow"><span class="bava" aria-hidden="true"></span><div class="msg bot"><div>${esc(m.t)}</div>${m.tr&&(S.opts.tr||m.showTr)?`<div class="tr">${esc(m.tr)}</div>`:""}<div class="row" style="gap:0"><button class="btn ghost" data-say="${i}">${IC.spk}Ouvir</button><button class="btn ghost" data-slow="${i}">${IC.slow}Devagar</button>${m.tr&&!S.opts.tr?`<button class="btn ghost" data-trn="${i}">Traduzir</button>`:""}</div></div></div>`;
    if(m.r==="me")return `<div class="msg me">${m.typed?`<div>${esc(m.typed)}</div>`:`<div>${m.understood?`<span class="src">Entendi:</span> ${esc(m.understood)}`:"<i>Analisando…</i>"}</div><div class="ipa">/${esc(m.ipa||"…")}/</div>`}
      <div class="row" style="gap:0">${m.audio?`<button class="btn ghost" data-play="${m.audio}">${IC.play}Minha gravação</button>`:""}${m.understood&&!m.typed?`<button class="btn ghost" data-fixu="${i}">Não foi isso que eu disse</button>`:""}</div>
      ${m.editing?`<div class="row"><input type="text" data-uin="${i}" placeholder="Escreva o que você quis dizer" style="color:var(--ink)"><button class="btn" data-usend="${i}">Enviar</button></div>`:""}</div>`;
    if(m.r==="fix"){if(!S.opts.fix)return"";const good=m.ok&&!(m.pron&&m.pron.length);
      return `<div class="fix ${good?"good":""}"><div class="row between"><b class="h">${good?"Correto!":m.ok?"Gramática certa":"Correção"}</b>${m.score>=0?`<span class="chip ${m.score>=80?"ok":m.score>=60?"warn":"no"}">pronúncia ${m.score}/100</span>`:""}</div>
       ${!m.ok&&m.better?`<span class="src">Você disse: ${strikeMine(m.mine,m.better)}</span><span style="font-weight:700;font-size:1.05rem">${hiBetter(m.better,m.mine)}</span>`:""}${m.c?`<span>${esc(m.c)}</span>`:""}${pronHTML(m.pron)}
       ${m.target?`<div class="row" style="gap:0"><button class="btn ghost" data-fs="${i}">${IC.spk}Ouvir a forma certa</button><button class="btn ghost" data-fsl="${i}">${IC.slow}Devagar</button></div>`:""}
       ${m.rep==="pending"?`<div class="stack" style="gap:6px;border-top:1px solid var(--line);padding-top:8px"><b>Agora repita em voz alta: “${esc(m.target)}”</b><div class="row"><button class="btn mic" data-rmic="${i}">${IC.mic}Repetir</button><button class="btn ghost" data-rskip="${i}">Pular</button></div><div data-rres="${i}">${m.rhtml||""}</div></div>`:""}
       ${m.rep==="done"?`<span class="chip ok" style="align-self:flex-start">repetiu bem · ${m.rscore}/100</span>`:""}</div>`}
    if(m.r==="wait")return `<div class="botrow"><span class="bava" aria-hidden="true"></span><div class="msg bot"><i class="tr">${esc(m.t||"Pensando…")}</i></div></div>`;
    if(m.r==="err")return `<div class="note bad">${esc(m.t)}</div>`;return""}).join("");
  const lb=lastBot();const cap=$("#vcap"),tr=$("#vtr");if(cap){cap.textContent=lb?lb.t:"Oi! Eu sou a Clara. Vamos conversar?";tr.textContent=lb&&lb.tr||""}
  c.lastElementChild&&c.lastElementChild.scrollIntoView({block:"nearest",behavior:"smooth"});Avatar.drawAll()}
export async function startConversation(){stopSpeech();S.msgs=[{r:"wait",t:"A tutora está começando…"}];drawChat();tutorStatus("think");
  try{const j=await callClaude(SYS_TUTOR,header()+"\n\nThe conversation has not started yet. Write your first line in character to open the scenario.",OPEN_SCHEMA,"low");
    S.msgs=[{r:"bot",t:j.reply,tr:j.reply_pt}];drawChat();tutorStatus("idle");speak(j.reply)}catch(e){S.msgs=[{r:"err",t:errMsg(e)}];tutorStatus("idle");drawChat()}}
export async function sendTurn(m){if(S.busy)return;S.busy=true;
  const pend=S.msgs.find(x=>x.r==="fix"&&x.rep==="pending");if(pend){pend.rep="skipped";S.msgs.forEach(x=>{if(x.hidden)x.hidden=false})}
  if(!S.msgs.includes(m))S.msgs.push(m);S.msgs.push({r:"wait"});drawChat();tutorStatus("think");
  const turn=m.typed?`TYPED TURN (exactly as the learner typed it): ${m.typed}`:`SPOKEN TURN, IPA phonemes from the recognizer: /${m.ipa}/${m.hint?`\nThe learner says they meant to say: "${m.hint}". Use that as "understood" and judge the pronunciation against it.`:""}`;
  try{const j=await callClaude(SYS_TUTOR,`${header()}\n\nConversation so far:\n${transcript()}\n\nLearner's latest turn — ${turn}`,CONV_SCHEMA);
    S.msgs=S.msgs.filter(x=>x.r!=="wait");if(!m.typed)m.understood=j.understood;
    const mine=m.typed||j.understood,pron=j.pronunciation||[];const target=!j.grammar_ok&&j.better?j.better:(pron.length?mine:"");const needRep=S.opts.fix&&S.opts.rep&&!!target&&!m.typed;
    {const good=j.grammar_ok&&(m.typed||j.pronunciation_score>=75);Avatar.react(good,good?"Muito bem!":"Quase lá! Veja a correção.")}
    S.msgs.push({r:"fix",ok:j.grammar_ok,c:j.correction_pt,mine,better:j.better,pron,score:m.typed?-1:j.pronunciation_score,target,rep:needRep?"pending":null});
    S.msgs.push({r:"bot",t:j.reply,tr:j.reply_pt,hidden:needRep});
    S.turns[L()]++;save("turns");markDay("conv");if(!m.typed&&j.pronunciation_score>=0)addPron(j.pronunciation_score);
    if(!j.grammar_ok&&j.better)addError({mine,better:j.better,why:j.correction_pt});
    pron.forEach(p=>addError({mine:p.word,better:p.word,why:`Pronúncia: esperado /${p.expected_ipa}/, você disse /${p.heard_ipa}/. ${p.tip_pt}`,pron:true}));
    drawChat();
    if(needRep){setAfterSpeak("repeat");speak(target,false,()=>tutorStatus("repeat"))}else{tutorStatus("idle");if(S.opts.fix&&!j.grammar_ok&&j.better)speak(j.better,false,()=>speak(j.reply));else speak(j.reply)}
  }catch(e){S.msgs=S.msgs.filter(x=>x.r!=="wait");S.msgs.push({r:"err",t:errMsg(e)});tutorStatus("idle");drawChat()}
  S.busy=false}
export function revealNext(){setAfterSpeak(null);tutorStatus("idle");const nx=S.msgs.find(x=>x.r==="bot"&&x.hidden);if(nx){nx.hidden=false;drawChat();speak(nx.t)}else drawChat()}
function aChat(){$("#tocall").onclick=()=>{S.convMode="call";render()};drawChat();Avatar.drawAll();bindPh();
  document.querySelectorAll("[data-sc]").forEach(b=>b.onclick=()=>{if(Rec.on)return;S.scen=b.dataset.sc;save("scen");S.msgs=[];render()});
  document.querySelectorAll("[data-lv]").forEach(b=>b.onclick=()=>{S.level=b.dataset.lv;save("level");document.querySelectorAll("[data-lv]").forEach(x=>x.setAttribute("aria-pressed",x===b))});
  [["o_fix","fix"],["o_rep","rep"],["o_tr","tr"],["o_auto","auto"]].forEach(([id,k])=>$("#"+id).onchange=e=>{S.opts[k]=e.target.checked;save("opts");drawChat()});
  $("#scsel").onchange=e=>{if(Rec.on)return;S.scen=e.target.value;save("scen");S.msgs=[];render()};
  $("#cstart").onclick=startConversation;
  $("#vrep").onclick=()=>{const l=lastBot();if(l)speak(l.t)};$("#vslow").onclick=()=>{const l=lastBot();if(l)speak(l.t,true)};$("#vtrb").onclick=()=>{$("#vtr").hidden=!$("#vtr").hidden};
  const ui=()=>({status:$("#cst"),level:$("#lvl")});
  const cm=$("#cmic");cm.onclick=async()=>{if(!S.msgs.length&&!Rec.on){startConversation();return}
    try{const cap=await captureSpeech({...ui(),btn:cm},{auto:S.opts.auto});if(cap)sendTurn({r:"me",ipa:cap.ipa,audio:cap.audio})}catch(e){$("#cerr").innerHTML=`<div class="note ${e&&e.code==="nokey"?"warn":"bad"}">${esc(errMsg(e))}</div>`;tutorStatus("idle")}};
  $("#csend").onclick=()=>{const v=$("#cin").value.trim();if(!v)return;if(!S.msgs.length){startConversation();return}$("#cin").value="";sendTurn({r:"me",typed:v})};
  $("#cin").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#csend").click()}};
  $("#chat").onclick=async e=>{const t=e.target.closest("button");if(!t)return;const d=t.dataset;if("begin" in d){startConversation();return}
    if(d.say)speak(S.msgs[+d.say].t);if(d.slow)speak(S.msgs[+d.slow].t,true);if(d.trn){S.msgs[+d.trn].showTr=true;drawChat()}
    if(d.fs)speak(S.msgs[+d.fs].target);if(d.fsl)speak(S.msgs[+d.fsl].target,true);
    if(d.fixu){S.msgs[+d.fixu].editing=true;drawChat()}
    if(d.usend){const i=+d.usend,m=S.msgs[i];const v=document.querySelector(`[data-uin="${i}"]`).value.trim();if(!v)return;m.editing=false;m.hint=v;m.understood=v;S.msgs=S.msgs.slice(0,i+1);sendTurn(m)}
    if(d.rskip){S.msgs[+d.rskip].rep="skipped";revealNext()}
    if(d.rmic){const i=+d.rmic,m=S.msgs[i];
      try{const cap=await captureSpeech({...ui(),btn:t},{auto:true});if(!cap)return;const box=document.querySelector(`[data-rres="${i}"]`);if(box)box.innerHTML='<span class="src">Conferindo sua pronúncia…</span>';tutorStatus("think");
        const j=await checkPronunciation(m.target,cap.ipa);addPron(j.score);
        if(j.passed){m.rep="done";m.rscore=j.score;revealNext()}else{m.rhtml=pronResultHTML(j,cap);drawChat();tutorStatus("repeat");speak(m.target,true)}}
      catch(err){const box=document.querySelector(`[data-rres="${i}"]`);if(box)box.innerHTML=`<div class="note bad">${esc(errMsg(err))}</div>`;tutorStatus("repeat")}}};
  $("#creport").onclick=async()=>{const mine=S.msgs.filter(m=>m.r==="me");const out=$("#crep");if(mine.length<2){out.innerHTML='<p class="note">Fale pelo menos duas vezes antes de pedir o relatório.</p>';return}
    out.innerHTML='<p class="note">Preparando seu relatório…</p>';
    const fx=S.msgs.filter(m=>m.r==="fix").map(f=>`- said "${f.mine}" | better "${f.better||"(ok)"}" | pron score ${f.score} | pron issues: ${(f.pron||[]).map(p=>p.word+" /"+p.heard_ipa+"/ vs /"+p.expected_ipa+"/").join("; ")||"none"}`).join("\n");
    try{const j=await callClaude(`You evaluate a Brazilian learner's spoken ${LNAME[L()]} for life in Canada and for ${EXAMNAME[L()]}. Write in Brazilian Portuguese except level labels.`,`Scenario: ${scen()[2]}\nLearner turns and corrections:\n${fx}\nGive the CEFR level, an estimate in the exam's terms (${LBL[L()]}), a 2-sentence summary, recurring errors with an example each, pronunciation focus points, and the next step.`,REPORT_SCHEMA,"medium");
      out.innerHTML=`<div class="panel" style="background:var(--sunk);border:0"><div class="row"><span class="score">${esc(j.cefr)}</span><span class="chip acc">${esc(j.exam_estimate)}</span><span class="chip">estimativa</span></div><p>${esc(j.summary_pt)}</p>
       ${j.recurring_errors.length?`<b>Erros que se repetem</b><ul>${j.recurring_errors.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}${j.pronunciation_focus.length?`<b>Pronúncia para treinar</b><ul>${j.pronunciation_focus.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}<p class="note"><b>Próximo passo:</b> ${esc(j.next_step_pt)}</p></div>`}
    catch(e){out.innerHTML=`<div class="note bad">${esc(errMsg(e))}</div>`}}}
