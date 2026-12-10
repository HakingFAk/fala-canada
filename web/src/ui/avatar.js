import claraUrl from "../assets/clara.jpg";
import { afterSpeak, curStatus, tutorStatus } from "./tutor.js";
/* ======================================================================
   2. DADOS
   ====================================================================== */
/* ---- Tutora em vídeo: Clara (retrato fotorrealista gerado por IA de uma pessoa fictícia) ----
   Animação sobre a foto: boca abre e fecha com a fala, pisca, olhos seguem o cursor,
   cabeça respira e balança, e reações (alegre, pensando, ouvindo, "quase lá").
   Clique nela para receber um incentivo. Coordenadas no espaço 360×450 da foto. */
export const AV_NAME="Clara";
export const AV_IMG=claraUrl;
export const AV_MINI=AV_IMG;
export const AV_CHEER=["Oi! Bora praticar um pouquinho?","Você está indo muito bem!","Errar faz parte. É assim que se aprende!","Fale sem medo, eu te ajudo.","Hi there! Ready to practice?","Allô ! On pratique ensemble ?","Dica: fale em voz alta, mesmo devagar.","Cada dia um pouco já faz diferença!","Respire, fale com calma. Você consegue!"];
export const avatarHTML=(cls="")=>`<div class="tutorav ${cls}" role="button" tabindex="0" aria-label="${AV_NAME}, sua tutora. Clique para receber um incentivo."><canvas class="tutorcv" width="720" height="900" aria-hidden="true"></canvas>
  <svg class="av-fx" viewBox="0 0 360 450" aria-hidden="true"><g class="av-think"><circle cx="276" cy="92" r="6"/><circle cx="294" cy="70" r="9"/><circle cx="317" cy="44" r="12"/></g>
  <g class="av-spark"><path d="M268,96 l4,10 10,4 -10,4 -4,10 -4,-10 -10,-4 10,-4z"/><path d="M92,118 l3,7 7,3 -7,3 -3,7 -3,-7 -7,-3 7,-3z"/><path d="M290,170 l2.5,6 6,2.5 -6,2.5 -2.5,6 -2.5,-6 -6,-2.5 6,-2.5z"/></g></svg>
  <span class="av-wave" aria-hidden="true">👋</span><div class="av-bubble" aria-live="polite"></div></div>`;
