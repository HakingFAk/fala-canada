import { S } from "./state.js";
/* utilidades de DOM e de idioma usadas por todas as telas */
export { esc } from "./html";
export const $=s=>document.querySelector(s);
export const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export const L=()=>S.lang, T=it=>it[S.lang==="en"?0:1];
