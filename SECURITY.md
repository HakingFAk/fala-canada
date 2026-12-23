# Segurança e privacidade

## O que fica onde

| Dado | Onde fica | Quem vê |
|---|---|---|
| Chave da Claude (`ANTHROPIC_API_KEY`) | Segredo do Cloudflare Worker | Ninguém: não vai para o navegador nem para o repositório |
| Senha do dono (`ADMIN_PASSWORD`) | Segredo do Worker; no navegador, só na memória enquanto o painel está aberto | Só o dono |
| Códigos de convite | No servidor, só o **hash SHA-256** | Ninguém: o código aparece uma vez, na hora de criar |
| Token de sessão | `localStorage` do aparelho; assinado com HMAC-SHA256, expira em 30 dias | A própria pessoa |
| Progresso, revisões, caderno de erros | Só no aparelho (`localStorage`) | A própria pessoa |
| Voz em Pronúncia, lições, provas e mensagens | Analisada **no aparelho** por um reconhecedor de fonemas; só os fonemas (IPA) vão para a tutora | — |
| Voz na ligação, modo **Rápido** (padrão) | Reconhecimento de voz do navegador: o áudio pode ser processado pelo Google, pela Apple ou pela Microsoft, conforme o navegador. O app recebe só o texto | A empresa do navegador |
| Voz na ligação, modo **Atento à pronúncia** | Mesmo reconhecedor local de fonemas: o áudio não sai do aparelho | — |
| Conversas com a tutora | Passam pelo servidor até a API da Anthropic; o servidor **não grava** o conteúdo | — |
| Uso em US$ por dia | KV do Worker, apagado em 3 dias | O dono |

## Proteções do servidor (`server/`)

- **CORS** só para a origem do site; outras origens recebem 403.
- **Validação estrita** das chamadas à IA:
  - lista fechada de campos, modelos e betas;
  - sem ferramentas e sem streaming;
  - limites de tamanho, mensagens só de texto.
- **Limite de gasto** por pessoa e um limite global por dia.
- **Bloqueio contra tentativa e erro**: 8 erros em 15 minutos bloqueiam o IP, para convites e para a senha do dono.
- Senha comparada em **tempo constante**.
- Erros da Anthropic são traduzidos: a chave e os detalhes internos nunca voltam para o navegador.
- Cabeçalhos de segurança:
  - `Content-Security-Policy: default-src 'none'`;
  - HSTS, `nosniff`, `no-store` e `no-referrer`.

## Proteções do site (`web/`)

- **Content-Security-Policy** gerada no build. Só permite scripts do próprio site e conexões com o servidor do app e com o Hugging Face (modelo de fonemas).
- Sem CDNs de terceiros: fontes, bibliotecas e o motor de IA no aparelho são servidos pelo próprio site.
- Todo texto vindo da IA ou da pessoa passa por `esc()` antes de entrar no HTML.
- Cópias de segurança importadas são validadas campo a campo.
- Versões antigas guardavam a chave da Claude no navegador; o app novo apaga qualquer resto dela.

## Como relatar um problema

Abra uma issue sem detalhes sensíveis e peça um contato privado.
