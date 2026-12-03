# English Conversation Tutor

Um app web de **conversação em inglês** onde você conversa com o **Sam** — um
amigo (de IA) que fala inglês e, sem você perceber, é um ótimo professor. O chat
é só chat: nenhuma correção, nenhuma dica, nenhum "muito bem!". Toda a pedagogia
acontece **fora da conversa**, em painéis laterais: um **"kit de sobrevivência"**
(verbos, expressões, conectores, dica de gramática) antes de você responder e um
**feedback seletivo** depois. O nível de ajuda sobe e desce sozinho conforme o
seu desempenho (A1 → C2).

Interface estilo mensageiro (WhatsApp/Telegram): Sam à esquerda, você à
direita, input com **microfone** (fala → texto) e botão **ouvir** (texto → fala).

---

## O tutor como pessoa

A maior causa de "cheiro de robô" em chats de IA é a **ausência de um eu
estável**: sem identidade fixa, o modelo inventa uma pessoa diferente a cada
turno e nunca consegue ter uma opinião, uma piada recorrente ou uma vida.

Por isso o tutor é uma pessoa específica, definida em
[`src/lib/ai/persona.ts`](src/lib/ai/persona.ts):

> **Sam**, 34, de Portland, mora em Lisboa há 4 anos, designer de produto
> remoto, tem um gato cinzento e barulhento chamado Pepper, corre mal e a
> contragosto, é esnobe com café — e está **aprendendo português com muita
> dificuldade**.

Esse último detalhe é o coração do design: Sam também é um aprendiz sofrendo com
uma língua. Isso torna a relação recíproca em vez de professor-sobre-aluno e diz
silenciosamente ao aluno que errar é normal e sobrevivível.

**Quer outro amigo?** Edite só o `TUTOR_PERSONA` — nome, inicial e bio. A voz
inteira do app muda junto (avatar, header e prompt), sem tocar em mais nada.

### O que faz o chat soar humano

