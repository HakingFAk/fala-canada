"""Grava as falas de voz/falas.json com o modelo aberto VoxCPM2 (Apache-2.0), só com CPU.

Uso: python gravar.py --refs PASTA --saida ../public/voz [--onde aula,licao] [--limite-min 100]
Cada fala é conferida: um reconhecedor (Whisper) transcreve o áudio e o texto precisa bater.
O que não bate é regravado; se continuar ruim, fica sem arquivo e o app usa a voz do aparelho.
As vozes de referência foram CRIADAS pelo modelo a partir de uma descrição; não são de ninguém.
"""
import argparse, difflib, json, os, re, subprocess, sys, time, unicodedata
import librosa, numpy as np, torch
from num2words import num2words
from lote import carregar, gerar
from faster_whisper import WhisperModel

LN = {"pt": "pt_BR", "en": "en", "fr": "fr"}
def numeros(t, l):
    t = re.sub(r"(\d+)\s*%", r"\1 " + {"pt": "por cento", "en": "percent", "fr": "pour cent"}[l], t)
    return re.sub(r"\d+", lambda m: " " + num2words(int(m[0]), lang=LN[l]) + " " if len(m[0]) < 7 else m[0], t)
# como dizer o que a escrita não mostra
FALAR = {
    ("en", "Ana Souza. S, O, U, Z, A."): "Anna Souza. That's S, O, U, zed, A.",
    ("pt", "Confira a tabela PTE Core, CLB em canada.ca."): "Confira no site do governo, canada ponto cê á, a tabela que converte a nota do PTE Core em CLB.",
    ("pt", "Ao relatar falas no passado, os tempos recuam: présent, imparfait, passé composé, plus-que-parfait, futur, conditionnel."): "Ao relatar falas no passado, os tempos recuam. O “présent” vira “imparfait”. O “passé composé” vira “plus-que-parfait”. E o “futur” vira “conditionnel”.",
    ("pt", "qui = sujeito; que = objeto; où = lugar ou tempo; dont = substitui “de + algo” (do qual, cujo)."): "“Qui” é o sujeito. “Que” é o objeto. “Où” é lugar ou tempo. E “dont” substitui de alguma coisa: do qual, cujo.",
    ("pt", "“an/en”, “on”, “in/un”: três sons diferentes, sem fechar com “m”."): "“an”, “on” e “in”: são três sons diferentes. E nenhum deles fecha com o som de m.",
}
def para_voz(t, l):
    t = FALAR.get((l, t), t)
    if l == "pt":
        for de, por in ((r"(\d) h (\d)", r"\1 horas e \2"), (r"\b1 h\b", "1 hora"), (r"(\d) h\b", r"\1 horas"), (r"(\d) s\b", r"\1 segundos"), (r"\bmín\.", "mínimo de"),
                        (r"\s=\s", " corresponde a "), (r"\s\+\s", " mais "), (r"\s&\s", " e "), (r"“/", "“barra "), (r"(\w)/(\w)", r"\1 ou \2"), (r"\b(\d)\.0\b", r"\1")):
            t = re.sub(de, por, t)
    t = re.sub(r"\s*(→|«|»)\s*", lambda m: ". " if m[1] == "→" else " ", t)
    t = re.sub(r"\s+", " ", numeros(t.replace(" / ", ", "), l)).strip(); t = re.sub(r"\s+([,.;:!?)])", r"\1", t)
    if l == "pt":  # hora, palavra e questão são femininas
        t = re.sub(r"\bdois (?=horas|palavras|partes)", "duas ", t); t = re.sub(r"\bum hora", "uma hora", t)
        t = re.sub(r"entos(?= (?:e \w+ )*(?:palavras|questões))", "entas", t)
    return t
def limpo(t, l):
    t = unicodedata.normalize("NFD", numeros(t, l).lower().replace("pra", "para").replace("tá", "ta"))
    return re.sub(r"[^a-z]", "", "".join(c for c in t if not unicodedata.combining(c)))

def acabamento(w):
    y, ix = librosa.effects.trim(w, top_db=42, frame_length=2048, hop_length=256)
    y = np.concatenate([np.zeros(2400), y, np.zeros(5760)]).astype(np.float32)
    ativo = np.abs(y) > 0.01
    y = y * (10 ** (-19 / 20) / (np.sqrt((y[ativo] ** 2).mean()) + 1e-9))
    lim = 0.89  # segura os picos sem estalar
    return np.where(np.abs(y) > 0.7, np.sign(y) * (0.7 + (lim - 0.7) * np.tanh((np.abs(y) - 0.7) / (lim - 0.7))), y)

def curta(f):
    """palavra solta (treino de som, lacuna de gramática): ou sai perfeita, ou fica com a voz do aparelho"""
    return f["lang"] != "pt" and f["onde"] in ("som", "gramatica") and len(f["t"]) < 14

def ouvir(ouvido, ys, l):
    """transcreve várias falas de uma vez (janelas de até 28 s) e devolve o texto de cada uma"""
    saida = ["" for _ in ys]; j = []; tam = 0
    def fecha():
        if not j: return
        som = []; cortes = []; p = 0
        for i in j:
            y = librosa.resample(ys[i], orig_sr=48000, target_sr=16000); som += [y, np.zeros(9600, np.float32)]; cortes.append((i, p, p + len(y) / 16000 + 0.6)); p += len(y) / 16000 + 0.6
        r, _ = ouvido.transcribe(np.concatenate(som).astype(np.float32), language=l, beam_size=1, condition_on_previous_text=False, word_timestamps=True)
        for x in r:
            for w in x.words or []:
                c = (w.start + w.end) / 2
                i = next((i for i, a, b in cortes if a - 0.25 <= c < b - 0.25), cortes[-1][0]); saida[i] += w.word
    for i, y in enumerate(ys):
        if y is None: continue
        d = len(y) / 48000 + 0.6
        if tam + d > 28: fecha(); j = []; tam = 0
        j.append(i); tam += d
    fecha(); return [t.strip() for t in saida]

