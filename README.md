# Fala Canadá

Aplicativo para estudar **inglês e francês** com foco em imigrar e viver no Canadá:

- provas oficiais: CELPIP, IELTS e PTE; TEF e TCF;
- Express Entry e cidadania;
- aeroporto, primeiros meses, vida diária e trabalho;
- níveis do básico ao avançado.

A tutora de IA, Clara, conversa com você, corrige a pronúncia e explica os erros. Também há vídeo-aulas, simulados e revisão espaçada.

## Como usar

1. Abra o link do app no navegador: Chrome no Android ou no computador, Safari no iPhone.
2. Na primeira vez, cole a sua **chave da API da Claude**, criada em console.anthropic.com.
3. No celular, adicione o app à tela inicial:
   - **Android:** menu ⋮ → "Adicionar à tela inicial".
   - **iPhone:** Compartilhar → "Adicionar à Tela de Início".

### Privacidade

- **Cada pessoa usa a própria chave**, e os custos ficam na conta dela.
- A chave e o progresso ficam salvos só no navegador de quem usa.
- A chave é enviada apenas para `api.anthropic.com`.
- Enquanto você fala, o app **não transcreve** sua voz em texto. Um reconhecedor de sons roda no seu aparelho e envia para a tutora apenas os fonemas (IPA). Assim, os erros de pronúncia não são corrigidos automaticamente antes da avaliação.

### Reconhecedor de sons

Na primeira vez que você usar o microfone, o app baixa cerca de 240 MB, que ficam guardados no navegador. Use Wi-Fi. Se a sua rede bloquear o download, vá em **Ajustes → Diagnóstico de conexão**.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | O app inteiro em um único arquivo |
| `manifest.webmanifest`, `icon-*.png` | Nome e ícones para instalar na tela inicial |
| `.nojekyll` | Faz o GitHub Pages servir os arquivos como estão |

Publicado com GitHub Pages a partir da branch `main`. Para atualizar o app, substitua o `index.html` e faça um commit.

A Clara é uma pessoa fictícia; o retrato dela foi gerado por IA.
