/* ======================================================================
   3. ESTADO E ARMAZENAMENTO (localStorage, prefixo fc_)
   ====================================================================== */
export const store={get(k,d){try{const v=localStorage.getItem("fc_"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem("fc_"+k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem("fc_"+k)}catch(e){}}};
export const PERSIST=["lang","model","effort","level","voice","male","rate","opts","errors","scen","goal","examDate","lessons","srs","days","tlog","pron","est","turns","costTotal","onb","guia"];
export const DEF={lang:"en",model:"claude-opus-5-5",effort:"low",level:"B1",voice:{en:"",fr:"",pt:""},male:false,rate:1,opts:{fix:true,rep:true,tr:false,auto:true},errors:[],scen:"landing",
  goal:{en:"fsw",fr:"frdraw"},examDate:"",lessons:{en:{},fr:{}},srs:{en:{},fr:{}},days:[],tlog:{d:"",k:[]},pron:[],est:{en:{},fr:{}},turns:{en:0,fr:0},costTotal:0,onb:false,guia:{en:{},fr:{}}};
/* cópia profunda simples (structuredClone não existe em Safari antigo) */
export const clone=v=>JSON.parse(JSON.stringify(v));
export const S={...Object.fromEntries(PERSIST.map(k=>[k,store.get(k,clone(DEF[k]))])),view:"inicio",msgs:[],busy:false,cost:0,pr:{list:null,i:0},mod:null,modTab:"frases",provaTab:"info",revTab:"cartoes",sim:null};
/* segurança: versões antigas guardavam a chave da Claude no navegador; apaga qualquer resto */
store.del("key");try{sessionStorage.removeItem("fc_key")}catch(e){}
export const save=(...ks)=>ks.forEach(k=>store.set(k,S[k]));
export const today=()=>new Date().toISOString().slice(0,10);
export function markDay(kind){const d=today();if(!S.days.includes(d)){S.days.push(d);S.days=S.days.slice(-400)}if(kind){if(S.tlog.d!==d)S.tlog={d,k:[]};if(!S.tlog.k.includes(kind))S.tlog.k.push(kind)}save("days","tlog")}
export const doneToday=k=>S.tlog.d===today()&&S.tlog.k.includes(k);
export function streak(){const set=new Set(S.days);let n=0;const d=new Date();if(!set.has(d.toISOString().slice(0,10)))d.setDate(d.getDate()-1);while(set.has(d.toISOString().slice(0,10))){n++;d.setDate(d.getDate()-1)}return n}
export function addError(e){S.errors.unshift({lang:S.lang,date:Date.now(),...e});S.errors=S.errors.slice(0,400);save("errors");const key="er:"+e.better;if(!e.pron&&!S.srs[S.lang][key]){S.srs[S.lang][key]={b:0,due:Date.now()+36e5,front:e.mine,back:e.better,note:e.why};save("srs")}}
export function addPron(score){S.pron.push({d:today(),lang:S.lang,s:score});S.pron=S.pron.slice(-300);save("pron")}
export function setEst(sk,lvl,src){S.est[S.lang][sk]={lvl,src,d:today()};save("est")}

/* Valida um valor vindo de uma cópia de segurança importada: mesmo tipo do padrão e valores conhecidos. */
const ENUMS={lang:["en","fr"],model:["claude-opus-5-5","claude-sonnet-5-5","claude-haiku-5-5"],effort:["low","medium","high"],level:["A1","A2","B1","B2","C1","C2"]};
export function validImport(k,v){const d=DEF[k];if(v===undefined||v===null)return false;
  if(Array.isArray(d)!==Array.isArray(v))return false;if(typeof d!==typeof v)return false;
  if(ENUMS[k]&&!ENUMS[k].includes(v))return false;if(typeof v==="string"&&v.length>200)return false;
  try{if(JSON.stringify(v).length>2e6)return false}catch(e){return false}return true}
