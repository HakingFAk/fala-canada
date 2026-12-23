# Fala Canadá

Aplicativo para estudar **inglês e francês** com foco em imigrar e viver no Canadá:

- provas oficiais: CELPIP, IELTS e PTE; TEF e TCF;
- Express Entry e cidadania;
- aeroporto, primeiros meses, vida diária e trabalho;
- **Guia canadense**: como os canadenses e os quebequenses realmente falam e escrevem (ortografia canadense, vocabulário local, e-mails de trabalho, impostos e gorjeta, francês do Québec, Lei 96);
- níveis do básico ao avançado.

A tutora de IA, Clara, **conversa por voz como num telefonema**: você toca em Iniciar conversa, ela puxa assunto, ouve, responde e corrige falando, sem apertar nada entre uma fala e outra. Dá para pedir o que quer aprender, treinar uma situação (alfândega, aluguel, entrevista) ou conversar por mensagem.

São 15 lições em cada idioma, com vídeo-aula, explicação da regra, erro típico de brasileiros, dica cultural, frases com áudio, diálogo, ligação sobre o tema e teste. Também há teste de nível, simulados e revisão espaçada.

Nas vídeo-aulas, a professora **explica cada frase em português** e fala os exemplos em inglês ou francês, com voz gravada. A voz é sintética, feita com um modelo aberto; veja [web/voz](web/voz/README.md).

## Como usar

1. Abra o link do app no navegador: Chrome no Android ou no computador, Safari no iPhone.
2. Em **Ajustes → Acesso à tutora**, entre com o **código de convite** que você recebeu. Lições, vídeo-aulas, guia e revisão funcionam sem convite.
3. Em **Ajustes → Baixar o app no celular**, toque em **Baixar o app** para instalar na tela inicial. O app passa a abrir em tela cheia e funciona sem internet (menos a tutora).

## Como o app é organizado

| Pasta | O que é | Linguagem |
|---|---|---|
| `web/` | Front-end (Vite) | TypeScript, CSS |
| `server/` | Servidor da tutora (Cloudflare Workers) | TypeScript |
| `docs/` | Site pronto, gerado por `npm run build` em `web/` e publicado no GitHub Pages | — |

A chave da Claude fica **só no servidor**. O navegador fala com o servidor usando um token de sessão, recebido em troca do código de convite. Veja [SECURITY.md](SECURITY.md).

## Para o dono do app

### 1. Publicar o servidor (uma vez)

Requisitos: uma conta gratuita da Cloudflare e Node.js 20 ou mais novo.

```bash
cd server
npm install --legacy-peer-deps
npx wrangler kv namespace create FC_KV   # copie o id para o wrangler.toml
npx wrangler secret put SESSION_SECRET   # cole um texto aleatório com 40+ caracteres
# antes de publicar: em "Workers & Pages", crie o subdomínio workers.dev da conta (uma vez)
npx wrangler deploy
```

No painel da Cloudflare (Workers → fala-canada-api → Settings → Variables and Secrets), adicione dois segredos:

- `ANTHROPIC_API_KEY`: a sua chave da Claude;
- `ADMIN_PASSWORD`: a senha do Painel do dono, com 10 ou mais caracteres.

Os limites de gasto ficam no `wrangler.toml`:

- `DEFAULT_DAILY_USD`: limite diário de cada pessoa;
- `GLOBAL_DAILY_USD`: limite diário somando todo mundo.

### 2. Publicar o site

```bash
cd web
npm install --legacy-peer-deps
# em web/.env.production: VITE_API_BASE=https://fala-canada-api.<seu-subdominio>.workers.dev
npm run build    # gera ../docs
```

Faça commit e push da pasta `docs/`. O `index.html` da raiz só redireciona para `docs/`, então o link `https://hakingfak.github.io/fala-canada/` continua funcionando. Deixe o GitHub Pages servindo a raiz da branch `main`: quem instalou o app usa o endereço com `/docs/`.

### 3. Convidar pessoas

Abra o app, vá em **Ajustes → Painel do dono do app** e entre com a `ADMIN_PASSWORD`. Lá você:

- cria um convite para cada pessoa, com o limite diário dela;
- vê quanto cada pessoa gastou hoje;
- desativa ou reativa convites.

O código aparece **uma vez só**: copie e envie para a pessoa.

### Testes

```bash
cd server && npm test          # testes do servidor (segurança, limites, convites)
cd web && npm run typecheck    # checagem de tipos do front-end
cd web && npm test             # regras do app e conteúdo das lições
```

A Clara é uma pessoa fictícia; o retrato dela foi gerado por IA.
