import { callClaude } from "../api/claude.js";
import { AULAS } from "../content/aulas";
import { ROTEIROS } from "../content/roteiros";
import { DLG, EXAMS, FORMATS, LBL, LEVELS, LNAME, LPT, MODS, SKILLS } from "../content/data.js";
import { L, T, esc, shuffle } from "../core/dom.js";
import { S, markDay, store } from "../core/state.js";
import { pickVoice, rankVoices, stopSpeech, voices } from "../speech/voice.js";
import { letraEm, liberarSom, pararVoz, prepararVoz, tocarVoz, vozUrl } from "../speech/voz";
import { AV_NAME, Avatar, avatarHTML } from "../ui/avatar.js";
import { IC } from "../ui/helpers.js";
/* ---- 4.6 Vídeo-aulas: cenas animadas narradas pela professora (voz gravada, com a do aparelho de reserva) ----
   Um vídeo = {id, title, kicker, scenes:[cena bruta]}. A cena bruta tem o mesmo formato
   que o Claude devolve (VIDEO_SCHEMA); compileScene() transforma em HTML + passos. */
export const PT_MALE=/antonio|daniel|donato|f[aá]bio|humberto|j[uú]lio|leandro|nicolau|val[eé]rio|thalita_m|\bmale\b|masculin/i;
export function ptVoice(){const Lv=voices.filter(v=>/^pt/i.test(v.lang||""));const ch=Lv.find(v=>v.name===S.voice.pt);if(ch)return ch;
  const g=S.male?PT_MALE:{test:n=>!PT_MALE.test(n)};return rankVoices(Lv,"pt",g)[0]||null}
