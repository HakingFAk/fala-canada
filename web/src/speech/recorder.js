import { LPT } from "../content/data.js";
import { L } from "../core/dom.js";
import { hasSession } from "../api/client";
import { Phonemes, fluency, phErrMsg } from "./phonemes.js";
import { stopSpeech } from "./voice.js";
import { tutorStatus } from "../ui/tutor.js";
/* ---- 4.3 Gravação de áudio ---- */
export let stream=null,actx=null;
export const Rec={on:false,recorder:null,chunks:[],timer:null,t0:0,stopper:null};
export async function ensureMic(){if(stream&&stream.active)return stream;
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});return stream}
/* opts: {auto (para no silêncio), max (segundos), onLevel, onTick} — devolve Promise<{blob,reason}> */
export function record(opts){return new Promise(async(resolve,reject)=>{
  try{stopSpeech();await ensureMic();actx=actx||new AudioContext();if(actx.state==="suspended")await actx.resume()}catch(e){reject(e);return}
  const src=actx.createMediaStreamSource(stream);const an=actx.createAnalyser();an.fftSize=1024;src.connect(an);
  Rec.chunks=[];Rec.recorder=new MediaRecorder(stream);Rec.recorder.ondataavailable=e=>{if(e.data.size)Rec.chunks.push(e.data)};Rec.recorder.start(100);
  Rec.on=true;Rec.t0=performance.now();let spoke=false,last=performance.now();const buf=new Float32Array(an.fftSize);const max=(opts.max||45)*1000;
  const stop=reason=>{if(!Rec.on)return;Rec.on=false;clearInterval(Rec.timer);src.disconnect();Rec.recorder.onstop=()=>resolve({blob:new Blob(Rec.chunks,{type:Rec.recorder.mimeType||"audio/webm"}),reason});Rec.recorder.stop();Rec.stopper=null};
  Rec.stopper=stop;
  Rec.timer=setInterval(()=>{an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;const rms=Math.sqrt(s/buf.length);opts.onLevel&&opts.onLevel(Math.min(1,rms*8));
    const now=performance.now();opts.onTick&&opts.onTick((now-Rec.t0)/1000);if(rms>0.015){spoke=true;last=now}
    if(opts.auto&&spoke&&now-last>(opts.silence||1400))stop("silence");else if(!spoke&&now-Rec.t0>(opts.wait||9000)&&opts.auto!==false)stop("nothing");else if(now-Rec.t0>max)stop("max")},60)})}
/* solta o microfone (no iPhone, microfone aberto deixa a voz da tutora baixa) */
export function releaseMic(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
export function stopRecording(reason){if(Rec.stopper)Rec.stopper(reason||"manual")}
export async function blobTo16k(blob){const ab=await blob.arrayBuffer();const c=new AudioContext({sampleRate:16000});try{const b=await c.decodeAudioData(ab);return b.getChannelData(0).slice()}finally{c.close()}}
export function micError(e){const n=e&&e.name;if(n==="NotAllowedError")return"O navegador bloqueou o microfone. Clique no ícone de cadeado (ou de câmera) na barra de endereço, permita o microfone e tente de novo.";
  if(n==="NotFoundError")return"Nenhum microfone encontrado. Conecte um microfone ou fone com microfone.";if(n==="NotReadableError")return"Outro programa está usando o microfone. Feche-o e tente de novo.";return"Não foi possível usar o microfone: "+(e&&e.message||e)}
/* Fala → fonemas, com estados na interface. ui: {btn, status(el), level(el)} */
export async function captureSpeech(ui,opts={}){
  if(Rec.on){stopRecording("manual");return null}
  if(!hasSession()&&!opts.noKey)throw{code:"nokey"};
  const st=t=>{if(ui.status)ui.status.textContent=t};
  const pre=Phonemes.ready?Promise.resolve():(st("Preparando o reconhecedor de sons…"),Phonemes.load());
  pre.catch(()=>{});
  const off=Phonemes.onProgress(f=>{if(!Phonemes.ready)st(`Baixando o reconhecedor de sons: ${Math.round(f*100)}%…`)});
  ui.btn&&ui.btn.classList.add("on");tutorStatus("listen");st(opts.auto===false?"Gravando… clique de novo (ou solte espaço) para terminar.":"Ouvindo… fale em "+LPT[L()]+". Para sozinho quando você parar.");
  let res;try{res=await record({auto:opts.auto!==false,max:opts.max,onLevel:l=>{if(ui.level)ui.level.style.width=Math.round(l*100)+"%"},onTick:opts.onTick})}
  finally{ui.btn&&ui.btn.classList.remove("on");if(ui.level)ui.level.style.width="0"}
  if(!res||res.reason==="nothing"){off();tutorStatus("idle");st("Não ouvi nada. Confira o microfone selecionado no computador e fale um pouco mais alto.");return null}
  tutorStatus("analyze");st("Analisando os sons da sua fala (no seu computador)…");
  try{await pre;const samples=await blobTo16k(res.blob);if(samples.length<16000*.4){tutorStatus("idle");st("Gravação curta demais. Fale a frase inteira.");return null}
    const flu=fluency(samples,"");const ipa=await Phonemes.recognize(samples.slice());off();
    if(!ipa){tutorStatus("idle");st("Não consegui distinguir sons. Fale mais perto do microfone.");return null}
    st("");return{ipa,audio:URL.createObjectURL(res.blob),flu:{...flu,rate:flu.speech?+(ipa.split(" ").length/flu.speech).toFixed(1):0}}}
  catch(e){off();tutorStatus("idle");st(Phonemes.ready?"Falha ao analisar o áudio: "+(e.message||e):phErrMsg(e));return null}
}
