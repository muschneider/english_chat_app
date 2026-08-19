# Vender app vs ChatGPT/Gemini

**Session ID:** ses_ff0cd3141ffe12dbkDh1GBtTlC
**Created:** 8/17/2026, 7:09:43 AM
**Updated:** 8/17/2026, 7:56:18 AM

---

## User

Como eu poderia vender essa aplicação ? O que levaria alguem a pagar por ela mensalmente e nao usar diretamente um chatgpt ou gemini ? onde poderia anunciar ? me ajuda com tudo que preciso saber e nem  sei como perguntar

---

## Assistant (Plan · Claude Opus 5 · 374.8s)

_Thinking:_

This is a business/marketing question about monetizing their app — why pay monthly versus using ChatGPT/Gemini directly, and where to advertise. Since I'm in plan mode, I should first explore the english_chat_app codebase to understand what it actually does before building a go-to-market plan.

I'll use the explore agent and read key files, then respond in Portuguese since that's the language the user wrote in.

Vou primeiro entender o que a aplicação realmente faz antes de opinar sobre posicionamento e venda.

**Tool: bash**

**Input:**
```json
{
  "command": "ls -la"
}
```

**Output:**
```
total 424
drwxr-xr-x  8 mauro mauro   4096 ago 14 10:34 .
drwxr-xr-x 15 mauro mauro   4096 jul 29 12:24 ..
drwxr-xr-x  3 mauro mauro   4096 jul 28 06:49 drizzle
-rw-r--r--  1 mauro mauro    253 jul 22 08:31 drizzle.config.ts
-rw-r--r--  1 mauro mauro    325 ago 14 08:41 .env
-rw-r--r--  1 mauro mauro   1846 ago 14 10:32 .env.example
-rw-------  1 mauro mauro    133 ago 14 08:40 .env.local
drwxr-xr-x  7 mauro mauro   4096 ago 14 10:41 .git
-rw-r--r--  1 mauro mauro    722 ago 14 10:32 .gitignore
-rw-r--r--  1 mauro mauro   1609 ago 14 10:32 mise.toml
drwxr-xr-x 10 mauro mauro   4096 ago 14 10:35 .next
-rw-r--r--  1 mauro mauro    268 jul 22 08:31 next.config.ts
-rw-r--r--  1 mauro mauro    251 ago 14 10:38 next-env.d.ts
drwxr-xr-x 62 mauro mauro   4096 jul 31 09:16 node_modules
-rw-r--r--  1 mauro mauro   1157 ago 14 10:34 package.json
-rw-r--r--  1 mauro mauro 114135 ago 14 10:34 package-lock.json
-rw-r--r--  1 mauro mauro     94 jul 22 08:31 postcss.config.mjs
-rw-r--r--  1 mauro mauro  22628 ago 14 10:33 README.md
drwxr-xr-x  2 mauro mauro   4096 jul 23 07:13 scripts
drwxr-xr-x  6 mauro mauro   4096 jul 22 08:40 src
-rw-r--r--  1 mauro mauro    717 jul 22 16:16 tsconfig.json
-rw-r--r--  1 mauro mauro 214547 ago 14 10:34 tsconfig.tsbuildinfo

```

**Tool: task**

**Input:**
```json
{
  "description": "Explorar app de inglês",
  "prompt": "Explore very thoroughly the codebase at /home/mauro/ws/dev/labs/english_chat_app and produce a detailed factual report about WHAT THIS PRODUCT ACTUALLY DOES from a product/user perspective (not just tech).\n\nI need you to find and report:\n\n1. **Product purpose**: What does the app do for an end user? Read README files, docs, landing pages, marketing copy, i18n/translation files, onboarding screens, any product spec.\n\n2. **Feature inventory**: List EVERY user-facing feature you can find. Look at routes/pages, UI components, API endpoints, database models/schema. Examples of what to look for: chat with AI, speech recognition, pronunciation feedback, grammar correction, spaced repetition / flashcards, level assessment (CEFR A1-C2), progress tracking, streaks, gamification, lesson plans, scenarios/roleplay, vocabulary lists, writing correction, listening exercises, tutor personas, etc.\n\n3. **Tech stack**: Framework, language, DB, hosting hints, AI providers used (OpenAI, Gemini, Anthropic, Whisper, ElevenLabs, Azure Speech, etc). Find which models are called and where. Look at package.json / requirements.txt / pyproject.toml / go.mod etc.\n\n4. **Monetization state**: Is there ANY billing code? Stripe, Mercado Pago, PayPal, subscription models, plan tiers, usage limits, paywalls, free trial logic, credits system? Search for \"stripe\", \"subscription\", \"plan\", \"billing\", \"checkout\", \"price\", \"premium\", \"free_tier\", \"quota\", \"limit\".\n\n5. **Auth & multi-tenancy**: Is there user auth? Multi-user support? Or is it single-user/local only?\n\n6. **Maturity assessment**: Is this a working product, a prototype, or a skeleton? Count roughly: number of source files, whether tests exist, whether there's deployment config (Dockerfile, vercel.json, fly.toml, railway, etc), git history size/recency.\n\n7. **Language/market signals**: Is the UI in Portuguese, English, or both? Is it targeted at Brazilian learners of English? Any evidence of target audience (copy, comments, docs)?\n\n8. **AI cost drivers**: What per-user costs would exist? (TTS, STT, LLM tokens, image gen). Quote actual model names found in code.\n\nReport concrete file paths and quote relevant snippets. Be exhaustive on features — this is the most important part. Do NOT modify any files, read-only exploration.",
  "subagent_type": "explore"
}
```

**Output:**
```
<task id="ses_ff0cce06cffeipKg71BiTC36yQ" state="completed">
<task_result>
I have completed a thorough exploration. Here is the full report.

---

# Product Report: `english_chat_app` ("English Conversation Tutor" / "EnglishTutor")

**Repo:** `git@github.com:muschneider/english_chat_app.git` · branch `main` · working tree clean
**Location:** `/home/mauro/ws/dev/labs/english_chat_app`

---

## 1. Product Purpose

An **AI English-conversation practice web app in which the pedagogy is deliberately hidden from the chat itself.** The learner texts with "Sam," an AI friend, and all teaching (corrections, vocabulary scaffolding, level assessment) is pushed into side panels around the conversation.

The thesis is stated in the first paragraph of `README.md:3-9`:

> Um app web de **conversação em inglês** onde você conversa com o **Sam** — um amigo (de IA) que fala inglês e, sem você perceber, é um ótimo professor. O chat é só chat: nenhuma correção, nenhuma dica, nenhum "muito bem!". Toda a pedagogia acontece **fora da conversa**, em painéis laterais: um **"kit de sobrevivência"** (verbos, expressões, conectores, dica de gramática) antes de você responder e um **feedback seletivo** depois. O nível de ajuda sobe e desce sozinho conforme o seu desempenho (A1 → C2).

The landing page tagline (`src/app/page.tsx:176-187`):
> **"Fale inglês de verdade, com ajuda na medida certa"** — "Um professor de IA que conversa com você, entrega um kit de sobrevivência com as palavras certas e corrige só o que importa — do **A1 ao C2**, sem travar a conversa."

App header tagline (`src/lib/ai/persona.ts:37`): `"Your English-speaking friend · chat, don't study"`

### The differentiating design idea: the tutor is a *person*

`src/lib/ai/persona.ts` defines a fixed character sheet, and the README (`:16-36`) explains why:

> **Sam**, 34, de Portland, mora em Lisboa há 4 anos, designer de produto remoto, tem um gato cinzento e barulhento chamado Pepper... e está **aprendendo português com muita dificuldade**.
> Esse último detalhe é o coração do design: Sam também é um aprendiz sofrendo com uma língua. Isso torna a relação recíproca em vez de professor-sobre-aluno.

The system prompt enforces this with a **banned-phrases blacklist** (`src/lib/ai/prompt.ts:106-122`):
```
- "That's fascinating!" · "What a great question!" · "I'd love to hear more!" ·
  "That sounds like an amazing experience!" · "Thank you for sharing that."
- "I'm here to help" · "Feel free to…" · ... · "Great job!" · "You're doing great!"
- Restating their message back to them before you reply.
- Ending every message with a question.
- Bullet points, numbered lists, bold text ... You are texting from your phone.
```

And a **"golden rule"** (`prompt.ts:40-56`):
> The 'conversation' field is pure chat. It contains ZERO teaching. ... Even if they ask "was that correct?", stay in character — "yeah, that came through fine" — and put the real correction in 'feedback'.

It even specifies honesty about being an AI (`prompt.ts:195-198`): *"THEY ASK IF YOU'RE A REAL PERSON. Be honest — you're an AI... Never insist you're human."*

---

## 2. Feature Inventory (exhaustive)

### 2.1 Public landing / marketing (`src/app/page.tsx`, 928 lines, all Portuguese)
| # | Feature | Location |
|---|---|---|
| 1 | Sticky navbar w/ anchors: Recursos, Como funciona, Planos, FAQ | `page.tsx:45-136` |
| 2 | Mobile hamburger menu (`<details>` based) | `page.tsx:106-131` |
| 3 | Hero + "Começar grátis" CTA + "Sem cartão de crédito" microcopy | `page.tsx:155-217` |
| 4 | **Static fake chat mockup** selling the UX (survival kit chips, feedback card with `I go → I went`) | `page.tsx:225-313` |
| 5 | Stats strip: "A1 → C2", "Tempo real", "Fala & ouve", "24/7" | `page.tsx:319-342` |
| 6 | 6 feature cards (kit, adaptive levels, smart correction, pattern detection, 3-level help, voice) | `page.tsx:348-402` |
| 7 | "Como funciona" 4-step section | `page.tsx:443-499` |
| 8 | CEFR level ladder A1→C2 with color dots | `page.tsx:505-552` |
| 9 | **3-tier pricing table** (see §4 — non-functional) | `page.tsx:558-675` |
| 10 | 6-item FAQ accordion | `page.tsx:681-736` |
| 11 | Final CTA + footer w/ product/account link columns | `page.tsx:742-855` |
| 12 | Auth-aware CTAs (routes to `/app`, `/pending`, or `/register`) | `page.tsx:11-13` |
| 13 | Theme toggle available pre-login | `page.tsx:79` |

### 2.2 Authentication & account
| # | Feature | Location |
|---|---|---|
| 14 | Register: name, email, password (min 8), **CEFR self-level**, **native language** | `RegisterForm.tsx`, `AuthShell.tsx:79-155` |
| 15 | Login w/ timing-attack mitigation (dummy hash compare for unknown emails) | `actions.ts:113-119` |
| 16 | Logout | `actions.ts:129-132` |
| 17 | **Admin-approval gate** — new accounts are `pending` | `db/schema.ts:47-50` |
| 18 | `/pending` page, distinct copy for pending vs rejected | `app/pending/page.tsx` |
| 19 | Forgot password `/forgot` → SMTP email w/ single-use token | `actions.ts:274-309` |
| 20 | Anti-enumeration: identical response regardless of email existence | `actions.ts:265-266` |
| 21 | Reset rate limit: **3 requests / 15 min / user** | `lib/auth/reset.ts:9-11` |
| 22 | Reset `/reset?token=…`, 1h TTL, single-use, kills all sessions, auto re-login | `actions.ts:318-371` |
| 23 | Change password while logged in (requires current pw, kills other sessions) | `actions.ts:378-426` |
| 24 | "Sair de todos os outros dispositivos" | `actions.ts:432-451` |
| 25 | Sessions: HttpOnly cookie, 30-day TTL, only SHA-256 hash in DB | `lib/auth/session.ts:10-34` |
| 26 | scrypt password hashing (`scrypt$salt$hash`), constant-time verify | `lib/auth/password.ts` |
| 27 | Branded HTML+text password-reset email in **Portuguese** | `lib/email/smtp.ts:75-131` |

### 2.3 Admin panel (`src/app/admin/page.tsx`)
| # | Feature |
|---|---|
| 28 | Pending-approval queue with count badge |
| 29 | Approve / Reject buttons (server actions) |
| 30 | Full user table: name, email, role, status badge, actions |
| 31 | Admin cannot reject themselves (`actions.ts:152`) |
| 32 | CLI admin seeding, idempotent, auto-generates 144-bit password (`scripts/seed-admin.ts`) |

### 2.4 Chat core (`src/components/ChatApp.tsx`)
| # | Feature | Location |
|---|---|---|
| 33 | Messenger-style UI, Sam left / learner right, avatar initial | `MessageBubble.tsx` |
| 34 | **Token-by-token streaming** of Sam's reply over NDJSON | `conversation.ts:736-819`, `chat-stream.ts` |
| 35 | Optimistic user bubble, replaced by persisted one | `ChatApp.tsx:144-188` |
| 36 | Animated typing indicator | `TypingIndicator.tsx` |
| 37 | Auto-scroll to bottom | `ChatApp.tsx:35-41` |
| 38 | Auto-growing textarea; Enter=send, Shift+Enter=newline | `ChatInput.tsx:28-33, 99-104` |
| 39 | **Cross-device session resume**: localStorage pin → server's latest session → else create new | `ChatApp.tsx:53-101`, `conversation.ts:303-324` |
| 40 | "+ Nova" new-conversation modal | `TopicPicker.tsx` |
| 41 | **19 conversation topics** + 🎲 "Surpreenda-me" random | `lib/topics.ts:18-48` |
| 42 | Conversation auto-titled with the PT topic label | `conversation.ts:265` |
| 43 | Full transcript persisted (`messages` table w/ jsonb payload) | `db/schema.ts:166-182` |
| 44 | Error banner on failure | `ChatApp.tsx:355-359` |

**The 19 topics** (`topics.ts`): work · travel · fitness · business · technology · movies · books · daily routine · food · culture · hobbies · entrepreneurship · personal finance · philosophy · psychology · family · dreams · goals · **job interview (roleplay: "practice as if in one")**.

### 2.5 Pedagogy panels — the core product
| # | Feature | Schema field | Component |
|---|---|---|---|
| 45 | **Helpful Toolkit / "Kit de sobrevivência"** (collapsible) | `toolkit` | `SurvivalKit.tsx` |
| 46 | → Useful **verbs** | `usefulVerbs` | |
| 47 | → Useful **expressions / sentence frames** | `usefulExpressions` | |
| 48 | → Useful **connectors** (because, but, although…) | `usefulConnectors` | |
| 49 | → **Grammar tip** (💡, translatable) | `grammarTip` | |
| 50 | **Mini structure** answer template ("I usually + verb…") — A1/A2 only | `miniStructure` | |
| 51 | **Suggested/model answer** — A1 only | `modelAnswer` | |
| 52 | **Feedback card** — up to 3 corrections, `original → corrected` + explanation | `feedback.corrections` | `FeedbackCard.tsx` |
| 53 | → **"🗣️ Like a native"** rewrite of the whole idea | `nativeVersion` | |
| 54 | → **Specific encouragement** (explicitly *not* "Great job!") | `encouragement` | |
| 55 | **"🔎 I noticed a pattern"** alert after same error type hits 3× | `detectedPattern` | `PatternAlert.tsx` |
| 56 | → 2–3 targeted **practice drills** | `drills` | |
| 57 | **"I'm stuck" 🪜 escalating help, 3 levels** | `stuckHelp` | `StuckHelp.tsx` |
| 58 | → L1 keywords · L2 sentence starter · L3 three sample answers (**simple / natural / advanced**) | | |
| 59 | **Periodic CEFR assessment** every 6 learner replies | `assessment` | `AssessmentCard.tsx` |
| 60 | → Estimated level, warm summary, **💪 strengths**, **🎯 focus areas** | | |
| 61 | → One-click **"Ajustar meu nível para X"** applies the suggestion | | `AssessmentCard.tsx:41-52` |
| 62 | **Level badge** in header showing level + what help you get | | `LevelBadge.tsx` |

### 2.6 Adaptive level engine (`src/lib/levels.ts`)
| # | Feature | Detail |
|---|---|---|
| 63 | CEFR **A1→C2** adaptive difficulty | `CEFR_LEVELS` in `ai/schema.ts:20` |
| 64 | Model votes `up`/`down`/`same` every turn — treated as **evidence, not verdict** | `suggestedLevelChange` |
| 65 | **Hysteresis**: promotion needs 3 consistent signals, demotion needs 2 | `LEVEL_UP_THRESHOLD = 3`, `LEVEL_DOWN_THRESHOLD = 2` |
| 66 | A reversal **zeroes** momentum so `up/down/up/down` noise never fires | `levels.ts:86, 99` |
| 67 | Promotion blocked while `recentErrorScore > 3` | `PROMOTION_ERROR_CEILING = 3` |
| 68 | Rolling error score (corrections bump, clean turn decays by 2, capped 0–10) | `nextErrorScore()` |
| 69 | Per-level help gating baked into the prompt | `prompt.ts:240-251` |

Level→help mapping (`levelMeta.ts` + `prompt.ts:769-783`):
- **A1** Beginner — "Full kit + model answer"
- **A2** Elementary — "Verbs + expressions + structure"
- **B1** Intermediate — "Light hints only"
- **B2** Upper-int. — "No prior help · corrections after"
- **C1** Advanced — "Subtle corrections only" (register, collocation, nuance)
- **C2** Proficient — "Feedback on request · style focus"

### 2.7 Long-term memory
| # | Feature | Location |
|---|---|---|
| 70 | Tutor extracts **durable facts** about the learner each turn | `memoryUpdates` in `ai/schema.ts:37-49` |
| 71 | Scoped **per-user, not per-conversation** — survives across sessions/months | `userMemories` table |
| 72 | 8 categories: personal, family, work, education, preferences, goals, health, other | `schema.ts:25-34` |
| 73 | Upsert by stable snake_case key (moving city overwrites, no duplicates) | `conversation.ts:185-199` |
| 74 | Up to 80 facts re-injected into every prompt | `MEMORY_LIMIT = 80` |
| 75 | **Memory viewer + per-item "Esquecer" delete** in settings (privacy control) | `settings/page.tsx:103-145` |
| 76 | Prompt rule: memory is "seasoning, not a checklist" | `prompt.ts:269-283` |

### 2.8 Voice (100% browser-native, zero API cost)
| # | Feature | Location |
|---|---|---|
| 77 | 🎤 **Speech-to-text** mic button — Web Speech API, `lang = "en-US"`, interim results | `ChatInput.tsx:42-78` |
| 78 | Recording animation + live interim transcript with `[…]` marker | `ChatInput.tsx:64-67, 134` |
| 79 | 🔊 **"Listen" text-to-speech** on every tutor message — `speechSynthesis`, `en-US`, `rate 0.95` | `MessageBubble.tsx:13-47` |
| 80 | Play/Stop toggle | `MessageBubble.tsx:18-22` |
| 81 | Feature-detection: mic button hidden when unsupported | `ChatInput.tsx:19-25, 125` |
| 82 | Ambient TS types for the Web Speech API | `src/types/speech.d.ts` |

### 2.9 On-demand translation
| # | Feature | Location |
|---|---|---|
| 83 | 🌐 translate button on **tutor's message** | `MessageBubble.tsx:109-115` |
| 84 | 🌐 on **each correction explanation** | `FeedbackCard.tsx:55-60` |
| 85 | 🌐 on **encouragement** | `FeedbackCard.tsx:86-91` |
| 86 | 🌐 on **grammar tip** | `SurvivalKit.tsx:97-102` |
| 87 | **33 supported native languages** with flags | `lib/languages.ts:20-54` |
| 88 | Client-side cache + in-flight dedupe | `lib/hooks/useTranslate.ts` |
| 89 | Button auto-hidden if native language is English | `TranslatableText.tsx:46` |
| 90 | **Deliberate rule: only prose is translated** — verbs/expressions/wrong→right pairs/"Like a native" stay in English | `translatePrompt.ts:11-16`, README `:410-412` |
| 91 | Native language also silently injected into prompt to **anticipate L1 transfer errors** | `prompt.ts:356-358` |

### 2.10 Time awareness
| # | Feature | Location |
|---|---|---|
| 92 | Client sends **local** daypart (morning/afternoon/evening/night) + weekday (server is UTC) | `lib/time.ts:8-48`, `ChatApp.tsx:112-113` |
| 93 | Server computes **"how long you've been gone"** in human words | `describeGap()` — minutes → "a day" → "3 weeks" → "a month" |
| 94 | Gaps < 10 min ignored (normal conversational pause) | `time.ts:62` |
| 95 | Prompt instructs greeting only at session start or after a real gap | `prompt.ts:88-92` |

### 2.11 Settings (`/settings`)
| # | Feature |
|---|---|
| 96 | Change English level (also nudges the live conversation + resets drift) |
| 97 | Change native language |
| 98 | Change password |
| 99 | Log out other devices |
| 100 | Memory management (view/delete) |
| 101 | Light/dark theme, **persisted per-user in DB + mirror cookie** (no flash on load) |

### 2.12 Reliability engineering (notable depth)
| # | Feature | Location |
|---|---|---|
| 102 | **Tolerant Zod schema** — `maybe()`/`maybeList()` make a missing key mean `null`/`[]` (fixed a ~50% hint-turn failure rate) | `ai/schema.ts:1-17` |
| 103 | **Structural JSON repair** (`repairModelJson`) — deletes trailing junk after a comma, closes brackets, never rewrites values, re-validates | `ai/teacher.ts:121-226` |
| 104 | **One structured retry** on `NoObjectGeneratedError` | `withStructuredRetry`, `teacher.ts:256-267` |
| 105 | **Graceful degradation**: if panels fail, turn is still saved with `neutralPanels()` — the message the learner already read is never discarded | `conversation.ts:648-670, 765-771` |
| 106 | Single-round-trip DB batching (`db.batch()` — 5 queries, ~266ms vs ~677ms) | `conversation.ts:109-129` |
| 107 | Ownership check inside the WHERE clause so batching stays safe | `conversation.ts:112-114` |

**Total user-facing features: ~107.**

---

## 3. Tech Stack

### Framework & language
- **Next.js `^16.2.11`** (App Router, Server Components, Server Actions)
- **React `^19.2.8`** / **React DOM `^19.2.8`**
- **TypeScript `^5.9.3`** (strict; `mise run typecheck`)
- **Tailwind CSS `^4.3.3`** (CSS-first `@theme` config in `globals.css`, custom `brand-*` indigo palette, class-based dark mode)
- **Node 26** pinned by `mise.toml:5` (`package.json` engines says `>=20`)
- **mise** as task runner (12 tasks) — *not* npm scripts as primary interface

### Database
- **Neon serverless PostgreSQL** (`@neondatabase/serverless ^1.1.0`, HTTP driver)
- **Drizzle ORM `^0.45.2`** + **drizzle-kit `^0.31.10`**
- 6 migrations, `0000` → `0005` (`drizzle/`)
- **7 tables**: `users`, `auth_sessions`, `sessions`, `messages`, `error_patterns`, `user_memories`, `password_reset_tokens`

### AI
- **Vercel AI SDK v7** (`ai ^7.0.34`) + `@ai-sdk/openai-compatible ^3.0.18`
- **OpenRouter** as the only gateway: `https://openrouter.ai/api/v1`, `OPENROUTER_API_KEY`
- **Exactly one model, hard-pinned in code** (`src/lib/ai/provider.ts:40`):
  ```ts
  export const TEACHER_MODEL_ID = "openai/gpt-5.6-luna";
  ```
