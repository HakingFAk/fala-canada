# Voz das aulas

As falas fixas do app (vídeo-aulas, frases, diálogos, guia) são **gravadas antes** e ficam em `web/public/voz`. O que é criado na hora (ligação com a Clara, mensagens, vídeos da tutora de IA) usa a voz do aparelho.

A voz é sintética, criada com o modelo aberto [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (licença Apache-2.0). As falas em inglês e francês foram gravadas num ritmo um pouco mais calmo, para quem está aprendendo. As cinco vozes de `refs/` nasceram de uma descrição em texto ("professora brasileira, voz calorosa…"); não imitam nenhuma pessoa real.

| Arquivo | O que é |
|---|---|
| `../src/content/roteiros.ts` | O que a professora fala em cada aula |
| `lista.mjs` | Junta todas as falas do app em `falas.json` |
| `gravar.py`, `lote.py`, `rapido.py` | Gravam só o que falta e conferem cada áudio com um reconhecedor de fala |
| `manifesto.mjs` | Diz ao app quais falas já têm gravação |

## Mudou um texto?

```bash
cd web
npm run vozes:lista
```

```bash
cd web/voz
python3 -m venv .venv
.venv/bin/pip install torch==2.8.0 torchaudio==2.8.0 --index-url https://download.pytorch.org/whl/cpu
.venv/bin/pip install -r requirements.txt
.venv/bin/python gravar.py --refs refs --saida ../public/voz
```

```bash
cd web
npm run vozes:manifesto
npm run build
```

Precisa de `ffmpeg` e de uns 12 GB de memória. Sem placa de vídeo, cada minuto de áudio leva um pouco mais de um minuto para gravar. Falas sem gravação continuam funcionando com a voz do aparelho.

Se trocar as vozes (e não só os textos), aumente o `v` em `src/content/vozes.json`: é o que faz os aparelhos baixarem de novo.
