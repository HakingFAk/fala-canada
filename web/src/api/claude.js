import { PRICE } from "../config";
import { LNAME } from "../content/data.js";
import { L } from "../core/dom.js";
import { S, save } from "../core/state.js";
import { ApiError, hasSession, messages } from "./client";
import { micError } from "../speech/recorder.js";
/* ---- 4.1 Claude (pelo servidor do app: a chave da Claude nunca chega ao navegador) ---- */
const FALLBACK_BETA="server-side-fallback-2026-07-01";
/* user: texto único ou a lista de turnos da conversa; opt.model troca o modelo só neste pedido */
export async function callClaude(system,user,schema,effort,opt={}){
  if(!hasSession())throw{code:"nokey"};
  const model=opt.model||S.model;const params={model,max_tokens:16000,system:[{type:"text",text:system,cache_control:{type:"ephemeral"}}],
    messages:Array.isArray(user)?user:[{role:"user",content:user}],output_config:{effort:effort||S.effort,format:{type:"json_schema",schema}}};
  let r;
  if(opt.model||model==="claude-haiku-5-5")r=await messages(params);
  else{try{r=await messages({...params,betas:[FALLBACK_BETA],fallbacks:"default"})}
    catch(e){if(e instanceof ApiError&&e.status===400&&/fallback|beta/i.test(e.code+" "+e.message))r=await messages(params);else throw e}}
  const p=PRICE[r.model]||PRICE[model]||[4,20];const u=r.usage||{};
  const c=((u.input_tokens||0)+(u.cache_creation_input_tokens||0)*1.25+(u.cache_read_input_tokens||0)*.1)/1e6*p[0]+(u.output_tokens||0)/1e6*p[1];
  S.cost+=c;S.costTotal+=c;save("costTotal");updCost();
  if(r.stop_reason==="refusal")throw{code:"refusal"};
  if(r.stop_reason==="max_tokens")throw{code:"max_tokens"};
  const txt=(r.content||[]).filter(b=>b.type==="text").map(b=>b.text).join("");
  try{return JSON.parse(txt)}catch(e){throw{code:"badjson"}}
}
export function errMsg(e){
  if(e&&e.code==="nokey")return"Para usar a tutora, entre com seu código de convite em Ajustes.";
  if(e instanceof ApiError){
    if(["no_session","bad_session","expired"].includes(e.code))return"Sua sessão terminou. Entre de novo com seu código de convite em Ajustes.";
    return e.message;
  }
  if(e&&e.code==="refusal")return"O modelo não quis responder esta mensagem. Reformule e tente de novo.";
  if(e&&e.code==="max_tokens")return"A resposta ficou longa demais. Tente de novo.";
  if(e&&e.code==="badjson")return"Resposta inesperada do modelo. Tente de novo.";
  if(e&&e.name&&/NotAllowed|NotFound|NotReadable/.test(e.name))return micError(e);
  return"Algo deu errado: "+(e&&e.message||e);
}
export function updCost(){document.querySelectorAll(".cost").forEach(el=>el.textContent=S.cost<0.01?"menos de US$ 0,01":"≈ US$ "+S.cost.toFixed(2).replace(".",","))}
/* Esquemas de saída e instruções da tutora */
export const PRON_ITEM={type:"object",additionalProperties:false,required:["word","expected_ipa","heard_ipa","tip_pt"],properties:{word:{type:"string"},expected_ipa:{type:"string"},heard_ipa:{type:"string"},tip_pt:{type:"string"}}};
export const CONV_SCHEMA={type:"object",additionalProperties:false,required:["understood","understood_confidence","pronunciation","pronunciation_score","grammar_ok","correction_pt","better","reply","reply_pt"],properties:{
  understood:{type:"string"},understood_confidence:{type:"string",enum:["high","medium","low"]},pronunciation:{type:"array",items:PRON_ITEM},
  pronunciation_score:{type:"integer"},grammar_ok:{type:"boolean"},correction_pt:{type:"string"},better:{type:"string"},reply:{type:"string"},reply_pt:{type:"string"}}};
export const OPEN_SCHEMA={type:"object",additionalProperties:false,required:["reply","reply_pt"],properties:{reply:{type:"string"},reply_pt:{type:"string"}}};
export const REPEAT_SCHEMA={type:"object",additionalProperties:false,required:["score","passed","issues","feedback_pt"],properties:{score:{type:"integer"},passed:{type:"boolean"},issues:{type:"array",items:PRON_ITEM},feedback_pt:{type:"string"}}};
export const GEN_SCHEMA={type:"object",additionalProperties:false,required:["sentences"],properties:{sentences:{type:"array",items:{type:"object",additionalProperties:false,required:["text","pt","focus_pt"],properties:{text:{type:"string"},pt:{type:"string"},focus_pt:{type:"string"}}}}}};
export const REPORT_SCHEMA={type:"object",additionalProperties:false,required:["cefr","exam_estimate","summary_pt","recurring_errors","pronunciation_focus","next_step_pt"],properties:{cefr:{type:"string"},exam_estimate:{type:"string"},summary_pt:{type:"string"},recurring_errors:{type:"array",items:{type:"string"}},pronunciation_focus:{type:"array",items:{type:"string"}},next_step_pt:{type:"string"}}};
export const EVAL_SCHEMA={type:"object",additionalProperties:false,required:["level","score_label","summary_pt","criteria","errors","pronunciation","improve","model_answer"],properties:{level:{type:"integer"},score_label:{type:"string"},summary_pt:{type:"string"},
  criteria:{type:"array",items:{type:"object",additionalProperties:false,required:["name","comment"],properties:{name:{type:"string"},comment:{type:"string"}}}},
  errors:{type:"array",items:{type:"object",additionalProperties:false,required:["excerpt","fix","why"],properties:{excerpt:{type:"string"},fix:{type:"string"},why:{type:"string"}}}},
  pronunciation:{type:"array",items:PRON_ITEM},improve:{type:"array",items:{type:"string"}},model_answer:{type:"string"}}};