- Chat call runs with reduced reasoning (`provider.ts:56-58`):
  ```ts
  export const CHAT_PROVIDER_OPTIONS = {
    openrouter: { reasoning: { effort: "low" } },
  } as const;
  ```
- Attribution headers `HTTP-Referer` + `X-Title: "English Conversation Tutor"` (`provider.ts:94-97`)
- `supportsStructuredOutputs` **deliberately off** — the JSON Schema is injected into the prompt via `z.toJSONSchema(panelsSchema)` instead. Comment at `provider.ts:80-87` says native structured outputs "makes things WORSE: the panels call failed 3 times out of 3."

**No other AI provider exists.** Zero hits for OpenAI direct, Anthropic, Gemini SDK, Whisper, ElevenLabs, Azure Speech, Deepgram. The only "gemini" mentions are two lines in the benchmark comment table.

The model choice is documented with a measurement table (`provider.ts:16-38` and README `:90-99`) comparing `deepseek-v4-flash`, `gemma-4-31b-it`, `hy3-preview`, `mimo-v2.5`, `solar-pro4`, `gemini-2.5-flash-lite`, `qwen3.7-flash`, `glm-4.7-flash` — all rejected. Reported winner: `0.9–1.2s` to first char, `8.1s` panels, `12/12` valid JSON, `~$0.0011/turn`.

### Email
- **Nodemailer `^9.0.3`** — generic SMTP wrapper, Gmail defaults (`smtp.gmail.com:587`)
- Stateless transport per send (serverless hygiene, `smtp.ts:36-46`)

### Validation
- **Zod `^4.4.3`** — used for AI output schemas, API bodies, and all auth forms

### Hosting
- **Vercel** (README `:297-313`). Evidence: `runtime = "nodejs"`, `dynamic = "force-dynamic"`, `maxDuration = 60` on `/api/chat` and `/api/session`, `maxDuration = 30` on `/api/translate`; `.vercel` in `.gitignore`; comments referencing "the server (Vercel) runs in UTC".
- **No `Dockerfile`, no `vercel.json`, no `fly.toml`, no CI config, no `.github/`.** Deployment is manual Vercel git-integration.

---

## 4. Monetization State: **PRICING UI ONLY — ZERO BILLING CODE**

This is the clearest gap in the product. I searched the entire codebase for `stripe|mercado ?pago|paypal|billing|checkout|subscription|subscribe|paywall|invoice|webhook|credits|quota|free_tier|trial|assinatura|cobran|price_|plan_id|tier`.

**Total matches in application code: 0.** The only hits were the landing-page marketing copy and one comment about model pricing.

### What DOES exist: a purely cosmetic pricing table
`src/app/page.tsx:558-675` renders three plans:

| Plan | Price | Features listed | CTA | **Actual link** |
|---|---|---|---|---|
| **Grátis** | R$ 0/mês | Conversa adaptativa A1–C2, Kit de sobrevivência, Correções essenciais, **1 conversa por vez** | "Criar conta grátis" | `/register` |
| **Pro** ("Mais popular") | **R$ 29/mês** | Tudo do Grátis, **Conversas ilimitadas**, **Voz: falar e ouvir**, Detecção de padrões + drills, Feedback avançado com versão nativa, Histórico completo salvo | "Assinar o Pro" | `/register` |
| **Turmas** | Sob consulta | Tudo do Pro, Painel de administração, Aprovação de alunos, Relatórios de progresso, Suporte dedicado | "Falar com a gente" | `/register` |

**All three CTAs point to `/register`.** There is no checkout, no payment processor, no "Falar com a gente" contact form.

### The advertised plan differentiators are not enforced anywhere
- There is **no `plan`, `tier`, `subscription`, or `credits` column** in `users` or any table (`src/lib/db/schema.ts` — verified line by line).
- **"1 conversa por vez"** — not enforced. `createSession()` has no cap; any user can create unlimited sessions.
- **"Conversas ilimitadas"** (Pro) — already true for everyone.
- **"Voz: falar e ouvir"** (Pro) — already free for everyone; it's browser-native (`ChatInput.tsx`, `MessageBubble.tsx`) with no gating check.
- **"Detecção de padrões + drills"** (Pro) — free for everyone (`PatternAlert.tsx`).
- **"Feedback avançado com versão nativa"** (Pro) — free for everyone (`FeedbackCard.tsx`).
- **"Relatórios de progresso"** (Turmas) — **does not exist at all**; no reporting/analytics code anywhere.

### The only limits in the entire codebase
```
src/lib/auth/reset.ts:9   export const RESET_RATE_LIMIT = 3;   // password resets / 15 min
src/lib/services/conversation.ts:35  HISTORY_LIMIT = 24         // prompt context, not a user quota
src/lib/services/conversation.ts:46  PANELS_HISTORY_LIMIT = 8
src/lib/services/conversation.ts:51  MEMORY_LIMIT = 80
src/app/api/chat/route.ts:17         message: z.string().max(4000)
src/app/api/translate/route.ts:14    text: z.string().min(1).max(2000)
```
None of these are billing or per-user usage quotas. **There is no rate limiting on `/api/chat` or `/api/translate` at all** beyond auth — an approved user can burn unlimited LLM tokens.

### The actual access-control mechanism is manual admin approval
The real gate is not payment but `users.status = 'pending' | 'approved' | 'rejected'`, flipped by hand at `/admin`. FAQ copy (`page.tsx:685`) says: *"Não. Você cria sua conta gratuitamente e já começa a conversar. O plano Pro libera voz, conversas ilimitadas e feedback avançado quando você quiser acelerar."* — describing a Pro plan that cannot be purchased.

**Verdict: monetization is at the "landing page mockup" stage. Implementing billing would require a payment provider, a plan column, entitlement checks at ~6 call sites, and usage metering — none of which exist.**

---

## 5. Auth & Multi-Tenancy

**Fully multi-user with real, well-built authentication.** This is not a single-user local toy.

- **Registration → admin approval → access.** Three-state lifecycle (`pending`/`approved`/`rejected`), two roles (`admin`/`user`).
- **Session model**: opaque 32-byte `base64url` token in an **HttpOnly, SameSite=Lax, Secure-in-prod** cookie; only the **SHA-256 hash** is stored in `auth_sessions` (`session.ts:10-34`). 30-day TTL.
- **Password hashing**: Node-native **scrypt**, 16-byte salt, 64-byte key, `timingSafeEqual` comparison (`password.ts`).
- **Guards**: `getCurrentUser()` / `requireUser()` / `requireApprovedUser()` / `requireAdmin()` (`session.ts:46-89`), plus `requireApiUser()` in API routes returning 401/403.
- **Tenant isolation is enforced in SQL**, not in app logic. Every conversation query carries the owner check in the WHERE clause:
  ```ts
  // conversation.ts:112-114
  .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)))
  ```
  `getSession`, `getLatestSessionForUser`, `loadTurnInputs`, `updateEnglishLevelAction`, `forgetMemoryAction` all scope by `userId`. Cross-user access returns 404, not data.
- **Cascade deletes** from `users` → sessions, memories, auth sessions, reset tokens.
- Memories are **user-scoped**, so the tutor's knowledge follows the person across all their conversations.
- Security hardening present: anti-enumeration on both login and forgot-password, reset rate limiting, single-use tokens, session invalidation on password change, best-effort IP audit on reset requests, admin self-lockout prevention.

**Weak spots:** no email verification, no 2FA, no CAPTCHA/bot protection, no rate limit on login attempts, no rate limit on the expensive AI endpoints.

---

## 6. Maturity Assessment: **A polished, working single-developer product — deployed and real, but pre-commercial**

### Metrics
| Metric | Value |
|---|---|
| Source files in `src/` (.ts/.tsx/.css) | **61** |
| Lines of TS/TSX in `src/` | **8,248** |
| Files tracked in git | **87** |
| Pages (routes) | **9** |
| API routes | **3** |
| React components | **20** |
| DB tables / migrations | **7 / 6** |
| **Test files** | **0** |
| **CI config** | **none** |
| **Dockerfile / vercel.json / fly.toml** | **none** |
| Git commits | **20** |
| Development window | **2026-07-22 → 2026-08-14** (~3.5 weeks) |
| Last commit | **3 days before today** (2026-08-14, "Replaced the model") |
| Working tree | clean, pushed to `origin/main` |

### Commit history (shows genuine production iteration, not a scaffold)
```
2026-08-14  Replaced the model
2026-08-02  Fixed bug in the FEEDBACK BOX which was showing feedback about any other messages
2026-08-01  performance improved and LLM replaced with another has less latency
2026-07-31  change to streaming with model instead of batch interactions
2026-07-31  changed the model to deepseek for budget issues
2026-07-28  improved Tutor System Prompt
2026-07-25  add password reset and forgot optin  (×3)
2026-07-24  improved the system prompt / improved UI
2026-07-23  added a translateor option (×2)
2026-07-23  improve the feedback and helpful tookit boxes interface
2026-07-23  added an option to user change his english level and the user can choose the chat topic
2026-07-22  added landing page / added admin page / init repo (×2)
```

### Evidence it is a **working product**, not a prototype
- Comments cite **measured production behavior**, not speculation: *"we measured a ~50% failure rate on hint turns purely because `stuckHelp.sampleAnswers` went missing"* (`schema.ts:9-10`); *"All the ones seen in production here are the same mistake"* (`teacher.ts:96`); *"we found a second variant hours after shipping the first fix"* (`teacher.ts:250-251`).
- Real perf engineering with numbers: `db.batch()` 677ms→266ms; `streamObject` 39.5s → split-call 2.3s to first char; panels history 24→8 saved ~1s.
- Multiple documented **regressions found and fixed**: toolkit generated blind fell back to the stale opening topic (`prompt.ts:456-462`); level jumped A1→B1 in two turns stripping scaffolding (`levels.ts:22-25`); feedback correcting the wrong old message (`prompt.ts:314-320`).
- Three-layer JSON failure absorption and graceful degradation.
- 22,628-byte README that is genuine engineering documentation.
- Secrets hygiene: `.env`/`.env.local` gitignored and confirmed untracked (only `.env.example` is committed).

### Evidence it is **not production-hardened**
- **Zero automated tests** — despite `repairModelJson` being explicitly marked *"Exported for testing"* (`teacher.ts:119`), no test ever written.
- No CI/CD, no containerization, no IaC.
- No error monitoring (no Sentry), **no analytics or telemetry of any kind** (no PostHog, GA, etc.) — meaning there is no product usage data.
- No rate limiting or abuse protection on the AI endpoints.
- Scaling ceiling: Gmail SMTP capped at 500 emails/day (README `:261`).
- **README has drifted out of sync with the code.** README `:434-444` lists *"Streaming da resposta"* as a not-yet-done improvement, but streaming **is implemented** (`advanceConversationStream`). README `:121` says the two calls run *"em paralelo"*, but `prompt.ts:454` and `conversation.ts:753-759` state they run **in sequence, deliberately** (running them in parallel produced toolkits for the wrong question).
- Known unfixed limitations, self-documented (README `:434-452`): no prompt caching; `error_patterns` are per-session so chronic errors reset on each new conversation and may never reach the 3-occurrence threshold; `HISTORY_LIMIT = 24` truncates long conversations with no rolling summary.
- Leftover cruft: `RESEND_FROM` env var in `.env` though the code uses Nodemailer, not Resend.

**Verdict: a genuinely working, thoughtfully engineered v1 with unusually strong prompt/UX craft and unusually weak commercial and operational scaffolding.**

---

## 7. Language / Market Signals

**The UI is Portuguese; the learning content is English. The target is unambiguously Brazilian (and broader Lusophone) adult learners of English.**

### Portuguese is the product's interface language
- **Entire landing page in PT-BR**: "Fale inglês de verdade", "Começar grátis", "Recursos", "Como funciona", "Planos", "Perguntas frequentes", "Pronto para destravar o seu inglês?"
- **All auth screens in PT**: "Criar conta", "Entrar", "Conta em análise", "E-mail ou senha incorretos.", "A senha precisa ter ao menos 8 caracteres."
- **Admin panel in PT**: "Administração", "Aguardando aprovação", "Aprovar", "Rejeitar", "Pendente"
- **Settings in PT**: "Configurações", "Nível de inglês", "Língua nativa", "O que o tutor lembra sobre você", "Esquecer"
- **Panels in PT**: "📊 Avaliação do seu nível", "💪 Pontos fortes", "🎯 Focar em", "Ajustar meu nível para B1"
- **Modal in PT**: "Nova conversa", "Sobre o que você quer conversar?", "🎲 Surpreenda-me (assunto aleatório)"
- **Translation UI in PT**: "traduzindo…", "falhou — tentar de novo", "não foi possível traduzir agora."
- **Password-reset email entirely in PT**, `<html lang="pt-BR">` (`smtp.ts:96`)
- **The README itself is written in Portuguese.**
- **Seed script error messages in PT**: `"✖ DATABASE_URL não definido."`

### Currency & pricing signal Brazil
`R$ 0` and **`R$ 29/mês`** (Brazilian Real) — `page.tsx:562, 577`.

### Explicit BR-first defaults
```ts
// src/lib/languages.ts:60
export const DEFAULT_LANGUAGE = "pt-BR";
// src/lib/db/schema.ts:60-63 — users.native_language defaults to pt-BR
// drizzle/0003_add_native_language.sql
ALTER TABLE "users" ADD COLUMN "native_language" varchar(8) DEFAULT 'pt-BR' NOT NULL;
```
`pt-BR "Português (Brasil)" 🇧🇷` is the **first entry** in the language list, ahead of `pt-PT`.

Brazilian examples appear in the AI schema itself (`ai/schema.ts:46`): *`'Lives in São Paulo'`*.

### But English-only where it teaches
Deliberately kept in English: the chat itself, the Helpful Toolkit chips, "Useful verbs/expressions/connectors", "💡 Grammar tip", "✨ Mini structure", "Suggested answer", "Feedback", "🗣️ Like a native", "🔎 I noticed a pattern", "Quick practice", "🪜 Step-by-step help", "Simple/Natural/Advanced", the input placeholder *"Type your answer in English…"*, and the error strings from `/api/chat`. This is a design decision, not an oversight — `translatePrompt.ts:11-16` explicitly forbids translating the learning material.

### Broader ambition is coded in
The **33-language** native-language list (Spanish, French, German, Russian, Chinese, Japanese, Arabic, Hindi, Vietnamese, Filipino…) means the *learner-side* architecture is international. Only the **chrome** is hard-coded Portuguese — there is **no i18n framework** (no `next-intl`, no locale files, no message catalogs). Internationalizing the UI would mean extracting hundreds of hardcoded PT strings from JSX.

### Target audience explicitly modeled in the prompt
`prompt.ts:213-224` — *"WHAT THEY'RE ACTUALLY STRUGGLING WITH"*:
> Assume this shape unless the conversation proves otherwise, because it's **the typical adult learner**...
> - They understand far more than they can produce.
> - **Vocabulary is NOT the bottleneck. Verbs are** — remembering them, conjugating them, picking the right tense, and assembling a sentence in real time.
> - They usually know exactly what they want to say in their own language and **freeze on the way into English**.

The topic list confirms the demographic: work, business, entrepreneurship, personal finance, **job interview** — working professionals, not children or students.

---

## 8. AI Cost Drivers

### Everything routes through one model
`openai/gpt-5.6-luna` via OpenRouter (`provider.ts:40`). There is **no cheaper fallback tier, no model routing, and no per-user metering.**

### Cost per user action

| User action | LLM calls | Function | Config |
|---|---|---|---|
| **Send a message** (the hot path) | **2 sequential calls** | `streamTeacherChat` (streamText) → `generateTeacherPanels` (generateObject) | chat: `maxOutputTokens: 1024`, `reasoning.effort: "low"`; panels: `maxOutputTokens: 4096`, default reasoning |
| **Start a new conversation** | 1 | `generateTeacherTurn` (generateObject) | `maxOutputTokens: 4096` |
| **Press "I'm stuck"** (×3 levels) | 1 **per press** | `generateTeacherTurn` | `maxOutputTokens: 4096` |
| **Click 🌐 translate** | 1 per unique (text, lang) | `generateText` | `maxOutputTokens: 600` |
| **🎤 Speak (STT)** | **0** | Web Speech API, client-side | **free** |
| **🔊 Listen (TTS)** | **0** | `speechSynthesis`, client-side | **free** |
| Image generation | **none** | — | — |

**Voice costs nothing.** Both STT and TTS are browser-native. No Whisper, ElevenLabs, Azure Speech, or Deepgram anywhere. This is a major cost advantage over competitors — and it also means the "Voz: falar e ouvir" Pro-plan feature has zero marginal cost to gate.

### The dominant cost is input tokens on the chat/panels pair

Documented figure (`provider.ts:38`, README `:99`):
> **Roughly $0.0011 per turn at ~7k input / ~1k output tokens.**
> `~$0.90 per blended MTok`

**Input dominates ~7:1** and is largely re-sent every single turn:
1. `TUTOR_PERSONA.bio` — ~45 lines, in **every** call (chat, panels, and combined)
2. `buildChatSystem()` — a ~150-line inlined duplicate of the main prompt (`prompt.ts:508-656`)
3. `buildPanelsSystem()` — persona + panel spec + **the full JSON Schema serialized inline** via `JSON.stringify(z.toJSONSchema(panelsSchema))` (`prompt.ts:724`)
4. `buildProfileBlock()` — up to **80 memory facts** re-injected every turn (`MEMORY_LIMIT = 80`)
5. Conversation history — 24 messages for chat, 8 for panels (24 when assessment is due)

**Prompt caching is explicitly NOT implemented.** README `:442-446`:
> **Prompt caching.** O system prompt é grande e ~90% estático em todo turno, e a entrada domina o custo (~7k tokens de entrada contra ~1k de saída). Cachear a parte fixa cortaria custo e latência. Não foi feito...

This is the single largest available cost reduction — roughly 90% of ~7k input tokens per turn, twice per turn.

### Rough per-user economics
At $0.0011/turn and no caching:
- 20-message session ≈ **$0.022**
- Daily 20-message user ≈ **$0.66/month**
- Heavy user (3 sessions/day) ≈ **$2/month**

Against the advertised **R$ 29/mês** (~$5) Pro plan, unit economics look viable — *if* billing existed and *if* usage were capped. Currently **neither is true**: any approved user has unmetered access to both `/api/chat` and `/api/translate`.

### Amplifiers that inflate cost
1. **Hint spam** — each "I'm stuck" press is a full `generateObject` with a 4096-token cap and no cooldown or per-user limit.
2. **Translation cache is ephemeral and fragmented.** `useTranslate()` is called *inside each `TranslatableText` instance* (`TranslatableText.tsx:39`), so the `useRef` Map is **per-component**, and nothing is persisted to the DB. Every page reload re-pays for every translation the user re-opens.
3. **Structured retry** — a failed JSON parse costs a second full round-trip (`withStructuredRetry`).
4. **`maxRetries: 2`** on every call, so transport errors can triple a request.
5. `assessmentDue` turns send the **full 24-message history** to the panels call instead of 8 (`conversation.ts:761`), every 6th reply.
6. Reasoning tokens are billed on the panels call (only the chat call is set to `effort: "low"`).

---

## 9. Summary Table

| Dimension | Finding |
|---|---|
| **What it is** | AI English-conversation tutor where the chat is pure friendly small talk and 100% of teaching lives in side panels |
| **Killer idea** | A named persona ("Sam") who is himself a struggling language learner + an explicit anti-AI-tells blacklist, making practice feel like texting a friend |
| **Feature depth** | ~107 user-facing features; unusually complete pedagogy layer (toolkit, selective correction, native rewrite, pattern drills, 3-level hints, periodic CEFR assessment, cross-session memory) |
| **Tech** | Next.js 16 · React 19 · TS · Tailwind v4 · Neon Postgres · Drizzle · AI SDK v7 · OpenRouter · Vercel |
| **AI** | **One model only**: `openai/gpt-5.6-luna` via OpenRouter, chosen by documented latency/JSON-reliability benchmarking |
| **Voice** | Browser-native STT + TTS — **$0 marginal cost**, no speech vendor |
| **Monetization** | ❌ **None.** A 3-tier pricing table (R$0 / R$29 / custom) exists on the landing page; all CTAs go to `/register`. No payment provider, no plan column, no quotas, no entitlement checks. Advertised Pro features are already free for everyone. |
| **Auth** | ✅ Solid multi-user: scrypt, HttpOnly sessions with hashed tokens, admin approval workflow, full password recovery, SQL-level tenant isolation |
| **Maturity** | Working, deployed, iterated product — 8.2k LOC, 20 commits over 3.5 weeks, last commit 3 days ago. **0 tests, 0 CI, 0 containerization, 0 analytics, 0 error monitoring.** |
| **Market** | Portuguese UI + R$ pricing + `pt-BR` default → **Brazilian adult professionals learning English**; learner-side supports 33 native languages but there is no i18n framework for the UI |
| **Biggest gap** | The entire commercial layer: billing, usage metering, rate limiting on AI endpoints, and prompt caching (which would cut ~90% of the dominant input-token cost) |
| **Notably absent** | Streaks, gamification, XP, leaderboards, flashcards/SRS, structured lesson plans, curriculum, pronunciation scoring/phoneme analysis, writing-correction module, dedicated listening exercises, multiple tutor personas, progress reports/dashboards, notifications |

