import { render } from "../app.js";
import { L } from "../core/dom.js";
import { S } from "../core/state.js";
import { Avatar } from "../ui/avatar.js";
import { pararVoz, tocarVoz, vozUrl } from "./voz";
/* ---- 4.4 Voz da tutora (síntese do navegador) ---- */
/* alguns navegadores (ex.: Brave com proteção contra rastreamento) não têm voz: o app segue funcionando sem áudio */
export const HAS_TTS=typeof window!=="undefined"&&"speechSynthesis" in window&&typeof SpeechSynthesisUtterance!=="undefined";
export let voices=[];export function loadVoices(){try{voices=HAS_TTS?(speechSynthesis.getVoices()||[]):[]}catch(e){voices=[]}}loadVoices();if(HAS_TTS)try{speechSynthesis.onvoiceschanged=()=>{loadVoices();if(S.view==="ajustes")render()}}catch(e){}
export const MALE=/guy|liam|andrew|brian|christopher|eric|roger|steffan|ryan|william|daniel|thomas|antoine|jean|thierry|nicolas|henri|paul|claude|r[ée]mi|louis|f[ée]lix|male|homme|man\b/i;
export const FEMALE=/clara|aria|jenny|michelle|emma|sonia|libby|sylvie|am[ée]lie|chantal|denise|eloise|vivienne|female|femme|woman|samantha|karen|moira/i;
export const voicesFor=l=>voices.filter(v=>(v.lang||"").toLowerCase().replace("_","-").startsWith(l));
export const isCA=v=>/-ca$/i.test((v.lang||"").replace("_","-"))||/canad|qu[ée]bec/i.test(v.name);
/* escolha da voz: sotaque (Canadá > EUA > Reino Unido > outros) + qualidade (vozes naturais/neurais) */
export const V_QUAL=/natural|neural|online|premium|enhanced|melhorad|aprimorad|siri|wavenet|studio|journey/i;
export const V_JUNK=/espeak|compact|eloquence|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|\bfred\b|junior|ralph|kathy|grandma|grandpa|rocko|shelley|\breed\b|sandy|\bflo\b/i;
export const V_LOC={en:{ca:100,us:75,gb:40},fr:{ca:100,fr:60},pt:{br:100,pt:30}};
export const vLoc=v=>((v.lang||"").toLowerCase().replace("_","-").split("-")[1]||"");
export function vScore(v,l,g){let s=(V_LOC[l]||{})[vLoc(v)]||10;if(l!=="pt"&&/canad|qu[ée]bec/i.test(v.name))s=Math.max(s,100);
  if(V_QUAL.test(v.name))s+=45;else if(/google/i.test(v.name))s+=25;if(v.localService===false)s+=8;if(V_JUNK.test(v.name))s-=200;if(g&&g.test(v.name))s+=15;return s}
export const rankVoices=(Lv,l,g)=>[...Lv].sort((a,b)=>vScore(b,l,g)-vScore(a,l,g));
export const accentPT=v=>({ca:"Canadá",us:"EUA",gb:"Reino Unido",au:"Austrália",in:"Índia",ng:"Nigéria",ie:"Irlanda",za:"África do Sul",fr:"França",be:"Bélgica",ch:"Suíça",br:"Brasil",pt:"Portugal"})[vLoc(v)]||"";
export function pickVoice(l,alt){const Lv=voicesFor(l);const ch=Lv.find(v=>v.name===S.voice[l]);const main=ch||rankVoices(Lv,l,S.male?MALE:FEMALE)[0]||null;
  if(!alt)return main;const g=S.male?FEMALE:MALE;const r=rankVoices(Lv,l,g).filter(v=>v!==main&&vLoc(v)===vLoc(main||v));return r.find(v=>g.test(v.name))||r[0]||main}
/* fala um texto no idioma de estudo: gravação da aula quando existe, voz do aparelho no resto */
export function speak(text,slow,onend,alt){if(!text){onend&&onend();return}stopSpeech();const url=vozUrl(L(),text,!!alt);
  if(!url){speakTTS(text,slow,onend,alt);return}
  tocarVoz(url,{rate:(slow?.8:1)*S.rate,inicio:()=>{if(!alt)Avatar.set(true)}}).then(r=>{if(r==="parou")return;if(r==="erro"){speakTTS(text,slow,onend,alt);return}Avatar.set(false);onend&&onend()})}
export function speakTTS(text,slow,onend,alt){if(!HAS_TTS){onend&&onend();return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=L()==="en"?"en-CA":"fr-CA";const v=pickVoice(L(),alt);if(v){u.voice=v;u.lang=v.lang.replace("_","-")}if(alt&&v&&v===pickVoice(L()))u.pitch=.88;u.rate=(slow?.8:1)*S.rate;
  u.onstart=()=>{if(!alt)Avatar.set(true)};const fin=()=>{Avatar.set(false);onend&&onend()};u.onend=fin;u.onerror=fin;speechSynthesis.speak(u)}
export function stopSpeech(){pararVoz();try{speechSynthesis.cancel()}catch(e){}Avatar.set(false)}
