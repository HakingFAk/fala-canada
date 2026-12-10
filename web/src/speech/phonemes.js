import { HF_BASE, PH_MODEL } from "../config";
import { phonemeEngine } from "./phoneme-engine";
import { T } from "../core/dom.js";
/* ---- 4.2 Reconhecedor de fonemas (local, sem transcrição) — roda num Web Worker ---- */
/* binários do onnxruntime servidos pelo próprio site (sem CDN) */
const ORT_BASE=()=>new URL("ort/",document.baseURI).href;
/* arquivos do modelo guardados no navegador (IndexedDB) quando o usuário os carrega manualmente */
export const MODEL_FILES=[["vocab.json",/^vocab.*\.json$/i],["preprocessor_config.json",/^preprocessor_config.*\.json$/i],["config.json",/^config.*\.json$/i],["onnx/model_q4.onnx",/^model_q4.*\.onnx$/i]];
export const IDB={db:null,open(){return this.db||(this.db=new Promise((res,rej)=>{const r=indexedDB.open("fala-canada",1);r.onupgradeneeded=()=>r.result.createObjectStore("model");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
  async tx(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction("model",mode);const q=fn(t.objectStore("model"));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
  get(k){return this.tx("readonly",s=>s.get(k))},put(k,v){return this.tx("readwrite",s=>s.put(v,k))},clear(){return this.tx("readwrite",s=>s.clear())}};
export async function localModel(){try{const o={};for(const [k] of MODEL_FILES){const v=await IDB.get(k);if(!v)return null;o[k]=v}return o}catch(_){return null}}
export async function localModelStatus(){const o={};for(const [k] of MODEL_FILES){try{const v=await IDB.get(k);o[k]=v?v.size:0}catch(_){o[k]=0}}return o}
/* mensagem clara quando o reconhecedor não baixa */
export function phErrMsg(e){const m=String(e&&e.message||e);const h=(m.match(/^(?:NET|HTTP \d+) (.+)/)||[])[1];
  if(h||/fetch|network|import|load/i.test(m))return `Não consegui baixar o reconhecedor de sons${h?` (o site ${h} não respondeu ou foi bloqueado)`:""}. Causas comuns: bloqueador de anúncios ou extensão de privacidade, antivírus com proteção web, rede de empresa ou escola, ou o arquivo aberto dentro de outro aplicativo em vez do Chrome/Edge. Em Ajustes › Diagnóstico de conexão você descobre o que está bloqueado e pode carregar o modelo manualmente.`;
  return "Falha no reconhecedor de sons: "+m}
/* porta local (sem worker): mesma interface de mensagens */
export function inlinePort(onMsg){const port={onmessage:null,postMessage:d=>setTimeout(()=>onMsg({data:d}))};
  return{postMessage:d=>setTimeout(()=>port.onmessage&&port.onmessage({data:d})),port}}
export const Phonemes={worker:null,inline:false,ready:false,loading:null,seq:0,pending:new Map(),listeners:new Set(),
  onProgress(fn){this.listeners.add(fn);return()=>this.listeners.delete(fn)},
  handle(m){if(m.type==="progress"){this.listeners.forEach(f=>f(m.t?m.l/m.t:0,m.l,m.t));return}
    const p=this.pending.get(m.id);if(!p)return;this.pending.delete(m.id);m.type==="error"?p.rej(new Error(m.message)):p.res(m)},
  startInline(){const ip=inlinePort(e=>this.handle(e.data));phonemeEngine(ip.port,()=>import("@huggingface/transformers"),ORT_BASE());this.worker=ip;this.inline=true},
  start(){if(this.worker)return;
    try{const w=new Worker(new URL("./phoneme.worker.ts",import.meta.url),{type:"module",name:"fonemas"});
      w.postMessage({type:"init",ortBase:ORT_BASE()});
      w.onmessage=e=>this.handle(e.data);
      w.onerror=e=>{e.preventDefault&&e.preventDefault();console.warn("worker falhou, usando a página",e.message);w.terminate();
        const waiting=[...this.pending.entries()];this.worker=null;this.startInline();
        for(const [id,p] of waiting)if(p.msg)this.worker.postMessage({...p.msg,id})};
      this.worker=w}catch(e){this.startInline()}},
  call(msg,transfer){this.start();const id=++this.seq;return new Promise((res,rej)=>{
    /* guarda a mensagem (sem transferir o buffer) para poder repetir no modo local se o worker falhar */
    const keep=msg.type==="load"?msg:null;this.pending.set(id,{res,rej,msg:keep});this.worker.postMessage({...msg,id},this.inline?undefined:(transfer||[]))})},
  load(){if(this.ready)return Promise.resolve();if(this.loading)return this.loading;
    this.loading=localModel().then(local=>this.call({type:"load",base:HF_BASE,model:PH_MODEL,local})).then(()=>{this.ready=true;this.listeners.forEach(f=>f(1))}).catch(e=>{this.loading=null;throw e});return this.loading},
  async recognize(samples){await this.load();const parts=splitAudio(samples);const out=[];
    for(const p of parts){const r=await this.call({type:"infer",samples:p},[p.buffer]);if(r.ipa)out.push(r.ipa)}
    return out.join(" ").replace(/\s+/g," ").trim()}};
/* corta áudio longo em trechos de até ~20 s, nos pontos mais silenciosos */
export function splitAudio(x){const SR=16000,MAX=20*SR,out=[];let start=0;
  while(x.length-start>MAX){const a=start+16*SR,b=Math.min(start+MAX,x.length);let best=a,bestE=1e9;
    for(let i=a;i<b-1600;i+=800){let e=0;for(let j=i;j<i+1600;j++)e+=x[j]*x[j];if(e<bestE){bestE=e;best=i+800}}
    out.push(x.slice(start,best));start=best}
  out.push(x.slice(start));return out}
/* fluência medida no áudio (sem transcrição): tempo de fala, pausas, velocidade */
export function fluency(x,ipa){const SR=16000,F=480,n=Math.floor(x.length/F),en=[];for(let i=0;i<n;i++){let e=0;for(let j=i*F;j<(i+1)*F;j++)e+=x[j]*x[j];en.push(Math.sqrt(e/F))}
  const sorted=[...en].sort((a,b)=>a-b);const thr=Math.max(0.01,sorted[Math.floor(n*.9)]*.18);
  let speech=0,pauses=0,longest=0,run=0,started=false;for(const v of en){if(v>thr){speech++;if(started&&run*F/SR>=.6){pauses++;longest=Math.max(longest,run*F/SR)}run=0;started=true}else if(started)run++}
  const speechSec=speech*F/SR,phon=ipa?ipa.split(" ").length:0;
  return{dur:+(x.length/SR).toFixed(1),speech:+speechSec.toFixed(1),pauses,longest:+longest.toFixed(1),rate:speechSec?+(phon/speechSec).toFixed(1):0}}