**No files were modified during this exploration.**
</task_result>
</task>
```

---

## Assistant (Plan · Claude Opus 5 · 61.5s)

_Thinking:_

I have a fairly comprehensive picture now, but I want to check the README's opening and the pricing section of the landing page to catch the founder's own framing and positioning nuance before finalizing.

Really this is a go-to-market question, not a coding one, though there are code implications like missing billing, analytics, and rate limiting. I need to be honest here: the product's real differentiation isn't the AI itself—anyone could prompt ChatGPT to act as a friendly tutor—but almost nobody does it consistently. The actual moat is persistence through memory, the structured CEFR progression with hysteresis, the thoughtful UX, and removing decision fatigue around topics, level, and help settings.

This is a brutally crowded market though—Duolingo, Cambly, Preply, ELSA Speak, TalkPal, Speak, Praktika, Loora, Gliglish are all competing here, and in Brazil specifically Cambly and Duolingo dominate. Looking at pricing, R$29/month sits reasonably against Cambly's R$150-300 and Duolingo Super's ~R$40, and the unit economics work out to roughly 15-40% COGS on AI costs versus revenue, which is tight but workable with usage caps and prompt caching. The core question I need to answer honestly is why someone wouldn't just use ChatGPT directly—and the real answer centers on activation energy: ChatGPT demands the user know what to ask and maintain the setup themselves, while this app eliminates that entirely.

Beyond that, persistence matters too—ChatGPT's memory is generic, whereas this system tracks structured per-user memory across eight categories plus level state with hysteresis and error pattern tracking, so returning after weeks away means being recognized and remembered specifically. The pedagogy also stays invisible here in a way ChatGPT can't replicate through prompting alone, since corrections happen via a separate model call that keeps the conversation itself clean—something a user literally cannot set up themselves in ChatGPT. And the hysteresis-based level adaptation prevents the drift ChatGPT exhibits when it overreacts to a single bad message.

I should be honest about the weaknesses though: ChatGPT's free tier is actually sufficient for this kind of use, so pricing isn't really a differentiator, and its Advanced Voice mode is genuinely superior to the Web Speech API for conversational practice—that's a real gap I can't paper over.

So the honest pitch isn't "better than ChatGPT at conversation," it's "a product versus a tool," and the sharpest wedge is probably a specific niche or B2B2C angle rather than head-to-head feature competition. I'm weighing two positioning angles: one built around removing the shame/fear barrier that keeps Brazilians from speaking English at all, and another focused narrowly on career English like job interviews, since remote work is pushing more professionals to need it.

Beyond that, I'm also considering a B2B path through schools and teachers, since the admin/approval infrastructure already exists and a teacher could pay a meaningful monthly fee for unlimited student practice plus progress reports — though that reporting feature doesn't exist yet and would need to be built. There's also a corporate angle, since HR departments already budget for English training through providers like Wizard or CNA.

My honest recommendation is to go B2B2C through teachers and schools first, use career-focused English as the consumer wedge, and drop the generic "AI English tutor" framing entirely since that pits the product against heavily-funded competitors. For distribution, I'm thinking Instagram/Reels, TikTok, YouTube Shorts, partnerships with mid-size English-teaching influencers, and targeted Google Ads around conversation practice searches.

But the bigger issue is that the product isn't actually sellable yet — there's no billing, no analytics to measure anything, no rate limiting to prevent runaway costs from abusive users, and manual admin approval that will kill conversions since nobody waits around for approval.

Beyond that, there's a pricing table that misrepresents itself by advertising Pro features as free, no progress reports (which is exactly what B2B buyers want), and no tests or error monitoring in place. So before thinking about how to sell this, I need a clear list of what must exist to even be sellable.

There's also a legal and operational checklist specific to Brazil: getting a CNPJ or MEI registered, setting up a payment processor that supports Pix alongside cards (Mercado Pago, Asaas, Pagar.me, or Stripe Brasil), issuing nota fiscal, complying with LGPD through a privacy policy and terms of service, and having a refund policy since Brazilian consumer law guarantees a 7-day right of regret for online purchases. On pricing, I'm comparing R$29/month against Duolingo Super's roughly R$46/month rate.

The trouble with R$29 is that it demands volume — reaching 1000 paying users just to hit R$29k/month is tough in a crowded market with zero budget, and the CAC math via paid ads gets brutal at that price point, needing to stay under R$60-90 per acquisition given typical churn. A sharper, higher-priced niche offer would convert better — something like "English for international job interviews" at R$97/month works because the buyer has a concrete ROI story tied to landing a remote job paying $3-5k/month. I'm also considering annual pricing with installment options, since Brazilians strongly prefer parcelamento.

I should also think through the free trial structure — with AI costs, unlimited free access is risky, so limiting trials by conversation turns rather than time makes more sense. I need to outline the key metrics to track: activation, D1/D7/D30 retention, conversion, churn, LTV, CAC, and COGS per user. And before any of this, the real first step is validation — manually selling to 10 people via Pix before building any billing infrastructure, since if that's not achievable, no system will fix the underlying problem.

Let me quickly check if there's a deployed URL or domain, and look at the git remote for any signs of existing users to ground my advice.

**Tool: bash**

**Input:**
```json
{
  "command": "git log --oneline -25 && echo \"---REMOTE---\" && git remote -v && echo \"---BRANCH---\" && git branch -a"
}
```

**Output:**
```
52704f9 Replaced the model
3c2fe91 Fixed bug in the FEEDBACK BOX which was showing feedback about any other messages
270635f performance improved and LLM replaced with another has less latency
5222afb change to streaming with model instead of batch interactions
a95716a changed the model to deepseek for budget issues
a8c6f49 improved Tutor System Prompt
3bd9e8e add password reset and forgot optin
4929b30 add password reset and forgot optin
5646ee2 add password reset and forgot optin
1d3924b improved the system prompt
5ded136 improved the system prompt
4ebc144 improved UI
b68b0ab added a  translateor option
590994f added a  translateor option
bb73a6b improve the feedback and helpful tookit boxes interface
9819c18 added an option to user change his english level and the user can choose the chat topic
b904080 added landing page
32bd7c0 added admin page
9c80a27 init repo
8d8a0a9 init repo
---REMOTE---
origin	git@github.com:muschneider/english_chat_app.git (fetch)
origin	git@github.com:muschneider/english_chat_app.git (push)
---BRANCH---
* main
  remotes/origin/main

```

**Tool: bash**

**Input:**
```json
{
  "command": "grep -n -iE \"vercel|domain|url|APP_URL|site\" .env.example | head -30"
}
```

**Output:**
```
13:DATABASE_URL="postgresql://user:password@host.neon.tech/neondb?sslmode=require"
26:# PUBLIC_BASE_URL="https://your-domain.com"   # used to build the reset link

