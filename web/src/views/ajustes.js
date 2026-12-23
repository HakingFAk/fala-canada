import { errMsg } from "../api/claude.js";
import { health } from "../api/client";
import { accountPanelHTML, bindAccountPanel, bindOwnerPanel, ownerPanelHTML } from "./account";
import { bindInstall, installPanelHTML } from "../pwa/install";
import { render } from "../app.js";
import { API_BASE, HF_BASE, PH_MODEL } from "../config";
import { LPT } from "../content/data.js";
import { $, L, esc } from "../core/dom.js";
import { DEF, PERSIST, S, clone, save, store, today, validImport } from "../core/state.js";
import { IDB, MODEL_FILES, Phonemes, localModelStatus } from "../speech/phonemes.js";
import { captureSpeech } from "../speech/recorder.js";
import { FEMALE, MALE, accentPT, isCA, pickVoice, rankVoices, speak, speakTTS, stopSpeech, voices, voicesFor } from "../speech/voice.js";
import { IC, bindPh, phBanner } from "../ui/helpers.js";
import { toast } from "../ui/toast";
import { Narr, PT_MALE, ptVoice } from "../video/player.js";
/* ---------------- 6.7 Ajustes ---------------- */
/* testa cada site de que o app precisa */
export async function runDiag(){const out=$("#dout");const b=$("#dgo");b.disabled=true;
  const inFrame=(()=>{try{return window.top!==window}catch(_){return true}})();const ua=navigator.userAgent;
  const browser=/Edg\//.test(ua)?"Microsoft Edge":/OPR\//.test(ua)?"Opera":/Chrome\//.test(ua)?"Chrome":/Firefox\//.test(ua)?"Firefox":/Safari\//.test(ua)?"Safari":"outro";
  const timed=(p,ms=20000)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error("sem resposta em 20 s")),ms))]);
  const base=HF_BASE+"/"+PH_MODEL+"/resolve/main/";
  const tests=[
    ["Servidor da tutora ("+(API_BASE?new URL(API_BASE).host:"não configurado")+")",async()=>{return await timed(health())?"acessível":"sem resposta"}],
    ["Motor do reconhecedor (este site)",async()=>{const r=await timed(fetch(new URL("ort/ort-wasm-simd-threaded.mjs",document.baseURI),{cache:"no-store"}));return r.ok?"acessível":"HTTP "+r.status}],
    ["Modelo (huggingface.co)",async()=>{const r=await timed(fetch(base+"config.json",{cache:"no-store"}));return r.ok?"acessível":"HTTP "+r.status}],
    ["Arquivo grande do modelo (servidor de arquivos do Hugging Face)",async()=>{const c=new AbortController();const r=await timed(fetch(base+"onnx/model_q4.onnx",{signal:c.signal,cache:"no-store"}));const h=(()=>{try{return new URL(r.url).host}catch(_){return""}})();c.abort();return r.ok?"acessível"+(h?" ("+h+")":""):"HTTP "+r.status}]];
  const rows=tests.map(([n])=>[n,"testando…",""]);
  const draw=()=>{out.innerHTML=`<p class="src">Navegador: ${browser} · aberto como ${esc(location.protocol.replace(":",""))}${inFrame?" · <b>dentro de outro aplicativo</b>":""} · ${navigator.onLine?"online":"sem internet"}</p>
    <div class="tbl"><table><tbody>${rows.map(r=>`<tr><td>${esc(r[0])}</td><td>${r[2]==="ok"?'<span class="chip ok">'+esc(r[1])+"</span>":r[2]==="no"?'<span class="chip no">bloqueado</span> <span class="src">'+esc(r[1])+"</span>":esc(r[1])}</td></tr>`).join("")}</tbody></table></div>`};
  draw();
  await Promise.all(tests.map(async([,fn],i)=>{try{rows[i][1]=await fn();rows[i][2]=/^acess/.test(rows[i][1])?"ok":"no"}catch(e){rows[i][1]=String(e&&e.message||e);rows[i][2]="no"}draw()}));
  const tips=[];
  if(inFrame)tips.push("O app está aberto dentro de outro aplicativo, que pode bloquear downloads e o microfone. Abra o link direto no Chrome, no Edge ou no Safari.");
  if(browser==="Safari"||browser==="Firefox")tips.push("Use o Chrome ou o Edge: o reconhecedor e o microfone foram testados neles.");
  if(rows[2][2]==="no"||rows[3][2]==="no")tips.push("O Hugging Face está bloqueado. Desative o bloqueador de anúncios ou a extensão de privacidade para este arquivo, pause a proteção web do antivírus, teste em outra rede (por exemplo, o roteador do celular) ou use “Carregar o reconhecedor manualmente” abaixo.");
  if(rows[1][2]==="no")tips.push("Os arquivos do reconhecedor não carregaram deste site. Recarregue a página; se continuar, limpe os dados do site no navegador.");
  if(rows[0][2]==="no")tips.push("O servidor da tutora não respondeu: a tutora de IA não consegue responder agora. Confira a internet ou libere o endereço do servidor no bloqueador, no antivírus ou na rede.");
  if(!tips.length)tips.push("Todos os sites responderam. Se o erro voltar, clique em “Tentar de novo”: o download de 240 MB pode ter caído no meio. Uma conexão estável ajuda.");
  out.insertAdjacentHTML("beforeend",tips.map(t=>`<p class="note ${rows.some(r=>r[2]==="no")||inFrame?"warn":"good"}">${esc(t)}</p>`).join(""));b.disabled=false}