def pausado(y, t, l):
    """quem está aprendendo precisa de tempo: frase em inglês/francês rápida demais é esticada até 25%"""
    c = len(t) / (len(y) / 48000 - 0.17)
    if l == "pt" or len(t) < 18 or c <= 18: return y
    r = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", "48000", "-ac", "1", "-i", "-", "-af", f"atempo={max(0.75, 18 / c):.3f}", "-f", "f32le", "-"], input=y.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()

def main():
    a = argparse.ArgumentParser(); a.add_argument("--refs", required=True); a.add_argument("--saida", required=True)
    a.add_argument("--onde", default="aula,licao,guia,gramatica,prova,som"); a.add_argument("--limite-min", type=float, default=115)
    a.add_argument("--lote", type=int, default=14); a.add_argument("--passos", type=int, default=10); o = a.parse_args()
    aqui = os.path.dirname(os.path.abspath(__file__)); falas = json.load(open(aqui + "/falas.json"))
    ordem = o.onde.split(","); falta = [f for f in falas if f["onde"] in ordem and not os.path.exists(f"{o.saida}/{f['lang']}/{f['id']}.mp3")]
    falta.sort(key=lambda f: ordem.index(f["onde"]))
    m = carregar(); s = m.tts_model; torch.manual_seed(int(time.time()))
    vozes = {k: s._encode_wav(f"{o.refs}/{k}.flac", padding_mode="right") for k in ("pt", "en", "en2", "fr", "fr2")}
    ouvido = WhisperModel("small", compute_type="int8", cpu_threads=4); t0 = time.time(); seg = 0
    diario = open(aqui + "/diario.jsonl", "a")
    # janelas na ordem das aulas; dentro da janela, mesma voz e tamanhos parecidos juntos
    for j in range(0, len(falta), 90):
        fila = [(f, 0) for f in falta[j:j + 90]]; melhor = {}
        while fila:
            fila.sort(key=lambda x: (x[0]["lang"], x[0]["alt"], len(x[0]["t"])))
            v = (fila[0][0]["lang"], fila[0][0]["alt"]); lote = [x for x in fila if (x[0]["lang"], x[0]["alt"]) == v][: o.lote]
            pegos = {x[0]["id"] for x in lote}; fila = [x for x in fila if x[0]["id"] not in pegos]
            if (time.time() - t0) / 60 > o.limite_min: print("tempo esgotado", flush=True); return
            ti = time.time(); ondas = gerar(m, vozes[v[0] + ("2" if v[1] else "")], [para_voz(x[0]["t"], v[0]) for x in lote], steps=o.passos)
            tg = time.time(); prontas = [pausado(acabamento(w), x[0]["t"], v[0]) if w is not None else None for x, w in zip(lote, ondas)]
            textos = ouvir(ouvido, prontas, v[0]); print(f"   geração {tg-ti:.0f}s · conferência {time.time()-tg:.0f}s", flush=True)
            for (f, n), y, ouvi in zip(lote, prontas, textos):
                nota = 0.0
                if y is not None:
                    d = len(y) / 48000; seg += d; alvo = limpo(para_voz(f["t"], f["lang"]), f["lang"])
                    nota = difflib.SequenceMatcher(None, alvo, limpo(ouvi, f["lang"]), autojunk=False).ratio()
                    if len(f["t"]) > 40 and not 7 < len(f["t"]) / d < 24: nota *= 0.7
                    if nota > melhor.get(f["id"], (0,))[0]: melhor[f["id"]] = (nota, y, ouvi)
                estr = len(re.findall("“", f["t"])); bom = 0.93 - min(0.15, 0.05 * estr); minimo = 0.72 if estr else 0.8
                if re.search(r"\d", ouvi) and not re.search(r"\d", f["t"]): bom = minimo = 0.55  # "nine thirty" vira "9:30": escrita diferente, som igual
                if (nota < bom or (curta(f) and nota < 1)) and n < 2: fila.append((f, n + 1)); print(f"   de novo ({nota:.2f}): {f['t'][:60]} | {ouvi[:60]}", flush=True); continue
                nota, y, ouvi = melhor.get(f["id"], (0, None, ""))
                if curta(f): minimo = 1.0
                ok = nota >= minimo
                diario.write(json.dumps({"id": f["id"], "ok": bool(ok), "nota": round(float(nota), 3), "t": f["t"], "ouvi": ouvi, "lang": f["lang"], "onde": f["onde"]}, ensure_ascii=False) + "\n"); diario.flush()
                if ok:
                    os.makedirs(f"{o.saida}/{f['lang']}", exist_ok=True); fim = f"{o.saida}/{f['lang']}/{f['id']}.mp3"
                    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", "48000", "-ac", "1", "-i", "-", "-ar", "24000", "-b:a", "48k", "-map_metadata", "-1", "-f", "mp3", fim + ".tmp"], input=y.astype(np.float32).tobytes(), check=True)
                    os.replace(fim + ".tmp", fim)
            print(f"{(time.time()-t0)/60:.1f} min · {seg/60:.1f} min de áudio · janela {j//90+1}/{-(-len(falta)//90)} · fila {len(fila)}", flush=True)
    print("fim", flush=True)
main()