```

---

## Assistant (Plan · Claude Opus 5 · 556.4s)

_Thinking:_

No custom domain, no analytics, and the database is Neon which I shouldn't query directly. I have enough context to give a comprehensive answer, but since the user explicitly wants help figuring out what they don't know to ask, I should provide a substantive plan while also surfacing the key clarifying questions that would change my recommendation.

The questions that really matter: whether they want this as side income or a real company, whether they already have users (the admin approval flow hints they've been letting friends in), how much time and money they can invest, and whether they have a CNPJ/MEI. I'll present the analysis first in Portuguese, being honest that this is a brutally competitive market where generic "AI English tutor" positioning won't survive, then ask the clarifying questions at the end so they get value upfront.

The core question deserves the sharpest thinking — why would someone pay for this instead of just using ChatGPT directly. The honest framework is that a product only beats a raw model when it removes setup friction or holds state the model can't.

Their app genuinely has the first three advantages but is weak on the fourth — no streaks, notifications, goals, or progress reports — and distribution to people who don't already use ChatGPT is a separate open question. The most defensible and underused point is that the chat stays clean because two separate brains are running: one model converses naturally while a second model call silently watches and teaches in the background, something literally impossible to replicate in a single ChatGPT conversation.

The level state machine is the second strongest differentiator, since ChatGPT has no persistent memory of a user's level and will drift mid-conversation. Voice and "24/7 real-time" claims are weak since browser speech APIs lag behind ChatGPT's voice mode and everyone else already offers round-the-clock access.

Retention is the real monetization risk — language app churn is brutal, and without streaks, progress visualization, goals, or re-engagement messaging, users will likely drop off in the first couple months despite the app already having all the underlying data (assessments, error patterns, memory) to show a clear A2→B1 style progress story. That's the highest-leverage gap to fix. I'm also starting to sketch out where the free/paid usage boundary should sit given AI costs.

I'm reconsidering the pricing split: voice costs nothing to serve and is the best activation hook, so it should stay free, while gating should focus on volume and genuinely expensive features like unlimited messages, hint requests, translations, progress reports, and extended memory — reversing the current setup that locks voice behind Pro. Before selling anything, cost controls are essential: prompt caching to cut the bulk of input token costs, per-user rate limiting, cooldowns on hint usage, and persisting translations in the database instead of re-paying for them on every reload. Now I want to move into concrete, realistic channel advice, starting with Brazil.

For distribution, I'm thinking through the best channels for a Brazilian English-learning SaaS: organic Instagram/TikTok content around "professor de inglês," micro-influencer affiliate partnerships with English teachers (likely the highest ROI for a bootstrapped product), long-tail YouTube SEO content, large Facebook groups still active in this niche, Google Ads only once LTV justifies the cost, LinkedIn for the career-angle audience, and relevant Reddit communities.

Actually, r/brdev stands out as a concrete beachhead — Brazilian devs wanting remote USD jobs need English for interviews, have disposable income, are early adopters, and would appreciate solid engineering. I'll also note cold outreach to English schools as a B2B path, then move to writing this up concisely but comprehensively for the CLI output.

Since I'm in plan mode, I'll structure this as a plan in Portuguese, covering: honest diagnosis of what exists vs. what's missing, the core question of why pay over ChatGPT, niche positioning, pricing, a pre-launch checklist, acquisition channels in order, a 4-week validation sequence, metrics, and closing questions for the user.

On the legal side for Brazil, I need to be careful — MEI actually restricts most software development activities, so ME/Simples Nacional is likely the correct path, and I should flag this as something to confirm with an accountant rather than state as fact. For payments, Stripe works in Brazil with Pix and card support, though recurring Pix has limitations, so I should mention local alternatives too.

Worth noting Hotmart/Kiwify as options since they handle payment and tax and come with built-in affiliate networks, which matters a lot in the Brazilian market, though they take a 10% cut. I also need to cover LGPD requirements around privacy policy and data deletion, plus the CDC's 7-day right of regret for online purchases — flagging uncertain points as things to confirm with an accountant before writing the final answer.

I'm thinking I should close with a few targeted multiple-choice questions on the highest-leverage decisions rather than just a wall of text, keeping the whole response dense and scannable without padding.

Li o código inteiro antes de responder. Vou ser direto, inclusive nas partes desconfortáveis.

---

# 1. Diagnóstico honesto

**O que você tem (melhor do que você provavelmente acha):**
- ~107 features de usuário, 8.2k linhas, engenharia de prompt genuinamente boa
- Auth multi-usuário sólido (scrypt, sessões hasheadas, isolamento por SQL)
- Memória persistente por usuário (8 categorias, 80 fatos reinjetados)
- Máquina de estado de nível CEFR com histerese (`src/lib/levels.ts` — promoção exige 3 sinais, rebaixamento 2, reversão zera momentum)
- Voz STT+TTS com **custo marginal zero** (Web Speech API, `ChatInput.tsx:42`, `MessageBubble.tsx:13`)
- Custo de IA real: **~$0.0011/turno** → ~R$3,50/mês por usuário diário

**O que você NÃO tem (e sem isso não dá para vender):**

| Falta | Onde | Impacto |
|---|---|---|
| **Qualquer cobrança** | 0 hits para stripe/billing/plan em todo o código | Não dá pra receber |
| **Coluna `plan` no banco** | `src/lib/db/schema.ts` | Não dá pra diferenciar tier |
| **Rate limit no `/api/chat`** | `src/app/api/chat/route.ts` | 1 usuário abusivo = custo ilimitado |
| **Analytics / telemetria** | nenhum | Você está cego, não sabe se alguém usa |
| **Relatório de progresso** | não existe | É *exatamente* o que faz alguém renovar |
| **Prompt caching** | README:442 admite | ~90% de 7k tokens de input é estático — maior alavanca de custo |
| **Aprovação manual de conta** | `users.status = 'pending'` | Mata conversão. Ninguém espera aprovação |

**E o mais grave:** a tabela de preços em `src/app/page.tsx:558-675` anuncia features Pro (voz, ilimitado, detecção de padrões, feedback avançado) que **já são gratuitas para todo mundo**. Os 3 botões vão para `/register`. Hoje, se alguém quisesse pagar, não conseguiria.

---

# 2. A pergunta central: por que pagar em vez de usar ChatGPT?

Primeiro, as respostas **erradas** — elimine essas do seu marketing:

- ❌ *"É mais barato que o ChatGPT"* — o ChatGPT grátis já basta pra isso
- ❌ *"Tem voz"* — o modo de voz do ChatGPT é **melhor** que Web Speech API. Não brigue aqui
- ❌ *"24/7, tempo real"* — está no seu hero e não significa nada, todo mundo tem
- ❌ *"É personalizado com IA"* — genérico, todo concorrente diz isso

Agora a resposta **real**. Existe uma coisa no seu produto que é **arquitetonicamente impossível** de reproduzir no ChatGPT:

> ### São dois cérebros, não um.
> Uma chamada de modelo conversa com você. **Outra chamada, separada, com contexto próprio, observa e ensina por fora.**

Está em `src/lib/services/conversation.ts:736-819`: `streamTeacherChat` (o papo) e `generateTeacherPanels` (o ensino) são chamadas distintas. Seu prompt tem uma regra de ouro explícita (`prompt.ts:40-56`): mesmo se o aluno perguntar *"tá certo isso?"*, o Sam responde *"deu pra entender"* e a correção real vai para o painel.

**No ChatGPT você tem que escolher:**
- Pede correção → a correção interrompe a conversa, vira aula, você trava
- Pede pra não corrigir → você pratica erro e nunca melhora

Você resolveu isso com engenharia, não com prompt. **Um usuário não consegue fazer isso numa janela de chat.** Esse é o seu headline, e hoje ele não está em lugar nenhum da sua landing page.

**As outras 3 defesas legítimas:**

1. **Estado que o modelo não guarda.** O ChatGPT deriva de nível dentro da mesma conversa — uma resposta ruim e ele simplifica tudo. Você tem histerese fora do modelo (`levels.ts`), score de erro rolante, teto que bloqueia promoção enquanto `recentErrorScore > 3`. Isso é uma máquina de estado, não um prompt.

2. **Memória estruturada de longo prazo.** 8 categorias, upsert por chave (mudou de cidade → sobrescreve, não duplica), e o `describeGap()` em `lib/time.ts` faz o Sam saber que você sumiu por 3 semanas. A memória do ChatGPT é difusa e não sobrevive a isso.

3. **Custo zero de decisão.** 19 tópicos, botão "🎲 Surpreenda-me", "I'm stuck" em 3 níveis, ajuste de nível em 1 clique. Você removeu 100% do setup. Isso importa muito para quem **não sabe que dá pra escrever um system prompt** — que é a esmagadora maioria do mercado.

**A defesa que você tem os dados mas não construiu:** progresso visível. Você guarda avaliações CEFR periódicas, error patterns e memórias — e não mostra **nada** disso. Quem *vê* que saiu de A2 pra B1 renova. Quem não vê, cancela no mês 2.

---

# 3. Posicionamento: pare de vender "tutor de inglês com IA"

Nesse posicionamento genérico você compete com Duolingo, Speak (US$1bi, backed OpenAI), Cambly, Preply, ELSA, TalkPal, Praktika, Loora. Todos com 100x seu orçamento. Você perde.

**Escolha um nicho onde a dor tem preço.** Três candidatos, em ordem de recomendação:

### 🥇 A. Dev/tech brasileiro que quer vaga remota em dólar
- **Dor com ROI óbvio:** a vaga paga US$3–5k/mês. R$97/mês é troco.
- Já existe o tópico `job interview` em `lib/topics.ts:48`, e `business`, `entrepreneurship`
- **Achável:** r/brdev, comunidades de dev no Discord, LinkedIn, newsletters de vagas remotas
- Público early-adopter, valoriza engenharia, tolera produto v1
- Você é dev — fala a língua deles, sem precisar virar influenciador

### 🥈 B. Professor de inglês particular / escola pequena (B2B2C)
- **Você já tem o painel admin e o fluxo de aprovação** (`app/admin/page.tsx`) — é literalmente uma feature de gestão de turma que hoje você trata como burocracia
- Professor com 30 alunos paga R$300–500/mês para dar prática ilimitada entre as aulas
- **CAC baixíssimo:** 1 venda = 30 usuários
- **Bloqueador:** "Relatórios de progresso" está anunciado no plano Turmas e **não existe**. É o que o professor compra.

### 🥉 C. Profissional adulto com vergonha de falar
- Emocionalmente forte (seu `prompt.ts:213-224` já modela isso: *"eles travam no caminho pro inglês"*)
- Mas é o mercado mais disputado e o de menor disposição a pagar

**Minha recomendação:** A como wedge B2C + B como motor de receita. Deixe C para depois.

---

# 4. Preço

R$29/mês é um preço de **produto de volume**, e você não tem canal de volume. 1000 assinantes = R$29k/mês, e o CAC pago no Brasil pra um ticket de R$29 quase nunca fecha.

**Proposta:**

| | Grátis | Pro | Turmas |
|---|---|---|---|
| Preço | R$0 | **R$79/mês** ou R$790/ano (12x R$65) | R$12–19/aluno/mês, mín. 10 |
| Mensagens | 15/dia | ilimitado (fair use 200/dia) | ilimitado |
| Voz 🎤🔊 | **✅ sim** | ✅ | ✅ |
| "I'm stuck" | 3/dia | ilimitado | ilimitado |
| Tradução 🌐 | 10/dia | ilimitado | ilimitado |
| Memória | 7 dias | permanente | permanente |
| Relatório de progresso | ❌ | ✅ | ✅ + visão do professor |

**Três mudanças em relação ao seu plano atual:**

1. **Libere a voz no grátis.** Custa R$0 (é o navegador) e é o seu melhor gancho de ativação. Hoje você trava a única feature que não custa nada — isso é o inverso do certo.
2. **Cobre pelo que custa.** Gate em mensagens, hints e traduções — que são chamadas de LLM reais.
3. **Anual parcelado.** Brasileiro compra em 12x. Resolve seu caixa e sua churn de uma vez.

**Sanity check de unit economics:** COGS ~R$3,50/mês/usuário ativo diário. Com R$79 isso é 4% — folgado. Com prompt caching cai pra ~1%. O seu problema nunca vai ser custo de IA; vai ser CAC e churn.

---

# 5. O que precisa existir antes de cobrar

### Técnico (ordem de prioridade)

1. **Rate limit em `/api/chat` e `/api/translate`** — hoje qualquer usuário aprovado queima tokens sem teto. Isso é uma bomba financeira, não uma feature.
2. **Coluna `plan` + `plan_expires_at` em `users`** + checagem de entitlement (~6 call sites)
3. **Gateway de pagamento** — Stripe (Pix + cartão) ou Asaas/Pagar.me. Considere **Hotmart/Kiwify** se for pelo caminho de afiliados (rede pronta, ~10% de taxa)
4. **Matar a aprovação manual** — auto-aprovar e usar o gate no plano, não no `status`. Verificação de e-mail no lugar.
5. **Analytics** (PostHog free tier) — sem isso você não sabe nada. Eventos mínimos: `signup`, `first_message`, `session_completed`, `level_up`, `paywall_hit`, `checkout_started`
6. **Página de progresso** — você já tem os dados (`assessment`, `error_patterns`, memórias). Gráfico A1→C2 no tempo + erros resolvidos. **É isso que segura a renovação.**
7. **Prompt caching** — corta ~90% do input token. Faça antes de escalar, não depois.
8. **Sentry** — hoje um erro em produção é invisível pra você
9. **Persistir traduções no banco** — `useTranslate` guarda cache em `useRef` **por componente** (`TranslatableText.tsx:39`), então você repaga toda tradução a cada reload

### Legal/administrativo (Brasil)
- **CNPJ.** ⚠️ MEI geralmente **não permite** atividade de software — confirme com contador; provavelmente ME/Simples Nacional
- **Termos de Uso + Política de Privacidade (LGPD)** — obrigatório. Ponto positivo: você já tem exclusão de memória por item (`settings/page.tsx:103`), isso ajuda
- **Direito de arrependimento de 7 dias** (CDC) — coloque explícito, vira argumento de venda
- **Nota fiscal** — o gateway não emite por você (Hotmart/Kiwify emitem)
- **Domínio próprio + e-mail profissional** — hoje o `PUBLIC_BASE_URL` está comentado e o SMTP é Gmail (teto de 500 e-mails/dia)

---

# 6. Onde anunciar (em ordem de ROI para bootstrap)

**Fase 1 — R$0, alta intenção (faça isso primeiro):**
1. **r/brdev, r/brasilivre** — post honesto de "construí isso, quem quer testar de graça". Devs BR são receptivos a make-de-fim-de-semana bem feito
2. **Comunidades de vagas remotas** — Discord/Telegram de gringa/vagas internacionais. Público que **precisa** passar em entrevista em inglês
3. **LinkedIn** — posts sobre a engenharia (o benchmark de modelos no `provider.ts` é conteúdo bom) + o ângulo de carreira
4. **Grupos de Facebook de inglês** — ainda gigantes no Brasil, 100k+ membros
5. **Product Hunt** — pouco público BR, mas gera backlink e credibilidade

**Fase 2 — parcerias (maior ROI para bootstrap no Brasil):**
6. **Professores de inglês micro-influencers (10k–100k no Insta/TikTok)** — comissão recorrente de 30–40%. Alinhamento perfeito: você não substitui o professor, você é o que o aluno usa entre as aulas
7. **Outreach direto para escolas pequenas e professores particulares** — Instagram DM, grupos de professores, BRAZ-TESOL. Venda o plano Turmas

**Fase 3 — pago (só depois de saber LTV):**
8. **Meta Ads (Insta/Reels)** — funciona no BR, mas só com criativo em vídeo e LTV conhecido
9. **Google Ads** — "conversação em inglês online" é caro e disputado. Só com ticket alto
10. **YouTube long-tail** — "como praticar inglês sozinho" tem volume e cauda longa

**Não faça:** TikTok orgânico sem estar disposto a aparecer/produzir volume; Twitter/X (público BR errado); influenciador grande (caro e converte mal em SaaS).

---

# 7. Sequência das próximas 4 semanas

**Não construa billing ainda.** Valide primeiro — é mais barato.

- **Semana 1:** Rate limit + auto-aprovação + PostHog. Sem isso você não pode nem abrir o produto.
- **Semana 2:** Consiga **20 usuários reais** (r/brdev + comunidades de vaga remota). Sem cobrar. Olhe o PostHog: quantos voltam no dia 7?
- **Semana 3:** Fale (call de 20 min) com 5 deles. Pergunte: *"o que te faria pagar R$79?"* — cale a boca e anote.
- **Semana 4:** Peça pagamento **manual via Pix** para 10 pessoas. Sem checkout, sem código. Se 3 pagarem, você tem produto. Se 0 pagarem, nenhum sistema de billing salva.

**Só construa Stripe depois que alguém já te pagou por Pix.**

O sinal que importa: **retenção D7 > 25%**. Abaixo disso, assinatura mensal não sustenta — o problema é retenção (falta progresso visível, notificação, streak), não aquisição.

---

# 8. Duas coisas que eu mudaria hoje no seu marketing

1. **Seu hero atual** — *"Fale inglês de verdade, com ajuda na medida certa"* — poderia estar em qualquer concorrente. Troque pelo diferencial arquitetural: *"Um chat que nunca te corrige. E um professor que anota tudo."*
2. **A tabela de preços está mentindo.** Ela vende como Pro coisas que já são grátis (voz, ilimitado, padrões, feedback nativo) e vende "Relatórios de progresso" que não existem. Isso não é só marketing ruim — é risco jurídico (CDC/publicidade enganosa) no dia em que alguém pagar.

---

Antes de eu montar o plano de execução detalhado, preciso de 3 decisões suas:

**Tool: question**

**Input:**
```json
{
  "questions": [
    {
      "header": "Ambição",
      "question": "Qual é o objetivo real com esse produto?",
      "options": [
        {
          "label": "Renda paralela (R$5–15k/mês)",
          "description": "Bootstrap, poucas horas por semana, quero receita recorrente sem virar meu emprego"
        },
        {
          "label": "Empresa de verdade",
          "description": "Quero largar/reduzir o trabalho atual e escalar isso como negócio principal"
        },
        {
          "label": "Portfólio / prova de competência",
          "description": "O objetivo é demonstrar habilidade, conseguir vaga ou clientes — a receita é secundária"
        },
        {
          "label": "Ainda não sei",
          "description": "Quero entender as opções antes de decidir"
        }
      ]
    },
    {
      "header": "Situação atual",
      "question": "O app já tem usuários reais além de você?",
      "options": [
        {
          "label": "Zero usuários",
          "description": "Só eu testando; o fluxo de aprovação nunca foi usado de verdade"
        },
        {
          "label": "Alguns amigos/familiares",
          "description": "Aprovei manualmente algumas pessoas, mas sem feedback estruturado"
        },
        {
          "label": "10+ pessoas usando",
          "description": "Tem gente voltando e usando de forma recorrente"
        },
        {
          "label": "Nem está no ar",
          "description": "Roda só localmente, nunca fiz deploy público"
        }
      ]
    },
    {
      "header": "Nicho",
      "question": "Qual beachhead você quer atacar primeiro? (isso muda copy, preço e canal)",
      "options": [
        {
          "label": "Dev BR → vaga remota em dólar (Recomendado)",
          "description": "Ticket alto, ROI óbvio, público achável em r/brdev e comunidades de vaga, e você fala a língua deles"
        },
        {
          "label": "Professores e escolas pequenas (B2B2C)",
          "description": "Menor CAC, receita maior por venda, mas exige construir relatórios de progresso antes"
        },
        {
          "label": "Adulto com vergonha de falar (B2C amplo)",
          "description": "Maior mercado, mas é onde Duolingo/Cambly/Speak dominam com orçamento 100x maior"
        },
        {
          "label": "Quero validar antes de escolher",
          "description": "Prefiro rodar as 4 semanas de validação e deixar os dados decidirem"
        }
      ]
    }
  ]
}
```

**Output:**
```
User has answered your questions: "Qual é o objetivo real com esse produto?"="Renda paralela (R$5–15k/mês)", "O app já tem usuários reais além de você?"="Zero usuários", "Qual beachhead você quer atacar primeiro? (isso muda copy, preço e canal)"="Adulto com vergonha de falar (B2C amplo)". You can now continue with the user's answers in mind.
```

---

## Assistant (Plan · Claude Opus 5 · 1140.7s)

_Thinking:_

They went with the option I'd advised against, so now I want to be honest rather than just agreeable — I'll push back once with real numbers, then commit fully to making that path work. Running the math on their target of R$5-15k/month, I'm calculating how many subscribers they'd need at a R$79/month price point.

That's actually the key insight — this is a small-numbers game, not a "beat Duolingo" problem, so 63-190 paying customers is genuinely achievable. The real risk isn't the "ashamed adult" positioning itself, which is emotionally strong and taps the biggest market — it's the channel problem, since broad B2C with zero budget means either a content machine (requiring consistent camera presence) or paid ads (requiring capital and LTV knowledge they don't have yet). I'm reconsidering that the positioning doesn't have to dictate the channel strategy — there might be a way to keep the message while finding a cheaper path to reach those people.

But there's a harder truth I need to surface: the shame-driven learner is exactly the customer with the lowest willingness to pay and the worst retention, because the same avoidance that stops them from speaking English also stops them from opening the app. That's the honest pushback — not "abandon this segment" but "design around its specific trap," starting with aggressive re-engagement mechanisms like notifications, email, and WhatsApp to counter that avoidant behavior.

Beyond product design, I'm thinking about distribution: with zero users and a broad B2C angle, the real unlock is finding a cheap channel that reaches "adults ashamed of English" in Brazil specifically. Facebook groups for English learners stand out as the best zero-budget option since they skew older and match this exact shame-driven professional demographic, while micro-influencer English teachers offer an affiliate path to borrow an audience that's already primed for this pain point.

Now I'm reconsidering pricing for this segment — R$79 feels too steep compared to Duolingo Super (~R$46/mês), so I'm leaning toward R$39-49/mês or an annual plan around R$297-397.

Pushing annual hard makes sense since monthly churn will be brutal for avoidant users; at R$347/ano I'd need roughly 173 annual customers (~15 sales/month) to hit R$60k/ano, which feels achievable through a solid affiliate program. The bigger issue though is retention — this segment's app lacks streaks, notifications, a progress page, or goals, which is fatal for avoidant users, so the roadmap needs to prioritize a progress page and WhatsApp/email re-engagement first.

The "Sam sent you a message" notification idea is genuinely brilliant here — it leans into the persona of a friend texting you, which is emotionally on-brand in a way Duolingo's owl can't replicate, and it can reuse the existing `describeGap()` helper from `lib/time.ts`. Pairing that with a light, non-punitive streak (since punitive streaks make avoidant users quit harder) feels like the strongest retention combo for this shame-driven segment — a friend reaching out rather than guilt-tripping them.

Now I want to lay out the revised plan structured around their actual answers: reframing the math around their real target (100-190 customers, not 10,000), an honest warning about the avoidance trap in this segment and how to design against it, revised pricing, the three features that determine whether they hit R$5-15k (progress, Sam re-engagement, annual plans), the teacher-affiliate channel play, a 90-day plan, and kill/continue metrics — staying concrete and dense, still in plan mode without making edits. I'm working out the MRR math, like what R$5k/month requires at a R$49/month price point.

The real insight here is that churn determines whether this is even achievable — at 15% monthly churn, hitting R$15k MRR means needing 46 new sales every single month forever just to stay flat, versus only 15/month at 5% churn, so retention isn't optional, it's the line between a viable and non-viable business. I want to present that as a clear table, and I've checked the COGS at R$49 comes out to a healthy 7%. Now I'll write it all out.

Você escolheu o segmento que eu não recomendei. Vou te dar o melhor plano possível para ele — mas antes preciso te mostrar uma armadilha específica desse público, porque ela decide se você chega nos R$5–15k ou não.

---

# 1. A boa notícia: seu alvo é pequeno

Isso muda tudo. Você não precisa competir com o Duolingo. Precisa de:

| Preço | Para R$5k/mês | Para R$15k/mês |
|---|---|---|
| R$29/mês | 172 assinantes | 517 assinantes |
| **R$49/mês** | **102 assinantes** | **306 assinantes** |
| R$79/mês | 63 assinantes | 190 assinantes |

**102 pessoas pagantes.** Isso é alcançável como projeto paralelo. Esqueça "escala" — seu problema é achar 100 pessoas certas, não 100 mil.

---

# 2. A armadilha do segmento "vergonha de falar"

Esse público tem a **melhor mensagem de marketing e a pior retenção do mercado**. E a razão é a mesma:

> A evitação que faz a pessoa não falar inglês é a mesma que faz ela não abrir seu app.

Ela compra num momento de motivação (viu um Reels, sentiu vergonha numa reunião), usa 3 dias, some, e cancela no mês 2. Não porque o produto é ruim — porque abrir o app é confrontar a insegurança dela.

**Por que isso importa numericamente:**

| Churn mensal | Vendas/mês só pra *manter* 102 assinantes | Vendas/mês pra chegar em 306 |
|---|---|---|
| 5% | 5 | 15 |
| 10% | 10 | 31 |
| **15% (típico de app de idioma B2C)** | **15** | **46** |

A 15% de churn, R$15k/mês exige **46 vendas novas todo mês, para sempre**. Você não vai conseguir isso como projeto paralelo.

**Conclusão dura: seu gargalo não é aquisição. É retenção.** E hoje seu produto não tem *nenhum* mecanismo de retenção — zero notificações, zero e-mail de reengajamento, zero streak, zero página de progresso. O explorer confirmou: não existe nada disso no código.

Isso é bom, na verdade — significa que a alavanca está identificada e é construível.

---

# 3. As 3 features que decidem se você chega em R$5–15k

Não são features de aquisição. São de retenção. Nessa ordem:

### 🥇 "O Sam te mandou uma mensagem" (e-mail/push de reengajamento)

Essa é a melhor ideia disponível no seu produto e ela está a poucos passos do que já existe.

Você já tem `describeGap()` em `src/lib/time.ts:62` que calcula "minutos → um dia → 3 semanas → um mês". Você já tem memória estruturada por usuário. Você já tem SMTP funcionando.

Junte: depois de 3 dias sem acesso, o Sam manda um e-mail — **na voz dele**, curta, minúscula, sem cobrança:

> *"hey, saw a cat that looked exactly like Pepper today. how's that job thing going?"*

Isso é devastadoramente eficaz para o público avoidante, porque:
- Não é o app cobrando. É um **amigo** puxando assunto.
- Não gera vergonha — gera curiosidade.
- A coruja do Duolingo **não consegue fazer isso.** Ela ameaça. O Sam lembra.
- Usa a memória real da pessoa (o gato, o trabalho), então não parece automação.

Isso está 100% alinhado com a decisão de design que você já tomou lá no `persona.ts`. É a extensão natural do produto, não um enxerto.

### 🥈 Página de progresso

Você guarda avaliações CEFR periódicas (`assessment`), `error_patterns` e memórias — e **não mostra nada**. Um gráfico A2→B1 no tempo + "erros que você resolveu" é o que faz alguém renovar. Custo de IA: zero, os dados já estão no banco.

### 🥉 Plano anual parcelado

Para público avoidante, cobrança mensal é 12 oportunidades de cancelar. Anual é uma decisão só, tomada no pico de motivação. **Priorize a venda anual acima da mensal** — inclusive na hierarquia visual da página de preços.

---

# 4. Preço revisado para esse segmento

R$79 é caro demais para consumidor com vergonha de inglês (referência: Duolingo Super ≈ R$46/mês). Proposta:

| | Grátis | **Pro** |
|---|---|---|
| Mensal | R$0 | R$49/mês |
| **Anual (destaque)** | — | **R$347/ano → 12x R$28,90** *(economize 41%)* |
| Mensagens | 15/dia | ilimitado (fair use 200/dia) |
| Voz 🎤🔊 | ✅ **sim** | ✅ |
| "I'm stuck" 🪜 | 3/dia | ilimitado |
| Tradução 🌐 | 10/dia | ilimitado |
| Memória do Sam | 7 dias | permanente |
| Progresso A1→C2 | ❌ | ✅ |
| Sam te procura | ❌ | ✅ |

**Libere a voz no grátis** — custa R$0 (é o navegador, `ChatInput.tsx:42`) e é seu melhor gancho de ativação. Sua tabela atual trava exatamente a única feature de custo zero.

**COGS a R$49:** ~R$3,50/mês por usuário diário = 7%. Confortável.

---

# 5. Canal #1 para esse segmento: afiliados com professores de inglês

Com zero orçamento e zero usuários, esse é o único canal com ROI real aqui — e o mais subestimado.

**Por quê:** a audiência de um professor de inglês micro-influencer **é literalmente** "adulto com vergonha de falar". Ele já tem a confiança que você não tem. E o pitch não compete com ele:

> *"Seus alunos travam entre as aulas. O Sam é onde eles praticam sem vergonha — e você ganha 40% recorrente."*

**Como executar:**
- Alvo: professores com 10k–100k seguidores no Instagram/TikTok (grandes demais convertem mal e cobram caro)
- Oferta: 40% recorrente vitalício + cupom com nome dele (`/r/PROFESSORANA`)
- Volume: mande 50 DMs. Espere 5 respostas, 2 parcerias, 1 que funciona.
- Ferramenta: se não quiser construir tracking de afiliado, use **Hotmart ou Kiwify** — rede de afiliados pronta, emitem nota fiscal, ~10% de taxa. Para o seu caso vale muito mais que construir Stripe do zero.

**Canais de apoio (R$0):**
- **Grupos de Facebook de inglês** — ainda gigantes no Brasil e com a faixa etária certa (adulto 30–50), que é exatamente seu público
- **Comentários em vídeos de professores de inglês no YouTube** — alta intenção, custo zero
- **Meta Ads** — segmentação boa para esse público, mas só depois de conhecer LTV. Não antes.

**Não faça agora:** Google Ads (caro e disputado a R$49 de ticket), influenciador grande, Product Hunt (público errado).

---

# 6. Plano de 90 dias

**Dias 1–14 — destravar (só código):**
1. Rate limit em `/api/chat` e `/api/translate` — hoje um usuário queima tokens sem teto. Bomba financeira.
2. Auto-aprovação + verificação de e-mail (mate o `status = 'pending'`, é assassino de conversão)
3. PostHog (free) — eventos: `signup`, `first_message`, `session_completed`, `day7_return`, `paywall_hit`
4. Sentry
5. Corrigir a tabela de preços — ela hoje vende como Pro coisas que já são grátis, e vende "Relatórios de progresso" que não existem. É risco de CDC no dia que alguém pagar.

**Dias 15–45 — 30 usuários grátis, zero cobrança:**
6. Grupos de Facebook + comentários no YouTube. Meta: 30 cadastros.
7. Construa a **página de progresso** e o **e-mail do Sam** enquanto eles usam.
8. Ligue para 5 deles (20 min). Pergunte "o que te faria pagar R$49?" e cale a boca.

**⚠️ Portão de decisão no dia 45:** olhe a retenção D7.
- **D7 ≥ 25%** → siga
- **D7 < 15%** → **pare e conserte o produto.** Nenhum canal de aquisição salva retenção ruim. Vender aqui é queimar dinheiro e reputação.

**Dias 46–90 — cobrar:**
9. Hotmart/Kiwify no ar, anual em destaque
10. Pré-venda manual por Pix para 10 pessoas dos 30. Se 3 pagarem, você tem produto.
11. 50 DMs para professores. Feche 2 afiliados.
12. Meta realista dia 90: **20–30 assinantes pagantes** (≈R$1–1,5k/mês)

R$5k/mês é realista em ~6–9 meses. R$15k depende inteiramente da churn ficar abaixo de 8%.

---

# 7. O headline que eu trocaria hoje

Seu hero atual (`src/app/page.tsx:176`) — *"Fale inglês de verdade, com ajuda na medida certa"* — serve para qualquer concorrente.

Para o público de vergonha, o ângulo é o diferencial arquitetural que você já construiu (duas chamadas de modelo, `conversation.ts:736-819`):

> ### "Um chat que nunca te corrige.
> ### E um professor que anota tudo."
>
> Converse com o Sam sem medo de errar. Ele não te interrompe, não te elogia à toa, não te faz sentir burro. As correções ficam do lado — você vê quando quiser.

Isso é literalmente impossível de reproduzir no ChatGPT: lá, ou você pede correção e ela quebra a conversa, ou não pede e nunca melhora. Essa é sua única vantagem defensável e ela não está em lugar nenhum do seu marketing hoje.

---

**Próximo passo:** posso detalhar o plano técnico dos itens dos dias 1–14 (rate limit, auto-aprovação, PostHog, correção da pricing table) com os arquivos e mudanças exatas — é o bloco que precisa existir antes de qualquer usuário entrar. Quer que eu monte?

---

## User

Quero sim

---

## Assistant (Plan · Claude Opus 5 · 11.8s)

_Thinking:_

I need to put together a concrete technical plan covering rate limiting on the chat and translate endpoints, switching to auto-approval with email verification instead of pending status, adding PostHog analytics and Sentry, and fixing the pricing table. To make this actionable I should first dig into the actual route handlers, session logic, and database schema files.

I also want to check the existing reset password flow since it likely already has a rate limiting pattern I can reuse, along with the auth actions, admin and pending pages, the pricing section on the homepage, the email/SMTP setup, and the project config files. I'll start by mapping out the file structure so I can read everything efficiently in parallel.

Vou ler o código relevante antes de montar o plano.

**Tool: bash**

**Input:**
```json
{
  "command": "find src -type f \\( -name \"*.ts\" -o -name \"*.tsx\" \\) | sort && echo \"===DRIZZLE===\" && ls -la drizzle/ && echo \"===SCRIPTS===\" && ls -la scripts/"
}
```

**Output:**
```
src/app/admin/page.tsx
src/app/api/chat/route.ts
src/app/api/session/route.ts
src/app/api/translate/route.ts
src/app/app/page.tsx
src/app/forgot/page.tsx
src/app/layout.tsx
src/app/login/page.tsx
src/app/page.tsx
src/app/pending/page.tsx
src/app/register/page.tsx
src/app/reset/page.tsx
src/app/settings/page.tsx
src/components/AssessmentCard.tsx
src/components/auth/AuthShell.tsx
src/components/auth/ChangePasswordForm.tsx
src/components/auth/ForgotForm.tsx
src/components/auth/LoginForm.tsx
src/components/auth/RegisterForm.tsx
src/components/auth/ResetForm.tsx
src/components/ChatApp.tsx
src/components/ChatInput.tsx
src/components/FeedbackCard.tsx
src/components/LanguageSettingsForm.tsx
src/components/LevelBadge.tsx
src/components/LevelSettingsForm.tsx
src/components/MessageBubble.tsx
src/components/PatternAlert.tsx
src/components/StuckHelp.tsx
src/components/SurvivalKit.tsx
src/components/ThemeToggle.tsx
src/components/TopicPicker.tsx
src/components/TranslatableText.tsx
src/components/TypingIndicator.tsx
src/lib/ai/chat-stream.ts
src/lib/ai/persona.ts
src/lib/ai/prompt.ts
src/lib/ai/provider.ts
src/lib/ai/schema.ts
src/lib/ai/teacher.ts
src/lib/ai/translatePrompt.ts
src/lib/ai/types.ts
src/lib/auth/actions.ts
src/lib/auth/password.ts
src/lib/auth/reset.ts
src/lib/auth/session.ts
src/lib/auth/types.ts
src/lib/auth/validation.ts
src/lib/db/index.ts
src/lib/db/schema.ts
src/lib/email/smtp.ts
src/lib/hooks/useTranslate.ts
src/lib/languages.ts
src/lib/levelMeta.ts
src/lib/levels.ts
src/lib/services/conversation.ts
src/lib/theme.ts
src/lib/time.ts
src/lib/topics.ts
src/types/speech.d.ts
===DRIZZLE===
total 36
drwxr-xr-x 3 mauro mauro 4096 jul 28 06:49 .
drwxr-xr-x 8 mauro mauro 4096 ago 14 10:34 ..
-rw-r--r-- 1 mauro mauro 1713 jul 22 08:43 0000_fixed_mystique.sql
-rw-r--r-- 1 mauro mauro 1519 jul 22 11:16 0001_fearless_unicorn.sql
-rw-r--r-- 1 mauro mauro 1032 jul 23 05:04 0002_cold_blackheart.sql
-rw-r--r-- 1 mauro mauro   85 jul 23 06:29 0003_add_native_language.sql
-rw-r--r-- 1 mauro mauro  873 jul 25 15:01 0004_marvelous_domino.sql
-rw-r--r-- 1 mauro mauro   75 jul 28 06:49 0005_glorious_leper_queen.sql
drwxr-xr-x 2 mauro mauro 4096 jul 28 06:49 meta
===SCRIPTS===
total 20
drwxr-xr-x 2 mauro mauro 4096 jul 23 07:13 .
drwxr-xr-x 8 mauro mauro 4096 ago 14 10:34 ..
-rw-r--r-- 1 mauro mauro 1565 jul 22 16:15 apply-migration.ts
-rw-r--r-- 1 mauro mauro 2651 jul 23 07:13 reset-conversations.ts
-rw-r--r-- 1 mauro mauro 2996 jul 22 16:15 seed-admin.ts

```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/package.json"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/package.json</path>
<type>file</type>
<content>
1: {
2:   "name": "english-chat-app",
3:   "version": "0.1.0",
4:   "private": true,
5:   "type": "module",
6:   "scripts": {
7:     "dev": "next dev",
8:     "build": "next build",
9:     "start": "next start",
10:     "typecheck": "tsc --noEmit",
11:     "db:generate": "drizzle-kit generate",
12:     "db:migrate": "drizzle-kit migrate",
13:     "db:push": "drizzle-kit push",
14:     "db:studio": "drizzle-kit studio",
15:     "db:apply": "node --env-file=.env.local scripts/apply-migration.ts",
16:     "db:seed": "node --env-file=.env.local scripts/seed-admin.ts"
17:   },
18:   "engines": {
19:     "node": ">=20"
20:   },
21:   "dependencies": {
22:     "@ai-sdk/openai-compatible": "^3.0.18",
23:     "@neondatabase/serverless": "^1.1.0",
24:     "ai": "^7.0.34",
25:     "drizzle-orm": "^0.45.2",
26:     "next": "^16.2.11",
27:     "nodemailer": "^9.0.3",
28:     "react": "^19.2.8",
29:     "react-dom": "^19.2.8",
30:     "zod": "^4.4.3"
31:   },
32:   "devDependencies": {
33:     "@tailwindcss/postcss": "^4.3.3",
34:     "@types/node": "^26.1.1",
35:     "@types/nodemailer": "^8.0.1",
36:     "@types/react": "^19.2.17",
37:     "@types/react-dom": "^19.2.3",
38:     "drizzle-kit": "^0.31.10",
39:     "postcss": "^8.5.22",
40:     "tailwindcss": "^4.3.3",
41:     "typescript": "^5.9.3"
42:   }
43: }

(End of file - total 43 lines)
</content>
```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/mise.toml"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/mise.toml</path>
<type>file</type>
<content>
1: # mise configuration for the English Conversation Tutor app.
2: # Docs: https://mise.jdx.dev
3: 
4: [tools]
5: node = "26"
6: 
7: # Load local secrets (OPENROUTER_API_KEY, DATABASE_URL) into every task.
8: # Copy .env.example -> .env.local first. This file is git-ignored.
9: [env]
10: _.file = ".env.local"
11: 
12: [tasks.install]
13: description = "Install npm dependencies"
14: run = "npm install"
15: 
16: [tasks.setup]
17: description = "First-time setup: install deps and push the DB schema to Neon"
18: depends = ["install"]
19: run = "npm run db:push"
20: 
21: [tasks.dev]
22: description = "Run the Next.js dev server (http://localhost:3000)"
23: run = "npm run dev"
24: 
25: [tasks.build]
26: description = "Production build"
27: run = "npm run build"
28: 
29: [tasks.start]
30: description = "Start the production server (after build)"
31: run = "npm run start"
32: 
33: [tasks.typecheck]
34: description = "TypeScript type checking (no emit)"
35: run = "npm run typecheck"
36: 
37: [tasks."db:generate"]
38: description = "Generate SQL migrations from the Drizzle schema"
39: run = "npm run db:generate"
40: 
41: [tasks."db:migrate"]
42: description = "Apply generated migrations to Neon"
43: run = "npm run db:migrate"
44: 
45: [tasks."db:push"]
46: description = "Push the Drizzle schema straight to Neon (dev-friendly)"
47: run = "npm run db:push"
48: 
49: [tasks."db:apply"]
50: description = "Apply the latest migration file non-interactively"
51: run = "npm run db:apply"
52: 
53: [tasks."db:seed"]
54: description = "Create/ensure the admin (set ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD)"
55: run = "npm run db:seed"
56: 
57: [tasks."db:reset-conversations"]
58: description = "Wipe all sessions/messages/error_patterns (requires CONFIRM=YES)"
59: run = "node --env-file=.env.local scripts/reset-conversations.ts"