export const Avatar=(()=>{const img=new Image();let ready=false,jaw=null,speaking=false,mood="idle",react=null,reactT=0,o=0,target=0,next=0,raf=0;
  /* marcos do rosto na foto */
  const M={x:184,y:231,hw:31};const EYES=[{x:151.5,y:156,lid:150,rx:16.5},{x:220,y:157,lid:151,rx:16}];
  let bp=0,blinkT=0,nextBlink=performance.now()+2400,wink=false,ptr=null;const gaze={x:0,y:0};const pose={t:0,y:0,tt:0,ty:0,next:0};
  img.onload=()=>{ready=true;buildJaw();kick()};img.src=AV_IMG;
  function buildJaw(){jaw=document.createElement("canvas");jaw.width=720;jaw.height=900;const g=jaw.getContext("2d");g.scale(2,2);g.drawImage(img,0,0,360,450);
    const mk=document.createElement("canvas");mk.width=720;mk.height=900;const m=mk.getContext("2d");m.scale(2,2);
    /* máscara do queixo: forte no centro, some suavemente nas laterais e na linha da boca (sem emendas visíveis) */
    m.save();m.translate(M.x,M.y+20);m.scale(.82,1);const rg=m.createRadialGradient(0,0,4,0,0,72);rg.addColorStop(0,"rgba(0,0,0,1)");rg.addColorStop(.45,"rgba(0,0,0,1)");rg.addColorStop(1,"rgba(0,0,0,0)");
    m.fillStyle=rg;m.fillRect(-120,-60,240,200);m.restore();
    m.globalCompositeOperation="destination-in";const lg=m.createLinearGradient(0,M.y-3,0,M.y+4);lg.addColorStop(0,"rgba(0,0,0,0)");lg.addColorStop(1,"rgba(0,0,0,1)");m.fillStyle=lg;m.fillRect(0,M.y-3,360,450);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="destination-in";g.drawImage(mk,0,0)}
  const els=()=>[...document.querySelectorAll(".tutorav")];
  function draw(c,lift){const g=c.getContext("2d");g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,360,450);if(!ready)return;g.drawImage(img,0,0,360,450);
    /* olhar: desloca o conteúdo do olho dentro de uma elipse justa */
    if(Math.abs(gaze.x)>.05||Math.abs(gaze.y)>.05)EYES.forEach(e=>{g.save();g.beginPath();g.ellipse(e.x,e.y,e.rx*.8,4.6,0,0,Math.PI*2);g.clip();
      g.drawImage(img,(e.x-20)*2*(img.naturalWidth/720),(e.y-8)*2*(img.naturalHeight/900),40*2*(img.naturalWidth/720),16*2*(img.naturalHeight/900),e.x-20+gaze.x,e.y-8+gaze.y,40,16);g.restore()});
    /* piscar: a pálpebra (pele logo acima do olho) desce sobre o olho */
    EYES.forEach((e,i)=>{const b=wink?(i===0?Math.max(bp,0):0):bp;if(b<=0)return;g.save();g.beginPath();g.ellipse(e.x,e.y,e.rx+2,7.6,0,0,Math.PI*2);g.clip();
      const h=14*b;g.drawImage(img,(e.x-e.rx-3)*2*(img.naturalWidth/720),(e.lid-8)*2*(img.naturalHeight/900),(e.rx*2+6)*2*(img.naturalWidth/720),5*2*(img.naturalHeight/900),e.x-e.rx-3,e.lid-1,e.rx*2+6,h);
      g.strokeStyle="rgba(28,16,12,.75)";g.lineWidth=1.6;g.beginPath();g.ellipse(e.x,e.lid-1+h,e.rx-1,1.4,0,0,Math.PI);g.stroke();g.restore()});
    /* boca */
    const d=o*8;if(d>.3){const w=24+o*3,top=M.y-1-d*.25,bot=M.y+d*1.35;
      /* abertura da boca com bordas suaves, no formato dos lábios */
      g.save();g.filter="blur(0.7px)";const gr=g.createLinearGradient(0,top,0,bot);gr.addColorStop(0,"#2A0C0C");gr.addColorStop(.6,"#1A0606");gr.addColorStop(1,"#3B1414");
      g.fillStyle=gr;g.beginPath();g.moveTo(M.x-w,M.y-.5);g.quadraticCurveTo(M.x,top-d*.15,M.x+w,M.y-.5);g.quadraticCurveTo(M.x,bot,M.x-w,M.y-.5);g.fill();
      if(d>2.2){g.globalAlpha=Math.min(.75,(d-2.2)*.3);g.fillStyle="#EDE3D8";g.beginPath();g.moveTo(M.x-w*.62,M.y-.2);g.quadraticCurveTo(M.x,top-d*.1,M.x+w*.62,M.y-.2);g.quadraticCurveTo(M.x,M.y+Math.min(2.4,d*.32),M.x-w*.62,M.y-.2);g.fill()}
      g.restore();g.setTransform(1,0,0,1,0,0);g.drawImage(jaw,0,d*2)}}
  function frame(now){const list=els();if(!list.length||document.hidden){raf=0;setTimeout(kick,500);return}
    if(react&&now>reactT){react=null;list.forEach(e=>e.classList.remove("happy","oops"))}
    if(speaking){if(now>next){target=Math.random()<.16?0:.3+Math.random()*.7;next=now+65+Math.random()*95}}else target=0;o+=(target-o)*.38;if(!speaking&&o<.02)o=0;
    if(now>nextBlink&&!blinkT)blinkT=now;
    if(blinkT){const p=(now-blinkT)/(wink?320:150);bp=p<.4?p/.4:p<1?1-(p-.4)/.6:0;if(p>=1){blinkT=0;bp=0;wink=false;nextBlink=now+2400+Math.random()*3600;if(Math.random()<.15)nextBlink=now+250}}
    /* olhar segue o cursor (ou olha para cima quando pensa) */
    let gx=0,gy=0;const md=react||mood;
    if(md==="think"){gx=-2;gy=-1.2}else if(ptr&&list[0]){const bb=list[0].getBoundingClientRect();const dx=ptr[0]-(bb.left+bb.width/2),dy=ptr[1]-(bb.top+bb.height*.35);const dd=Math.hypot(dx,dy)||1;const f=Math.min(1,dd/450);gx=dx/dd*2.2*f;gy=dy/dd*1*f}
    gaze.x+=(gx-gaze.x)*.12;gaze.y+=(gy-gaze.y)*.12;
    /* cabeça: respiração, balanço, aceno ao falar, inclinação ao ouvir */
    if(now>pose.next){const base=md==="listen"?2.2:md==="think"?-1.6:0;pose.tt=base+(speaking?Math.random()*2.4-1.2:Math.random()*1-.5);pose.ty=speaking?Math.random()*3-1.5:0;pose.next=now+(speaking?380+Math.random()*450:1800+Math.random()*1800)}
    pose.t+=(pose.tt-pose.t)*.05;pose.y+=(pose.ty-pose.y)*.08;const breath=Math.sin(now/760)*.9,sway=Math.sin(now/1900)*.5;
    const tf=`translateY(${(pose.y+breath).toFixed(2)}px) rotate(${(pose.t+sway).toFixed(2)}deg) scale(1.06)`;
    for(const el of list){const c=el.querySelector("canvas.tutorcv");if(!c)continue;c.style.transform=tf;draw(c)}
    raf=requestAnimationFrame(frame)}
  function kick(){if(!raf)raf=requestAnimationFrame(frame)}
  addEventListener("pointermove",e=>{ptr=[e.clientX,e.clientY]},{passive:true});document.addEventListener("visibilitychange",kick);
  function bubble(el,text,ms=3200){const b=el.querySelector(".av-bubble");if(!b)return;b.textContent=text;b.classList.add("show");clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove("show"),ms)}
  function setReact(k,ms){react=k;reactT=performance.now()+ms;els().forEach(e=>{e.classList.remove("happy","oops");void e.offsetWidth;e.classList.add(k)});kick()}
  function poke(el){wink=true;blinkT=performance.now();el.classList.remove("wave");void el.offsetWidth;el.classList.add("wave");setTimeout(()=>el.classList.remove("wave"),1800);setReact("happy",1500);bubble(el,AV_CHEER[Math.floor(Math.random()*AV_CHEER.length)])}
  document.addEventListener("click",e=>{const el=e.target.closest(".tutorav");if(el)poke(el)});
  document.addEventListener("keydown",e=>{const el=e.target.closest&&e.target.closest(".tutorav");if(el&&(e.key==="Enter"||e.key===" ")){e.preventDefault();e.stopPropagation();poke(el)}},true);
  function set(v){speaking=!!v;document.querySelectorAll(".vcall").forEach(e=>e.classList.toggle("talk",speaking));els().forEach(e=>e.classList.toggle("speaking",speaking));
    if(speaking)tutorStatus("speak");else if(curStatus==="speak")tutorStatus(afterSpeak||"idle");kick()}
  function setMood(k){const mm=k==="analyze"?"think":k==="repeat"?"listen":k==="speak"?mood:k;if(["idle","listen","think"].includes(mm))mood=mm;els().forEach(e=>{e.classList.toggle("listen",mood==="listen");e.classList.toggle("think",mood==="think")});kick()}
  function reactTo(ok,text){setReact(ok?"happy":"oops",ok?2200:2000);if(text)els().forEach(el=>bubble(el,text,2600))}
  kick();
  return{set,mood:setMood,react:reactTo,drawAll:kick,blink(){blinkT=performance.now()},mount:kick}})();
