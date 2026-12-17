# English Conversation Tutor

Um app web de **conversação em inglês**. Cada conversa é com uma **pessoa nova,
inventada pela IA**, que você acabou de conhecer numa situação do dia a dia —
uma cafeteria, a academia, o portão de embarque de um voo atrasado, a cozinha
de uma festa. Você não escolhe com quem fala nem sabe quem é: a tela mostra só
**a cena**, você puxa o assunto, e descobre nome, idade, trabalho e o resto
conversando. Ou, se preferir, **monte a conversa do seu jeito**: nas
configurações você descreve, como um prompt, quem é a pessoa, onde vocês estão
e o que está acontecendo, e esse **contexto** aparece no **+ Nova**, ao lado do
**Random**.

A pessoa só conversa — nunca vira professor. A ajuda vem **em volta** da
conversa, em cartões: depois de cada mensagem sua, a **correção de tudo** o que
você escreveu (sua frase → versão corrigida → explicação de cada erro) e **três
jeitos de continuar** (uma resposta possível, outra com opinião ou experiência,
e uma pergunta para devolver). Tudo **estritamente no seu nível** (A1 → C2),
o que você escolhe nas configurações.

Interface estilo mensageiro (WhatsApp/Telegram): a pessoa à esquerda, você à
direita. Dá para digitar ou **segurar o microfone e falar** — aí a pessoa
**responde em voz alta**, com sotaque americano. Só a conversa é falada: a
correção e as sugestões continuam na tela, como texto.

---

## Com quem você conversa

A maior causa de "cheiro de robô" em chats de IA é a **ausência de um eu
estável**: sem identidade fixa, o modelo inventa uma pessoa ligeiramente
diferente a cada turno e nunca consegue ter uma opinião, uma piada recorrente
ou uma vida. A segunda maior é a **falta de variedade**: peça a um modelo "uma
pessoa aleatória" dez vezes e você conhece a mesma designer de 32 anos que ama
trilhas e café, dez vezes.

Por isso cada pessoa é montada em duas metades
([`src/lib/ai/persona.ts`](src/lib/ai/persona.ts)):

1. **O sorteio, em código** (`rollPersonaSeed`): gênero, idade (25–65), cidade e
   país, profissão, dois traços de personalidade, dois hobbies e o lugar onde
   vocês se encontram — com aleatoriedade de verdade, a partir das listas de
   [`persona-seeds.ts`](src/lib/ai/persona-seeds.ts). O lugar respeita a sua
   hora local (ninguém abre uma conversa às 23h numa feira), e o sorteio evita
   os nomes, lugares, cidades e profissões das suas conversas recentes.