(End of file - total 59 lines)
</content>
```

---

## Assistant (Plan · Claude Opus 5 · 4.7s)

_Thinking:_

I should look at the schema, session handling, the existing rate limit reset pattern, the API routes, actions, and the pricing section to understand how things are structured.

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/lib/db/schema.ts"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/lib/db/schema.ts</path>
<type>file</type>
<content>
1: import {
2:   pgTable,
3:   uuid,
4:   text,
5:   varchar,
6:   integer,
7:   timestamp,
8:   jsonb,
9:   index,
10:   unique,
11: } from "drizzle-orm/pg-core";
12: import type { TeacherTurn, CEFRLevel } from "@/lib/ai/schema";
13: import { DEFAULT_LANGUAGE } from "@/lib/languages";
14: 
15: export type UserRole = "admin" | "user";
16: export type UserStatus = "pending" | "approved" | "rejected";
17: export type Theme = "light" | "dark";
18: /**
19:  * ISO 639-1 (with optional region) code for the learner's native language.
20:  * Used by the in-app translator so the learner can ask for translations of the
21:  * tutor's words, the feedback and the grammar tip in their own language.
22:  */
23: export type NativeLanguage = string;
24: 
25: /** Buckets used to organize durable facts the tutor remembers about a learner. */
26: export type MemoryCategory =
27:   | "personal"
28:   | "family"
29:   | "work"
30:   | "education"
31:   | "preferences"
32:   | "goals"
33:   | "health"
34:   | "other";
35: 
36: /**
37:  * Application users. Self-registration creates a `pending` account that an
38:  * admin must approve before it can use the tutor. The chosen UI `theme` is
39:  * stored per user so the preference follows them across devices.
40:  */
41: export const users = pgTable("users", {
42:   id: uuid("id").primaryKey().defaultRandom(),
43:   name: text("name").notNull(),
44:   email: varchar("email", { length: 255 }).notNull().unique(),
45:   passwordHash: text("password_hash").notNull(),
46:   role: varchar("role", { length: 16 }).$type<UserRole>().default("user").notNull(),
47:   status: varchar("status", { length: 16 })
48:     .$type<UserStatus>()
49:     .default("pending")
50:     .notNull(),
51:   // Self-declared CEFR level chosen at registration and editable in settings.
52:   // New conversations start here; the adaptive engine drifts from this baseline.
53:   englishLevel: varchar("english_level", { length: 4 })
54:     .$type<CEFRLevel>()
55:     .default("A2")
56:     .notNull(),
57:   // The learner's native language (ISO code). Chosen at registration and
58:   // editable in settings. Drives the on-demand "translate to my language"
59:   // button on the tutor response, the feedback and the grammar tip.
60:   nativeLanguage: varchar("native_language", { length: 8 })
61:     .$type<NativeLanguage>()
62:     .default(DEFAULT_LANGUAGE)
63:     .notNull(),
64:   theme: varchar("theme", { length: 8 }).$type<Theme>().default("light").notNull(),
65:   createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
66:   updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
67: });
68: 
69: /**
70:  * Server-side auth sessions. The browser cookie holds an opaque random token;
71:  * only its SHA-256 hash lives here, so a database leak never exposes a usable
72:  * session token.
73:  */
74: export const authSessions = pgTable(
75:   "auth_sessions",
76:   {
77:     id: uuid("id").primaryKey().defaultRandom(),
78:     userId: uuid("user_id")
79:       .references(() => users.id, { onDelete: "cascade" })
80:       .notNull(),
81:     tokenHash: text("token_hash").notNull().unique(),
82:     expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
83:     createdAt: timestamp("created_at", { withTimezone: true })
84:       .defaultNow()
85:       .notNull(),
86:   },
87:   (table) => [index("auth_sessions_user_idx").on(table.userId)],
88: );
89: 
90: /**
91:  * A conversation session. Each session tracks the learner's current adaptive
92:  * CEFR level, which drifts up or down as the conversation progresses, and
93:  * belongs to the user who created it.
94:  */
95: export const sessions = pgTable(
96:   "sessions",
97:   {
98:     id: uuid("id").primaryKey().defaultRandom(),
99:     userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
100:     title: text("title").default("New conversation").notNull(),
101:     currentLevel: varchar("current_level", { length: 4 })
102:       .$type<CEFRLevel>()
103:       .default("A2")
104:       .notNull(),
105:     // The conversation subject (a slug from lib/topics). Chosen by the learner
106:     // or picked at random when a new conversation starts.
107:     topic: varchar("topic", { length: 32 }),
108:     // Rolling count of "important" errors in recent turns, used to nudge the
109:     // adaptive level down when the learner struggles.
110:     recentErrorScore: integer("recent_error_score").default(0).notNull(),
111:     // Signed evidence counter for the adaptive level (see lib/levels.ts).
112:     // The model suggests up/down every turn; the level only actually moves once
113:     // the suggestion has been consistent, so it never swings on one lucky
114:     // sentence or one bad typo.
115:     levelDrift: integer("level_drift").default(0).notNull(),
116:     // Learner replies since the last level assessment. When it reaches the
117:     // cadence threshold, the tutor runs a fresh CEFR assessment and resets it.
118:     turnsSinceAssessment: integer("turns_since_assessment").default(0).notNull(),
119:     createdAt: timestamp("created_at", { withTimezone: true })
120:       .defaultNow()
121:       .notNull(),
122:     updatedAt: timestamp("updated_at", { withTimezone: true })
123:       .defaultNow()
124:       .notNull(),
125:   },
126:   (table) => [index("sessions_user_idx").on(table.userId, table.updatedAt)],
127: );
128: 
129: /**
130:  * Durable, cross-session facts the tutor knows about a learner (name of their
131:  * spouse, job, city, kids, goals, likes…). Scoped to the USER (not a session)
132:  * so knowledge persists across every conversation and over long time spans.
133:  * `key` is a stable slug so a changed fact overwrites the old value.
134:  */
135: export const userMemories = pgTable(
136:   "user_memories",
137:   {
138:     id: uuid("id").primaryKey().defaultRandom(),
139:     userId: uuid("user_id")
140:       .references(() => users.id, { onDelete: "cascade" })
141:       .notNull(),
142:     key: varchar("key", { length: 64 }).notNull(),
143:     fact: text("fact").notNull(),
144:     category: varchar("category", { length: 16 })
145:       .$type<MemoryCategory>()
146:       .default("personal")
147:       .notNull(),
148:     createdAt: timestamp("created_at", { withTimezone: true })
149:       .defaultNow()
150:       .notNull(),
151:     updatedAt: timestamp("updated_at", { withTimezone: true })
152:       .defaultNow()
153:       .notNull(),
154:   },
155:   (table) => [
156:     unique("user_memories_user_key_unique").on(table.userId, table.key),
157:     index("user_memories_user_idx").on(table.userId, table.updatedAt),
158:   ],
159: );
160: 
161: /**
162:  * Every message exchanged. User messages store plain text in `content`.
163:  * Teacher messages ALSO store the full structured payload (toolkit, feedback,
164:  * mini-structure, model answer, detected pattern, level) in `payload`.
165:  */
166: export const messages = pgTable(
167:   "messages",
168:   {
169:     id: uuid("id").primaryKey().defaultRandom(),
170:     sessionId: uuid("session_id")
171:       .references(() => sessions.id, { onDelete: "cascade" })
172:       .notNull(),
173:     role: varchar("role", { length: 12 }).$type<"teacher" | "user">().notNull(),
174:     content: text("content").notNull(),
175:     // Structured teacher turn (null for user messages).
176:     payload: jsonb("payload").$type<TeacherTurn | null>(),
177:     createdAt: timestamp("created_at", { withTimezone: true })
178:       .defaultNow()
179:       .notNull(),
180:   },
181:   (table) => [index("messages_session_idx").on(table.sessionId, table.createdAt)],
182: );
183: 
184: /**
185:  * Recurring error tracker. When the same `errorType` reaches 3 occurrences,
186:  * the teacher pauses to run a short targeted drill.
187:  */
188: export const errorPatterns = pgTable(
189:   "error_patterns",
190:   {
191:     id: uuid("id").primaryKey().defaultRandom(),
192:     sessionId: uuid("session_id")
193:       .references(() => sessions.id, { onDelete: "cascade" })
194:       .notNull(),
195:     errorType: varchar("error_type", { length: 64 }).notNull(),
196:     label: text("label").notNull(),
197:     count: integer("count").default(1).notNull(),
198:     drilledAt: timestamp("drilled_at", { withTimezone: true }),
199:     lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
200:       .defaultNow()
201:       .notNull(),
202:     createdAt: timestamp("created_at", { withTimezone: true })
203:       .defaultNow()
204:       .notNull(),
205:   },
206:   (table) => [index("error_patterns_session_idx").on(table.sessionId, table.errorType)],
207: );
208: 
209: /**
210:  * One-time tokens used by the "forgot password" flow. The user receives an
211:  * email with a link containing the raw token; only its SHA-256 hash lives here
212:  * (same pattern as `authSessions.tokenHash`). A token is valid for 1 hour and
213:  * becomes invalid the moment it is consumed (`usedAt` is set).
214:  */
215: export const passwordResetTokens = pgTable(
216:   "password_reset_tokens",
217:   {
218:     id: uuid("id").primaryKey().defaultRandom(),
219:     userId: uuid("user_id")
220:       .references(() => users.id, { onDelete: "cascade" })
221:       .notNull(),
222:     tokenHash: text("token_hash").notNull().unique(),
223:     expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
224:     usedAt: timestamp("used_at", { withTimezone: true }),
225:     // Best-effort audit: where the request came from. Optional.
226:     requestIp: varchar("request_ip", { length: 64 }),
227:     createdAt: timestamp("created_at", { withTimezone: true })
228:       .defaultNow()
229:       .notNull(),
230:   },
231:   (table) => [
232:     index("password_reset_tokens_user_idx").on(table.userId),
233:     index("password_reset_tokens_expires_idx").on(table.expiresAt),
234:   ],
235: );
236: 
237: export type UserRow = typeof users.$inferSelect;
238: export type AuthSessionRow = typeof authSessions.$inferSelect;
239: export type SessionRow = typeof sessions.$inferSelect;
240: export type MessageRow = typeof messages.$inferSelect;
241: export type ErrorPatternRow = typeof errorPatterns.$inferSelect;
242: export type UserMemoryRow = typeof userMemories.$inferSelect;
243: export type PasswordResetTokenRow = typeof passwordResetTokens.$inferSelect;

(End of file - total 243 lines)
</content>
```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/lib/auth/reset.ts"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/lib/auth/reset.ts</path>
<type>file</type>
<content>
1: import { createHash, randomBytes } from "node:crypto";
2: import { and, eq, gt, isNull } from "drizzle-orm";
3: import { db } from "@/lib/db";
4: import { passwordResetTokens } from "@/lib/db/schema";
5: 
6: /** How long a reset link stays valid. */
7: export const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour
8: /** Cap on how many reset requests one user can fire in 15 minutes. */
9: export const RESET_RATE_LIMIT = 3;
10: const RESET_RATE_WINDOW_MS = 15 * 60 * 1000;
11: 
12: function hashToken(token: string): string {
13:   return createHash("sha256").update(token).digest("hex");
14: }
15: 
16: /**
17:  * Issue a new password-reset token for `userId`. Any unused tokens previously
18:  * issued for the same user are deleted first so a fresh request always
19:  * invalidates older links. The raw token is returned (it will be embedded in
20:  * the email link); only its SHA-256 hash is persisted.
21:  */
22: export async function createPasswordResetToken(
23:   userId: string,
24:   requestIp?: string | null,
25: ): Promise<string> {
26:   await db
27:     .delete(passwordResetTokens)
28:     .where(
29:       and(
30:         eq(passwordResetTokens.userId, userId),
31:         isNull(passwordResetTokens.usedAt),
32:       ),
33:     );
34: 
35:   const token = randomBytes(32).toString("base64url");
36:   const expiresAt = new Date(Date.now() + RESET_TTL_MS);
37: 
38:   await db.insert(passwordResetTokens).values({
39:     userId,
40:     tokenHash: hashToken(token),
41:     expiresAt,
42:     requestIp: requestIp ?? null,
43:   });
44: 
45:   return token;
46: }
47: 
48: /**
49:  * Look up a token and return the associated `userId` if it is still valid
50:  * (not expired, not consumed). Returns `null` for any failure mode so callers
51:  * can show a generic "link expired or already used" message.
52:  */
53: export async function findValidPasswordResetToken(
54:   token: string,
55: ): Promise<{ id: string; userId: string } | null> {
56:   const [row] = await db
57:     .select({
58:       id: passwordResetTokens.id,
59:       userId: passwordResetTokens.userId,
60:     })
61:     .from(passwordResetTokens)
62:     .where(
63:       and(
64:         eq(passwordResetTokens.tokenHash, hashToken(token)),
65:         gt(passwordResetTokens.expiresAt, new Date()),
66:         isNull(passwordResetTokens.usedAt),
67:       ),
68:     )
69:     .limit(1);
70:   return row ?? null;
71: }
72: 
73: /** Mark a token as consumed. Idempotent: returns false if it was already used. */
74: export async function consumePasswordResetToken(
75:   id: string,
76: ): Promise<boolean> {
77:   const [updated] = await db
78:     .update(passwordResetTokens)
79:     .set({ usedAt: new Date() })
80:     .where(
81:       and(eq(passwordResetTokens.id, id), isNull(passwordResetTokens.usedAt)),
82:     )
83:     .returning({ id: passwordResetTokens.id });
84:   return Boolean(updated);
85: }
86: 
87: /**
88:  * Count the number of reset tokens created for `userId` within the last
89:  * `RESET_RATE_WINDOW_MS` ms. Used to throttle spam on `/forgot`.
90:  */
91: export async function countRecentPasswordResetRequests(
92:   userId: string,
93: ): Promise<number> {
94:   const since = new Date(Date.now() - RESET_RATE_WINDOW_MS);
95:   const rows = await db
96:     .select({ id: passwordResetTokens.id })
97:     .from(passwordResetTokens)
98:     .where(
99:       and(
100:         eq(passwordResetTokens.userId, userId),
101:         gt(passwordResetTokens.createdAt, since),
102:       ),
103:     );
104:   return rows.length;
105: }

(End of file - total 105 lines)
</content>
```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/lib/auth/session.ts"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/lib/auth/session.ts</path>
<type>file</type>
<content>
1: import { cookies } from "next/headers";
2: import { redirect } from "next/navigation";
3: import { createHash, randomBytes } from "node:crypto";
4: import { and, eq, gt } from "drizzle-orm";
5: import { db } from "@/lib/db";
6: import { users, authSessions } from "@/lib/db/schema";
7: import type { UserRow } from "@/lib/db/schema";
8: 
9: const SESSION_COOKIE = "session";
10: const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
11: 
12: function hashToken(token: string): string {
13:   return createHash("sha256").update(token).digest("hex");
14: }
15: 
16: /** Issue a new server session for `userId` and set the HttpOnly cookie. */
17: export async function createUserSession(userId: string): Promise<void> {
18:   const token = randomBytes(32).toString("base64url");
19:   const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
20: 
21:   await db.insert(authSessions).values({
22:     userId,
23:     tokenHash: hashToken(token),
24:     expiresAt,
25:   });
26: 
27:   const jar = await cookies();
28:   jar.set(SESSION_COOKIE, token, {
29:     httpOnly: true,
30:     secure: process.env.NODE_ENV === "production",
31:     sameSite: "lax",
32:     path: "/",
33:     expires: expiresAt,
34:   });
35: }
36: 
37: /** Delete the current session (DB row + cookie), if any. */
38: export async function destroyCurrentSession(): Promise<void> {
39:   const jar = await cookies();
40:   const token = jar.get(SESSION_COOKIE)?.value;
41:   if (token) {
42:     await db.delete(authSessions).where(eq(authSessions.tokenHash, hashToken(token)));
43:     jar.delete(SESSION_COOKIE);
44:   }
45: }
46: 
47: /** Resolve the currently logged-in user from the session cookie, or null. */
48: export async function getCurrentUser(): Promise<UserRow | null> {
49:   const jar = await cookies();
50:   const token = jar.get(SESSION_COOKIE)?.value;
51:   if (!token) return null;
52: 
53:   const rows = await db
54:     .select({ user: users })
55:     .from(authSessions)
56:     .innerJoin(users, eq(users.id, authSessions.userId))
57:     .where(
58:       and(
59:         eq(authSessions.tokenHash, hashToken(token)),
60:         gt(authSessions.expiresAt, new Date()),
61:       ),
62:     )
63:     .limit(1);
64: 
65:   return rows[0]?.user ?? null;
66: }
67: 
68: /** Require a logged-in user in a Server Component/action; redirect otherwise. */
69: export async function requireUser(): Promise<UserRow> {
70:   const user = await getCurrentUser();
71:   if (!user) redirect("/login");
72:   return user;
73: }
74: 
75: /** Require a logged-in AND approved user; route unapproved users to /pending. */
76: export async function requireApprovedUser(): Promise<UserRow> {
77:   const user = await getCurrentUser();
78:   if (!user) redirect("/login");
79:   if (user.role !== "admin" && user.status !== "approved") redirect("/pending");
80:   return user;
81: }
82: 
83: /** Require an admin; non-admins are sent to the app, guests to login. */
84: export async function requireAdmin(): Promise<UserRow> {
85:   const user = await getCurrentUser();
86:   if (!user) redirect("/login");
87:   if (user.role !== "admin") redirect("/app");
88:   return user;
89: }

(End of file - total 89 lines)
</content>
```

---

## Assistant (Plan · Claude Opus 5 · 4.5s)

_Thinking:_

Let me check the API routes and the actions file next.

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/app/api/chat/route.ts"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/app/api/chat/route.ts</path>
<type>file</type>
<content>
1: import { NextResponse } from "next/server";
2: import { z } from "zod";
3: import {
4:   advanceConversation,
5:   advanceConversationStream,
6: } from "@/lib/services/conversation";
7: import { getCurrentUser } from "@/lib/auth/session";
8: import { DAYPARTS, WEEKDAYS } from "@/lib/time";
9: 
10: export const runtime = "nodejs";
11: export const dynamic = "force-dynamic";
12: export const maxDuration = 60;
13: 
14: const bodySchema = z.object({
15:   sessionId: z.string().uuid(),
16:   intent: z.enum(["reply", "hint"]),
17:   message: z.string().max(4000).optional(),
18:   hintLevel: z.number().int().min(1).max(3).optional(),
19:   /** The learner's LOCAL time of day, computed on the client. */
20:   daypart: z.enum(DAYPARTS).optional(),
21:   /** The learner's LOCAL weekday, computed on the client. */
22:   weekday: z.enum(WEEKDAYS).optional(),
23: });
24: 
25: /** POST /api/chat -> advance the conversation (reply or request a hint). */
26: export async function POST(request: Request) {
27:   const user = await getCurrentUser();
28:   if (!user) {
29:     return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
30:   }
31:   if (user.role !== "admin" && user.status !== "approved") {
32:     return NextResponse.json(
33:       { error: "Account not approved." },
34:       { status: 403 },
35:     );
36:   }
37: 
38:   let parsed: z.infer<typeof bodySchema>;
39:   try {
40:     parsed = bodySchema.parse(await request.json());
41:   } catch {
42:     return NextResponse.json(
43:       { error: "Invalid request body." },
44:       { status: 400 },
45:     );
46:   }
47: 
48:   if (parsed.intent === "reply" && !parsed.message?.trim()) {
49:     return NextResponse.json(
50:       { error: "A reply must include a message." },
51:       { status: 400 },
52:     );
53:   }
54: 
55:   // Replies streamNdJSON so the chat text shows up as soon as the model emits
56:   // it. Hints keep the simpler JSON path — they don't render a growing bubble,
57:   // only a single stuck-help panel, so streaming wouldn't add UX value.
58:   if (parsed.intent === "reply") {
59:     const stream = await advanceConversationStream({
60:       ...parsed,
61:       userId: user.id,
62:     });
63:     if (!stream) {
64:       return NextResponse.json(
65:         { error: "Session not found or empty message." },
66:         { status: 404 },
67:       );
68:     }
69:     return stream;
70:   }
71: 
72:   try {
73:     const result = await advanceConversation({ ...parsed, userId: user.id });
74:     if (!result) {
75:       return NextResponse.json(
76:         { error: "Session not found or empty message." },
77:         { status: 404 },
78:       );
79:     }
80:     return NextResponse.json(result);
81:   } catch (error) {
82:     console.error("[api/chat POST]", error);
83:     return NextResponse.json(
84:       { error: "The tutor could not respond. Please try again." },
85:       { status: 500 },
86:     );
87:   }
88: }