O prompt ([`src/lib/ai/prompt.ts`](src/lib/ai/prompt.ts)) apoia-se nas três
alavancas que realmente mudam a voz de um modelo — adjetivos abstratos ("seja
caloroso") não fazem quase nada:

| Alavanca | O que é |
| --- | --- |
| **Identidade fixa** | A persona acima, injetada em todo turno. |
| **Lista de tiques proibidos** | "That's fascinating!", "I'd love to hear more", "thank you for sharing", repetir a frase do aluno de volta, elogiar o aluno por escrever, usar o nome dele toda hora, começar duas mensagens igual, terminar toda mensagem com pergunta, markdown/listas/negrito. |
| **Exemplos ruim → bom** | 5 pares concretos de resposta má vs. resposta humana, para as situações mais comuns (resposta de uma palavra, notícia ruim, abertura de sessão…). |

Mais o que vem junto:

- **Ritmo variável** — a maioria das mensagens tem 1–2 frases, algumas têm quatro
  palavras, e o modelo é instruído a nunca repetir o formato do turno anterior.
- **Reciprocidade** — Sam tem opiniões, reclama do calor, conta o que o gato
  aprontou. Só ~3 em 4 mensagens terminam com pergunta; o resto deixa o assunto
  respirar. Sem isso vira entrevista.
- **Input compreensível** — a personalidade não muda com o nível, mas o
  vocabulário sim: um "amigo totalmente natural" seria ilegível para um A1.
- **Consciência de tempo** — o tutor recebe o dia da semana, a parte do dia e
  **há quanto tempo você não escreve** (`describeGap` em `lib/time.ts`), então
  ele diz "sumido!" depois de três dias em vez de continuar no meio da frase.
- **Língua nativa** — Sam sabe de onde você é. Serve para naturalidade e, sem
  aparecer, para antecipar erros típicos de falantes daquela língua.
- **Casos difíceis** — o que fazer quando você escreve em português, responde só
  "yes", está sendo grosso, conta uma tragédia, ou pergunta se ele é uma IA
  (resposta: ele **admite honestamente**, em uma linha, sem drama, e segue a
  conversa — ele nunca finge ser humano).

---

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Vercel AI SDK v7** (`ai`, `@ai-sdk/openai-compatible`) para o LLM
- **OpenRouter** como gateway do LLM → **`openai/gpt-6-luna`**, com o esforço de
  raciocínio ajustado por tarefa (ver abaixo)
- **Neon PostgreSQL 18** + **Drizzle ORM**
- Deploy na **Vercel**

---

## Qual modelo faz o quê (OpenRouter)

O que o aluno sente não é a qualidade do modelo — é **quanto tempo a tela fica
parada**. E são duas esperas, não uma: o primeiro caractere do Sam, e os
painéis (a caixa de texto fica desabilitada até o turno ser persistido). Então a
escolha é feita **medindo**, com os prompts e as funções reais do app
(`npm run bench:models`, em `scripts/bench-models.ts`) — não por reputação nem
por tabela de preço.

Cada tarefa tem a sua rota em `MODEL_ROUTES` (`src/lib/ai/provider.ts`): modelo,
esforço de raciocínio e modelo reserva (usado se o principal cair, e na nova
tentativa de um JSON quebrado).

| Tarefa | Modelo | Raciocínio | Reserva |
| --- | --- | --- | --- |
| Chat do Sam (stream) | `openai/gpt-6-luna` | `none` | `anthropic/claude-haiku-5.5` |
| Painéis (feedback, kit, estruturas, memória) | `openai/gpt-6-luna` | `low` | `openai/gpt-5.6-luna` |
| Painéis com avaliação ou drill (`panelsDeep`) | `openai/gpt-6-luna` | `low` | `openai/gpt-5.6-luna` |
| Abertura e dica (`turn`) | `openai/gpt-6-luna` | `medium` | `openai/gpt-5.6-luna` |
| Tradução | `openai/gpt-6-luna` | `none` | `anthropic/claude-haiku-5.5` |

Medição de dezembro/2026: cinco alunos brasileiros de A1 a B2 (um com a
mensagem já correta, um com avaliação e drill pendentes), duas rodadas cada, e
cada saída julgada às cegas contra o modelo anterior por um modelo de um
terceiro laboratório (`google/gemini-4-hydrogen`):

| | Antes (`gpt-5.6-luna`) | Agora (`gpt-6-luna`) |
| --- | --- | --- |
| 1º caractere do chat (p50 / p90) | 1,3 s / 2,1 s | 0,7–1,0 s / 0,8–1,6 s |
| Voz do Sam (juiz cego) | — | empate: 13 × 13 e 4 empates, em 30 pares |
| Painéis prontos (p50 / p90) | 8,5 s / 11,1 s | 4,8 s / 7,5 s |
| Erros do aluno encontrados | 92% | 100% |
| Painéis (juiz cego) | — | 6 × 2 (2 empates) e 7 × 2 (1 empate) |
| JSON válido | 10 de 10 | 10 de 10 |
| Tradução | 3,4 s | 0,7 s |
| Custo de um turno (chat + painéis) | ~US$ 0,003 | ~US$ 0,0005 com cache (~US$ 0,0014 frio) |

O que ficou de fora, e por quê:

- **`anthropic/claude-haiku-5.5`** — mais "inteligente" nos benchmarks gerais,
  mas perdeu de 0 × 9 no chat (duas perguntas por mensagem e finais "isso ou
  aquilo?", que o prompt proíbe), deixou de preencher uma avaliação pendente e
  sai **mais caro** que o modelo anterior: o tokenizer dele conta os prompts
  deste app como ~1,5× mais tokens.
- **`openai/gpt-6.1-terra`** — perdeu de 2 × 8 no chat (mais lento e mais seco)
  e, nos turnos de avaliação, empatou com o `gpt-6-luna` custando 10× e levando
  ~20 s. Mais inteligência não é mais conversa.
- **`medium` nos painéis** — melhor que `low` (8 × 2 no juiz), mas ~5 s a mais
  de caixa de texto bloqueada em todo turno. Vale reavaliar se o input deixar
  de esperar pelos painéis.
- **`low` no chat** — melhor que `none` (5 × 2) mas dobra a espera pelo primeiro
  caractere. Na abertura (`turn`), `low` grudou duas perguntas numa só em 3 de 5
  aberturas; `medium`, em nenhuma.

> Toda chamada deixa uma linha `[llm]` no log do servidor — modelo, provedor,
> tokens (inclusive de cache e de raciocínio), custo em US$ e latência. É por
> ela que se confere em produção o que o benchmark previu. Para avaliar um
> modelo novo: `npm run bench:models -- run <rótulo> --chat <modelo@esforço>
> --panels <modelo@esforço>`, depois `judge` e `report` (instruções no topo do
> script; cada rodada custa centavos).

### Como a resposta chega rápido

Um "reply" são **duas chamadas, uma depois da outra**:

1. `streamText` escreve o texto do Sam — texto puro, sem schema, então ele
   aparece na tela token a token, imediatamente.
2. `generateObject` monta os painéis (feedback, kit, avaliação, memória) quando
   o Sam termina. Tem que esperar: o kit existe para ajudar o aluno a responder
   a pergunta que o Sam **acabou** de fazer — gerado em paralelo, ele caía no
   tópico de abertura da sessão.

Se os painéis falharem, o turno é preservado sem eles: a mensagem que o aluno
já leu nunca é descartada.

Antes, uma única chamada `streamObject` produzia texto e painéis juntos: o
modelo tinha que se comprometer com a estrutura JSON desde o primeiro token, e
**nada** chegava à tela até o objeto inteiro estar pronto.

### Cache de prompt

Os system prompts são grandes (~2,7k tokens no chat, ~4,2k nos painéis, ~7k na
abertura) e quase tudo neles é fixo. Cada prompt é montado em duas partes
(`SystemPrompt` em `prompt.ts`): a **estável** — persona, instruções e JSON
Schema, byte a byte igual para todo aluno e todo nível — vem primeiro e é
marcada como ponto de cache; a **volátil** — o aluno, o nível, a mensagem a
corrigir, a resposta do Sam — vem depois. O provedor lê a parte estável do
cache por 1/10 do preço de entrada, para todos os alunos.

Antes, a mensagem do aluno ficava no primeiro quarto do prompt dos painéis, e
os ~4,5k tokens de instruções atrás dela eram regravados no cache a cada turno
(nos modelos OpenAI novos, a 1,25× o preço) sem nunca serem lidos.

O app **não** envia `session_id` ao OpenRouter, embora a documentação dele o
sugira para conversas: medido, ele separa o cache da OpenAI por conversa, e
cada conversa nova pagava o prompt inteiro de novo (chat 5–7× mais caro).

### Quando o modelo erra o JSON

O endpoint não suporta `structuredOutputs`, então o JSON dos painéis é fruto do
modelo seguir instruções — e às vezes ele erra. Todos os casos vistos em
produção são a mesma falha: o modelo começa mais um campo, desiste, e fecha o
objeto assim mesmo (`,"}`, `,""}`), ou corta a resposta um `}` antes do fim.

Três camadas absorvem isso, da mais barata para a mais cara:

1. **Schema tolerante** (`schema.ts`) — `maybe()`/`maybeList()` fazem chave
   ausente significar `null`/`[]`. Modelos omitem campos nulos o tempo todo;
   sem isso, um `sampleAnswers` faltando descartava o turno inteiro.
2. **Reparo estrutural** (`repairModelJson`) — aplica a regra "depois de uma
   vírgula tem que vir um membro; se vier o fecha-container, é lixo". Só apaga
   pontuação e fecha brackets, nunca reescreve valor, e revalida antes de
   aceitar. Custo zero.
3. **Uma nova tentativa, no modelo reserva** (`generateStructured`) — rede para
   o que o reparo não cobre. O mesmo prompt quase nunca quebra igual duas vezes
   — e num modelo diferente, menos ainda. Custa um round-trip, e só no turno que
   falhou.

Se ainda assim os painéis falharem, o turno é salvo sem eles: a mensagem que o
aluno já leu na tela nunca é descartada.

---

## Pré-requisitos

- [mise](https://mise.jdx.dev) (gerencia Node e as tasks)
- Uma conta **OpenRouter** (variável `OPENROUTER_API_KEY`)
- Um banco **Neon** (variável `DATABASE_URL`)

O `mise.toml` já fixa o **Node 26**.

---

## Setup

```bash
# 1) Crie o arquivo de segredos (NÃO vai para o git)
cp .env.example .env.local
# edite .env.local e preencha OPENROUTER_API_KEY e DATABASE_URL

# 2) Instale dependências e crie as tabelas no Neon
mise run setup        # = install + db:push

# 3) Rode em desenvolvimento
mise run dev          # http://localhost:3000
```

### Variáveis de ambiente (`.env.local`)

```env
OPENROUTER_API_KEY="sk-or-v1-..."
DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require"

# Para o fluxo "esqueci minha senha" (SMTP). Default é Gmail — veja abaixo.
# SMTP_HOST="smtp.gmail.com"          # default
# SMTP_PORT="587"                     # 587 (STARTTLS) ou 465 (SSL)
# SMTP_USER="voce@gmail.com"
# SMTP_PASSWORD="xxxx xxxx xxxx xxxx"  # App Password de 16 chars
# SMTP_FROM="English Conversation Tutor <voce@gmail.com>"  # opcional
# PUBLIC_BASE_URL="https://seudominio.com"   # usado no link do e-mail
```

---

## Contas, aprovação e tema

O app é protegido por login. O fluxo:

1. **Cadastro** (`/register`) com nome, e-mail, senha, **nível de inglês** e
   **língua nativa** (Português BR/PT, Espanhol, Francês, Alemão, Italiano,
   Holandês, Polonês, Turco, Russo, Ucraniano, Grego, Tcheco, Romeno,
   Húngaro, Sueco, Dinamarquês, Norueguês, Finlandês, Chinês, Japonês,
   Coreano, Árabe, Hebraico, Persa, Hindi, Bengali, Urdu, Tailandês,
   Vietnamita, Indonésio, Malaio, Filipino) → a conta nasce **`pending`**
   (aguardando aprovação).
2. Um **admin** aprova/rejeita em **`/admin`**. Só contas **`approved`** (ou o
   próprio admin) acessam o tutor.
3. **Tema claro/escuro** é escolhido pelo botão no cabeçalho e fica salvo **por
   usuário** (coluna `users.theme` + cookie espelho, sem “flash” ao carregar).

Segurança: senhas com **scrypt** (nativo do Node), sessão via cookie
**HttpOnly** com apenas o hash do token guardado no banco (`auth_sessions`), e
cada conversa é escopada ao seu dono.

### Esqueci minha senha / trocar senha

- **`/forgot`** → o usuário informa o e-mail. O sistema gera um token
  single-use (TTL 1h) e envia o link via **SMTP** (Gmail por padrão, ou
  qualquer outro provedor trocando as env vars). A resposta é sempre a mesma
  para não vazar quais e-mails existem.
- **`/reset?token=…`** → o usuário define a nova senha. O token é consumido
  (não pode ser reusado), todas as sessões do usuário são invalidadas e uma
  nova é criada automaticamente.
- **`/settings`** → cartão "Senha" para trocar a senha **logado** (pede a
  senha atual e desconecta as outras sessões). Botão "Sair de todos os outros
  dispositivos".

Tokens armazenados em `password_reset_tokens` (apenas o **SHA-256** do token
bruto, igual ao esquema de `auth_sessions`). Rate limit embutido:
`RESET_RATE_LIMIT = 3` pedidos por usuário a cada 15 min.

Sem `SMTP_USER` + `SMTP_PASSWORD`, o fluxo `/forgot` devolve a mesma mensagem
genérica e loga o erro no servidor — preencha as credenciais em
`.env.local` para testar.

#### Configurar Gmail (recomendado para quem não tem domínio)

1. **Ativar verificação em duas etapas** na sua conta Google
   (https://myaccount.google.com/security).
2. **Criar um App Password**: https://myaccount.google.com/apppasswords
   - Aplicativo: "Outro (nome personalizado)" → `English Chat App`
   - O Google mostra uma senha de 16 caracteres (com espaços).
3. Colar no `.env.local`:
   ```env
   SMTP_HOST="smtp.gmail.com"
   SMTP_PORT="587"
   SMTP_USER="seu.email@gmail.com"
   SMTP_PASSWORD="abcd efgh ijkl mnop"
   PUBLIC_BASE_URL="http://localhost:3000"   # em prod: a URL da Vercel
   ```
4. (Opcional) `SMTP_FROM` se quiser outro nome visível; precisa coincidir
   com o `SMTP_USER` ou estar configurado em "Enviar e-mail como" no Gmail.

Limite do Gmail: **500 envios/dia** por conta. Suficiente para um app
pequeno. Se crescer, troque `SMTP_HOST` para Outlook, Mailgun, Brevo, etc. —
o código é o mesmo (wrapper SMTP genérico via Nodemailer).

### Criar o admin (seed)

Depois de aplicar o schema, rode uma vez (idempotente):

```bash
ADMIN_EMAIL="voce@exemplo.com" ADMIN_NAME="Seu Nome" mise run db:seed
```

Sem `ADMIN_PASSWORD`, uma senha forte é **gerada e impressa uma única vez**.
Para aplicar a migração de forma não-interativa: `mise run db:apply`.

---

## Tasks do mise

| Task | O que faz |
| --- | --- |
| `mise run install` | Instala as dependências npm |
| `mise run setup` | Install + aplica o schema no Neon (primeira vez) |
| `mise run dev` | Servidor de desenvolvimento |
| `mise run build` | Build de produção |
| `mise run start` | Sobe o build de produção |
| `mise run typecheck` | Checagem de tipos (tsc --noEmit) |
| `mise run db:generate` | Gera migrações SQL a partir do schema Drizzle |
| `mise run db:migrate` | Aplica migrações no Neon |
| `mise run db:push` | Empurra o schema direto para o Neon (dev) |
| `mise run db:studio` | Abre o Drizzle Studio |

O `mise.toml` carrega automaticamente o `.env.local` em todas as tasks.

---

## Deploy na Vercel

1. Suba o repositório no GitHub (os segredos ficam de fora — veja abaixo).
2. Importe o projeto na Vercel (framework **Next.js** é detectado sozinho).
3. Em **Settings → Environment Variables**, adicione:
   - `OPENROUTER_API_KEY`
   - `DATABASE_URL` (a connection string do Neon)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (para o fluxo
     "esqueci minha senha" — defaults do Gmail; veja acima)
   - `SMTP_FROM` (opcional)
   - `PUBLIC_BASE_URL` (ex.: `https://seu-app.vercel.app`, usado no link do e-mail)
4. Aplique o schema no banco de produção (uma vez):
   `mise run db:migrate` (localmente, apontando `DATABASE_URL` para o Neon).
5. Deploy.

As rotas de API declaram `maxDuration = 60`, suficiente para a chamada do LLM
(~10–13s por turno).

---

## Segurança dos segredos

- `.env.local` está no **`.gitignore`** (chave da API e string do Neon **nunca**
  vão para o Git). Verificado com `git check-ignore .env.local`.
- Somente `.env.example` (template sem segredos) é versionado.
- As chaves são lidas apenas no servidor (rotas `/api/*`, runtime Node), nunca no
  bundle do cliente.

---

## Estrutura

```
src/
  app/
    api/chat/route.ts       # avança a conversa (resposta ou dica)
    api/session/route.ts    # cria (com tópico opcional) / carrega sessão
    api/translate/route.ts  # traduz um trecho curto para a língua do aluno
    forgot/page.tsx         # pedir link de redefinição de senha
    reset/page.tsx          # definir nova senha a partir do link do e-mail
    settings/page.tsx       # nível + língua + senha + padrões + memória do tutor
    page.tsx, layout.tsx, globals.css
  components/                # ChatApp, MessageBubble, SurvivalKit, FeedbackCard,
                             # StuckHelp, PatternAlert, PatternDrills,
                             # PatternHistory, AssessmentCard,
                             # TopicPicker, ChatInput, TranslatableText,
                             # LanguageSettingsForm, LevelSettingsForm,
                             # auth/{AuthShell,LoginForm,RegisterForm,
                             # ForgotForm,ResetForm,ChangePasswordForm}...
  lib/
    ai/
      provider.ts            # OpenRouter: um modelo por tarefa (MODEL_ROUTES)
      usage.ts               # linha [llm] por chamada: tokens, cache, custo, latência
      schema.ts              # schemas Zod (turno, memoryUpdates, assessment)
      persona.ts             # QUEM é o tutor (Sam) — o único knob da voz dele
      prompt.ts              # system prompts (parte estável + volátil, p/ cache)
      teacher.ts             # chamadas do chat, painéis, abertura e dica
      translate.ts           # chamada do tradutor
      translatePrompt.ts     # prompt focado do tradutor
    auth/
      actions.ts             # register, login, logout, aprovar/rejeitar,
                             # update level/language, forgetMemory,
                             # forgot/reset/changePassword, logoutAllOther
      password.ts            # hash/verify (scrypt)
      reset.ts               # tokens de reset (criar, validar, consumir)
      session.ts             # sessão por cookie HttpOnly (auth_sessions)
      validation.ts          # Zod (register, login, password, reset, change)
    email/smtp.ts            # wrapper Nodemailer/SMTP (envio do e-mail de reset)
    languages.ts             # lista de línguas nativas suportadas (código + label)
    db/
      schema.ts              # users, auth_sessions, sessions, messages,
                             # error_patterns, detected_patterns,
                             # user_memories, password_reset_tokens
      index.ts               # cliente Drizzle + Neon (lazy)
    services/conversation.ts # orquestra IA + banco + nível + memória + avaliação
    services/patterns.ts     # grava/lista os "I noticed a pattern" do aluno
    topics.ts                # 19 tópicos (slug/pt/en) + sorteio +
                             # assunto/contexto livres (limites e sanitização)
    time.ts                  # daypart, weekday e "há quanto tempo você sumiu"
    levels.ts                # histerese do nível adaptativo (ver abaixo)
    levelMeta.ts
drizzle/                     # migrações SQL geradas
scripts/
  bench-models.ts            # benchmark de modelos (npm run bench:models)
  bench-fixtures.ts          # conversas com erros rotulados usadas por ele
```

---

## Como as funcionalidades mapeiam no código

- **Kit de sobrevivência / mini-estruturas / modelo de resposta** →
  `SurvivalKit.tsx`, campos `toolkit`/`miniStructure`/`nextLevelStructure`/
  `modelAnswer` do schema. De A1 a C1 o kit traz **duas estruturas de
  resposta**: uma no nível atual do aluno e outra, diferente, **um nível acima**
  (A2 → B1, B1 → B2…), cada uma combinando **pelo menos duas regras** do seu
  nível — nunca a mesma frase com uma palavra trocada. O prompt nomeia os dois
  níveis do turno e a gramática típica de cada um (`structuresBlock` em
  `prompt.ts`). Em C2 não há nível acima, então não há estruturas.
- **Perguntas com espaço** → para a resposta caber várias regras, a pergunta
  precisa deixar espaço: um "sim/não" ou "X ou Y?" só rende uma frase num
  tempo verbal. O Sam prefere perguntas abertas (o que aconteceu, antes vs.
  agora, por quê, comparação, planos, hipóteses), varia o tipo a cada mensagem
  e, para cada nível, privilegia as que puxam a gramática do nível atual e do
  próximo (`QUESTION_ROOM` em `prompt.ts`) — descritas como conversa, nunca
  como gramática, para ele continuar soando como amigo e não como professor.
- **Níveis de ajuda adaptativos (A1–C2)** → `prompt.ts` (regras por nível) +
  `levels.ts` (drift de nível) + gating visual nos componentes.
  O modelo sugere `up`/`down`/`same` **a cada turno**, mas isso é só um *voto*:
  `applyLevelSignal()` acumula os votos em `sessions.level_drift` e só move o
  nível quando a evidência é consistente. Duas assimetrias de propósito:
  **promover exige 3 sinais, rebaixar exige 2** (ficar sem ajuda desanima, ficar
  com ajuda demais só é redundante), e um sinal contrário **zera** o momentum,
  então ruído `up/down/up/down` nunca chega ao limiar. Promoção também é
  bloqueada enquanto o `recentErrorScore` mostra que o aluno está penando.
  Antes disso o nível pulava A1 → B1 em dois turnos e o aluno perdia todo o
  andaime no meio da conversa.
- **Correção inteligente** → `FeedbackCard.tsx` + `feedback` do schema
  (correções seletivas, versão nativa, explicação curta).
- **"Percebi um padrão" após 3 erros iguais** → tabela `error_patterns` +
  `conversation.ts` (contagem por `errorType`) + `PatternAlert.tsx`.
  Os exercícios ("Quick practice") são de **múltipla escolha**: 3 alternativas,
  o aluno toca em uma e é corrigido na hora — a certa fica verde, a errada
  vermelha e a explicação aparece embaixo. A correção acontece **no browser**
  (`PatternDrills.tsx`): a resposta já viajou junto com a mensagem, então não há
  round-trip nem latência entre o toque e a correção. Drills antigos (quando
  eram só texto) e qualquer um que o modelo escreva mal são degradados para
  leitura por `normalizeDrills` (`lib/ai/patterns.ts`) — nada quebra, nada some.
- **Histórico de padrões** → tabela `detected_patterns` (escopo por **usuário**)
  + `services/patterns.ts` + `PatternHistory.tsx` na seção "Padrões que o tutor
  percebeu" em `/settings`. Todo aviso é gravado no momento em que aparece e
  continua lá para revisão, com os exercícios refazíveis, muito depois de a
  conversa ter acabado. `session_id`/`message_id` são colunas simples, **não**
  foreign keys, de propósito: `TRUNCATE ... CASCADE` esvazia toda tabela que
  referencia a truncada, e apagar conversas não pode apagar o que elas ensinaram.
- **Travou? Ajuda em 3 níveis** → botão "I'm stuck" → `stuckHelp` → `StuckHelp.tsx`.
- **Voz** → Web Speech API (mic e "listen"), client-side, com fallback.
- **Nível de inglês no cadastro + configurações** → coluna `users.english_level`
  (escolhido no `/register`, editável em `/settings`). Novas conversas começam
  nesse nível; o motor adaptativo continua ajustando durante o papo.
- **Língua nativa + tradução sob demanda** → coluna `users.native_language`
  (escolhida no `/register`, editável em `/settings`). Também é injetada no
  prompt: Sam sabe de onde você é e usa isso silenciosamente para antecipar
  erros típicos de falantes daquela língua. A resposta do tutor,
  o **feedback** (explicações e mensagem de encorajamento) e a **dica de
  gramática** do Helpful Toolkit ganham um botão 🌐 que, ao ser clicado,
  traduz aquele trecho para a língua do aluno via `/api/translate`
  (`generateText` com prompt focado de tradução, cache client-side).
  No Feedback e no Toolkit, **só a explicação é traduzida** — os verbos,
  expressões, conectores, o par errado→correto e a versão "Like a native"
  continuam em inglês (é o que o aluno está ali para aprender).
- **Assunto aleatório (ou escolhido)** → `lib/topics.ts` (19 tópicos) +
  `TopicPicker.tsx` no botão "Nova". Sem escolha, sorteia um; o slug fica em
  `sessions.topic` e ancora a conversa (`prompt.ts`).
- **Assunto próprio + contexto** → no mesmo modal, "✏️ Escrever meu assunto"
  abre um campo de assunto e um de contexto opcional. O texto vai para
  `sessions.custom_topic` / `sessions.topic_context` (aí `sessions.topic` fica
  nulo) e é injetado em **todos** os prompts da conversa, não só na abertura.
  Serve para praticar uma situação real ("reunião de review amanhã, preciso
  justificar um atraso") em vez de um tema genérico. Como o aluno escreve em
  português, o prompt marca o texto como sendo na língua nativa dele — o tutor
  usa o conteúdo e continua respondendo só em inglês, sem repetir o briefing
  de volta. Limites em `topics.ts` (80 / 600 caracteres), aplicados no
  servidor por `sanitizeCustomTopic`/`sanitizeTopicContext`.
- **Avaliação periódica de nível** → a cada 6 respostas (`turns_since_assessment`)
  o professor devolve `assessment` (nível estimado + pontos fortes/focos) →
  `AssessmentCard.tsx`, com botão para aplicar a sugestão.
- **Memória de longo prazo** → tabela `user_memories` (escopo por **usuário**, não
  por conversa). O professor extrai fatos duráveis (`memoryUpdates`) e eles são
  reinjetados no prompt em toda sessão — então ele lembra quem é a esposa mesmo
  um mês depois. Gerenciável em `/settings`.
- **Consciência de tempo** → o cliente manda o `daypart` e o `weekday` **locais**
  (o servidor roda em UTC e erraria a saudação); o servidor calcula o silêncio
  desde a sua última mensagem com `describeGap()`. Gaps abaixo de 10 minutos são
  ignorados — pausa normal de conversa não merece comentário.

> **Após atualizar:** aplique a migração nova no Neon uma vez —
> `mise run db:apply` (ou `mise run db:push`). Ela só adiciona colunas/tabela
> (aditiva, sem perda de dados). A última é `0007` (`detected_patterns`).

---

## Melhorias ainda não feitas

Coisas que valem a pena e que **não** foram implementadas:

1. **Streaming da resposta.** Hoje cada turno usa `generateObject` e leva 10–13s
   com a tela parada. `streamObject` deixaria o texto do chat aparecer enquanto
   os painéis ainda estão sendo gerados — é de longe o maior ganho de UX
   disponível, mas mexe no `ChatApp`, na rota e no serviço.
2. **`error_patterns` por usuário, não por sessão.** Hoje os padrões recorrentes
   zeram quando você começa uma conversa nova, então um erro crônico pode nunca
   chegar às 3 ocorrências. Precisa de migração + backfill. (Não confundir com
   `detected_patterns`: aquela é por usuário e permanente, mas guarda os avisos
   **já emitidos** — quem conta as ocorrências até disparar continua sendo esta.)
3. **Compactação de histórico.** `HISTORY_LIMIT = 24` corta a conversa em cru; em
   papos longos o começo simplesmente desaparece. Um resumo rolante preservaria
   o fio da meada.