export function vAjustes(){const Lv=voicesFor(L());const cur=pickVoice(L());
  return `<section class="stack"><h1>Ajustes</h1></section>
  ${installPanelHTML()}
  ${accountPanelHTML()}
  <section class="panel"><h2>Voz das aulas</h2><p class="lede">As vídeo-aulas, as frases e os diálogos têm voz gravada: a professora explica em português e diz as frases em ${LPT[L()]}. A voz foi criada por inteligência artificial.</p>
   <label class="row" style="gap:8px;flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="grav" style="margin-top:4px;flex:none" ${S.gravada?"checked":""}> Usar a voz gravada nas aulas (recomendado)</label>
   <div class="row"><button class="btn" id="gpt">${IC.spk}Ouvir a professora</button><button class="btn" id="gtl">${IC.spk}Ouvir em ${LPT[L()]}</button></div>
   <label class="f" for="rate">Velocidade: <span id="rv">${S.rate.toFixed(2)}×</span><input type="range" id="rate" min="0.6" max="1.3" step="0.05" value="${S.rate}"></label></section>
  <section class="panel"><h2>Voz do aparelho</h2><p class="lede">Usada onde a fala é criada na hora: a ligação com a Clara, as mensagens e os vídeos completos feitos pela tutora. O app escolhe sozinho a voz mais natural do seu aparelho e o sotaque mais próximo do canadense${L()==="en"?": se não houver inglês do Canadá, usa o dos <b>EUA</b>, que tem pronúncia quase igual":": o francês do <b>Canadá</b> (Québec) quando existir; senão, o da França"}.</p>
   ${Lv.some(isCA)?`<p class="note good">✓ Seu aparelho tem voz do Canadá.</p>`:`<details class="vhelp"><summary>Como ter vozes mais naturais${L()==="fr"?" e o francês do Canadá":""}</summary><ul class="tips">
     <li><b>Android (Samsung e outros):</b> Configurações → Gerenciamento geral → Idioma → <b>Saída de conversão de texto em voz</b> → Mecanismo preferencial: <b>Serviços de fala do Google</b>. Depois, na engrenagem ⚙ → Instalar dados de voz → ${L()==="en"?"Inglês (Estados Unidos)":"Francês (Canadá)"} e Português (Brasil). A voz do Samsung costuma soar mais robótica.</li>
     <li><b>iPhone:</b> Ajustes → Acessibilidade → Conteúdo Falado → Vozes → ${L()==="en"?"Inglês":"Francês (Canadá)"} → baixe uma voz <b>Melhorada</b> ou <b>Premium</b>. Faça o mesmo em Português (Brasil).</li>
     <li><b>Computador:</b> no <b>Microsoft Edge</b> aparecem vozes neurais do Canadá: Clara e Liam em inglês; Sylvie, Antoine, Jean e Thierry em francês.</li></ul></details>`}
   <label class="row" style="gap:8px;flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="male" style="margin-top:4px;flex:none" ${S.male?"checked":""}> Usar voz masculina (a tutora Clara usa voz feminina por padrão)</label>
   <div class="row" style="align-items:flex-end"><label class="f grow" for="vsel">Voz<select id="vsel">${Lv.length?rankVoices(Lv,L(),S.male?MALE:FEMALE).map((v,k)=>`<option value="${esc(v.name)}" ${cur&&cur.name===v.name?"selected":""}>${esc(v.name)}${accentPT(v)&&!/\(|estados|reino|austr|[ií]ndia|nig[ée]r|canad|brasil|portugal|fran[cç]|united|kingdom|us english|uk english/i.test(v.name)?" · "+accentPT(v):""}${k===0?" (recomendada)":""}</option>`).join(""):'<option value="">Nenhuma voz encontrada</option>'}</select></label><button class="btn" id="vtest">${IC.spk}Testar</button></div>
   <div class="row" style="align-items:flex-end"><label class="f grow" for="psel">Voz em português<select id="psel">${(()=>{const P=voices.filter(v=>/^pt/i.test(v.lang||""));const pc=ptVoice();return P.length?rankVoices(P,"pt",S.male?PT_MALE:null).map((v,k)=>`<option value="${esc(v.name)}" ${pc&&pc.name===v.name?"selected":""}>${esc(v.name)}${k===0?" (recomendada)":""}</option>`).join(""):'<option value="">Nenhuma voz em português</option>'})()}</select></label><button class="btn" id="ptest">${IC.spk}Testar</button></div></section>
  <section class="panel"><h2>Microfone e reconhecedor de sons</h2><p class="lede">Sua voz é analisada <b>no próprio aparelho</b>. O app identifica os sons que você fez, sem corrigir nada, e envia só esses sons para a tutora. O áudio não sai daqui. Vale para Pronúncia, lições e provas. Na ligação com a Clara, você escolhe entre este modo e o reconhecimento do navegador.</p>
   <div class="row"><button class="btn mic" id="mt">${IC.mic}Testar microfone</button><span class="src" id="mtst">Grave uma frase curta para ver os sons que o app ouve.</span></div><div class="meterbar l"><i id="lvl"></i></div><div id="mtout"></div>${phBanner()}
   <p class="src">Dica: use fone de ouvido com microfone, para o microfone não captar a voz da tutora.</p></section>
  <section class="panel"><h2>Seu progresso</h2><p class="lede">Fica guardado só neste aparelho. Salve uma cópia para não perder ao trocar de celular ou limpar o navegador. O convite não vai na cópia.</p>
   <div class="row"><button class="btn" id="bkexp">Salvar cópia do progresso</button><label class="btn" for="bkimp" style="cursor:pointer">Restaurar cópia</label><input type="file" id="bkimp" accept=".json,application/json" class="sr-only"></div>
   <div id="wipe"><button class="btn ghost danger" id="wipebtn">Apagar todo o progresso</button></div></section>
  <section class="panel"><details class="more"><summary>Opções avançadas</summary><p class="src">Você não precisa mexer aqui no dia a dia. Use se algo não funcionar.</p>
  <div class="stack adv"><h3>Tutora de IA</h3>
   <p class="lede">O uso da IA é pago pelo dono do app, e cada pessoa tem um limite por dia. Modelos mais baratos deixam o limite render mais.</p>
   <div class="row" style="align-items:flex-end"><label class="f" for="model" style="min-width:260px">Modelo<select id="model">${[["claude-opus-5-5","Claude Opus 5.5 — melhor qualidade (US$ 4 / 20 por milhão de tokens)"],["claude-sonnet-5-5","Claude Sonnet 5.5 — bom e mais barato (US$ 2 / 10)"],["claude-haiku-5-5","Claude Haiku 5.5 — o mais barato (US$ 0,10 / 0,50)"]].map(([v,t])=>`<option value="${v}" ${S.model===v?"selected":""}>${t}</option>`).join("")}</select></label>
    <label class="f" for="effort">Esforço de raciocínio<select id="effort">${[["low","Baixo (mais rápido, recomendado)"],["medium","Médio"],["high","Alto (mais lento e caro)"]].map(([v,t])=>`<option value="${v}" ${S.effort===v?"selected":""}>${t}</option>`).join("")}</select></label></div>
   <p class="src">Uma conversa de 10 falas custa poucos centavos de dólar no Opus 5.5 com esforço baixo. Correções de redação e de fala usam esforço médio.</p></div>
  <div class="stack adv"><h3>Diagnóstico de conexão</h3><p class="lede">Se aparecer “Failed to fetch” ou o reconhecedor não baixar, este teste mostra qual site o seu navegador não consegue acessar.</p>
   <div class="row"><button class="btn" id="dgo">Testar conexões</button></div><div id="dout" class="stack"></div></div>
  <div class="stack adv"><h3>Carregar o reconhecedor manualmente</h3><p class="lede">Use se o download automático for bloqueado. Baixe os 4 arquivos abaixo (de outra rede ou outro navegador, se precisar), depois selecione os 4 aqui. Eles ficam guardados neste navegador e o app passa a funcionar sem acessar o Hugging Face.</p>
   <ol style="margin:0;padding-left:1.3em">${[["vocab.json","vocab.json"],["preprocessor_config.json","preprocessor_config.json"],["config.json","config.json"],["onnx/model_q4.onnx","model_q4.onnx (cerca de 240 MB)"]].map(([f,t])=>`<li><a href="${"https://huggingface.co/onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX/resolve/main/"+f}?download=true" target="_blank" rel="noopener">${t}</a></li>`).join("")}</ol>
   <div class="row"><label class="btn" for="mfiles" style="cursor:pointer">Selecionar os arquivos baixados</label><input type="file" id="mfiles" multiple accept=".json,.onnx" class="sr-only"><button class="btn ghost" id="mclear">Remover arquivos locais</button></div><div id="mstat" class="src"></div></div>
  </details></section>
  ${ownerPanelHTML()}`}
export function aAjustes(){bindPh();bindAccountPanel(render);bindInstall();bindOwnerPanel();
  $("#bkexp").onclick=()=>{const data=Object.fromEntries(PERSIST.map(k=>[k,S[k]]));const url=URL.createObjectURL(new Blob([JSON.stringify({app:"fala-canada",v:2,saved:new Date().toISOString(),data},null,1)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=`fala-canada-progresso-${today()}.json`;document.body.appendChild(a);a.click();a.remove();toast("Cópia salva na pasta de downloads")};
  $("#bkimp").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(j.app!=="fala-canada"||!j.data)throw 0;let n=0;PERSIST.forEach(k=>{if(validImport(k,j.data[k])){S[k]=j.data[k];store.set(k,S[k]);n++}});if(!n)throw 0;render();toast("Progresso restaurado")}catch(x){toast("Este arquivo não é uma cópia do Fala Canadá")}};r.readAsText(f)}
  $("#model").onchange=e=>{S.model=e.target.value;save("model")};$("#effort").onchange=e=>{S.effort=e.target.value;save("effort")};
  $("#male").onchange=e=>{S.male=e.target.checked;S.voice[L()]="";save("male","voice");render()};$("#vsel").onchange=e=>{S.voice[L()]=e.target.value;save("voice")};$("#psel").onchange=e=>{S.voice.pt=e.target.value;save("voice")};
  const PT="Olá! Eu sou a Clara. Nesta aula, você vai aprender frases que vai usar de verdade no Canadá.",TL=L()==="en"?"Hi there! Welcome to Canada. It's pretty cold out today, eh?":"Bonjour ! Bienvenue au Canada. Il fait pas mal froid aujourd'hui, hein ?";
  $("#grav").onchange=e=>{S.gravada=e.target.checked;save("gravada")};
  $("#gpt").onclick=()=>{stopSpeech();Narr.say(PT,{lang:"pt"})};$("#gtl").onclick=()=>{Narr.stop();speak(TL)};
  $("#ptest").onclick=()=>{stopSpeech();Narr.stop();Narr.tts(PT,{lang:"pt"})};$("#vtest").onclick=()=>{Narr.stop();speakTTS(TL)};
  $("#rate").oninput=e=>{S.rate=+e.target.value;$("#rv").textContent=S.rate.toFixed(2)+"×";save("rate")};
  const mt=$("#mt");mt.onclick=async()=>{try{const cap=await captureSpeech({btn:mt,status:$("#mtst"),level:$("#lvl")},{auto:true,noKey:true});if(!cap)return;$("#mtst").textContent="Microfone funcionando.";
      $("#mtout").innerHTML=`<p>Sons ouvidos: <span class="ipa">/${esc(cap.ipa)}/</span></p><p class="src">${cap.flu.speech}s de fala · ${cap.flu.rate} sons por segundo</p><button class="btn ghost" data-play="${cap.audio}">${IC.play}Ouvir a gravação</button>`}catch(e){$("#mtout").innerHTML=`<div class="note bad">${esc(errMsg(e))}</div>`}};
  $("#dgo").onclick=runDiag;
  const showM=async()=>{const st=await localModelStatus();const n=Object.values(st).filter(Boolean).length;const ms=$("#mstat");if(!ms)return;
    ms.innerHTML=MODEL_FILES.map(([k])=>`${st[k]?"✓":"–"} ${k.replace("onnx/","")}${st[k]?` (${st[k]>1e6?Math.round(st[k]/1e6)+" MB":Math.max(1,Math.round(st[k]/1e3))+" KB"})`:""}`).join(" · ")+(n===4?" — <b>modelo local pronto</b>":n?" — faltam arquivos":"")};
  showM();
  $("#mfiles").onchange=async e=>{const fs=[...e.target.files];const out=$("#mstat");const bad=[];
    try{for(const f of fs){const m=MODEL_FILES.find(([,re])=>re.test(f.name));if(!m){bad.push(f.name);continue}
        if(m[0].endsWith(".onnx")&&f.size<1e8){bad.push(f.name+" (incompleto)");continue}
        out.textContent="Guardando "+f.name+"…";await IDB.put(m[0],f)}
      if(!Phonemes.ready){Phonemes.loading=null;if(Phonemes.worker&&!Phonemes.inline)Phonemes.worker.terminate();Phonemes.worker=null;Phonemes.inline=false}
      await showM();if(bad.length)out.insertAdjacentHTML("beforeend",`<br>Ignorados: ${esc(bad.join(", "))}`)}
    catch(err){out.textContent="Não consegui guardar os arquivos neste navegador: "+(err&&err.message||err)}e.target.value=""};
  $("#mclear").onclick=async()=>{try{await IDB.clear()}catch(_){}showM()};
  $("#wipebtn").onclick=()=>{$("#wipe").innerHTML='<span class="row">Apagar todo o progresso deste aparelho? Não dá para desfazer. <button class="btn" id="wno">Cancelar</button><button class="btn mic" id="wyes">Apagar</button></span>';$("#wno").onclick=render;
    $("#wyes").onclick=()=>{["errors","lessons","srs","days","tlog","pron","est","turns","costTotal","guia"].forEach(k=>{S[k]=clone(DEF[k]);save(k)});render();toast("Progresso apagado")}}}