(End of file - total 88 lines)
</content>
```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/app/api/translate/route.ts"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/app/api/translate/route.ts</path>
<type>file</type>
<content>
1: import { NextResponse } from "next/server";
2: import { z } from "zod";
3: import { generateText } from "ai";
4: import { getCurrentUser } from "@/lib/auth/session";
5: import { getTeacherModel } from "@/lib/ai/provider";
6: import { buildTranslatePrompt } from "@/lib/ai/translatePrompt";
7: import { getLanguage, isLanguageCode } from "@/lib/languages";
8: 
9: export const runtime = "nodejs";
10: export const dynamic = "force-dynamic";
11: export const maxDuration = 30;
12: 
13: const bodySchema = z.object({
14:   text: z.string().min(1).max(2000),
15:   targetLang: z.string().min(2).max(8),
16: });
17: 
18: /**
19:  * POST /api/translate -> translate a short English string into the learner's
20:  * native language. Used on demand by the FEEDBACK, HELPFUL TOOLKIT and tutor
21:  * response panels.
22:  *
23:  * NOTE: the learner's own `nativeLanguage` from the session is the source of
24:  * truth — the client passes it back in `targetLang` so we never persist a
25:  * stale value. Authentication is required so anonymous callers can't burn
26:  * the API key.
27:  */
28: export async function POST(request: Request) {
29:   const user = await getCurrentUser();
30:   if (!user) {
31:     return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
32:   }
33: 
34:   let parsed: z.infer<typeof bodySchema>;
35:   try {
36:     parsed = bodySchema.parse(await request.json());
37:   } catch {
38:     return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
39:   }
40: 
41:   if (!isLanguageCode(parsed.targetLang)) {
42:     return NextResponse.json(
43:       { error: "Unsupported target language." },
44:       { status: 400 },
45:     );
46:   }
47: 
48:   // English is the source language; nothing to translate to.
49:   if (parsed.targetLang.startsWith("en")) {
50:     return NextResponse.json({ translation: parsed.text });
51:   }
52: 
53:   const lang = getLanguage(parsed.targetLang);
54: 
55:   try {
56:     const { text } = await generateText({
57:       model: getTeacherModel(),
58:       system: buildTranslatePrompt(lang.label),
59:       prompt: parsed.text,
60:       maxOutputTokens: 600,
61:       maxRetries: 2,
62:     });
63: 
64:     return NextResponse.json({ translation: text.trim() });
65:   } catch (error) {
66:     console.error("[api/translate POST]", error);
67:     return NextResponse.json(
68:       { error: "Translation failed. Please try again." },
69:       { status: 500 },
70:     );
71:   }
72: }

(End of file - total 72 lines)
</content>
```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/app/api/session/route.ts"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/app/api/session/route.ts</path>
<type>file</type>
<content>
1: import { NextResponse } from "next/server";
2: import {
3:   createSession,
4:   getLatestSessionForUser,
5:   getSession,
6: } from "@/lib/services/conversation";
7: import { getCurrentUser } from "@/lib/auth/session";
8: import type { UserRow } from "@/lib/db/schema";
9: import { isTopicSlug } from "@/lib/topics";
10: import { isDaypart, isWeekday, type Daypart, type Weekday } from "@/lib/time";
11: 
12: export const runtime = "nodejs";
13: export const dynamic = "force-dynamic";
14: export const maxDuration = 60;
15: 
16: /**
17:  * Best-effort read of the optional new-session options from the request body:
18:  * a chosen topic slug and the learner's local part of the day. The body can
19:  * only be consumed once, so both are parsed together.
20:  */
21: async function readSessionOptions(
22:   request: Request,
23: ): Promise<{ topic?: string; daypart?: Daypart; weekday?: Weekday }> {
24:   try {
25:     const body = (await request.json()) as {
26:       topic?: unknown;
27:       daypart?: unknown;
28:       weekday?: unknown;
29:     };
30:     return {
31:       topic: isTopicSlug(body?.topic) ? body.topic : undefined,
32:       daypart: isDaypart(body?.daypart) ? body.daypart : undefined,
33:       weekday: isWeekday(body?.weekday) ? body.weekday : undefined,
34:     };
35:   } catch {
36:     return {};
37:   }
38: }
39: 
40: /** Resolve an authenticated + approved user, or an error response. */
41: async function requireApiUser(): Promise<
42:   { user: UserRow } | { response: NextResponse }
43: > {
44:   const user = await getCurrentUser();
45:   if (!user) {
46:     return { response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }) };
47:   }
48:   if (user.role !== "admin" && user.status !== "approved") {
49:     return { response: NextResponse.json({ error: "Account not approved." }, { status: 403 }) };
50:   }
51:   return { user };
52: }
53: 
54: /** POST /api/session -> create a new conversation and get the opening turn. */
55: export async function POST(request: Request) {
56:   const auth = await requireApiUser();
57:   if ("response" in auth) return auth.response;
58: 
59:   const { topic, daypart, weekday } = await readSessionOptions(request);
60: 
61:   try {
62:     const { session, message } = await createSession(auth.user.id, {
63:       topic,
64:       daypart,
65:       weekday,
66:     });
67:     return NextResponse.json({
68:       session: {
69:         id: session.id,
70:         title: session.title,
71:         currentLevel: session.currentLevel,
72:         topic: session.topic,
73:       },
74:       message,
75:     });
76:   } catch (error) {
77:     console.error("[api/session POST]", error);
78:     return NextResponse.json(
79:       { error: "Failed to start a new conversation." },
80:       { status: 500 },
81:     );
82:   }
83: }
84: 
85: /** GET /api/session?id=... -> load a specific conversation transcript. */
86: export async function GET(request: Request) {
87:   const auth = await requireApiUser();
88:   if ("response" in auth) return auth.response;
89: 
90:   const { searchParams } = new URL(request.url);
91:   const id = searchParams.get("id");
92: 
93:   try {
94:     // No id: resume the user's most recent conversation. This is what makes
95:     // the chat follow the learner across devices (computer, phone, tablet):
96:     // on a fresh device with no localStorage, we still pick up where they
97:     // left off instead of starting a brand-new session.
98:     if (!id) {
99:       const result = await getLatestSessionForUser(auth.user.id);
100:       if (!result) {
101:         return NextResponse.json({ error: "No session yet." }, { status: 404 });
102:       }
103:       return NextResponse.json({
104:         session: {
105:           id: result.session.id,
106:           title: result.session.title,
107:           currentLevel: result.session.currentLevel,
108:           topic: result.session.topic,
109:         },
110:         messages: result.messages,
111:       });
112:     }
113: 
114:     const result = await getSession(id, auth.user.id);
115:     if (!result) {
116:       return NextResponse.json({ error: "Session not found." }, { status: 404 });
117:     }
118:     return NextResponse.json({
119:       session: {
120:         id: result.session.id,
121:         title: result.session.title,
122:         currentLevel: result.session.currentLevel,
123:         topic: result.session.topic,
124:       },
125:       messages: result.messages,
126:     });
127:   } catch (error) {
128:     console.error("[api/session GET]", error);
129:     return NextResponse.json(
130:       { error: "Failed to load the conversation." },
131:       { status: 500 },
132:     );
133:   }
134: }

(End of file - total 134 lines)
</content>
```

---

## Assistant (Plan · Claude Opus 5 · 4.4s)

_Thinking:_

I should check the auth actions, the pricing section of the landing page, the pending page, and the smtp setup next.

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/lib/auth/actions.ts"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/lib/auth/actions.ts</path>
<type>file</type>
<content>
1: "use server";
2: 
3: import { redirect } from "next/navigation";
4: import { revalidatePath } from "next/cache";
5: import { and, desc, eq, ne } from "drizzle-orm";
6: import { createHash } from "node:crypto";
7: import { cookies, headers } from "next/headers";
8: import { db } from "@/lib/db";
9: import { users, sessions, userMemories, authSessions } from "@/lib/db/schema";
10: import type { Theme } from "@/lib/db/schema";
11: import type { CEFRLevel } from "@/lib/ai/schema";
12: import { hashPassword, verifyPassword } from "./password";
13: import {
14:   createUserSession,
15:   destroyCurrentSession,
16:   getCurrentUser,
17:   requireAdmin,
18: } from "./session";
19: import {
20:   changePasswordSchema,
21:   englishLevelSchema,
22:   forgotPasswordSchema,
23:   loginSchema,
24:   nativeLanguageSchema,
25:   registerSchema,
26:   resetPasswordSchema,
27: } from "./validation";
28: import { setThemeCookie } from "@/lib/theme";
29: import {
30:   consumePasswordResetToken,
31:   countRecentPasswordResetRequests,
32:   createPasswordResetToken,
33:   findValidPasswordResetToken,
34:   RESET_RATE_LIMIT,
35: } from "./reset";
36: import { sendPasswordResetEmail } from "@/lib/email/smtp";
37: import type { AuthFormState } from "./types";
38: 
39: const SESSION_COOKIE = "session";
40: 
41: function sha256(value: string): string {
42:   return createHash("sha256").update(value).digest("hex");
43: }
44: 
45: async function getRequestIp(): Promise<string | null> {
46:   // Vercel/standard reverse proxies set x-forwarded-for; trust the first hop.
47:   const h = await headers();
48:   return (
49:     h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
50:     h.get("x-real-ip") ??
51:     null
52:   );
53: }
54: 
55: /** Register a new account (starts as `pending`) and sign the user in. */
56: export async function registerAction(
57:   _prev: AuthFormState,
58:   formData: FormData,
59: ): Promise<AuthFormState> {
60:   const parsed = registerSchema.safeParse({
61:     name: formData.get("name"),
62:     email: formData.get("email"),
63:     password: formData.get("password"),
64:     englishLevel: formData.get("englishLevel"),
65:     nativeLanguage: formData.get("nativeLanguage"),
66:   });
67:   if (!parsed.success) {
68:     return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
69:   }
70: 
71:   const { name, email, password, englishLevel, nativeLanguage } = parsed.data;
72: 
73:   const existing = await db
74:     .select({ id: users.id })
75:     .from(users)
76:     .where(eq(users.email, email))
77:     .limit(1);
78:   if (existing.length > 0) {
79:     return { error: "Este e-mail já está cadastrado." };
80:   }
81: 
82:   const passwordHash = await hashPassword(password);
83:   const [user] = await db
84:     .insert(users)
85:     .values({ name, email, passwordHash, englishLevel, nativeLanguage })
86:     .returning();
87: 
88:   await createUserSession(user.id);
89:   await setThemeCookie(user.theme);
90:   redirect("/pending");
91: }
92: 
93: /** Authenticate with email + password. */
94: export async function loginAction(
95:   _prev: AuthFormState,
96:   formData: FormData,
97: ): Promise<AuthFormState> {
98:   const parsed = loginSchema.safeParse({
99:     email: formData.get("email"),
100:     password: formData.get("password"),
101:   });
102:   if (!parsed.success) {
103:     return { error: "E-mail ou senha inválidos." };
104:   }
105: 
106:   const { email, password } = parsed.data;
107:   const [user] = await db
108:     .select()
109:     .from(users)
110:     .where(eq(users.email, email))
111:     .limit(1);
112: 
113:   // Always run the hash comparison to avoid leaking which emails exist.
114:   const ok = user
115:     ? await verifyPassword(password, user.passwordHash)
116:     : await verifyPassword(password, "scrypt$0$0");
117:   if (!user || !ok) {
118:     return { error: "E-mail ou senha incorretos." };
119:   }
120: 
121:   await createUserSession(user.id);
122:   await setThemeCookie(user.theme);
123: 
124:   if (user.role !== "admin" && user.status !== "approved") redirect("/pending");
125:   redirect("/app");
126: }
127: 
128: /** Sign out and return to the login page. */
129: export async function logoutAction(): Promise<void> {
130:   await destroyCurrentSession();
131:   redirect("/login");
132: }
133: 
134: /** Admin: approve a pending account. */
135: export async function approveUserAction(formData: FormData): Promise<void> {
136:   await requireAdmin();
137:   const userId = String(formData.get("userId") ?? "");
138:   if (userId) {
139:     await db
140:       .update(users)
141:       .set({ status: "approved", updatedAt: new Date() })
142:       .where(eq(users.id, userId));
143:     revalidatePath("/admin");
144:   }
145: }
146: 
147: /** Admin: reject (block) an account. */
148: export async function rejectUserAction(formData: FormData): Promise<void> {
149:   const admin = await requireAdmin();
150:   const userId = String(formData.get("userId") ?? "");
151:   // An admin cannot lock themselves out.
152:   if (userId && userId !== admin.id) {
153:     await db
154:       .update(users)
155:       .set({ status: "rejected", updatedAt: new Date() })
156:       .where(eq(users.id, userId));
157:     revalidatePath("/admin");
158:   }
159: }
160: 
161: /** Persist the user's light/dark preference (cookie + DB). */
162: export async function setThemeAction(theme: Theme): Promise<void> {
163:   const normalized: Theme = theme === "dark" ? "dark" : "light";
164:   await setThemeCookie(normalized);
165:   const user = await getCurrentUser();
166:   if (user) {
167:     await db
168:       .update(users)
169:       .set({ theme: normalized, updatedAt: new Date() })
170:       .where(eq(users.id, user.id));
171:   }
172: }
173: 
174: /**
175:  * Update the learner's self-declared English level (used as the baseline for
176:  * new conversations). When `sessionId` is given (e.g. accepting an in-chat
177:  * assessment suggestion), the live conversation is nudged to the new level too.
178:  */
179: export async function updateEnglishLevelAction(
180:   level: CEFRLevel,
181:   sessionId?: string,
182: ): Promise<{ ok: boolean; level: CEFRLevel } | { ok: false }> {
183:   const user = await getCurrentUser();
184:   if (!user) return { ok: false };
185: 
186:   const parsed = englishLevelSchema.safeParse(level);
187:   if (!parsed.success) return { ok: false };
188:   const normalized = parsed.data;
189: 
190:   await db
191:     .update(users)
192:     .set({ englishLevel: normalized, updatedAt: new Date() })
193:     .where(eq(users.id, user.id));
194: 
195:   // Apply to a live conversation so the change is visible immediately: the
196:   // explicit session (e.g. accepting an in-chat suggestion), or otherwise the
197:   // learner's most recent conversation (e.g. saving from settings).
198:   let targetSessionId = sessionId;
199:   if (!targetSessionId) {
200:     const [latest] = await db
201:       .select({ id: sessions.id })
202:       .from(sessions)
203:       .where(eq(sessions.userId, user.id))
204:       .orderBy(desc(sessions.updatedAt))
205:       .limit(1);
206:     targetSessionId = latest?.id;
207:   }
208: 
209:   if (targetSessionId) {
210:     // Clear the adaptive evidence too: an explicit choice by the learner is a
211:     // fresh start. Leaving stale drift behind could immediately drag the level
212:     // away from what they just picked.
213:     await db
214:       .update(sessions)
215:       .set({ currentLevel: normalized, levelDrift: 0, updatedAt: new Date() })
216:       .where(and(eq(sessions.id, targetSessionId), eq(sessions.userId, user.id)));
217:   }
218: 
219:   revalidatePath("/settings");
220:   return { ok: true, level: normalized };
221: }
222: 
223: /**
224:  * Update the learner's native language (used by the in-app translator for the
225:  * tutor response, the feedback and the grammar tip). The change is global to
226:  * the user, not per session — the next opened panel re-fetches the value.
227:  */
228: export async function updateNativeLanguageAction(
229:   nativeLanguage: string,
230: ): Promise<{ ok: boolean; nativeLanguage: string } | { ok: false }> {
231:   const user = await getCurrentUser();
232:   if (!user) return { ok: false };
233: 
234:   const parsed = nativeLanguageSchema.safeParse(nativeLanguage);
235:   if (!parsed.success) return { ok: false };
236:   const normalized = parsed.data;
237: 
238:   await db
239:     .update(users)
240:     .set({ nativeLanguage: normalized, updatedAt: new Date() })
241:     .where(eq(users.id, user.id));
242: 
243:   revalidatePath("/settings");
244:   return { ok: true, nativeLanguage: normalized };
245: }
246: 
247: /** Delete one remembered fact about the current user (privacy / correction). */
248: export async function forgetMemoryAction(formData: FormData): Promise<void> {
249:   const user = await getCurrentUser();
250:   if (!user) return;
251:   const id = String(formData.get("memoryId") ?? "");
252:   if (!id) return;
253: 
254:   await db
255:     .delete(userMemories)
256:     .where(and(eq(userMemories.id, id), eq(userMemories.userId, user.id)));
257:   revalidatePath("/settings");
258: }
259: 
260: /**
261:  * Generic success message used by the forgot-password flow. We intentionally
262:  * don't reveal whether the email exists in the system — same anti-enumeration
263:  * pattern as `loginAction`.
264:  */
265: const FORGOT_GENERIC_MESSAGE =
266:   "Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha.";
267: 
268: /**
269:  * Step 1 of password recovery: the user submits their email, we mint a single-
270:  * use token (1h TTL) and email them a link. The response is the same whether
271:  * the email exists or not. Rate-limited to `RESET_RATE_LIMIT` requests per
272:  * 15 min per user to avoid spam.
273:  */
274: export async function forgotPasswordAction(
275:   _prev: AuthFormState,
276:   formData: FormData,
277: ): Promise<AuthFormState> {
278:   const parsed = forgotPasswordSchema.safeParse({
279:     email: formData.get("email"),
280:   });
281:   if (!parsed.success) {
282:     // Still return success to avoid leaking which emails are valid; show the
283:     // generic message in the success slot rather than a hard error.
284:     return { success: FORGOT_GENERIC_MESSAGE };
285:   }
286: 
287:   const { email } = parsed.data;
288:   const [user] = await db
289:     .select({ id: users.id })
290:     .from(users)
291:     .where(eq(users.email, email))
292:     .limit(1);
293: 
294:   if (user) {
295:     const recent = await countRecentPasswordResetRequests(user.id);
296:     if (recent < RESET_RATE_LIMIT) {
297:       try {
298:         const token = await createPasswordResetToken(user.id, await getRequestIp());
299:         await sendPasswordResetEmail(email, token);
300:       } catch (err) {
301:         // Don't expose infrastructure errors to the user; just log them so an
302:         // operator can see why emails aren't going out.
303:         console.error("[forgotPasswordAction] failed to send reset email:", err);
304:       }
305:     }
306:   }
307: 
308:   return { success: FORGOT_GENERIC_MESSAGE };
309: }
310: 
311: /**
312:  * Step 2 of password recovery: the user submits the token from their email
313:  * plus a new password. On success the token is consumed (single-use), the
314:  * password is updated, and every other session for this user is invalidated.
315:  * The current session is replaced with a fresh one so the user stays logged
316:  * in.
317:  */
318: export async function resetPasswordAction(
319:   _prev: AuthFormState,
320:   formData: FormData,
321: ): Promise<AuthFormState> {
322:   const parsed = resetPasswordSchema.safeParse({
323:     token: formData.get("token"),
324:     password: formData.get("password"),
325:     confirm: formData.get("confirm"),
326:   });
327:   if (!parsed.success) {
328:     return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
329:   }
330: 
331:   const { token, password } = parsed.data;
332:   const valid = await findValidPasswordResetToken(token);
333:   if (!valid) {
334:     return {
335:       error:
336:         "Link inválido ou expirado. Solicite um novo link em /forgot.",
337:     };
338:   }
339: 
340:   const newHash = await hashPassword(password);
341: 
342:   // Consume the token first; if it was already used between the lookup and
343:   // now, bail out before touching the password.
344:   const consumed = await consumePasswordResetToken(valid.id);
345:   if (!consumed) {
346:     return {
347:       error: "Este link já foi usado. Solicite um novo.",
348:     };
349:   }
350: 
351:   await db
352:     .update(users)
353:     .set({ passwordHash: newHash, updatedAt: new Date() })
354:     .where(eq(users.id, valid.userId));
355: 
356:   // Invalidate every other session for this user, then start a fresh one so
357:   // the user is logged in after the redirect to /login.
358:   await db.delete(authSessions).where(eq(authSessions.userId, valid.userId));
359:   await createUserSession(valid.userId);
360: 
361:   // Look up the user once more to set the theme cookie to whatever they had
362:   // before — keeps the post-reset login experience consistent.
363:   const [resetUser] = await db
364:     .select({ theme: users.theme })
365:     .from(users)
366:     .where(eq(users.id, valid.userId))
367:     .limit(1);
368:   if (resetUser) await setThemeCookie(resetUser.theme);
369: 
370:   redirect("/login?reset=1");
371: }
372: 
373: /**
374:  * Logged-in users can change their password from /settings. Requires the
375:  * current password, rotates to a new one, and invalidates every OTHER
376:  * session for safety. The current session keeps working.
377:  */
378: export async function changePasswordAction(
379:   _prev: AuthFormState,
380:   formData: FormData,
381: ): Promise<AuthFormState> {
382:   const user = await getCurrentUser();
383:   if (!user) {
384:     return { error: "Sua sessão expirou. Entre novamente." };
385:   }
386: 
387:   const parsed = changePasswordSchema.safeParse({
388:     current: formData.get("current"),
389:     password: formData.get("password"),
390:     confirm: formData.get("confirm"),
391:   });
392:   if (!parsed.success) {
393:     return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
394:   }
395: 
396:   const ok = await verifyPassword(parsed.data.current, user.passwordHash);
397:   if (!ok) {
398:     return { error: "Senha atual incorreta." };
399:   }
400: 
401:   const newHash = await hashPassword(parsed.data.password);
402:   await db
403:     .update(users)
404:     .set({ passwordHash: newHash, updatedAt: new Date() })
405:     .where(eq(users.id, user.id));
406: 
407:   // Drop every session for this user EXCEPT the one currently in use.
408:   const jar = await cookies();
409:   const currentToken = jar.get(SESSION_COOKIE)?.value ?? "";
410:   const currentTokenHash = currentToken ? sha256(currentToken) : null;
411:   if (currentTokenHash) {
412:     await db
413:       .delete(authSessions)
414:       .where(
415:         and(
416:           eq(authSessions.userId, user.id),
417:           ne(authSessions.tokenHash, currentTokenHash),
418:         ),
419:       );
420:   } else {
421:     await db.delete(authSessions).where(eq(authSessions.userId, user.id));
422:   }
423: 
424:   revalidatePath("/settings");
425:   return { success: "Senha atualizada. As outras sessões foram desconectadas." };
426: }
427: 
428: /**
429:  * Convenience action for the "Sair de todos os outros dispositivos" button in
430:  * /settings. Keeps the current session alive.
431:  */
432: export async function logoutAllOtherSessionsAction(): Promise<void> {
433:   const user = await getCurrentUser();
434:   if (!user) return;
435:   const jar = await cookies();
436:   const currentToken = jar.get(SESSION_COOKIE)?.value ?? "";
437:   const currentTokenHash = currentToken ? sha256(currentToken) : null;
438:   if (currentTokenHash) {
439:     await db
440:       .delete(authSessions)
441:       .where(
442:         and(
443:           eq(authSessions.userId, user.id),
444:           ne(authSessions.tokenHash, currentTokenHash),
445:         ),
446:       );
447:   } else {
448:     await db.delete(authSessions).where(eq(authSessions.userId, user.id));
449:   }
450:   revalidatePath("/settings");
451: }

(End of file - total 451 lines)
</content>
```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/lib/email/smtp.ts"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/lib/email/smtp.ts</path>
<type>file</type>
<content>
1: import nodemailer, { type SendMailOptions, type Transporter } from "nodemailer";
2: 
3: const APP_NAME = "English Conversation Tutor";
4: 
5: function getSmtpConfig() {
6:   const host = process.env.SMTP_HOST ?? "smtp.gmail.com";
7:   const port = Number(process.env.SMTP_PORT ?? 587);
8:   const user = process.env.SMTP_USER;
9:   const password = process.env.SMTP_PASSWORD;
10:   if (!user || !password) {
11:     throw new Error(
12:       "SMTP_USER and SMTP_PASSWORD must be set to send password-reset emails. " +
13:         "See README for Gmail App Password setup.",
14:     );
15:   }
16:   return { host, port, user, password };
17: }
18: 
19: function getFromAddress(): string {
20:   // If SMTP_FROM is set, use it; otherwise fall back to "App Name <SMTP_USER>".
21:   // Gmail's "Send mail as" lets you use a custom From without owning the SMTP
22:   // relay; the safest default is to use the same address that authenticates.
23:   if (process.env.SMTP_FROM) return process.env.SMTP_FROM;
24:   const { user } = getSmtpConfig();
25:   return `${APP_NAME} <${user}>`;
26: }
27: 
28: function getBaseUrl(): string {
29:   return process.env.PUBLIC_BASE_URL ?? "http://localhost:3000";
30: }
31: 
32: /**
33:  * Build a fresh transporter per send. In Vercel serverless, persistent SMTP
34:  * connections are unreliable (the function may be suspended between calls),
35:  * so we keep this stateless. The cost is one extra TCP+TLS handshake per
36:  * email, which is negligible for a low-volume transactional flow.
37:  */
38: function buildTransport(): Transporter {
39:   const { host, port, user, password } = getSmtpConfig();
40:   return nodemailer.createTransport({
41:     host,
42:     port,
43:     secure: port === 465,
44:     auth: { user, pass: password },
45:   });
46: }
47: 
48: /**
49:  * Send a password-reset email containing a single-use link valid for 1 hour.
50:  * Throws if SMTP credentials are missing or the SMTP server rejects the send.
51:  * Callers should catch and surface a generic "we couldn't send the email"
52:  * message so the UI doesn't leak infrastructure details.
53:  */
54: export async function sendPasswordResetEmail(
55:   to: string,
56:   rawToken: string,
57: ): Promise<void> {
58:   const resetUrl = `${getBaseUrl().replace(/\/$/, "")}/reset?token=${encodeURIComponent(rawToken)}`;
59: 
60:   const mail: SendMailOptions = {
61:     from: getFromAddress(),
62:     to,
63:     subject: `Redefina sua senha — ${APP_NAME}`,
64:     text: textBody(resetUrl),
65:     html: htmlBody(resetUrl),
66:   };
67: 
68:   const transport = buildTransport();
69:   try {
70:     await transport.sendMail(mail);
71:   } finally {
72:     // Close the SMTP connection promptly — serverless hygiene.
73:     transport.close();
74:   }
75: }
76: 
77: function textBody(resetUrl: string): string {
78:   return [
79:     `Olá,`,
80:     ``,
81:     `Recebemos um pedido para redefinir a senha da sua conta no ${APP_NAME}.`,
82:     `Se você fez esse pedido, clique no link abaixo para definir uma nova senha:`,
83:     ``,
84:     resetUrl,
85:     ``,
86:     `O link expira em 1 hora e só pode ser usado uma vez.`,
87:     ``,
88:     `Se você não fez esse pedido, ignore esta mensagem — sua senha continua a mesma.`,
89:     ``,
90:     `— Equipe ${APP_NAME}`,
91:   ].join("\n");
92: }
93: 
94: function htmlBody(resetUrl: string): string {
95:   return `<!doctype html>
96: <html lang="pt-BR">
97:   <body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1e293b;">
98:     <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f8fafc;padding:32px 0;">
99:       <tr>
100:         <td align="center">
101:           <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="480" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
102:             <tr>
103:               <td>
104:                 <h1 style="margin:0 0 8px 0;font-size:20px;color:#0f172a;">Redefina sua senha</h1>
105:                 <p style="margin:0 0 20px 0;font-size:14px;line-height:22px;color:#475569;">
106:                   Recebemos um pedido para redefinir a senha da sua conta no <strong>${APP_NAME}</strong>.
107:                 </p>
108:                 <p style="margin:0 0 24px 0;text-align:center;">
109:                   <a href="${resetUrl}" style="display:inline-block;background:#0ea5e9;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:12px;">
110:                     Definir nova senha
111:                   </a>
112:                 </p>
113:                 <p style="margin:0 0 8px 0;font-size:12px;line-height:20px;color:#64748b;">
114:                   Este link expira em <strong>1 hora</strong> e só pode ser usado uma vez.
115:                 </p>
116:                 <p style="margin:0 0 16px 0;font-size:12px;line-height:20px;color:#64748b;">
117:                   Se o botão não funcionar, cole este link no navegador:<br />
118:                   <span style="word-break:break-all;color:#0ea5e9;">${resetUrl}</span>
119:                 </p>
120:                 <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
121:                 <p style="margin:0;font-size:12px;line-height:20px;color:#94a3b8;">
122:                   Se você não fez esse pedido, ignore esta mensagem — sua senha continua a mesma.
123:                 </p>
124:               </td>
125:             </tr>
126:           </table>
127:         </td>
128:       </tr>
129:     </table>
130:   </body>
131: </html>`;
132: }