2. **A história, pelo modelo** (`generatePersonaDetails`): uma chamada
   transforma o sorteio numa pessoa crível — aparência, de onde veio, família, o
   que está acontecendo na vida dela agora, opiniões que vai defender, jeito de
   falar — e escreve **a cena** que você lê. A cena mostra o lugar e o momento,
   no seu nível de inglês, e no máximo um gancho para puxar assunto ("alguém
   olha de novo o horário no celular"); nunca o nome, a idade, o gênero, a
   aparência ou o trabalho.

A ficha inteira fica gravada na conversa (`sessions.persona`) e vai para o
modelo em todo turno: é ela que mantém a pessoa a mesma do primeiro ao último
recado. Se a chamada do modelo falhar, a pessoa sai só do sorteio
(`fallbackPersonaDetails`) — mais simples, mas a conversa começa assim mesmo.

A pessoa fala inglês americano natural (quem não mora nos EUA ganha um motivo
na história). Países cujo inglês soa claramente diferente (Reino Unido,
Austrália…) ficam de fora por isso, e Brasil e Portugal ficam de fora para a
conversa não escorregar para o português.

**Você fala primeiro.** Nada é gerado até a sua primeira mensagem; na primeira
resposta, a pessoa reage ao que você disse e se apresenta rapidinho (o primeiro
nome e uma coisinha sobre ela). O cabeçalho só mostra o nome depois que ela o
disse no chat (`mentionsName` em [`src/lib/scene.ts`](src/lib/scene.ts)).

### Contextos: conversas do seu jeito

Em `/settings` → **Contextos de conversa** você escreve, como um prompt, a
conversa que quer — em português ou em inglês: "Você é recrutadora numa empresa
de tecnologia em Austin e está me entrevistando por vídeo para uma vaga de
desenvolvedor…". O **+ Nova** vira um menu: **Random** faz o de sempre, e cada
contexto seu aparece logo abaixo
([`src/lib/contexts.ts`](src/lib/contexts.ts)).

A conversa de um contexto segue o mesmo caminho de uma Random, com o seu texto
— o *brief* — no comando (`generateBriefPersonaDetails` em `teacher.ts`):

- **O brief manda.** Tudo o que ele diz — quem a pessoa é, onde e quando, como
  vocês se conhecem, o papel que ele te dá — vale como escrito. Ele é lido como
  um prompt: "você" é a pessoa, "eu" é você.
- **O sorteio só preenche o resto.** O que o brief não diz (nome, idade,
  personalidade, hobbies…) vem do mesmo sorteio da Random, como sugestão — por
  isso o mesmo contexto rende uma pessoa diferente a cada conversa.
- **A cena** te coloca no papel, se o brief te der um. Se a pessoa já te
  conhece (um amigo, um colega), a cena diz o nome dela, e ela não se
  apresenta.
- **O brief vai junto em todo turno**, para o chat e para a correção: o chat o
  segue mesmo onde a ficha não deu conta, e as sugestões respondem dentro do
  papel. O que é do papel ("sou um turista alemão") **não** vira memória sobre
  você.
- O que o brief **não** muda: o seu nível; a pessoa nunca corrige nem ensina
  (a correção continua nos cartões); e ela admite ser uma IA se você perguntar
  de verdade.

O texto é **copiado** para a conversa (`sessions.persona.brief`): editar ou
apagar um contexto não mexe nas conversas que já começaram com ele.

### Sempre no seu nível

O nível nas configurações é um **limite estrito**, não um alvo: nada o muda
sozinho, e a conversa nunca fica mais difícil no meio. O prompt não diz só
"fale simples" — isso sobe de nível em poucos turnos. Ele lista o vocabulário
de cada nível, a gramática de cada nível **até o seu**, e a gramática do nível
de cima como proibida (`levelLimit` em `prompt.ts`): o primeiro instinto de um
nativo é "Have you ever been…?", que é B1. As perguntas que a pessoa faz também
são das que o seu nível consegue responder (`QUESTION_ROOM`).

A mesma régua vale para a correção (a versão corrigida não "melhora" sua frase
com inglês mais difícil), para as explicações e para as sugestões.

### O que faz o chat soar humano

O prompt do chat ([`src/lib/ai/prompt.ts`](src/lib/ai/prompt.ts)) apoia-se nas
três alavancas que realmente mudam a voz de um modelo — adjetivos abstratos
("seja caloroso") não fazem quase nada:

| Alavanca | O que é |
| --- | --- |
| **Identidade fixa** | A ficha da pessoa, injetada em todo turno. |
| **Lista de tiques proibidos** | "That's fascinating!", "I'd love to hear more", "thank you for sharing", "Your English is very good!", repetir a frase do aluno de volta, usar o nome dele toda hora, começar duas mensagens igual, terminar toda mensagem com pergunta, markdown/listas/emoji. |
| **Exemplos ruim → bom** | Pares concretos de resposta má vs. resposta humana para as situações mais comuns (resposta de uma palavra, notícia ruim…), escritos para A2 e marcados como "copie a forma, nunca o conteúdo". |

Mais o que vem junto:

- **Ritmo variável** — a maioria das mensagens tem 1–3 frases curtas, algumas
  têm poucas palavras, e nunca o mesmo formato duas vezes seguidas.
- **Reciprocidade** — a pessoa conta coisas da vida dela, mostra emoções, tem
  opiniões, **discorda de vez em quando** (com educação) e faz piada quando
  cabe. Sem isso vira entrevista.
- **Pergunta só de vez em quando** — gente de verdade não termina toda fala com
  uma pergunta: reage, conta algo, dá uma opinião e deixa o outro continuar.
  Pedir isso ao modelo ("~3 em 4") não funcionava: cada resposta é escrita do
  zero, sem saber quantas já perguntaram, e ele perguntava sempre. Então quem
  decide é o código, a cada turno (`chooseQuestionMove` em `lib/ai/rhythm.ts`),
  lendo a própria conversa, e o modelo recebe uma ordem simples, "pergunte" ou
  "não pergunte", numa nota **depois** do histórico (`buildThisReplyNote`) — no
  system prompt, um histórico cheio de perguntas falava mais alto que ela. O
  prompt traz exemplos de como passar a vez sem perguntar.
  Dá **~1 pergunta a cada 3 respostas**, e nunca duas na mesma mensagem. Se
  você perguntou algo, ela responde e não devolve pergunta; se você travou
  ("yes", "ok", "I don't know"), ela pergunta; fora isso, depois de uma
  pergunta vem ao menos uma fala sem, e depois de 3 sem, ela pergunta de novo,
  para a conversa não morrer. Quando ela não pergunta, a Opção C das sugestões
  ("Ask something back") é a sua deixa para puxar assunto. A exceção são os
  contextos em que perguntar **é o papel** da pessoa (uma recrutadora te
  entrevistando, um médico, um atendente no balcão): ali o papel vence a regra.
  Medido com `npm run bench:models` (gpt-6-luna, 28 respostas): antes, 28/28
  tinham pergunta; depois, 14/14 obedeceram "não pergunte", 14/14 fizeram uma
  só quando mandadas, e o juiz preferiu as novas por 15 × 8 (5 empates).
- **Iniciativa** — quando um assunto acaba, ela puxa outro: algo da vida dela,
  algo acontecendo na cena, algo que você disse antes.
- **Consciência de tempo** — ela recebe o dia da semana, a parte do dia e **há
  quanto tempo você não escreve** (`describeGap` em `lib/time.ts`).
- **Estranhos de verdade** — a pessoa não recebe nada sobre você: nem nome, nem
  memória, nem língua nativa. Ela acabou de te conhecer.
- **Casos difíceis** — o que fazer quando você escreve em português, responde só
  "yes", está sendo grosso, conta uma tragédia, ou pergunta se ela é uma IA
  (resposta: ela **admite honestamente**, em uma linha, e segue sendo a
  personagem — nunca insiste que é humana).

### A correção e as sugestões

Depois de cada resposta, uma segunda chamada escreve os cartões
(`buildPanelsSystem` em `prompt.ts`):

- **Correção** — **todos** os erros da sua mensagem, não só os "importantes":
  gramática, palavra errada, expressão que um nativo não usaria, ortografia
  (inclusive apóstrofo e o "I" maiúsculo). Hábitos normais de chat — sem ponto
  final, primeira letra minúscula — não contam. O cartão mostra **sua frase**
  exatamente como você escreveu, a **versão corrigida** e natural, e a
  **explicação** de cada erro em linguagem simples. No A1/A2 as explicações vêm
  na sua língua nativa (`explainsInNativeLanguage`); do B1 em diante, em inglês,
  com botão 🌐 de tradução. Se a frase está certa, o cartão diz isso — e mostra
  um jeito mais natural só quando vale a pena.
- **Três jeitos de continuar** — Opção A (uma resposta possível), Opção B (outra
  resposta, com opinião ou experiência) e Opção C (uma pergunta para devolver),
  sempre sobre o que a pessoa acabou de dizer. São texto, de propósito — não
  botões que preenchem a caixa: digitar a frase você mesmo é o treino.
- **Memória** — fatos duráveis sobre você (trabalho, família, cidade…) são
  guardados e usados **só nas sugestões**, para a resposta sugerida falar da
  sua vida de verdade. Gerenciável em `/settings`.

### Voz: segure e fale

Com a caixa de texto vazia, o botão redondo é um **microfone**: segure enquanto
fala e solte para enviar (ou Espaço/Enter segurado, no teclado). Arrastar o dedo
para longe do botão — ou Esc — cancela. Ao soltar:

1. **Transcrição** (`POST /api/transcribe` → `transcribeLearner` em
   [`src/lib/ai/voice.ts`](src/lib/ai/voice.ts)). Quem transcreve é um modelo
   de linguagem que **ouve áudio** (`google/gemini-4-hydrogen`), não um
   speech-to-text: só ele pode ser avisado do que a pessoa acabou de dizer —
   que é o que resolve uma palavra deformada pelo sotaque ("Which beach?" →
   "Copacabana") — e de que **os erros do aluno devem ficar**. O cartão de
   correção julga exatamente esse texto: um transcritor que "conserta" o "I go
   to the beach yesterday" esconde o erro que o aluno precisava ver.
2. **O turno** segue como uma mensagem digitada, marcado como falado: a
   correção não corrige ortografia, pontuação nem homófonos (são do
   transcritor, não do aluno), e o cartão diz "What you said".
3. **A resposta é falada** assim que fica completa — enquanto os cartões ainda
   estão sendo escritos. Apertar o microfone interrompe a pessoa, como numa
   conversa de verdade. Mensagens digitadas são respondidas só em texto; o
   botão **Listen** toca qualquer resposta, na mesma voz.

**Modelos que inventam.** Um modelo de linguagem que sabe o que foi perguntado
"ouve" uma resposta no silêncio: com silêncio ou ruído depois de "Is this seat
free?", o `gemini-3.8-flash` escreveu "Hi! Yes, of course. Please sit down." 12
vezes em 12, qualquer que fosse o prompt. Por isso há duas barreiras antes de
aceitar uma transcrição: uma checagem de volume no servidor (`speechSeconds`,
grátis) que recusa silêncio e ruído constante sem chamar modelo nenhum, e um
**porteiro** — `openai/gpt-transcribe`, um speech-to-text, que não inventa —
chamado em paralelo: se ele não ouve palavra nenhuma, a transcrição é cancelada.
Ele responde em ~0,9 s, antes da transcrição, então não acrescenta espera; e se
o Gemini falhar, o texto dele (mais grosseiro com sotaque forte) é usado no
lugar.

**A voz da pessoa** é a ElevenLabs (`eleven-v4-turbo`), com uma voz americana
sorteada quando a conversa começa (`rollVoice`): uma das 5 femininas se a pessoa
é uma mulher, uma das 6 masculinas se é um homem — fora as que você ouviu das
duas últimas pessoas do mesmo gênero. Ela fica gravada na ficha
(`Persona.voice`), então a pessoa fala com a mesma voz do começo ao fim; as
conversas de antes do sorteio continuam com a voz que já tinham (`voiceFor`).
São vozes "Infinity": as vozes padrão da ElevenLabs (Sarah, Chris…) deixam de
existir em 31/12/2026. O áudio chega como PCM em stream
(`GET /api/speech?messageId=…`) e toca enquanto baixa
([`src/lib/voice/player.ts`](src/lib/voice/player.ts)): a fala começa ~0,6 s
depois do pedido. É por id de mensagem, nunca por texto livre — só falas reais
da pessoa, nas conversas do próprio aluno, viram áudio (pago) — e fica no cache
do navegador: "Listen" de novo não gera nem cobra de novo. Se a voz falhar, o
navegador lê a frase com uma voz dele em inglês, do mesmo gênero da pessoa
quando ele tiver uma — os navegadores não dizem o gênero das vozes, então vai
pelo nome (Zira, Samantha, David, Aaron…); sem nenhuma, fica a voz padrão.

**No navegador**, a gravação é feita com um AudioWorklet
([`public/voice/pcm-capture.worklet.js`](public/voice/pcm-capture.worklet.js),
[`src/lib/voice/recorder.ts`](src/lib/voice/recorder.ts)) que entrega as
amostras cruas, convertidas em WAV 16 kHz mono — o mesmo arquivo em Chrome,
Edge, Firefox e Safari (o MediaRecorder grava WebM num e MP4 no outro). O
microfone só funciona em HTTPS (ou `localhost`).

---

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Vercel AI SDK v7** (`ai`, `@ai-sdk/openai-compatible`) para o LLM
- **OpenRouter** como gateway do LLM → **`openai/gpt-6-luna`**, com o esforço de
  raciocínio ajustado por tarefa (ver abaixo) — e da voz: transcrição com
  **`google/gemini-4-hydrogen`**, fala com **ElevenLabs `eleven-v4-turbo`**, pela
  mesma chave
- **Neon PostgreSQL 18** + **Drizzle ORM**
- Deploy na **Vercel**

---

## Qual modelo faz o quê (OpenRouter)

O que o aluno sente não é a qualidade do modelo — é **quanto tempo a tela fica
parada**. E são duas esperas, não uma: o primeiro caractere da resposta, e os
cartões de correção e sugestões (dá para ir escrevendo a próxima mensagem, mas
ela só sai quando o turno é persistido). Então a
escolha é feita **medindo**, com os prompts e as funções reais do app
(`npm run bench:models`, em `scripts/bench-models.ts`) — não por reputação nem
por tabela de preço.

Cada tarefa tem a sua rota em `MODEL_ROUTES` (`src/lib/ai/provider.ts`): modelo,
esforço de raciocínio e modelo reserva (usado se o principal cair, e na nova
tentativa de um JSON quebrado).

| Tarefa | Modelo | Raciocínio | Reserva |
| --- | --- | --- | --- |
| Resposta da pessoa (`chat`, stream) | `openai/gpt-6-luna` | `none` | `anthropic/claude-haiku-5.5` |
| Correção + sugestões + memória (`panels`) | `openai/gpt-6-luna` | `low` | `openai/gpt-5.6-luna` |
| Ficha da pessoa e cena (`persona`, Random ou de um contexto) | `openai/gpt-6-luna` | `low` | `openai/gpt-5.6-luna` |
| Tradução | `openai/gpt-6-luna` | `none` | `anthropic/claude-haiku-5.5` |
| Transcrição da sua voz (`transcribe`, tier `priority`) | `google/gemini-4-hydrogen` | `minimal` | `google/gemini-3.8-flash` |
| Porteiro de fala (em paralelo à transcrição) | `openai/gpt-transcribe` | — | — |
| Voz da pessoa (`SPEECH_ROUTE` em `voice.ts`) | `elevenlabs/eleven-v4-turbo` | — | `elevenlabs/eleven-flash-v2.5` |

Medição de dezembro/2026, **feita antes das pessoas aleatórias** — com os
prompts do tutor fixo (o "Sam") e os painéis antigos (kit, estruturas,
avaliação): cinco alunos brasileiros de A1 a B2 (um com a mensagem já correta,
um com avaliação e drill pendentes), duas rodadas cada, e cada saída julgada às
cegas contra o modelo anterior por um modelo de um terceiro laboratório
(`google/gemini-4-hydrogen`). As chamadas mantiveram o formato (texto em stream,
um objeto JSON), então as escolhas continuam valendo, mas vale medir de novo
com o benchmark atualizado. A rota `persona` ainda não foi medida: usa o modelo
que escrevia a antiga abertura (14 de 14 JSON válidos) com esforço `low`, porque
o aluno espera por ela ao clicar em "Nova".

| | Antes (`gpt-5.6-luna`) | Agora (`gpt-6-luna`) |
| --- | --- | --- |
| 1º caractere do chat (p50 / p90) | 1,3 s / 2,1 s | 0,7–1,0 s / 0,8–1,6 s |
| Voz no chat (juiz cego) | — | empate: 13 × 13 e 4 empates, em 30 pares |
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
  de espera para a próxima mensagem sair, em todo turno. A caixa de texto já
  não fica bloqueada (dá para ir escrevendo), então vale medir de novo se o
  aluno sente essa espera.
- **`low` no chat** — melhor que `none` (5 × 2) mas dobra a espera pelo primeiro
  caractere.

#### Voz: medida com `npm run bench:voice`

O benchmark de voz ([`scripts/bench-voice.ts`](scripts/bench-voice.ts)) grava
16 frases típicas de um aluno brasileiro A1–B1 neste app — cada uma com o que a
pessoa tinha acabado de dizer, os erros de gramática rotulados e as palavras
ditas em português —, em duas vozes: sotaque de iniciante bem pesado com ruído
de fundo, e sotaque leve. Tudo codificado como o navegador grava. Cada
transcritor é pontuado pela taxa de erro de palavras (WER) e, para cada erro do
aluno, se o texto o **manteve**, o **corrigiu** (o erro some do cartão — o pior
resultado) ou o **perdeu** (ouviu errado):

| Transcrição | WER pesado / leve | Erros mantidos / corrigidos / perdidos (de 62) | Espera p50 / p90 |
| --- | --- | --- | --- |
| **`gemini-4-hydrogen`** (escolhido) | 3% / 0% | 57–59 / 2–3 / 1–2 | 3,0 s / 3,8 s |
| `gemini-3.8-flash` (reserva) | 4–6% / 1–3% | 46–53 / 5–10 / 3–6 | 2,6–4,0 s / 3,4–4,6 s |
| `gpt-4o-transcribe` | 11% / 0% | 49 / 3 / 10 | 1,2 s / 2,3 s |
| `elevenlabs/scribe-v2` | 12% / 3% | 40 / 9 / 13 | 0,8 s / 1,0 s |
| `gpt-transcribe` | 25% / 5% | 32 / 13 / 17 | 1,0 s / 1,2 s |
| `whisper-1` | 40% / 6% | 24 / 16 / 22 | 1,7 s / 2,3 s |

O **Whisper** sofre com sotaque forte ("I got to be ash which me whiffy") e, em
fala clara, **reescreve o aluno**: "he has 5 years, he speaks", "3 coffees per
day", "it's very hot" — exatamente os erros que o cartão precisa mostrar. Sem a
frase a que o aluno responde, o Flash vai de 4% para 7% no sotaque pesado: o
contexto faz parte da escolha. Os detalhes (incluindo outros 12 transcritores
testados) estão em `MODEL_ROUTES`.

Para a voz da pessoa, cada candidato leu quatro falas; um juiz de áudio de
outro laboratório (`google/gemini-4-hydrogen`) disse qual sotaque ouvia e
comparou as vozes **duas a duas, às cegas** ("qual soa mais como um americano
de verdade conversando?"). Todas as finalistas soaram americanas; a ElevenLabs
venceu a Microsoft (7×1), a xAI (4×0) e o Kokoro (6×2), e o `eleven-v4-turbo`
venceu o `eleven-flash-v2.5` com a mesma voz (3×1 na feminina e na masculina),
com o primeiro áudio em 0,5–0,7 s. Ele não aceita `speed`, mas já fala ~25%
mais devagar que o Flash, com pausas naturais. Tabela completa em
`SPEECH_ROUTE`.

**Custo de um turno falado**: ~US$ 0,006 da transcrição (porteiro incluído) +
~US$ 0,004 da voz (≈100 caracteres) + o turno de texto — uns US$ 0,01, contra
US$ 0,0005 de um turno digitado. Os botões mais baratos, se precisar: a
transcrição no tier padrão (metade do preço, ~0,8 s a mais) ou no
`gemini-3.8-flash` (~1/5, um pouco menos fiel aos erros); a voz no
`x-ai/grok-voice-tts-1.0` (~1/4 do preço, perdeu nos duelos).

> **Créditos e chamadas simultâneas.** A OpenRouter reserva crédito para cada
> chamada em andamento, e uma chamada de speech-to-text (o porteiro) reserva bem
> mais do que custa: ~US$ 0,70–1,00 enquanto dura. Medido com US$ 2,12 livres no
> limite da chave: duas simultâneas passaram, a terceira voltou com **402**. Ou
> seja, o crédito livre — o menor entre o saldo da conta e o que resta do limite
> da chave — precisa de alguns dólares de folga para cada pessoa que possa estar
> falando ao mesmo tempo. Se o porteiro levar 402, a transcrição é aceita sem
> ele (a checagem de volume continua valendo) e o log mostra
> `[voice] speech gate unavailable`.

> Toda chamada deixa uma linha `[llm]` no log do servidor — modelo, provedor,
> tokens (inclusive de cache e de raciocínio), custo em US$ e latência. É por
> ela que se confere em produção o que o benchmark previu. Para avaliar um
> modelo novo: `npm run bench:models -- run <rótulo> --chat <modelo@esforço>
> --panels <modelo@esforço> --persona <modelo@esforço>`, depois `judge` e
> `report` (instruções no topo do script; cada rodada custa centavos). As
> conversas do benchmark são todas com uma pessoa fixa, o antigo Sam
> (`BENCH_PERSONA` em `scripts/bench-fixtures.ts`), para que os modelos sejam
> comparados na mesma situação.

### Como a resposta chega rápido

Uma mensagem sua dispara **duas chamadas, uma depois da outra**:

1. `streamText` escreve a resposta da pessoa — texto puro, sem schema, então ela
   aparece na tela token a token, imediatamente.
2. `generateObject` monta a correção, as sugestões e a memória quando a resposta
   termina. Tem que esperar: as sugestões são jeitos de responder ao que a
   pessoa **acabou** de dizer. Enquanto isso, a tela mostra "Checking your
   sentence…" (o evento `reviewing` do stream).

A resposta é gravada no banco no momento em que fica completa — o evento
`reviewing` já leva o id dela —, e os cartões são acrescentados a ela depois.
É esse id que o cliente usa para pedir a voz da pessoa, que então toca enquanto
os cartões são escritos. Se a segunda chamada falhar, o turno é preservado sem
os cartões: a resposta que o aluno já leu (e ouviu) nunca é descartada.

Antes, uma única chamada `streamObject` produzia texto e painéis juntos: o
modelo tinha que se comprometer com a estrutura JSON desde o primeiro token, e
**nada** chegava à tela até o objeto inteiro estar pronto.

A ficha da pessoa é uma terceira chamada, uma vez por conversa, ao clicar em
"Nova".

### Nada espera à toa

Em volta das chamadas aos modelos, cada ida ao Neon é uma requisição HTTPS
(~135 ms medidos de um computador no Brasil; poucos ms da Vercel, na mesma
região do banco) — e cada ida e volta do navegador ao servidor também conta:

- **Uma ida ao banco por requisição.** Quem está logado é buscado pelo cookie
  no mesmo `db.batch()` que os dados da página, do turno ou da voz
  (`currentUserQuery` e `sessionUserId` em `lib/auth/session.ts`): cada query
  já vem filtrada pelo dono do cookie, então nada de outro aluno volta antes da
  checagem.
- **Em paralelo, não em fila.** A mensagem do aluno é gravada enquanto a pessoa
  começa a responder; a resposta, enquanto os cartões começam a ser escritos; e
  o fim do turno (cartões, memória, conversa no topo da lista) vai num só
  batch.
- **O `/app` já chega com a conversa.** O servidor renderiza a conversa aberta —
  a deste aparelho, guardada num cookie (`lib/conversation-pin.ts`), ou a mais
  recente — em vez de o navegador pedi-la depois de carregar a página. Só depois
  do botão Voltar/Avançar ela é pedida de novo (`GET /api/session`): o Next
  devolve a página do cache dele, como estava quando foi renderizada.
- **Sem `loading.tsx`.** Com as páginas respondendo em uma ida ao banco, uma
  tela de carregamento só atrasava o conteúdo: o React a mantém por pelo menos
  300 ms. Quando uma navegação demora (servidor frio), o link clicado pulsa
  (`LinkPending`).
- **No navegador.** O zod não vai mais para o bundle (os níveis CEFR moram em
  `lib/levels.ts`, sem ele): eram 289 KB dos 397 KB de JavaScript próprio do
  `/app`. Durante o stream, só a bolha que está crescendo é redesenhada, no
  máximo uma vez por frame. A caixa de texto fica aberta durante o turno, e um
  Enter nesse meio-tempo envia assim que ele termina.

Medido no navegador, com o banco a ~110 ms por ida e os modelos simulados (1ª
palavra em 0,3 s, cartões em 2,5 s), mediana de 7 rodadas:

| | Antes | Depois |
| --- | --- | --- |
| Abrir o `/app` → última mensagem na tela | 729 ms | 143 ms |
| ⚙ → configurações na tela | 287 ms | 156 ms |
| Voltar ao chat → última mensagem na tela | 637 ms | 151 ms |
| Enter → 1ª palavra da resposta | 690 ms | 477 ms |
| Enter → correção e sugestões | 3880 ms | 3278 ms |

### Cache de prompt

Os prompts são grandes (medidos: ~2,7k tokens no chat, ~2,3k nas correções,
~1,5k na ficha da pessoa) e boa parte deles é fixa. Cada prompt é montado em duas
partes (`SystemPrompt` em `prompt.ts`): a **estável** — instruções e JSON
Schema, byte a byte igual para todo aluno, toda pessoa e todo nível — vem
primeiro e é marcada como ponto de cache; a **volátil** — a ficha da pessoa, o
aluno, o nível, a mensagem a corrigir, a resposta da pessoa — vem depois. O
provedor lê a parte estável do cache por 1/10 do preço de entrada, para todos
os alunos.

Por isso a ficha da pessoa fica na parte volátil: muda a cada conversa, e na
estável invalidaria o cache de todo mundo. Dentro de uma conversa ela não muda,
e vem antes do que muda a cada turno.

A ordem de perguntar ou não (`buildThisReplyNote`) muda quase todo turno, então
vai depois do histórico, não no system prompt: assim as instruções, a ficha e o
histórico chegam iguais de uma chamada para a outra, e o histórico também é lido
do cache.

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
   sem isso, um campo opcional faltando descartava o turno inteiro.
2. **Reparo estrutural** (`repairModelJson`) — aplica a regra "depois de uma
   vírgula tem que vir um membro; se vier o fecha-container, é lixo". Só apaga
   pontuação e fecha brackets, nunca reescreve valor, e revalida antes de
   aceitar. Custo zero.
3. **Uma nova tentativa, no modelo reserva** (`generateStructured`) — rede para
   o que o reparo não cobre. O mesmo prompt quase nunca quebra igual duas vezes
   — e num modelo diferente, menos ainda. Custa um round-trip, e só no turno que
   falhou.

Se ainda assim a correção falhar, o turno é salvo sem os cartões: a mensagem
que o aluno já leu na tela nunca é descartada. Se for a ficha da pessoa, ela
sai só do sorteio.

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
   próprio admin) acessam as conversas. É assim que filhos e amigos entram: cada
   um cria a própria conta, com o próprio nível, e o admin aprova.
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
    api/chat/route.ts       # sua mensagem → resposta em stream + correção/sugestões
    api/session/route.ts    # cria conversa (Random ou de um contexto) / carrega conversa
    api/transcribe/route.ts # sua voz (WAV) → texto
    api/speech/route.ts     # uma fala da pessoa → a voz dela (PCM em stream)
    api/translate/route.ts  # traduz um trecho curto para a língua do aluno
    forgot/page.tsx         # pedir link de redefinição de senha
    reset/page.tsx          # definir nova senha a partir do link do e-mail
    settings/page.tsx       # nível + língua + contextos + senha + memória
    page.tsx, layout.tsx, globals.css
  components/                # ChatApp, NewConversationMenu, SceneCard, MessageBubble,
                             # FeedbackCard, SuggestionsCard, ChatInput, PushToTalk,
                             # TranslatableText, LanguageSettingsForm, LevelSettingsForm,
                             # ConversationContextsSettings, LinkPending,
                             # auth/{AuthShell,LoginForm,RegisterForm,
                             # ForgotForm,ResetForm,ChangePasswordForm}...
  lib/
    ai/
      provider.ts            # OpenRouter: um modelo por tarefa (MODEL_ROUTES)
      usage.ts               # linha [llm] por chamada: tokens, cache, custo, latência
      schema.ts              # schemas Zod (correção, sugestões, memória) + PersonaTurn
      persona.ts             # sorteio da pessoa + ficha (o que o modelo escreve),
                             # da Random ou a partir do brief de um contexto
      persona-seeds.ts       # as listas do sorteio: lugares, cidades, profissões…
      prompt.ts              # prompts da ficha (Random e brief), do chat e da
                             # correção (estável + volátil)
      rhythm.ts              # se a próxima fala da pessoa pergunta ou não
      teacher.ts             # as chamadas: ficha, resposta em stream, correção
      chat-stream.ts         # leitura do stream NDJSON no cliente
      translate.ts           # chamada do tradutor
      translatePrompt.ts     # prompt focado do tradutor
      voice.ts               # transcrição (+ porteiro de fala) e a voz da pessoa
    voice/
      recorder.ts            # microfone → WAV 16 kHz (AudioWorklet), no navegador
      player.ts              # toca a voz da pessoa enquanto ela baixa (Web Audio)
    scene.ts                 # o que a tela pode saber da pessoa (cena + nome oculto)
    contexts.ts              # contextos de conversa: limites e tipos (cliente e servidor)
    conversation-pin.ts      # qual conversa este aparelho tem aberta (cookie)
    theme.ts, theme-cookie.ts # o cookie do tema: no servidor / no navegador
    auth/
      actions.ts             # register, login, logout, aprovar/rejeitar,
                             # update level/language, forgetMemory,
                             # contextos (criar/editar/apagar),
                             # forgot/reset/changePassword, logoutAllOther
      password.ts            # hash/verify (scrypt)
      reset.ts               # tokens de reset (criar, validar, consumir)
      session.ts             # sessão por cookie HttpOnly (auth_sessions), e as
                             # queries para buscar o usuário no batch da página
      validation.ts          # Zod (register, login, password, reset, change, contexto)
    email/smtp.ts            # wrapper Nodemailer/SMTP (envio do e-mail de reset)
    languages.ts             # lista de línguas nativas suportadas (código + label)
    db/
      schema.ts              # users, auth_sessions, sessions (com a persona),
                             # messages, user_memories, conversation_contexts,
                             # password_reset_tokens
                             # (+ tabelas e colunas legadas, sem uso)
      index.ts               # cliente Drizzle + Neon (lazy)
    services/conversation.ts # orquestra IA + banco: criar conversa, turno, memória
    time.ts                  # daypart, weekday e "há quanto tempo você sumiu"
    levels.ts                # os níveis CEFR (sem zod: vão para o navegador) e
                             # os níveis até o seu / o de cima (para os prompts)
    levelMeta.ts
public/voice/
  pcm-capture.worklet.js     # captura do microfone (roda na thread de áudio)
drizzle/                     # migrações SQL geradas
scripts/
  bench-models.ts            # benchmark de modelos (npm run bench:models)
  bench-fixtures.ts          # conversas com erros rotulados + a pessoa fixa delas
  bench-voice.ts             # benchmark de transcrição e de vozes (npm run bench:voice)
  reset-conversations.ts     # apaga todas as conversas (CONFIRM=YES)
```

---

## Como as funcionalidades mapeiam no código

- **"+ Nova" → uma pessoa nova** → o menu (`NewConversationMenu.tsx`) oferece
  Random e os seus contextos; `ChatApp.tsx` chama `POST /api/session` (com
  `contextId`, quando é um contexto), que sorteia e escreve a pessoa
  (`createSession` em `services/conversation.ts`) e devolve só a cena. Nenhuma
  mensagem é gerada: a tela mostra o `SceneCard` e espera você falar.
- **Contextos** → tabela `conversation_contexts` (por usuário: nome + prompt),
  editada em `/settings` (`ConversationContextsSettings.tsx`, com as actions em
  `lib/auth/actions.ts`). Ao começar uma conversa, o prompt é copiado para
  `Persona.brief`; dali ele entra na ficha (`buildBriefPersonaSystem`), no chat
  (`personaBlock`) e na correção (`TurnContext.brief`), em `prompt.ts`.
- **A cena** → `SceneCard.tsx`, com botão 🌐 de tradução. O cliente só recebe o
  `SceneView` (`lib/scene.ts`): o lugar, o texto da cena e o primeiro nome —
  que o cabeçalho e o avatar só mostram depois que a pessoa o disse no chat (ou
  de cara, quando a cena de um contexto o diz: alguém que você já conhece).
- **O turno** → `POST /api/chat` (`advanceConversationStream`): grava sua
  mensagem, transmite a resposta da pessoa em NDJSON (`userMessage` →
  `partial`… → `reviewing` → `done`; ver `lib/ai/chat-stream.ts`), escreve a
  correção e as sugestões, e grava o turno (`messages.payload`, tipo
  `PersonaTurn`).
- **Pergunta ou não** → `chooseQuestionMove` (`lib/ai/rhythm.ts`) lê a
  conversa e decide, a cada turno, se a resposta pergunta algo (ou usa
  `TurnContext.question`, quando vem pronto, como no benchmark);
  `streamTeacherChat` manda a ordem como uma mensagem de sistema **depois** do
  histórico (`buildThisReplyNote`, em `prompt.ts`), com o `question_room` nos
  turnos que perguntam.
- **Correção** → `FeedbackCard.tsx`, campo `feedback` do schema (`mistakes`,
  `corrected`, `naturalAlternative`). A frase do aluno vem do próprio turno
  (`learnerMessage`), nunca reescrita pelo modelo. Se o modelo listar os erros
  mas esquecer a versão inteira, o cartão a remonta aplicando as correções.
- **Três jeitos de continuar** → `SuggestionsCard.tsx`, campo `suggestions`
  (`answer`, `another`, `question`, mais `replyFocus`, nunca exibido: a pergunta
  da última fala da pessoa, que o modelo copia antes de escrever as opções). A
  chamada recebe a conversa como **uma** transcrição (`buildPanelsInput`, em
  `prompt.ts`), terminando na fala que as sugestões respondem — em turnos de
  chat, o modelo se punha no lugar da pessoa e escrevia a próxima fala *dela*.
  Aberto só na resposta mais recente.
- **Nível estrito** → coluna `users.english_level` (escolhida no `/register`,
  editável em `/settings`), lida **a cada turno**: mudar o nível vale a partir
  da próxima mensagem, inclusive na conversa atual. Nada a muda sozinho.
- **Voz** → segurar o microfone: `usePushToTalk` (`PushToTalk.tsx`) grava com
  `lib/voice/recorder.ts`; `ChatApp.tsx` manda o WAV para `POST /api/transcribe`
  (`transcribeLearner`) com a última fala da pessoa como contexto, e envia o
  texto como um turno com `spoken: true` (vira `TurnContext.spoken` na correção
  e `PersonaTurn.learnerSpoke` no turno gravado — o que põe o ícone 🎤 na sua
  bolha e o "What you said" no cartão). No `reviewing`, a resposta de um turno
  falado toca sozinha (`personaVoice.play` → `GET /api/speech`); "Listen" toca
  qualquer uma.
- **Língua nativa + tradução sob demanda** → coluna `users.native_language`
  (escolhida no `/register`, editável em `/settings`). Decide a língua das
  explicações no A1/A2 e ajuda a correção a antecipar erros típicos de falantes
  daquela língua — só na correção: a pessoa não sabe de onde você é. A cena, as
  falas e as explicações (do B1 em diante) ganham um botão 🌐 que traduz aquele
  trecho via `/api/translate` (`generateText` com prompt focado de tradução,
  cache client-side). O inglês a ser aprendido — a versão corrigida, as
  sugestões — nunca é traduzido.
- **Memória** → tabela `user_memories` (escopo por **usuário**, não por
  conversa). A chamada da correção extrai fatos duráveis (`memoryUpdates`) e
  eles voltam **só** para as sugestões. Gerenciável em `/settings`.
- **Consciência de tempo** → o cliente manda o `daypart` e o `weekday` **locais**
  (o servidor roda em UTC). Eles escolhem lugares que fazem sentido naquela
  hora, entram na cena e no chat; o servidor calcula o silêncio desde a sua
  última mensagem com `describeGap()`. Gaps abaixo de 10 minutos são ignorados.
- **Conversas antigas** → as do tempo do tutor fixo não têm `persona` e nunca
  são retomadas: quem abrir o app depois da atualização começa com uma pessoa
  nova. Os dados delas continuam no banco; para apagá-los, `CONFIRM=YES mise
  run db:reset-conversations`.

> **Após atualizar:** aplique a migração nova no Neon uma vez, **antes** de
> publicar o código — `mise run db:apply` (ou `mise run db:push`). A última é
> `0009` (`conversation_contexts`): só cria uma tabela nova, sem perda de dados. As
> colunas e tabelas que ficaram sem uso (`topic`, `custom_topic`,
> `topic_context`, `recent_error_score`, `level_drift`,
> `turns_since_assessment`, `error_patterns`, `detected_patterns`) seguem
> declaradas em `schema.ts`, marcadas como legadas: apagá-las deve ser uma
> migração própria, deliberada. A voz não precisou de migração: o "falado" vive
> no `payload` (jsonb) da resposta.

---

## Melhorias ainda não feitas

Coisas que valem a pena e que **não** foram implementadas:

1. **Lista de conversas.** Só a última conversa é retomada; ao clicar em "Nova",
   a anterior continua no banco mas some da tela. Com uma pessoa diferente em
   cada conversa, poder voltar a alguém faz mais sentido do que antes.
2. **Compactação de histórico.** `HISTORY_LIMIT = 24` corta a conversa em cru; em
   papos longos o começo simplesmente desaparece. Um resumo rolante preservaria
   o fio da meada — e o que a pessoa inventou sobre si no caminho.
3. **Medir de novo.** O benchmark já está atualizado para os prompts novos
   (`--persona` inclusive), mas os números de `MODEL_ROUTES` são da versão
   anterior.
4. **Voz mais cedo.** A voz só é pedida quando a resposta inteira está pronta
   (~1 s depois do primeiro caractere). Mandar cada frase para a ElevenLabs
   assim que ela termina começaria a falar antes, ao custo de várias chamadas
   por resposta e de juntar os pedaços sem emenda audível.
5. **Áudio de aprendizes de verdade no benchmark.** O sotaque de
   `npm run bench:voice` é sintético (vozes pt-BR lendo inglês). Gravações
   reais de alunos mediriam melhor: cada uma entraria como uma frase em
   `UTTERANCES` (o que foi dito, os erros rotulados) e um arquivo em
   `.bench/voice/clips`.
6. **Pronúncia.** A transcrição recupera a palavra que o aluno quis dizer, mas
   não diz a ele qual palavra ele pronunciou mal. O mesmo modelo que ouve o
   áudio poderia apontar isso no cartão de correção.