window.__voice={pickVoice:(...a)=>pickVoice(...a),ptVoice:()=>ptVoice()};
/* texto mais natural para a voz: sem símbolos lidos em voz alta */
export const natText=t=>String(t).replace(/≈\s*/g,"cerca de ").replace(/(\d)\s*[–-]\s*(?=\d)/g,"$1 a ").replace(/(\d)\s*min\b/g,"$1 minutos").replace(/\s*[·•→|]\s*/g,", ").replace(/\s×\s/g," versus ").replace(/\s\/\s/g," ou ").replace(/\p{Extended_Pictographic}\uFE0F?/gu,"").replace(/\s+([,.!?])/g,"$1").replace(/\s{2,}/g," ").trim();
/* junta frases curtas em blocos (até ~220 letras): menos cortes = fala mais fluida */
export function chunkSpeech(text,max=220){const sent=text.match(/[^.!?…]+[.!?…]*["”»)]*\s*/g)||[text];const out=[];let cur="";
  for(const x of sent){if(cur&&(cur+x).length>max){out.push(cur);cur=x}else cur+=x}if(cur)out.push(cur);return out}
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* separa a fala em português dos trechos entre “ ” (idioma de estudo): só para a voz do aparelho */
export const trechos=t=>String(t).split(/(“[^”]*”)/).map(x=>{const q=x.startsWith("“");const s=q?x.slice(1,-1):x.replace(/[“”]/g,"");return{q,s:s.trim()}}).filter(x=>/[\p{L}\d]/u.test(x.s));
export const vozDe=(say,o)=>vozUrl(o.lang==="pt"?"pt":L(),o.lang==="pt"?natText(say):say,!!o.alt);
/* narração: primeiro a gravação da aula; sem gravação, a voz do aparelho, frase por frase (vozes online do Chrome cortam falas longas), com cão de guarda caso o "onend" não chegue */
export const Narr={tok:0,
  async say(text,o={}){const tok=this.tok;text=String(text||"").trim();if(!text)return;const url=vozDe(text,o);
    if(url){const r=await tocarVoz(url,{rate:(o.slow?.8:1)*S.rate*VP.speed,inicio:()=>{if(!o.alt)Avatar.set(true);VP.talk(!o.alt)},andamento:o.onword?f=>o.onword(letraEm(text,f)):null});
      if(tok!==this.tok||r==="parou")return"stop";if(!o.alt)Avatar.set(false);VP.talk(false);if(r==="ok")return}
    if(o.mix&&o.lang==="pt"&&text.includes("“")){let p=0;for(const x of trechos(text)){if(tok!==this.tok)return"stop";p=Math.max(p,text.indexOf(x.s,p));if(o.onword)o.onword(p);await this.tts(x.s,{...o,onword:null,lang:x.q?"tl":"pt"})}return}
    return this.tts(text,o)},
  tts(text,o={}){const tok=this.tok;return new Promise(res=>{text=String(text||"").trim();if(!text){res();return}
    if(o.lang==="pt")text=natText(text);const parts=chunkSpeech(text,Math.round(220*Math.min(1,(o.slow?.8:1)*S.rate*VP.speed)));let i=0,pos=0;
    const next=()=>{if(tok!==this.tok){res("stop");return}if(i>=parts.length){if(!o.alt)Avatar.set(false);VP.talk(false);res();return}
      const raw=parts[i++];const base=text.indexOf(raw,pos);pos=base+raw.length;const t=raw.trim();if(!t){next();return}
      const rate=(o.slow?.8:1)*S.rate*VP.speed;
      if(!("speechSynthesis" in window)){setTimeout(next,Math.max(1200,t.length*65)/rate);return}
      const u=new SpeechSynthesisUtterance(t);
      if(o.lang==="pt"){u.lang="pt-BR";const v=ptVoice();if(v){u.voice=v;u.lang=v.lang.replace("_","-")}}else{u.lang=L()==="en"?"en-CA":"fr-CA";const v=pickVoice(L(),o.alt);if(v){u.voice=v;u.lang=v.lang.replace("_","-")}if(o.alt&&v&&v===pickVoice(L()))u.pitch=.88}
      u.rate=rate;let done=false;const fin=()=>{if(done)return;done=true;clearTimeout(wd);next()};
      const wd=setTimeout(fin,t.length*120/rate+5000);
      u.onstart=()=>{if(!o.alt)Avatar.set(true);VP.talk(!o.alt)};u.onend=fin;u.onerror=fin;
      if(o.onword)u.onboundary=e=>{if(e.name==="word"||!e.name)o.onword(base+(raw.length-raw.trimStart().length)+e.charIndex)};
      speechSynthesis.speak(u)};
    try{speechSynthesis.cancel()}catch(_){}next()})},
  stop(){this.tok++;pararVoz();try{speechSynthesis.cancel()}catch(_){}Avatar.set(false);VP.talk(false)}};
export const MAPLE='<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2l1.6 3.6 2.2-1-0.5 4.4 3-2.4.5 2.2 2.7-.4-1.5 3.3 1.5 1-5 3.6.6 2-4.1-.7V22h-2v-4.4l-4.1.7.6-2-5-3.6 1.5-1L2.5 8.4l2.7.4.5-2.2 3 2.4-.5-4.4 2.2 1z"/></svg>';
export const PAUSE_IC='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
export const wordsHTML=t=>{let i=0;return String(t).split(/(\s+)/).map(p=>{const s=i;i+=p.length;return /^\s+$/.test(p)||!p?p:`<span class="w" data-c="${s}">${esc(p)}</span>`}).join("")};
export const TYPE_PT={title:"Abertura",goals:"Objetivos",concept:"Explicação",phrase:"Frase",compare:"Erro comum",rule:"Explicação",tip:"Vida no Canadá",culture:"Cultura",dialogue:"Diálogo",quiz:"Teste",recap:"Resumo"};
/* cena bruta → {title, html, wide, steps:[{say,lang,slow,alt,r,wait,cap,enter,word}]} */
export function compileScene(c){const S0=[];const st=x=>S0.push(x);const pt=(say,r,extra)=>st({say,lang:"pt",r,...extra});const tl=(say,r,extra)=>st({say,lang:"tl",r,...extra});
  /* textos das aulas: o que está entre “ ” é lido pela voz do idioma de estudo */
  const mix=(text,r)=>(String(text).match(/[^.!?]+[.!?]*(?:”[.!?,]?)?\s*/g)||[text]).forEach(sn=>sn.split(/(“[^”]*”)/).forEach(x=>{const q=x.startsWith("“");const t=q?x.slice(1,-1):x.replace(/[“”]/g,"");if(/[\p{L}\d]/u.test(t))(q?tl:pt)(t.trim(),r,{cap:sn.trim()})}));
  const why=(t,r)=>c.mix?mix(t,r):pt(t,r);
  /* fala corrida da professora: uma gravação só, com as palavras do idioma no meio */
  const fala=(say,r,extra)=>{if(say)st({say,lang:"pt",mix:true,r,...extra})};
  const H=c.heading?`<h2 class="vp-h" data-r="0">${esc(c.heading)}</h2>`:"";let html="",wide=false;
  switch(c.type){
  case"rule":html=`<span class="vp-kick" data-r="0">Entenda a regra</span>${H}<ul class="vp-list">${c.ex.map((x,k)=>`<li data-r="${k+2}"><b>${k+1}</b><span lang="${L()}-CA">${esc(x[0])}</span></li>`).join("")}</ul>`;
    fala(c.narration,0);c.ex.forEach((x,k)=>tl(x[0],k+2,{word:false,depois:900}));break;
  case"title":html=`<div class="vp-title" style="display:flex;flex-direction:column;gap:1.6cqw"><span class="vp-kick" data-r="0">${esc(c.pt||"Vídeo-aula")}</span><h2 class="vp-h" data-r="0">${esc(c.heading)}</h2><div class="bar" data-r="1"></div>${c.bullets&&c.bullets[0]?`<p class="sub" data-r="1">${esc(c.bullets[0])}</p>`:""}</div>`;
    st({r:0,wait:500});fala(c.narration,1);break;
  case"tip":html=`<span class="vp-kick" data-r="0">Vida no Canadá</span>${H}<p class="vp-pt" data-r="1">${esc(c.text)}</p>`;st({r:1,wait:300});fala(c.narration,1);break;
  case"goals":case"recap":case"culture":case"concept":{const b=c.bullets||[];const ico=c.type==="culture"?`<div class="vp-ico" data-r="0" aria-hidden="true">🍁</div>`:"";
    html=`${ico}${c.type==="culture"?'<span class="vp-kick" data-r="0">Vida no Canadá</span>':c.type==="concept"?'<span class="vp-kick" data-r="0">Explicação</span>':""}${H}<ul class="vp-list">${b.map((x,k)=>`<li data-r="${k+1}"><b>${c.type==="recap"?"✓":k+1}</b><span>${esc(x)}</span></li>`).join("")}</ul>${c.tl?`<p class="vp-tl" data-r="${b.length+1}" style="font-size:3cqw">${wordsHTML(c.tl)}</p>${c.pt?`<p class="vp-pt" data-r="${b.length+1}">${esc(c.pt)}</p>`:""}`:""}`;
    if(c.falada){fala(c.narration,0);b.forEach((x,k)=>c.tlb?tl(x,k+1):st({r:k+1,wait:500}));fala(c.fim,b.length);break}
    pt(c.narration,0);b.forEach((x,k)=>c.tlb?tl(x,k+1):pt(c.type==="concept"||c.type==="culture"?"":x,k+1,c.type==="concept"||c.type==="culture"?{wait:900}:{}));
    if(c.tl){tl(c.tl,b.length+1,{word:true});if(c.explain)pt(c.explain,b.length+1)}else if(c.explain)pt(c.explain,b.length);break}
  case"phrase":html=`<span class="vp-kick" data-r="0">${esc(c.heading||"Frase")}</span><p class="vp-tl" data-r="1">${wordsHTML(c.tl)}</p>${c.pt?`<p class="vp-pt" data-r="2">${esc(c.pt)}</p>`:""}
      ${c.respell?`<p class="vp-resp" data-r="3"><span>Soa como</span>${esc(c.respell)}</p>`:""}${c.why?`<p class="vp-tip" data-r="4">${esc(c.why)}</p>`:""}<span class="vp-you" data-r="5">Sua vez: repita em voz alta</span>`;
    if(c.porque){fala(c.narration,0);tl(c.tl,1,{word:true});st({r:2,wait:500});tl(c.tl,3,{slow:true,word:true});fala(c.porque,4);
      fala(c.vez,5,{enter:el=>{const y=el.querySelector(".vp-you");y&&y.classList.add("pulse")}});st({r:5,wait:Math.min(6000,2000+c.tl.length*80),cap:"(pausa para você repetir)"});tl(c.tl,5,{word:true});break}
    pt(c.narration,0);tl(c.tl,1,{word:true});st({r:2,wait:c.pt?700:0});tl(c.tl,3,{slow:true,word:true,cap:c.respell?`${c.tl}  ·  soa como: ${c.respell}`:c.tl});if(c.why)pt(c.why,4);
    pt("Sua vez. Repita.",5,{enter:el=>{const y=el.querySelector(".vp-you");y&&y.classList.add("pulse")}});st({r:5,wait:Math.min(5000,1800+c.tl.length*75),cap:"(pausa para você repetir)"});tl(c.tl,5,{word:true});break;
  case"compare":html=`<span class="vp-kick" data-r="0">Erro comum de brasileiros</span>${H}<div class="vp-cmp"><div class="vp-card no" data-r="1"><small>✗ Evite</small><p>${esc(c.wrong)}</p></div><div class="vp-card ok" data-r="2"><small>✓ Diga</small><p>${esc(c.right)}</p></div></div>${c.why?`<p class="vp-tip" data-r="3">${esc(c.why)}</p>`:""}`;
    if(c.falada){fala(c.narration,0);st({r:1,wait:900,cap:"✗ "+c.wrong});tl(c.right,2);st({r:3,wait:900});tl(c.right,3,{slow:true});break}
    pt(c.narration,0);st({r:1,wait:1600,cap:"✗ "+c.wrong});tl(c.right,2);if(c.why)why(c.why,3);tl(c.right,3,{slow:true});break;
  case"dialogue":{const ls=c.lines||[];html=`<span class="vp-kick" data-r="0">${esc(c.heading||"Diálogo")}</span><div class="vp-dlg">${ls.map((l,k)=>`<div class="vp-b ${l.who==="B"?"r":""}" data-r="${k+1}" data-l="${k}">${esc(l.tl)}${l.pt?`<small>${esc(l.pt)}</small>`:""}</div>`).join("")}</div>`;
    fala(c.narration,0);ls.forEach((l,k)=>tl(l.tl,k+1,{alt:l.who==="B",enter:el=>{el.querySelectorAll(".vp-b").forEach(b=>b.classList.toggle("talk",+b.dataset.l===k))}}));
    st({r:ls.length,wait:400,enter:el=>el.querySelectorAll(".vp-b").forEach(b=>b.classList.remove("talk"))});if(c.explain)fala(c.explain,ls.length);break}
  case"quiz":{const opts=(c.options||[]).slice(0,4);const ord=shuffle(opts.map((_,k)=>k));const ans=ord.indexOf(0);
    html=`<span class="vp-kick" data-r="0">Teste rápido</span><p class="vp-q" data-r="0">${esc(c.question)}</p><div class="vp-opts">${ord.map((k,j)=>`<button class="vp-opt" data-r="1" data-o="${j}"><b>${"ABCD"[j]}</b><span>${esc(opts[k])}</span></button>`).join("")}</div>
      <svg class="vp-ring" data-r="1" viewBox="0 0 40 40" aria-hidden="true"><circle class="bg" cx="20" cy="20" r="16"/><circle class="fg" cx="20" cy="20" r="16" stroke-dasharray="100.5" stroke-dashoffset="0"/><text x="20" y="20">6</text></svg>${c.explain?`<p class="vp-tip" data-r="2">${esc(c.explain)}</p>`:""}`;
    const secs=6;fala(c.narration||c.question,0);
    st({r:1,wait:secs*1000,cap:"Escolha uma resposta (clique ou pense)",enter:el=>{el.querySelectorAll(".vp-opt").forEach(b=>b.onclick=()=>{if(el.dataset.done)return;el.querySelectorAll(".vp-opt").forEach(x=>x.classList.toggle("sel",x===b))});
      const fg=el.querySelector(".vp-ring .fg"),tx=el.querySelector(".vp-ring text");const t0=performance.now();const dur=secs*1000/VP.speed;
      const f=now=>{if(!fg.isConnected)return;const p=Math.min(1,(now-t0)/dur);fg.setAttribute("stroke-dashoffset",String(100.5*p));tx.textContent=Math.ceil(secs*(1-p));if(p<1&&VP.playing)requestAnimationFrame(f)};requestAnimationFrame(f)}});
    st({r:2,enter:el=>{el.dataset.done=1;const sl=el.querySelector(".vp-opt.sel");if(sl){const ok=+sl.dataset.o===ans;Avatar.react(ok,ok?"Acertou!":"Quase! Veja a resposta.")}const ring=el.querySelector(".vp-ring");if(ring)ring.style.opacity=0;el.querySelectorAll(".vp-opt").forEach(b=>{const j=+b.dataset.o;if(j===ans)b.classList.add("right");else if(b.classList.contains("sel"))b.classList.add("wrong")})},
      say:`A resposta é a letra ${"ABCD"[ans]}.`,lang:"pt"});
    tl(opts[0],2);if(c.explain)pt(c.explain,2);break}
  default:html=H;pt(c.narration,0)}
  return{title:c.heading||TYPE_PT[c.type]||"",type:c.type,html,wide,steps:S0.filter(x=>x.say||x.wait||x.enter||x.r!=null)}}
/* player */
export const VP={v:null,si:0,st:0,run:0,playing:false,ended:false,speed:1,cap:true,root:null,onEnd:null,
  talk(on){const s=this.root&&this.root.querySelector(".vp-stage");if(s)s.classList.toggle("talk",!!on)}};
export function mountPlayer(box,video,opts={}){Narr.stop();VP.run++;VP.playing=false;
  VP.v={...video,cs:video.scenes.map(compileScene)};VP.si=0;VP.st=0;VP.ended=false;VP.root=box;VP.onEnd=opts.onEnd||null;
  const cs=VP.v.cs;
  box.innerHTML=`<div class="vp"><div class="vp-main">
    <div class="vp-stage" tabindex="0" role="region" aria-label="Vídeo-aula: ${esc(video.title)}. Espaço: tocar ou pausar. Setas: cena anterior ou seguinte.">
      <div class="vp-top"><span class="k"><i>${MAPLE}</i>${esc(video.kicker||"Fala Canadá")}</span><span id="vpcnt"></span></div>
      <div class="vp-scene" id="vpsc"></div>
      <div class="vp-pip">${avatarHTML()}<span>${AV_NAME} · sua tutora</span></div>
      <div class="vp-cap ${VP.cap?"":"off"}" id="vpcap" aria-live="polite"></div><button class="vp-x" id="vpx" aria-label="Sair da tela cheia">✕</button>
      <button class="vp-cover" id="vpcover" aria-label="Assistir à vídeo-aula"><i>${IC.play}</i></button>
    </div>
    <div class="vp-ctl"><button class="btn primary" id="vpplay" aria-label="Tocar">${IC.play}<span>Assistir</span></button>
      <button class="btn ghost" id="vpprev" aria-label="Cena anterior">‹</button><button class="btn ghost" id="vpnext" aria-label="Próxima cena">›</button>
      <div class="vp-prog" role="group" aria-label="Cenas">${cs.map((c,k)=>`<button data-vs="${k}" title="${k+1}. ${esc(c.title)}" aria-label="Ir para a cena ${k+1}: ${esc(c.title)}"><i></i></button>`).join("")}</div>
      <label class="sr-only" for="vpspd">Velocidade</label><select id="vpspd">${[[.8,"0,8×"],[1,"1×"],[1.15,"1,15×"],[1.3,"1,3×"]].map(([v,t])=>`<option value="${v}" ${VP.speed===v?"selected":""}>${t}</option>`).join("")}</select>
      <button class="btn ghost" id="vpcc" aria-pressed="${VP.cap}">Legendas</button><button class="btn ghost" id="vpfs">Tela cheia</button></div>
    <details class="vp-tr"><summary>Roteiro completo (texto)</summary><ol>${video.scenes.map(c=>`<li><b>${esc(c.heading||TYPE_PT[c.type])}</b>${c.narration?" — "+esc(c.narration):""}${c.tl?` <i>${esc(c.tl)}</i>`:""}${c.pt?" ("+esc(c.pt)+")":""}${c.why?" "+esc(c.why):""}${c.right?` ✓ <i>${esc(c.right)}</i>`:""}${c.text?" "+esc(c.text):""}${(c.lines||[]).map(l=>`<br>${l.who}: <i>${esc(l.tl)}</i>`).join("")}${(c.bullets||[]).length?"<br>"+c.bullets.map(esc).join(" · "):""}${c.explain?" "+esc(c.explain):""}</li>`).join("")}</ol></details></div>
    <div class="vp-side"><h3>${esc(video.title)} · ${cs.length} cenas</h3><ol class="vp-chap">${cs.map((c,k)=>`<li><button data-vc="${k}"><small>${String(k+1).padStart(2,"0")}</small><span>${esc(c.title)}</span></button></li>`).join("")}</ol></div></div>`;
  const $$=s=>box.querySelector(s);
  $$("#vpplay").onclick=()=>VP.playing?vpPause():vpPlay();$$("#vpcover").onclick=vpPlay;
  $$("#vpprev").onclick=()=>vpGo(VP.st>1?VP.si:VP.si-1);$$("#vpnext").onclick=()=>vpGo(VP.si+1);
  box.querySelectorAll("[data-vs],[data-vc]").forEach(b=>b.onclick=()=>vpGo(+(b.dataset.vs??b.dataset.vc)));
  $$("#vpspd").onchange=e=>{VP.speed=+e.target.value};
  $$("#vpcc").onclick=e=>{VP.cap=!VP.cap;e.currentTarget.setAttribute("aria-pressed",VP.cap);$$("#vpcap").classList.toggle("off",!VP.cap)};
  const stg=$$(".vp-stage");const pseudo=on=>{stg.classList.toggle("vp-full",on);document.documentElement.style.overflow=on?"hidden":""};
  $$("#vpfs").onclick=async()=>{if(document.fullscreenElement){document.exitFullscreen();return}if(stg.classList.contains("vp-full")){pseudo(false);return}
    if(stg.requestFullscreen){try{await stg.requestFullscreen();try{await screen.orientation.lock("landscape")}catch(_){}return}catch(_){}}pseudo(true)};
  $$("#vpx").onclick=e=>{e.stopPropagation();if(document.fullscreenElement)document.exitFullscreen();else pseudo(false)};
  $$(".vp-stage").addEventListener("keydown",e=>{if(e.code==="Space"||e.key==="k"){e.preventDefault();e.stopPropagation();VP.playing?vpPause():vpPlay()}else if(e.key==="ArrowRight")vpGo(VP.si+1);else if(e.key==="ArrowLeft")vpGo(VP.si-1)});
  vpDraw()}
export function vpDraw(){const box=VP.root;if(!box||!box.isConnected)return;const c=VP.v.cs[VP.si];const sc=box.querySelector("#vpsc");
  sc.className="vp-scene enter"+(c.wide?" wide":"");sc.innerHTML=c.html;box.querySelector("#vpcnt").textContent=`${VP.si+1} / ${VP.v.cs.length}`;box.querySelector("#vpcap").innerHTML="";
  box.querySelectorAll("[data-vc]").forEach(b=>b.setAttribute("aria-current",+b.dataset.vc===VP.si));
  const cur=box.querySelector(`[data-vc="${VP.si}"]`);if(cur){const side=box.querySelector(".vp-side");if(side&&side.scrollHeight>side.clientHeight)side.scrollTop=cur.offsetTop-side.clientHeight/2}
  vpProg();vpReveal(c.steps.length&&VP.st>0?c.steps[Math.min(VP.st,c.steps.length-1)].r:VP.playing?-1:99)}
export function vpReveal(r){VP.root.querySelectorAll("#vpsc [data-r]").forEach(e=>e.classList.toggle("in",+e.dataset.r<=r))}
export function vpProg(){const n=VP.v.cs[VP.si].steps.length||1;VP.root.querySelectorAll("[data-vs]").forEach(b=>{const k=+b.dataset.vs;b.classList.toggle("done",k<VP.si);b.querySelector("i").style.width=k===VP.si?Math.round(VP.st/n*100)+"%":""})}
export function vpBtn(){const b=VP.root&&VP.root.querySelector("#vpplay");if(!b)return;b.innerHTML=VP.playing?`${PAUSE_IC}<span>Pausar</span>`:`${IC.play}<span>${VP.ended?"Ver de novo":VP.si||VP.st?"Continuar":"Assistir"}</span>`;b.setAttribute("aria-label",VP.playing?"Pausar":"Tocar")}
export function vpCap(t){const el=VP.root.querySelector("#vpcap");el.innerHTML=t?`<span>${esc(t)}</span>`:""}
/* legenda de fala longa: um pedaço por vez, cortado em frase ou vírgula */
export function legendas(t,max=84){const p=String(t).match(/[^.!?…,:;]+[.!?…,:;”]*\s*/g)||[t];const out=[];let i=0;
  for(const x of p){const u=out[out.length-1];if(u&&(u.t+x).trim().length<=max&&!/[.!?…]”?\s*$/.test(u.t))u.t+=x;else if(u&&(u.t+x).trim().length<=max*.6)u.t+=x;else out.push({t:x,i});i+=x.length}
  return out.map(u=>({i:u.i,t:u.t.trim()}))}
export async function vpPlay(){if(!VP.v)return;if(VP.ended){VP.ended=false;VP.si=0;VP.st=0;vpDraw()}stopSpeech();liberarSom();const my=++VP.run;VP.playing=true;const cov=VP.root.querySelector("#vpcover");if(cov)cov.remove();const end=VP.root.querySelector(".vp-end");if(end)end.remove();vpBtn();const palco=VP.root.querySelector(".vp-stage");palco.focus({preventScroll:true});
  /* no celular, o vídeo pode estar cortado embaixo da barra */
  if(cov){const q=palco.getBoundingClientRect();if(q.top<60||q.bottom>innerHeight-70)palco.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}
  /* baixa as próximas falas enquanto esta toca, para não haver silêncio entre elas */
  const adiantar=()=>{let n=0;for(let c=VP.si,k=VP.st+1;c<VP.v.cs.length&&n<4;c++,k=0)for(const s of VP.v.cs[c].steps.slice(k)){if(n>=4)break;const u=s.say&&vozDe(s.say,s);if(u){n++;prepararVoz(u).catch(()=>{})}}};
  const alive=()=>my===VP.run&&VP.root&&VP.root.isConnected;
  while(VP.si<VP.v.cs.length){const c=VP.v.cs[VP.si];
    while(VP.st<c.steps.length){if(!alive())return;const s=c.steps[VP.st];const el=VP.root.querySelector("#vpsc");
      if(s.r!=null)vpReveal(s.r);if(s.enter)s.enter(el);vpProg();
      if(s.say){adiantar();vpCap(s.cap||s.say);let tlEl=null;if(s.word){const all=[...el.querySelectorAll(".vp-tl")];tlEl=all.find(x=>x.classList.contains("in"))||all[0]}
        const partes=!tlEl&&!s.cap?legendas(s.say):[];if(partes.length>1)vpCap(partes[0].t);let ultima=0;
        const legenda=ci=>{let k=partes.length-1;while(k>0&&partes[k].i>ci)k--;if(k!==ultima){ultima=k;vpCap(partes[k].t)}};
        await Narr.say(s.say,{lang:s.lang,slow:s.slow,alt:s.alt,mix:s.mix,onword:partes.length>1?legenda:tlEl?ci=>{tlEl.querySelectorAll(".w").forEach(w=>w.classList.toggle("on",+w.dataset.c<=ci&&ci<+w.dataset.c+w.textContent.length+1))}:null});
        if(tlEl)tlEl.querySelectorAll(".w.on").forEach(w=>w.classList.remove("on"))}
      else if(s.wait){if(s.cap)vpCap(s.cap);await sleep(s.wait/VP.speed)}
      if(!alive())return;await sleep(s.depois||(s.lang==="tl"?380:240));if(!alive())return;VP.st++}
    if(!alive())return;if(VP.si>=VP.v.cs.length-1)break;await sleep(450);if(!alive())return;VP.si++;VP.st=0;vpDraw()}
  VP.playing=false;VP.ended=true;VP.st=VP.v.cs[VP.si].steps.length;vpProg();vpBtn();vpCap("");
  VP.root.querySelectorAll("[data-vs]").forEach(b=>b.classList.add("done"));
  VP.root.querySelector(".vp-stage").insertAdjacentHTML("beforeend",`<div class="vp-end"><h3>Vídeo concluído</h3><div class="row"><button class="btn" id="vpagain">${IC.play}Ver de novo</button>${VP.onEnd?VP.onEnd.buttons||"":""}</div></div>`);
  VP.root.querySelector("#vpagain").onclick=()=>vpPlay();
  if(VP.onEnd&&VP.onEnd.bind)VP.onEnd.bind(VP.root);
  vidWatched(VP.v.id)}
export function vpPause(){VP.run++;VP.playing=false;Narr.stop();vpBtn()}
export function vpGo(k){if(!VP.v)return;VP.ended=false;k=Math.max(0,Math.min(VP.v.cs.length-1,k));const was=VP.playing;VP.run++;Narr.stop();VP.playing=false;
  const end=VP.root.querySelector(".vp-end");if(end)end.remove();VP.si=k;VP.st=0;vpDraw();if(was)vpPlay();else vpBtn()}
export function vidWatched(id){if(!id)return;const w=store.get("vidw",{});w[L()+":"+id]=Date.now();store.set("vidw",w);markDay("vid")}
export const vidSeen=id=>!!store.get("vidw",{})[L()+":"+id];
/* roteiros prontos, montados a partir dos dados do app (funcionam sem a chave) */
export const pick=(a,k)=>a[k%a.length];
/* notas que só valem para o francês não aparecem na aula de inglês */
export const noteFor=n=>!n?"":L()==="en"&&/qu[ée]bec|franc[êe]s|franc[oó]fon/i.test(n)?"":n;
const VEZ=["Agora você.","Sua vez, fala comigo.","Repete em voz alta.","Vai, com calma.","Agora é com você.","Sem medo: fala!"];
const PERGUNTA=[x=>`Hora de ver o que ficou! Como é que se diz: ${x}? Pensa antes de olhar as opções.`,x=>`Pausa pro teste. Você lembra como se diz: ${x}?`];
const DIALOGO=[["Agora escuta uma conversa de verdade. Não precisa entender tudo, só presta atenção na música da frase.","Reconheceu alguma coisa da aula aí no meio? É assim que elas aparecem na vida real: soltas, no meio da conversa."],
  ["Vamos ver isso numa conversa. Se puder, fecha os olhos e só escuta.","Se escapou algum pedaço, volta e ouve de novo. Ninguém pega tudo na primeira vez, nem eu pegava."],
  ["Hora de juntar tudo numa conversa. Imagina que você está ali do lado, ouvindo.","Percebeu como a conversa flui com frases curtas? Você não precisa de frase bonita. Precisa de frase clara."]];
const porExtenso=t=>t.replace(/\(a\)/g,"").replace("Av.","avenida").replace("apto","apartamento");
const semPonto=t=>porExtenso(t).replace(/[.?!]+$/,"");
/* aula em vídeo: a professora explica cada frase (content/roteiros.ts). Nada aqui é sorteado na fala, porque tudo é gravado. */
export function lessonVideo(m){const it=m.i,lang=L(),dl=(DLG[m.id]||[]).slice(0,8),ix=lang==="en"?1:2,n=it.length;const ro=ROTEIROS[m.id],au=AULAS[m.id],au1=au[lang],fl=ro[lang],num=MODS.indexOf(m);const sc=[];
  const quiz=(k,heading,question,narration)=>{const outras=[k+1,k+3,k+2].map(j=>it[j%n]).filter(y=>y!==it[k]).slice(0,2).map(T);sc.push({type:"quiz",heading,question,options:[T(it[k]),...outras],explain:"",narration})};
  sc.push({type:"title",heading:m.t,pt:`Nível ${m.lv} · ${LBL[lang]} ${(LEVELS.find(l=>l.id===m.lv)||{}).lvl||""}`,bullets:[m.d],narration:ro.ola});
  it.forEach((x,k)=>{const f=ro.f[k];sc.push({type:"phrase",heading:`Frase ${k+1} de ${n}`,tl:T(x),pt:x[2],why:noteFor(x[3]),respell:"",narration:f[0],porque:f[ix],vez:pick(VEZ,k+num)});
    if((k+1)%4===0&&k<n-1)quiz(k,"Teste rápido",`Como se diz “${x[2]}”?`,pick(PERGUNTA,k>>2)(semPonto(x[2])))});
  /* a regra entra depois do primeiro teste, quando a pessoa já ouviu a regra em uso */
  sc.splice(sc.findIndex(x=>x.type==="quiz")+1||sc.length,0,{type:"rule",heading:au1.g,text:au1.x,ex:au1.ex,narration:fl.regra});
  sc.push({type:"compare",heading:"Não caia nesta",wrong:au1.bad,right:au1.good,why:au1.why,falada:true,narration:fl.erro});
  sc.push({type:"tip",heading:"Como funciona por lá",text:au1.cult,narration:fl.vida});
  if(dl.length){const d=pick(DIALOGO,num);sc.push({type:"dialogue",heading:"Diálogo na vida real",lines:dl.map(l=>({who:l[0]?"B":"A",tl:l[ix],pt:l[3]})),narration:d[0],explain:d[1]})}
  [1,n-2].forEach((k,j)=>quiz(k,"Teste final",`Qual frase significa “${it[k][2]}”?`,j?`E a última: ${porExtenso(it[k][2])}`:`Antes de terminar, duas perguntas. Qual destas frases quer dizer: ${semPonto(it[k][2])}?`));
  sc.push({type:"recap",heading:"Resumo da aula",bullets:it.slice(0,5).map(T),tlb:true,falada:true,narration:"Vamos juntar tudo? Ouve de novo as frases principais, e repete junto comigo.",fim:ro.fim});
  return{id:"m:"+m.id,title:m.t,kicker:`${m.lv} · Vídeo-aula`,scenes:sc}}
export function soundVideo(s,k){const lang=LPT[L()];const sc=[];
  sc.push({type:"title",heading:`Som: ${s.s}`,pt:`Pronúncia · ${lang}`,bullets:[s.h],narration:"Oi! Hoje a aula é curtinha, e é de boca. A gente vai treinar um som que costuma dar trabalho pra brasileiro. Não se preocupa em acertar de primeira, tá? O segredo é ouvir, imitar e exagerar."});
  sc.push({type:"concept",heading:"Como fazer o som",bullets:[s.h],narration:s.h,explain:"No começo, exagera mesmo. Parece teatro, mas é assim que a boca aprende. Depois ele vai ficando natural."});
  s.w.forEach((w,j)=>sc.push({type:"phrase",heading:`Palavra ${j+1} de ${s.w.length}`,tl:w,pt:"",why:"",respell:"",narration:pick(["Escuta com atenção:","Agora esta aqui:","Mais uma:","E esta, repara bem:"],j)}));
  sc.push({type:"recap",heading:"Para lembrar",bullets:[s.h,`Palavras: ${s.w.join(", ")}`],falada:true,narration:"Por hoje é isso. Dois minutinhos por dia com essas palavras valem mais do que uma hora no domingo. E quando quiser saber se está saindo certo, vai na aba Pronúncia, que eu escuto e te corrijo."});
  return{id:"s:"+k,title:`Som: ${s.s}`,kicker:"Pronúncia · Vídeo-aula",scenes:sc}}
export function examVideo(k){const sc=[];
  if(L()==="en"){const e=EXAMS.en[k];sc.push({type:"title",heading:e.n,pt:"Provas · estratégia",bullets:[e.who],narration:`Nesta vídeo-aula, você vai entender como funciona a prova ${e.n}, e como se preparar para ela. ${e.who}`});
    sc.push({type:"goals",heading:"As partes da prova",bullets:e.parts.map(p=>`${p[0]}: ${p[1]}`),narration:`A prova dura ${e.dur}. Ela tem estas partes:`});
    e.parts.forEach(p=>sc.push({type:"concept",heading:`${p[0]} · ${p[1]}`,bullets:[p[2]],narration:`Na parte de ${p[0]}: ${p[2]}`}));
    if(e.tips.length)sc.push({type:"recap",heading:"Dicas de quem já fez",bullets:e.tips,narration:"Agora, as dicas mais importantes:"});
    return{id:"e:"+k,title:e.n,kicker:"Provas · Vídeo-aula",scenes:sc}}
  const f=FORMATS[k];sc.push({type:"title",heading:f.name,pt:"Provas · estratégia",bullets:[f.org],narration:`Nesta vídeo-aula, você vai entender como funciona o ${f.name}. ${f.org}`});
  sc.push({type:"goals",heading:"As quatro provas",bullets:SKILLS.map(([s,n])=>`${n}: ${f.sec[s].min} min`),narration:`Duração total: ${f.total}. ${f.score}`});
  SKILLS.forEach(([s,n])=>sc.push({type:"concept",heading:`${n} · ${f.sec[s].min} min`,bullets:[f.sec[s].d],narration:`${n}. ${f.sec[s].d}`}));
  sc.push({type:"recap",heading:"Para tirar nível 7",bullets:["Treine com o tempo da prova","Faça os simulados em Provas","Converse com a tutora no Simulado oral"],narration:"Para chegar ao NCLC 7, treine sempre com o tempo da prova. Use os simulados do app e converse com a tutora no simulado oral."});
  return{id:"e:"+k,title:f.name,kicker:"Provas · Vídeo-aula",scenes:sc}}
export function grammarVideo(g,k){const sc=[];sc.push({type:"title",heading:g.t,pt:`Gramática · ${g.lv}`,bullets:[],narration:"Oi! Vamos falar de gramática, mas sem sofrimento. É uma regra só, com exemplos, e no fim você testa se entendeu."});
  sc.push({type:"concept",heading:"A regra",bullets:g.x.replace(/\.\s+/g,".\n").split("\n").filter(Boolean).slice(0,3),narration:g.x});
  g.e.forEach((e,j)=>sc.push({type:"phrase",heading:`Exemplo ${j+1}`,tl:e[0],pt:e[1],why:"",respell:"",narration:pick(["Olha um exemplo:","Outro, pra fixar:","E mais um:"],j)}));
  g.q.forEach(q=>sc.push({type:"quiz",heading:"Teste rápido",question:q[0],options:q[1],explain:"",narration:"Agora completa a frase. Qual opção está certa?"}));
  sc.push({type:"recap",heading:"Resumo",bullets:g.e.map(e=>e[0]),tlb:true,falada:true,narration:"Pra fechar, repete os exemplos comigo, em voz alta. É falando que a regra entra na cabeça."});
  return{id:"g:"+k,title:g.t,kicker:`Gramática ${g.lv} · Vídeo-aula`,scenes:sc}}
/* versão completa escrita pela tutora (Claude) — guardada no navegador */
export const VIDEO_SCHEMA={type:"object",additionalProperties:false,required:["title","scenes"],properties:{title:{type:"string"},scenes:{type:"array",items:{type:"object",additionalProperties:false,
  required:["type","heading","narration","bullets","tl","pt","respell","wrong","right","why","lines","question","options","explain"],
  properties:{type:{type:"string",enum:["title","goals","concept","phrase","compare","culture","dialogue","quiz","recap"]},heading:{type:"string"},narration:{type:"string"},bullets:{type:"array",items:{type:"string"}},
   tl:{type:"string"},pt:{type:"string"},respell:{type:"string"},wrong:{type:"string"},right:{type:"string"},why:{type:"string"},
   lines:{type:"array",items:{type:"object",additionalProperties:false,required:["who","tl","pt"],properties:{who:{type:"string",enum:["A","B"]},tl:{type:"string"},pt:{type:"string"}}}},
   question:{type:"string"},options:{type:"array",items:{type:"string"}},explain:{type:"string"}}}}}};
export const sysVideo=()=>`You are an experienced ${L()==="en"?"ESL":"FLE"} teacher and instructional-video scriptwriter. You write explainer video lessons for Brazilian adults who are immigrating to Canada and learning ${LNAME[L()]}. The video is rendered as animated slides; a text-to-speech voice reads the narration in Brazilian Portuguese and a Canadian voice reads the target-language fields.
Rules:
- 14 to 22 scenes, about 5 to 7 minutes. Start with "title" (pt = a short kicker such as the level; bullets = one subtitle line), then "goals". End with "recap".
- Teach, don't just list: alternate "concept" (a rule, pattern or strategy, 2-4 short bullets), "phrase" (one useful sentence), "compare" (a typical Brazilian mistake in "wrong" vs the natural form in "right", reason in "why"), "culture" (how things really work in Canada) and 2-3 "quiz" scenes. Include one "dialogue" (4-8 lines, A and B).
- "narration" is spoken Brazilian Portuguese: warm, clear, short sentences (max ~30 words per scene). Never put IPA symbols, emojis, markdown or target-language sentences in "narration", "why" or "explain"; target-language text goes only in "tl", "right", "wrong", "lines[].tl", "options" and concept "tl" (a pattern or example).
- "respell": approximate pronunciation of "tl" for a Brazilian reader using Portuguese spelling, stressed syllable in CAPITALS (e.g. "rái, RÁUS it GÔU-in"); empty when not useful.
- "quiz": "question" in Portuguese, exactly 3 "options", the FIRST one correct, "explain" says why in Portuguese.
- Use Canadian usage (washroom, toque, loonie; in French: Québec usage when common, with the standard form noted). Be factually accurate; for immigration facts use only the data provided.
- Unused fields are "" or []. "pt" in phrase/concept scenes is the Portuguese translation.`;
export async function aiVideo(base,extra){const raw=await callClaude(sysVideo(),extra,VIDEO_SCHEMA,"medium");
  const scenes=raw.scenes.filter(c=>c&&c.type).map(c=>c.type==="quiz"&&(c.options||[]).length<2?{...c,type:"concept",bullets:[c.explain||c.question]}:c);
  if(scenes.length<3)throw{code:"badjson"};return{id:base.id,title:raw.title||base.title,kicker:base.kicker.replace("Vídeo-aula","Vídeo-aula completa"),scenes,ai:true}}
export const vidKey=id=>"vid_"+L()+"_"+id;
export const vidCached=id=>store.get(vidKey(id),null);
export function lessonPrompt(m){const dl=(DLG[m.id]||[]).map(l=>`${l[0]?"B":"A"}: ${L()==="en"?l[1]:l[2]}`).join("\n");
  return `Write the video lesson for this app lesson.\nLevel: ${m.lv}\nTitle (pt): ${m.t}\nDescription (pt): ${m.d}\nKey phrases (target language | Portuguese | note):\n${m.i.map(x=>`- ${T(x)} | ${x[2]}${x[3]?" | "+x[3]:""}`).join("\n")}\nExisting dialogue:\n${dl}\nCover every key phrase (as "phrase" scenes or inside concept/dialogue), explain the grammar or pattern behind them, and add the pronunciation traps Brazilians have with them.`}