(End of file - total 132 lines)
</content>
```

---

## Assistant (Plan · Claude Opus 5 · 5.6s)

_Thinking:_

I'm moving on to check the pricing section on the landing page, the pending page, and the root layout to find the right spot for PostHog integration.

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/app/page.tsx",
  "offset": 550,
  "limit": 200
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/app/page.tsx</path>
<type>file</type>
<content>
550:     </section>
551:   );
552: }
553: 
554: /* -------------------------------------------------------------------------- */
555: /*  Pricing                                                                   */
556: /* -------------------------------------------------------------------------- */
557: 
558: function Pricing() {
559:   const plans = [
560:     {
561:       name: "Grátis",
562:       price: "R$ 0",
563:       period: "/mês",
564:       tagline: "Para experimentar sem compromisso.",
565:       features: [
566:         "Conversa adaptativa A1–C2",
567:         "Kit de sobrevivência",
568:         "Correções essenciais",
569:         "1 conversa por vez",
570:       ],
571:       cta: "Criar conta grátis",
572:       href: "/register",
573:       highlight: false,
574:     },
575:     {
576:       name: "Pro",
577:       price: "R$ 29",
578:       period: "/mês",
579:       tagline: "Para evoluir o mais rápido possível.",
580:       features: [
581:         "Tudo do Grátis",
582:         "Conversas ilimitadas",
583:         "Voz: falar e ouvir",
584:         "Detecção de padrões + drills",
585:         "Feedback avançado com versão nativa",
586:         "Histórico completo salvo",
587:       ],
588:       cta: "Assinar o Pro",
589:       href: "/register",
590:       highlight: true,
591:     },
592:     {
593:       name: "Turmas",
594:       price: "Sob consulta",
595:       period: "",
596:       tagline: "Para escolas e equipes.",
597:       features: [
598:         "Tudo do Pro",
599:         "Painel de administração",
600:         "Aprovação de alunos",
601:         "Relatórios de progresso",
602:         "Suporte dedicado",
603:       ],
604:       cta: "Falar com a gente",
605:       href: "/register",
606:       highlight: false,
607:     },
608:   ];
609: 
610:   return (
611:     <section id="pricing" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
612:       <SectionHeading
613:         eyebrow="Planos"
614:         title="Comece grátis, evolua quando quiser"
615:         subtitle="Preços simples e transparentes. Sem surpresas, cancele quando quiser."
616:       />
617:       <div className="mt-12 grid items-start gap-6 lg:grid-cols-3">
618:         {plans.map((p) => (
619:           <div
620:             key={p.name}
621:             className={
622:               p.highlight
623:                 ? "relative rounded-3xl border-2 border-brand-500 bg-white p-7 shadow-xl shadow-brand-600/10 dark:bg-slate-900"
624:                 : "relative rounded-3xl border border-slate-200 bg-white/70 p-7 backdrop-blur dark:border-slate-800 dark:bg-slate-900/50"
625:             }
626:           >
627:             {p.highlight && (
628:               <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
629:                 Mais popular
630:               </span>
631:             )}
632:             <h3 className="text-lg font-bold text-slate-900 dark:text-white">
633:               {p.name}
634:             </h3>
635:             <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
636:               {p.tagline}
637:             </p>
638:             <div className="mt-5 flex items-baseline gap-1">
639:               <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
640:                 {p.price}
641:               </span>
642:               {p.period && (
643:                 <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
644:                   {p.period}
645:                 </span>
646:               )}
647:             </div>
648: 
649:             <Link
650:               href={p.href}
651:               className={
652:                 p.highlight
653:                   ? "mt-6 block rounded-xl bg-brand-600 px-4 py-3 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
654:                   : "mt-6 block rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
655:               }
656:             >
657:               {p.cta}
658:             </Link>
659: 
660:             <ul className="mt-6 space-y-3">
661:               {p.features.map((f) => (
662:                 <li key={f} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
663:                   <svg className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
664:                     <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
665:                   </svg>
666:                   {f}
667:                 </li>
668:               ))}
669:             </ul>
670:           </div>
671:         ))}
672:       </div>
673:     </section>
674:   );
675: }
676: 
677: /* -------------------------------------------------------------------------- */
678: /*  FAQ                                                                       */
679: /* -------------------------------------------------------------------------- */
680: 
681: function Faq() {
682:   const items = [
683:     {
684:       q: "Preciso pagar para começar?",
685:       a: "Não. Você cria sua conta gratuitamente e já começa a conversar. O plano Pro libera voz, conversas ilimitadas e feedback avançado quando você quiser acelerar.",
686:     },
687:     {
688:       q: "Como a IA adapta o meu nível?",
689:       a: "A cada resposta o tutor mede o seu desempenho e ajusta a quantidade de ajuda — do A1 (kit completo + resposta modelo) ao C2 (apenas correções sutis de estilo).",
690:     },
691:     {
692:       q: "Funciona no celular?",
693:       a: "Sim. A interface é responsiva, no estilo de um mensageiro, e a prática de voz usa a Web Speech API do próprio navegador — sem instalar nada.",
694:     },
695:     {
696:       q: "A correção não atrapalha a conversa?",
697:       a: "Não. O feedback é seletivo: primeiro a conversa flui, depois vêm só as correções que realmente importam, com a versão que um nativo usaria.",
698:     },
699:     {
700:       q: "Meu progresso fica salvo?",
701:       a: "Sim. Suas conversas ficam guardadas com segurança e o seu nível evolui junto com você a cada sessão.",
702:     },
703:     {
704:       q: "Meus dados estão seguros?",
705:       a: "Sim. As senhas são protegidas com scrypt, a sessão usa cookie HttpOnly e cada conversa é acessível apenas pelo seu dono.",
706:     },
707:   ];
708: 
709:   return (
710:     <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-16 sm:px-6">
711:       <SectionHeading
712:         eyebrow="FAQ"
713:         title="Perguntas frequentes"
714:         subtitle="Ainda com dúvidas? Comece grátis — dá para sentir na prática."
715:       />
716:       <div className="mt-10 space-y-3">
717:         {items.map((it) => (
718:           <details
719:             key={it.q}
720:             className="group rounded-2xl border border-slate-200 bg-white/70 p-5 backdrop-blur transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700"
721:           >
722:             <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 dark:text-white [&::-webkit-details-marker]:hidden">
723:               {it.q}
724:               <svg className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
725:                 <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
726:               </svg>
727:             </summary>
728:             <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
729:               {it.a}
730:             </p>
731:           </details>
732:         ))}
733:       </div>
734:     </section>
735:   );
736: }
737: 
738: /* -------------------------------------------------------------------------- */
739: /*  Final CTA                                                                 */
740: /* -------------------------------------------------------------------------- */
741: 
742: function FinalCta({
743:   canUseApp,
744:   accountHref,
745: }: {
746:   canUseApp: boolean;
747:   accountHref: string;
748: }) {
749:   return (

(Showing lines 550-749 of 928. Use offset=750 to continue.)
</content>
```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/app/layout.tsx"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/app/layout.tsx</path>
<type>file</type>
<content>
1: import type { Metadata, Viewport } from "next";
2: import { getThemeCookie } from "@/lib/theme";
3: import "./globals.css";
4: 
5: export const metadata: Metadata = {
6:   title: "English Conversation Tutor",
7:   description:
8:     "Practice English conversation with an adaptive AI tutor: survival kits, scaffolding, and gentle real-time corrections.",
9: };
10: 
11: export const viewport: Viewport = {
12:   themeColor: "#4f46e5",
13:   width: "device-width",
14:   initialScale: 1,
15:   maximumScale: 1,
16: };
17: 
18: export default async function RootLayout({
19:   children,
20: }: Readonly<{ children: React.ReactNode }>) {
21:   const theme = await getThemeCookie();
22:   return (
23:     <html
24:       lang="en"
25:       className={theme === "dark" ? "dark" : undefined}
26:       suppressHydrationWarning
27:     >
28:       <body className="min-h-full text-slate-800 antialiased dark:text-slate-100">
29:         {children}
30:       </body>
31:     </html>
32:   );
33: }

(End of file - total 33 lines)
</content>
```

**Tool: read**

**Input:**
```json
{
  "filePath": "/home/mauro/ws/dev/labs/english_chat_app/src/app/pending/page.tsx"
}
```

**Output:**
```
<path>/home/mauro/ws/dev/labs/english_chat_app/src/app/pending/page.tsx</path>
<type>file</type>
<content>
1: import { redirect } from "next/navigation";
2: import { getCurrentUser } from "@/lib/auth/session";
3: import { logoutAction } from "@/lib/auth/actions";
4: import { AuthShell } from "@/components/auth/AuthShell";
5: 
6: export const dynamic = "force-dynamic";
7: 
8: export default async function PendingPage() {
9:   const user = await getCurrentUser();
10:   if (!user) redirect("/login");
11:   if (user.role === "admin" || user.status === "approved") redirect("/app");
12: 
13:   const rejected = user.status === "rejected";
14: 
15:   return (
16:     <AuthShell
17:       title={rejected ? "Acesso não liberado" : "Conta em análise"}
18:       subtitle={user.email}
19:     >
20:       <div className="space-y-4">
21:         <div
22:           className={
23:             rejected
24:               ? "rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
25:               : "rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
26:           }
27:         >
28:           {rejected ? (
29:             <p>
30:               Seu acesso não foi aprovado. Se você acredita que isto é um engano,
31:               fale com o administrador.
32:             </p>
33:           ) : (
34:             <p>
35:               Olá, <strong>{user.name}</strong>! Sua conta foi criada e está
36:               aguardando aprovação de um administrador. Você poderá acessar o
37:               tutor assim que for liberado.
38:             </p>
39:           )}
40:         </div>
41: 
42:         <form action={logoutAction}>
43:           <button
44:             type="submit"
45:             className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
46:           >
47:             Sair
48:           </button>
49:         </form>
50:       </div>
51:     </AuthShell>
52:   );
53: }

(End of file - total 53 lines)
</content>
```

---

## Assistant (Plan · Claude Opus 5 · 208.7s)

_Thinking:_

I should also check ChatApp.tsx for client-side event hooks, the validation schema for registration, and the .env.example file to round out my understanding before finalizing the plan.

For rate limiting, I'm weighing options: a DB-based counter consistent with their existing password-reset pattern, Upstash Redis, or in-memory (which breaks on serverless). Given they're on Vercel with Neon and already use a DB-based approach elsewhere, a daily usage counter table with an atomic upsert-increment-and-return-count query seems like the cleanest single-round-trip solution.

Now I'm sketching the overall plan into tasks: setup, rate limiting, removing manual approval and email verification gates, PostHog, Sentry, and fixing the pricing table and legal pages. For killing manual approval, I need to handle existing users carefully — I'm leaning toward keeping the status column as a ban mechanism, defaulting new users to approved, and treating email verification as a separate, non-blocking soft gate.

Weighing whether to hard-block on email verification, I conclude it's not worth the friction for a zero-user product — the daily free quota cap already limits abuse from fake signups, so I'll recommend verification be a soft banner requirement only before checkout, not a chat blocker, and flag this as a decision point for the user. I also want to revisit how `requireApprovedUser()` is used elsewhere in the code.

Since that function is used across pages, flipping the default to approved keeps it working as essentially a ban check with minimal changes, and the `/pending` page would then only apply to rejected or banned users. For analytics, I'm planning out PostHog integration for the Next.js 16 App Router — a client provider component wrapping the layout plus server-side capture for actions and API routes, noting the free tier's generous 1M events/month. For error tracking I'm considering `@sentry/nextjs`, though I'll skip the wizard's automatic file modifications in favor of manual setup, keeping in mind its free tier error limits.

Given they have zero users, I'm weighing whether Sentry is worth it versus just structured console logging with Vercel's built-in logs — but Vercel Hobby tier only retains logs for an hour, so Sentry's free tier is still worthwhile, just lower priority than PostHog. I also want to flag something important operationally: Vercel's Hobby plan explicitly prohibits commercial use, so if they start charging money they'll need to upgrade to Vercel Pro. For the pricing table fix, I'm working out the exact plan data structure to match the R$49/R$347 pricing.

I'm also thinking through whether to remove the "Turmas" feature since they're going B2C not B2B, fix the FAQ referencing a Pro plan that doesn't exist yet, and add legal pages for terms and privacy. The bigger question is how to handle pricing display when there's no checkout flow during the first two weeks — I'm leaning toward showing the real future pricing with a waitlist signup button rather than removing pricing entirely or leaving it as-is, since that captures valuable intent data without the legal risk of implying a working purchase flow.

Tracking that waitlist click as a PostHog event would give them a genuine validation signal — how many people actually want to pay — turning the pricing table into a measurement tool rather than just a liability. Now I'm putting together the full plan, including verification steps for each task, the mise commands to run for typecheck and build, and the database migration steps using mise's generate and apply tasks.

I'm also thinking through implementation order for safety: schema migration first, then rate limiting code, then PostHog analytics, then auto-approval only after those protections exist, then pricing/legal, then Sentry — the key rule being never open the gate before rate limiting is in place. I should also flag that there are no tests currently, and since rate limiting is money-critical, I'd want at least one test using Node's built-in test runner.

Now I'm structuring the final plan document with sequencing rationale, per-task goals/files/changes/verification, new env vars needed, decisions for the user to make, and explicit out-of-scope items — keeping it thorough but scannable.

Tenho o contexto completo. Aqui está o plano.

---

# Plano — Dias 1–14: destravar o app para usuários reais

## Ordem e por quê

A sequência não é arbitrária. Hoje o `status = 'pending'` é o que impede um estranho de queimar sua chave da OpenRouter. **Você não pode abrir esse portão antes de existir um teto de uso.**

```
1. Migration (tabelas de quota + verificação)
2. Rate limit          ← protege o dinheiro
3. PostHog             ← precisa existir ANTES de entrar gente
4. Auto-aprovação      ← só agora é seguro abrir
5. Pricing + legal
6. Sentry
```

---

## Tarefa 1 — Migration de schema

**Arquivo:** `src/lib/db/schema.ts` → depois `mise run db:generate` + `mise run db:apply`

**1a. Nova tabela `usage_counters`** — contador diário por usuário e tipo de ação:

```
usage_counters
  id            uuid pk
  user_id       uuid → users.id (cascade)
  day           date        -- data UTC
  kind          varchar(16) -- 'reply' | 'hint' | 'translate' | 'session'
  count         integer default 0
  unique(user_id, day, kind)
  index(day)                -- para o prune
```

**Por que tabela e não Redis/memória:** você está em Vercel serverless — memória em processo não funciona (cada lambda tem a sua). E você já tem esse padrão no `src/lib/auth/reset.ts:91` (`countRecentPasswordResetRequests`). Manter consistência > adicionar Upstash.

**A query é uma só, atômica e livre de race condition:**
```sql
INSERT INTO usage_counters (user_id, day, kind, count) VALUES ($1, CURRENT_DATE, $2, 1)
ON CONFLICT (user_id, day, kind) DO UPDATE SET count = usage_counters.count + 1
RETURNING count
```
Incrementa e devolve o novo valor no mesmo round-trip. Se o retorno passar do limite, você rejeita.

**1b. Colunas novas em `users`:**
```
plan                varchar(16) default 'free'   -- 'free' | 'pro'
plan_expires_at     timestamptz null
email_verified_at   timestamptz null
```
`plan` entra agora mesmo sem checkout — assim o entitlement já existe e no dia do pagamento você só faz `UPDATE users SET plan='pro'`.

**1c. Mudar o default de `status`** de `'pending'` para `'approved'` (linha 49). A coluna vira mecanismo de **ban**, não de fila de entrada.

**1d. Tabela `email_verification_tokens`** — cópia estrutural de `password_reset_tokens` (schema.ts:215). Mesmo padrão: só o hash SHA-256, TTL, `used_at`.

**Verificação:** `mise run db:generate` gera `0006_*.sql`; revise o SQL antes de `db:apply`. Confirme que o `ALTER COLUMN status SET DEFAULT 'approved'` não mexe em linhas existentes.

---

## Tarefa 2 — Rate limit (o item que protege seu dinheiro)

**Novo arquivo:** `src/lib/billing/quota.ts`

```ts
export const QUOTAS = {
  free: { reply: 15, hint: 3,  translate: 10, session: 3  },
  pro:  { reply: 200, hint: 50, translate: 100, session: 20 },
} as const;

export type UsageKind = keyof typeof QUOTAS.free;

/** Incrementa e retorna se a ação é permitida. Uma query, atômica. */
export async function consumeQuota(
  user: UserRow, kind: UsageKind
): Promise<{ allowed: boolean; used: number; limit: number }>;

/** Só lê, sem incrementar — para renderizar "restam 7 mensagens hoje". */
export async function peekQuota(user: UserRow, kind: UsageKind): Promise<...>;
```

`planFor(user)` retorna `'pro'` se `plan === 'pro' && (plan_expires_at == null || > now)`, senão `'free'`. Admin sempre passa.

**Pontos de aplicação (4):**

| Arquivo | Onde | Kind |
|---|---|---|
| `src/app/api/chat/route.ts` | após a checagem de auth (linha 36), antes do `advanceConversationStream` | `reply` / `hint` conforme `parsed.intent` |
| `src/app/api/translate/route.ts` | após auth (linha 32) | `translate` |
| `src/app/api/session/route.ts` | dentro do `POST`, após `requireApiUser()` (linha 57) | `session` |

**Resposta ao estourar:** HTTP **429** com body estruturado, para o front conseguir mostrar o paywall:
```json
{ "error": "quota_exceeded", "kind": "reply", "used": 15, "limit": 15,
  "message": "Você usou suas 15 mensagens de hoje. Volta amanhã ou libere o ilimitado." }