export const ITEMS_SCHEMA={type:"object",additionalProperties:false,required:["items"],properties:{items:{type:"array",items:{type:"object",additionalProperties:false,required:["lv","script","doc","q","o","ex"],properties:{lv:{type:"string",enum:["A2","B1","B2","C1"]},script:{type:"array",items:{type:"string"}},doc:{type:"string"},q:{type:"string"},o:{type:"array",items:{type:"string"}},ex:{type:"string"}}}}}};
export const PHONE_NOTE="The learner's audio was converted by an acoustic phoneme recognizer (wav2vec2, eSpeak IPA phoneme set) into the IPA phonemes they actually produced. It has no dictionary and no language model: nothing was transcribed into words and nothing was auto-corrected. There are no word boundaries, and the recognizer can add or drop a sound here and there.";
export const SYS_TUTOR=`You are a language tutor and role-play partner for a Brazilian Portuguese speaker who is preparing to live in Canada and to take Canadian immigration language exams (English: CELPIP-General or IELTS General Training; French: TEF Canada or TCF Canada).

How spoken turns reach you: ${PHONE_NOTE}

For a spoken turn:
1. Work out the words the learner most likely intended, using the phonemes and the conversation so far. Write them in "understood" with normal spelling, keeping the learner's own word choice, grammar and word order (do not fix grammar there).
2. Compare the phonemes with the standard pronunciation of those words in the target variety (Canadian English, or Canadian French where Québec pronunciation is acceptable). List in "pronunciation" only real, audible errors a teacher would correct (wrong vowel, missing or wrong nasal vowel, th, h, r, final consonants, an added vowel at the end of a word, u/ou in French, etc.), with the IPA you expected, the IPA you heard and a short tip in Brazilian Portuguese. Ignore what looks like recognizer noise and acceptable accent features. Give "pronunciation_score" from 0 to 100 for how intelligible and accurate the turn was.
3. If you cannot tell what the learner meant, set "understood_confidence" to "low" and, in character, ask them to repeat.

For a typed turn, the learner's text is given as typed: leave "pronunciation" empty and set "pronunciation_score" to -1.

For every learner turn, check grammar, vocabulary, register (tu/vous, formal/informal for the situation), anglicisms and Portuguese-influenced mistakes in "understood". If anything should change, set "grammar_ok" to false, explain each mistake briefly in Brazilian Portuguese in "correction_pt", and give the whole corrected, natural Canadian version in "better". If it was correct, set "grammar_ok" to true, "better" to "" and put a short compliment or a more natural alternative in "correction_pt".

Then reply in character, in the target language only, in 1 to 3 short sentences adapted to the learner's CEFR level, behaving like the real person in Canada would (realistic procedures), and end with a question or the next step so the conversation continues. Put a Brazilian Portuguese translation of your reply in "reply_pt". Never switch the conversation language.

Canadian style, in "reply" and "better": sound like a real Canadian, not American or British. In English use Canadian spelling (colour, centre, cheque, licence as a noun, travelled, but -ize: organize, realize) and everyday Canadian words where natural (washroom, toque, loonie/toonie, pop, postal code, grade 9, the bill, lineup); be polite and indirect ("Would you mind…", "Sorry, could I just…", "No worries", "You bet"). In French use Québec usage: tutoiement between equals and in shops, vous with officials and in interviews; courriel, fin de semaine, magasiner, stationnement, cellulaire, dépanneur, déjeuner/dîner/souper; "Bienvenue" for "you're welcome"; Québec number formats (12,50 $, 13 h 30). Keep it standard enough for TEF/TCF; do not overuse slang.`;
export const sysRepeat=()=>`You check a Brazilian learner's pronunciation of one target sentence in ${LNAME[L()]}. ${PHONE_NOTE} Compare the phonemes with the standard pronunciation of the target sentence (Canadian variety). Report only real, audible errors a teacher would correct, ignoring recognizer noise and acceptable accent. "passed" is true when the sentence is clearly intelligible and has no serious error. Write tips and feedback in Brazilian Portuguese.`;
export async function checkPronunciation(target,ipa){return callClaude(sysRepeat(),`Target sentence: "${target}"\nLearner's phonemes: /${ipa}/`,REPEAT_SCHEMA,"low")}