```

**No cliente:** `src/components/ChatApp.tsx` já tem banner de erro (linha 355). Detectar `status === 429` e trocar o banner genérico por um card de paywall com CTA. Esse é o evento `paywall_hit` do PostHog — o mais importante que você vai medir.

⚠️ **Erro caro a evitar:** hoje uma resposta consome **2 chamadas de LLM** (`conversation.ts:736-819`) e um hint consome 1 com `maxOutputTokens: 4096`. Conte a quota **antes** de chamar o modelo, nunca depois.

**Teste (recomendado):** Node 26 tem `node:test` embutido, zero dependências. Um teste só para `consumeQuota` — é lógica que mexe com dinheiro. Adicionar `[tasks.test]` no `mise.toml`.

---

## Tarefa 3 — PostHog

**Dependências:** `posthog-js` (cliente) + `posthog-node` (servidor). Free tier: 1M eventos/mês.

**Arquivos novos:**
- `src/components/PostHogProvider.tsx` — `'use client'`, inicializa e captura pageviews
- `src/lib/analytics/server.ts` — cliente `posthog-node` para server actions e API routes (com `await flush()`, obrigatório em serverless senão o evento se perde)

**Integração:** envolver `{children}` em `src/app/layout.tsx:29`.

**Identificação:** `posthog.identify(user.id, { plan, englishLevel, nativeLanguage })` após login/registro. **Nunca envie e-mail ou nome** — LGPD.

**Eventos mínimos (não instrumente mais que isso agora):**

| Evento | Onde | Por que importa |
|---|---|---|
| `signup` | `registerAction` (actions.ts:88) | topo do funil |
| `first_message` | `/api/chat`, quando é a 1ª do usuário | **ativação** — a métrica nº 1 |
| `message_sent` | `/api/chat` | engajamento + base do D7 |
| `session_started` | `/api/session` POST | |
| `hint_used` | `/api/chat` intent=hint | sinal de dificuldade |
| `level_changed` | `conversation.ts` quando o nível muda | momento de progresso |
| **`paywall_hit`** | resposta 429 | **quanta demanda existe além do grátis** |
| **`pricing_intent`** | clique no CTA de preço | **quantos querem pagar** |

**A métrica que decide tudo:** retenção D7. No PostHog, Retention com `first_message` como evento inicial e `message_sent` como retorno. Portão do dia 45: **D7 ≥ 25% segue, < 15% para e conserta.**

---

## Tarefa 4 — Matar a aprovação manual

**Mudanças:**

1. `src/lib/auth/actions.ts:90` — `registerAction` redireciona para `/app` em vez de `/pending`
2. `src/lib/auth/session.ts:76-81` — `requireApprovedUser()` continua igual, mas agora só barra `rejected` (= banido). Sem mudança de código, só de semântica.
3. `src/app/pending/page.tsx` — vira exclusivamente tela de conta bloqueada
4. `src/app/admin/page.tsx` — a fila de pendentes esvazia; o painel vira lista de usuários + botão de ban + (útil) uso de quota por usuário
5. `src/lib/email/smtp.ts` — extrair `buildTransport`/`getFromAddress` e adicionar `sendVerificationEmail()` e `sendWelcomeEmail()` reaproveitando o layout HTML de `htmlBody` (linha 94)
6. Nova rota `src/app/verify/page.tsx` — consome o token, seta `email_verified_at`

**Decisão que preciso de você** (está nas perguntas abaixo): a verificação de e-mail **bloqueia** o uso ou é só um banner?

Minha recomendação: **não bloqueia.** Com zero usuários, cada passo de fricção mata conversão, e o teto de 15 mensagens/dia já limita o dano de e-mail falso a ~R$0,09 por conta fake. Verificação vira banner dispensável + obrigatória só no checkout.

⚠️ **Alerta operacional:** o SMTP é Gmail (`smtp.ts:6`), teto de **500 e-mails/dia** e alta chance de cair em spam com volume. Antes de qualquer tráfego real, migre para **Resend** (3k/mês grátis, domínio próprio, DKIM/SPF). Você já tem um `RESEND_FROM` sobrando no `.env` — resquício de uma tentativa anterior. Isso vira crítico no dia que você construir o "Sam te mandou uma mensagem".

---

## Tarefa 5 — Pricing + legal

**5a. Reescrever `Pricing()` em `src/app/page.tsx:558-675`.**

A tabela atual é passivo jurídico: vende como Pro coisas que já são grátis (voz, ilimitado, padrões, feedback nativo) e vende "Relatórios de progresso" que não existem.

**A ideia melhor:** transforme a tabela de preços em **instrumento de medição**. Sem checkout ainda, o CTA do Pro vira:

```
[ Quero ser avisado no lançamento ]  → captura e-mail + dispara `pricing_intent`
```

Isso te dá o dado mais valioso da fase de validação: **quantas pessoas clicam em "quero pagar"** antes de você escrever uma linha de Stripe.

Novos planos (2, não 3 — remova "Turmas", você escolheu B2C):

| Grátis — R$0 | Pro — R$49/mês · **R$347/ano (12x R$28,90)** |
|---|---|
| 15 mensagens/dia | Mensagens ilimitadas |
| **Voz: falar e ouvir ✅** | **Voz: falar e ouvir ✅** |
| 3 ajudas "I'm stuck"/dia | Ajudas ilimitadas |
| 10 traduções/dia | Traduções ilimitadas |
| Sam lembra de você por 7 dias | Sam lembra de você para sempre |
| — | Página de progresso A1→C2 |
| — | Sam te procura quando você some |

Cada linha aqui corresponde a um `QUOTAS` real da Tarefa 2. **Nada anunciado que não seja imposto por código.**

**5b. Corrigir o FAQ** (`page.tsx:685`) — descreve um Pro que não existe.

**5c. Novas páginas obrigatórias:** `/termos` e `/privacidade`, linkadas no rodapé (o rodapé já existe em `page.tsx:742-855`).

Na Política de Privacidade, seja específico: quais dados você guarda (conversas, memórias, e-mail), que o conteúdo vai para a OpenRouter, direito de exclusão. Ponto a seu favor: você **já tem** exclusão granular de memória (`settings/page.tsx:103`) e cascade delete — cite isso, é conformidade real, não teatro.

**5d. Trocar o headline** (`page.tsx:176`) para o ângulo do diferencial arquitetural, conforme discutimos.

---

## Tarefa 6 — Sentry

`@sentry/nextjs`, free tier 5k erros/mês. Prioridade menor que PostHog, mas necessário: no plano Hobby da Vercel a retenção de log é curtíssima, então hoje um erro em produção é invisível para você.

Ponto de atenção: `conversation.ts` tem degradação graciosa (linha 648) que **engole falhas de painel silenciosamente**. Instrumente esse caminho — você vai querer saber a taxa real de falha de JSON, não só que "não quebrou".

---

## Variáveis de ambiente novas

```bash
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
POSTHOG_API_KEY=                 # server-side
SENTRY_DSN=
NEXT_PUBLIC_SENTRY_DSN=
PUBLIC_BASE_URL=https://seudominio.com.br   # hoje está comentado no .env.example:26
RESEND_API_KEY=                  # se migrar de Gmail
```

---

## Fora de escopo (de propósito)

Stripe/Hotmart, página de progresso, "Sam te procura", prompt caching, cache de tradução no banco, i18n. Tudo isso vem depois do portão do dia 45 — não faz sentido construir antes de saber se as pessoas voltam.

---

## ⚠️ Uma coisa não-técnica que trava tudo

**O plano Hobby da Vercel proíbe uso comercial.** No momento em que você cobrar, precisa do plano Pro (US$20/mês). Some ao seu custo fixo: Vercel Pro + Neon (grátis até certo ponto) + domínio ≈ **R$130–150/mês**. São ~3 assinantes só para empatar a infra.

---

Duas decisões antes de eu detalhar a implementação:

**Tool: question**

**Input:**
```json
{
  "questions": [
    {
      "header": "Verificação de e-mail",
      "question": "A verificação de e-mail deve bloquear o uso do app?",
      "options": [
        {
          "label": "Não bloqueia — só banner (Recomendado)",
          "description": "Cadastrou, já conversa. Banner dispensável pedindo verificação. Quota de 15 msg/dia já limita abuso a ~R$0,09 por conta fake. Máxima conversão."
        },
        {
          "label": "Bloqueia antes da 1ª mensagem",
          "description": "Mais seguro contra abuso e melhora entregabilidade dos e-mails do Sam depois, mas você perde 20–40% dos cadastros na fricção"
        },
        {
          "label": "Bloqueia só após N mensagens",
          "description": "Deixa provar o valor primeiro (ex: 5 mensagens), depois exige verificar para continuar. Meio-termo, mais código."
        }
      ]
    },
    {
      "header": "SMTP",
      "question": "Migrar de Gmail para Resend agora ou depois?",
      "options": [
        {
          "label": "Agora, junto com a Tarefa 4 (Recomendado)",
          "description": "Você vai mexer no smtp.ts de qualquer jeito para adicionar verificação e boas-vindas. Fazer duas vezes é desperdício. Exige domínio próprio + DNS."
        },
        {
          "label": "Depois — Gmail aguenta a fase de validação",
          "description": "500 e-mails/dia basta para 30 usuários. Adia o domínio e o DNS, mas retrabalho no smtp.ts depois."
        },
        {
          "label": "Não tenho domínio ainda",
          "description": "Preciso resolver domínio antes de decidir isso"
        }
      ]
    },
    {
      "header": "Escopo",
      "question": "Quer que eu inclua o setup de testes (node:test) no plano?",
      "options": [
        {
          "label": "Sim, só para a lógica de quota",
          "description": "1 arquivo de teste cobrindo consumeQuota/planFor. Zero dependências (node:test embutido). É código que mexe com dinheiro."
        },
        {
          "label": "Sim, quota + repairModelJson",
          "description": "Inclui também o parser de JSON que já está marcado 'Exported for testing' em teacher.ts:119 e nunca foi testado"
        },
        {
          "label": "Não, sem testes por enquanto",
          "description": "Prefiro velocidade nessa fase; testes depois que houver usuários pagantes"
        }
      ]
    }
  ]
}
```

**Output:**
```
User has answered your questions: "A verificação de e-mail deve bloquear o uso do app?"="Não bloqueia — só banner (Recomendado)", "Migrar de Gmail para Resend agora ou depois?"="Depois — Gmail aguenta a fase de validação", "Quer que eu inclua o setup de testes (node:test) no plano?"="Sim, só para a lógica de quota". You can now continue with the user's answers in mind.
```

---

## Assistant (Plan · Claude Opus 5 · 84.4s)

_Thinking:_

With those decisions locked in—banner-only email verification, keeping Gmail SMTP, and tests limited to quota logic—I'm ready to finalize the plan. I'm thinking through the quota implementation details using Drizzle's conflict-handling upsert capability to manage atomic updates.

One subtlety I need to resolve: the daily reset timing. Since the server runs in UTC but the user is in Brazil (UTC-3), a naive UTC-based day column would reset at 9pm local time rather than midnight, which feels wrong for a user hitting their limit in the evening. I'm weighing whether to compute the day using the user's timezone explicitly versus accepting the UTC quirk, and recalling that the app already has an existing pattern for handling local time that I should follow for consistency.

Trusting a client-sent date for quota purposes is exploitable since a user could manipulate it to reset their limit, so the day should be computed server-side using a fixed `America/Sao_Paulo` timezone instead — this is correct for a Brazil-focused product and worth flagging as a real bug to fix before shipping.

I'm also considering whether quota should be refunded if the LLM call fails entirely after being incremented, since losing a message to a backend error would be bad UX, though partial failures that still save the turn probably shouldn't trigger a refund.

For streaming responses, capturing PostHog events after the stream starts is tricky since you can't easily await a flush — the cleanest fix is using Next.js's `after()` primitive to flush analytics after the response is sent, or capturing the "message_sent" event before the stream begins rather than waiting for completion.

For detecting a user's first message, adding a `first_message_at` column to the users table is cheaper than querying message counts, so I'd recommend that approach.

On usage_counters growth, the row count stays manageable even at scale, so I'll just note a simple prune script rather than building anything elaborate.

Now I'm ready to write the final implementation plan — organized as ordered, executable steps, tight but complete.

Decisões travadas. Aqui está o plano final e executável.

---

# PLANO DE IMPLEMENTAÇÃO — Dias 1–14

**Decisões:** verificação de e-mail não bloqueia (banner) · Gmail SMTP mantido · testes só para quota

**Ordem obrigatória:** o rate limit e o PostHog precisam existir **antes** da auto-aprovação. Hoje o `status = 'pending'` é a única coisa que impede um estranho de queimar sua chave da OpenRouter.

---

## Etapa 1 — Migration `0006`

**Arquivo:** `src/lib/db/schema.ts` → `mise run db:generate` → revisar SQL → `mise run db:apply`

**1.1 Nova tabela `usage_counters`**
```
id        uuid pk
user_id   uuid → users.id (cascade)
day       date
kind      varchar(16)   -- 'reply' | 'hint' | 'translate' | 'session'
count     integer default 0 notNull
unique("usage_counters_user_day_kind_unique").on(user_id, day, kind)
index("usage_counters_day_idx").on(day)
```

**1.2 Colunas novas em `users`** (após linha 64):
```ts
plan:            varchar("plan", { length: 16 }).$type<Plan>().default("free").notNull(),
planExpiresAt:   timestamp("plan_expires_at", { withTimezone: true }),
emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
firstMessageAt:  timestamp("first_message_at", { withTimezone: true }),
```
`firstMessageAt` é o marco de **ativação** — a métrica que define o portão do dia 45. Sem ele você não consegue calcular D7 corretamente.

**1.3 Mudar default de `status`** (schema.ts:49): `"pending"` → `"approved"`. A coluna vira mecanismo de **ban**.

**1.4 Tabela `email_verification_tokens`** — clone estrutural de `password_reset_tokens` (schema.ts:215-235). Mesmo padrão de hash SHA-256 + TTL + `used_at`.

⚠️ **Revise o SQL gerado antes de aplicar.** Confirme que o `ALTER COLUMN status SET DEFAULT` não faz UPDATE em linhas existentes.

---

## Etapa 2 — Quota (protege o dinheiro)

**Novo:** `src/lib/billing/quota.ts`

```ts
export const QUOTAS = {
  free: { reply: 15,  hint: 3,  translate: 10,  session: 3  },
  pro:  { reply: 200, hint: 50, translate: 100, session: 20 },
} as const;
```

Cada linha aqui tem correspondência 1:1 com a tabela de preços da Etapa 5. **Nada anunciado que não seja imposto por código.**

**Funções:**
- `planFor(user): Plan` — `'pro'` se `plan === 'pro' && (planExpiresAt == null || planExpiresAt > now)`; admin sempre `'pro'`
- `consumeQuota(user, kind)` — incrementa e valida, uma query
- `refundQuota(user, kind)` — decrementa (ver 2.3)
- `peekQuota(user, kind)` — só lê, para renderizar "restam 7 mensagens hoje"

**2.1 O incremento atômico** (Drizzle + Neon HTTP, sem race condition):
```ts
const [row] = await db.insert(usageCounters)
  .values({ userId: user.id, day: currentDay(), kind, count: 1 })
  .onConflictDoUpdate({
    target: [usageCounters.userId, usageCounters.day, usageCounters.kind],
    set: { count: sql`${usageCounters.count} + 1` },
  })
  .returning({ count: usageCounters.count });
```

**2.2 ⚠️ Bug que ia passar despercebido: o fuso.**

`CURRENT_DATE` no Neon é UTC. Seu usuário está em UTC−3, então a quota resetaria às **21:00 do horário de Brasília** — alguém que esgotou às 20:00 ganharia mensagens de graça uma hora depois. Confuso e explorável.

Compute o dia **no servidor** com `America/Sao_Paulo` (`Intl.DateTimeFormat` com `timeZone`), nunca `CURRENT_DATE` e **nunca** vindo do cliente — o cliente poderia mandar uma data diferente a cada request e zerar a quota infinitamente. Precedente no seu código: `src/lib/time.ts` já lida com "o servidor roda em UTC".

**2.3 Reembolso em falha.** Uma resposta consome **2 chamadas de LLM** (`conversation.ts:736-819`). Consuma a quota **antes** de chamar o modelo. Mas se falhar de verdade, devolva:
- `advanceConversationStream` retornou `null` → 404 → **refund**
- exceção lançada → 500 → **refund**
- painéis falharam mas a mensagem foi salva (degradação graciosa, `conversation.ts:648`) → **não** reembolsa, o usuário recebeu valor

Sem isso, todo erro da OpenRouter consome uma mensagem do usuário e vira reclamação.

**2.4 Pontos de aplicação:**

| Arquivo | Linha | Kind |
|---|---|---|
| `src/app/api/chat/route.ts` | após auth (36), antes do `advanceConversation*` | `reply` ou `hint` conforme `parsed.intent` |
| `src/app/api/translate/route.ts` | após auth (32) | `translate` |
| `src/app/api/session/route.ts` | no `POST`, após `requireApiUser()` (57) | `session` |

**2.5 Resposta 429 estruturada:**
```json
{ "error": "quota_exceeded", "kind": "reply", "used": 15, "limit": 15,
  "message": "Você usou suas 15 mensagens de hoje. Volta amanhã ou libere o ilimitado." }
```

**2.6 Cliente:** `src/components/ChatApp.tsx:355` já tem banner de erro. Detectar `429` e trocar por card de paywall com CTA. Dispara `paywall_hit`.

**2.7 Teste** — `src/lib/billing/quota.test.ts` com `node:test` (embutido no Node 26, zero deps). Casos: free abaixo/no/acima do limite · pro tem teto maior · admin ignora · refund decrementa · virada de dia em `America/Sao_Paulo` (o caso que mais provavelmente quebra). Adicionar `[tasks.test]` no `mise.toml`.

---

## Etapa 3 — PostHog

**Deps:** `posthog-js` + `posthog-node`. Free: 1M eventos/mês.

**Novos arquivos:**
- `src/components/PostHogProvider.tsx` — `'use client'`, init + pageviews
- `src/lib/analytics/server.ts` — captura server-side

**Integração:** envolver `{children}` em `src/app/layout.tsx:29`.

**3.1 ⚠️ Flush em serverless com streaming.** `/api/chat` devolve um stream — você não consegue dar `await posthog.flush()` depois do return, e sem flush **o evento se perde**. Use `after()` do `next/server` (Next 16):
```ts
import { after } from "next/server";
after(async () => { await posthog.flush(); });
```

**3.2 Identificação:** `posthog.identify(user.id, { plan, englishLevel, nativeLanguage })`. **Nunca envie e-mail ou nome** — LGPD.

**3.3 Eventos (só estes, não instrumente mais agora):**

| Evento | Onde |
|---|---|
| `signup` | `actions.ts:88` |
| **`first_message`** | `/api/chat`, quando `users.firstMessageAt` está null → seta |
| `message_sent` | `/api/chat` |
| `session_started` | `/api/session` POST |
| `hint_used` | `/api/chat` intent=hint |
| `level_changed` | `conversation.ts`, quando o nível muda |
| **`paywall_hit`** | resposta 429 |
| **`pricing_intent`** | clique no CTA de preço |

**3.4 O dashboard que decide tudo:** Retention com `first_message` como inicial e `message_sent` como retorno.
**Portão do dia 45 — D7 ≥ 25% segue · D7 < 15% para e conserta o produto.**

---

## Etapa 4 — Auto-aprovação + verificação não-bloqueante

1. `src/lib/auth/actions.ts:90` — `registerAction` redireciona `/pending` → **`/app`**
2. `src/lib/auth/session.ts:76-81` — `requireApprovedUser()` fica **igual**; muda só a semântica (agora barra apenas banidos)
3. `src/app/pending/page.tsx` — vira exclusivamente tela de conta bloqueada; remover o texto "aguardando aprovação"
4. `src/app/admin/page.tsx` — fila de pendentes esvazia; vira lista de usuários + ban + **uso de quota por usuário** (útil para detectar abuso)
5. `src/lib/email/smtp.ts` — extrair `buildTransport`/`getFromAddress`/layout HTML (linha 94) e adicionar `sendVerificationEmail()`. Mantém Gmail.
6. **Novo** `src/app/verify/page.tsx` — consome o token, seta `emailVerifiedAt`, redireciona `/app`
7. **Novo** banner dispensável em `/app` quando `emailVerifiedAt == null`: *"Confirme seu e-mail para não perder as mensagens do Sam"* + reenviar. Rate limit de 3/15min reaproveitando o padrão de `reset.ts:9`.

**Não bloqueia nada.** A quota de 15 msg/dia limita o dano de conta falsa a ~R$0,09.

---

## Etapa 5 — Pricing + legal

**5.1 Reescrever `Pricing()` em `src/app/page.tsx:558-675`.** Dois planos (remover "Turmas" — você escolheu B2C e ele anuncia relatórios inexistentes).

| Grátis — R$0 | Pro — R$49/mês · **R$347/ano (12x R$28,90)** |
|---|---|
| 15 mensagens/dia | Ilimitado |
| **Voz: falar e ouvir ✅** | **Voz: falar e ouvir ✅** |
| 3 ajudas "I'm stuck"/dia | Ilimitado |
| 10 traduções/dia | Ilimitado |
| Sam lembra por 7 dias | Sam lembra para sempre |
| — | Progresso A1→C2 *(em breve)* |
| — | Sam te procura *(em breve)* |

**5.2 O CTA vira instrumento de medição.** Sem checkout ainda:
```
[ Quero ser avisado no lançamento ]  → captura e-mail + dispara `pricing_intent`
```
Esse é o dado mais valioso da validação: **quantos clicam em "quero pagar"** antes de você escrever uma linha de Stripe.

**5.3 Corrigir o FAQ** — `page.tsx:685` descreve um Pro que não existe.

**5.4 Trocar o headline** — `page.tsx:176` para o ângulo do diferencial arquitetural (chat que não corrige + professor que anota).

**5.5 Novas páginas** `/termos` e `/privacidade`, linkadas no rodapé (`page.tsx:742-855`). Na privacidade cite a exclusão granular de memória (`settings/page.tsx:103`) e o cascade delete — é conformidade LGPD real, não teatro.

---

## Etapa 6 — Sentry

`@sentry/nextjs`, free 5k erros/mês. Última prioridade, mas necessária: no Hobby da Vercel a retenção de log é curtíssima e hoje erro em produção é invisível.

Instrumente especificamente o caminho de **degradação graciosa** (`conversation.ts:648`) — ele engole falhas de painel em silêncio. Você vai querer saber a taxa real de falha de JSON, não só que "não quebrou".

---

## Variáveis de ambiente novas

```bash
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
POSTHOG_API_KEY=
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_DSN=
PUBLIC_BASE_URL=https://seudominio.com.br   # hoje comentado em .env.example:26
```

---

## Verificação final

```
mise run typecheck
mise run test        # (task nova)
mise run build
```

**Checklist manual antes de abrir para tráfego:**
1. Criar conta nova → cai direto no `/app`, sem `/pending` ✅
2. Mandar 16 mensagens numa conta free → a 16ª retorna 429 com card de paywall ✅
3. Confirmar em `usage_counters` que `count = 15` e não incrementou além ✅
4. Derrubar a `OPENROUTER_API_KEY` de propósito → mandar mensagem → confirmar **refund** (count não subiu) ✅
5. PostHog mostrando `signup`, `first_message`, `paywall_hit` ✅
6. Nenhum e-mail ou nome nos payloads do PostHog ✅

---

## Fora de escopo (de propósito)

Stripe/Hotmart · página de progresso · "Sam te procura" · prompt caching · cache de tradução no banco · Resend · i18n.

Tudo isso vem **depois** do portão do dia 45. Não faz sentido construir antes de saber se as pessoas voltam.

---

## ⚠️ Bloqueador não-técnico

**O plano Hobby da Vercel proíbe uso comercial.** No dia que cobrar, precisa do Pro (US$20/mês). Custo fixo: Vercel Pro + Neon + domínio ≈ **R$130–150/mês** — ~3 assinantes só para empatar a infra.

---

Plano fechado. Quando quiser executar, é só sair do plan mode e eu começo pela Etapa 1 (migration), que é pré-requisito de todas as outras.

---

