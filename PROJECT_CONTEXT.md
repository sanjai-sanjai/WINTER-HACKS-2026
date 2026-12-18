# Andaaz Se: Full Project Context

*Last updated: Fri 18 Dec 2026. This file explains the whole project: the idea, how to run it, the tech stack, how every part works, what is done, and what is left.*

---

## 1. The project in one paragraph

**Andaaz Se** ("by feel" / "by estimate") is a mobile-first web app built for **Winter Hacks 2026** (WeMakeDevs × AWS Builder Center). Family recipes get lost because grandma cooks without measuring: "thoda sa ghee", "andaaz se cheeni", "jab tak ho jaye". An AI kitchen companion called **Annapurna** watches and listens while Nani cooks. She draws live outlines around objects, writes notes, and asks questions out loud when something is unclear. After recording, AWS turns the video into a **recipe book** with a photo for every step. Later, Annapurna guides the grandchild through a **cook-along**, and a **"Does mine look right?"** button compares their pan with Nani's. The whole recipe can be switched into 11 Indian languages.

**Tagline / USP:** *"Other apps write down Nani's recipe. Andaaz Se teaches you to cook it like her."*

**Who it's for:** young Indians (students, people living in other cities) who want to keep and cook their family's dishes, especially winter dishes like gajar ka halwa.

**Names:** the app is **Andaaz Se**. The AI character is **Annapurna** (named after the Hindu goddess of food). The teacher is usually **Nani** or **Dadi**.

---

## 2. The hackathon (why this exists)

| | |
|---|---|
| Event | Winter Hacks 2026, WeMakeDevs × AWS Builder Center (Bharat Builds Tour, Event 03) |
| Dates | Thu 17 Dec 2026, 8 AM IST → Sun 20 Dec 2026, 11:59 PM IST |
| Our target | **Submit by 8 PM IST, Sun 20 Dec** |
| Theme | Winter and the festive season |
| Main goal | One of the **top-10 Amazon fast-track interviews** (2027/2028 batch). Prizes are secondary. |
| Submission | Public GitHub repo + YouTube video **under 3 minutes** + short writeup |
| Judging | **Video only.** Scored on: idea and impact, built on AWS, design and usability, working execution, demo video |

**Rules that matter:**
- No code from before 17 Dec. Git history must match the event dates (first commit is 18 Dec).
- AWS must be **visibly shown working** in the video, not just mentioned.
- Every AI tool used must be listed in the writeup.
- The demo must be a real family recording. No stock video, nothing pre-scripted.

Full brief: `WINTER_HACKS_BRIEF.md`.

---

## 3. Running it on localhost

### Start the app
```bash
cd frontend
npm install        # only the first time
npm run dev        # → http://localhost:5173
```

Open **http://localhost:5173** in Chrome. Allow the camera and microphone when asked (localhost counts as a secure origin, so the camera works on a laptop).

### On a phone (same Wi-Fi)
```bash
cd frontend
npm run dev:phone  # self-signed HTTPS on your LAN IP, e.g. https://192.168.x.x:5173
```
Phones only allow the camera over HTTPS. Accept the "not secure" warning once.

### Important: it runs in MOCK MODE right now
The frontend currently uses a **mock API client** (`frontend/src/api/mockClient.ts`). No AWS is called yet.
- Annapurna's live notes and questions are a **canned list of Hinglish samples** that cycle every few seconds.
- After you press Stop, the "pipeline" finishes by itself in about 6–7 seconds.
- Recipes you create are saved in the browser's `localStorage` under the key `andaaz.mock`. To reset, clear it in DevTools.
- A sample recipe, **Gajar ka Halwa taught by Kamla Devi (Nani)**, is preloaded.
- The **live object outlines are real**: MediaPipe runs in your browser. The first load downloads about 5 MB of model files from Google's CDN, so it needs internet.

### Every page (URLs)

| URL | Page | What you'll see |
|---|---|---|
| `/` | Home | Animated Annapurna, a night-time winter kitchen with steam and snow, the tagline, a "Record a family recipe" button, and a 3-step "How it works" strip |
| `/record` | Record setup | Dish name, teacher name and relation, teacher photo (camera or upload), then "Start with Annapurna" |
| `/record/live/:draftId` | Live recording (full screen) | Camera view, coloured outlines on objects, Annapurna top-left with moods, notes sliding in, question bubbles spoken aloud, ingredient chips, timer, Stop |
| `/recipes/:id/processing` | Processing | Pipeline stages (Listening → Watching → Writing → Photos → Done), then "Recipe knowledge updated ✨" and "View recipe". Shows an error and a Retry button if it fails |
| `/recipes` | Saved recipes | Card grid: dish photo, dish name, "taught by Nani". Cards still processing shimmer |
| `/recipes/:id` | Recipe page | Hero dish image, description, "Who told this recipe" card, and two big buttons: 📖 View recipe note, 👩‍🍳 Let's start cooking |
| `/recipes/:id/book` | Recipe book | Paper-texture "real recipe book" look: ingredients (estimates are labelled), numbered steps each with a photo from the video, a "watch this step" clip, Nani's original words in quotes, and an **Ask Nani later** panel for unclear points |
| `/recipes/:id/cook` | Cook-along (full screen) | Camera on, Annapurna reads each step aloud, Next button or say "aage"/"next", "dobara" repeats. **Does mine look right?** gives a verdict (looks right / not yet / gone too far) plus short advice |

The **language switcher** sits in the nav bar (top on desktop, bottom tab bar under 640 px).

### Running the tests
```bash
cd frontend && npx vitest run                    # 55 tests, 19 files: all pass
cd backend  && .venv/Scripts/python -m pytest -q # 59 tests: all pass
```
The system Python (3.10) has no pytest. Use the backend's `.venv`.

---

## 4. Tech stack

### Frontend
| What | Tool (actual version) |
|---|---|
| UI framework | React 19.3 + TypeScript 7.0 |
| Build / dev server | Vite 8.4 (`@vitejs/plugin-basic-ssl` for phone HTTPS) |
| Styling | Tailwind CSS v4 (theme lives in `src/index.css` under `@theme`, no tailwind.config) |
| Animation | Framer Motion 15 |
| Routing | React Router 7 |
| In-browser AI | `@mediapipe/tasks-vision` 1.4, Object Detector with the **EfficientDet-Lite0** model (score threshold 0.4, max 6 objects), GPU delegate when available |
| Camera / recording | `getUserMedia` + `MediaRecorder` (picks a supported mimeType; iOS Safari has no WebM, so it uses MP4) |
| Voice output (fallback) | `window.speechSynthesis` when Polly isn't available |
| Tests | Vitest 5 + Testing Library + jsdom |
| Lint | oxlint |
| Planned | `@aws-sdk/client-transcribe-streaming` + `@aws-sdk/credential-providers` (Task 12) |

### Backend (AWS, serverless)
| What | Service |
|---|---|
| Language | Python 3.12 on Lambda (local tests run on 3.10 in `.venv`) |
| API | Amazon API Gateway (HTTP API) → AWS Lambda |
| Database | Amazon DynamoDB, table `Recipes` (partition key `id`), also caches translations |
| Media storage | Amazon S3, prefixes `videos/`, `teachers/`, `frames/`, `user/`. Browser uploads with presigned PUT URLs; every read re-presigns GET URLs |
| Live brain | **Amazon Bedrock, Nova** (Converse API) for live observe and photo compare |
| Video understanding | **Bedrock Nova** video input (reads the video straight from S3) |
| Recipe agent | **Strands Agents** (AWS open source) on Bedrock, with Pydantic-validated output |
| Speech-to-text | **Amazon Transcribe**: batch for the full video (hi-IN); Streaming from the browser for live captions (planned) |
| Text-to-speech | **Amazon Polly**, voice **Kajal** (neural, hi-IN) |
| Translation | **Amazon Translate** (recipe content + UI strings) |
| Workflow | **AWS Step Functions** state machine |
| Frame grabs | **ffmpeg** static binary as a Lambda layer |
| Browser credentials | **Amazon Cognito** Identity Pool, guest role allowed only to stream to Transcribe |
| Infrastructure as code | **AWS SAM** (AWS open source) |
| Frontend hosting | **AWS Amplify Hosting** |
| Region | **ap-south-1 (Mumbai)**. Bedrock may use a nearby region via the `BEDROCK_REGION` env var if a model isn't in Mumbai |

### Design system
- **Colours:** saffron `#E8892B`, turmeric `#F2B705`, chilli `#B83A2E`, cream `#FFF6E9` (page background), paper `#FBF1DD` (recipe book), cardamom green `#5E7D3A`, ink `#2B1D14` (text), night indigo `#1F1A3D` (home hero), marigold `#F2A007`.
- **Fonts:** Yatra One (display headings), Kalam (handwritten, recipe book), Inter + Noto Sans Devanagari (body).
- **Mobile-first:** every screen must work at 375 px wide.
- **Annapurna avatar:** an inline SVG character (dupatta, bindi, ladle) with 5 animated moods: `idle`, `listening`, `noticing`, `asking`, `thinking`. Each mood sets an `aria-label` for screen readers.

---

## 5. Architecture

```
                         ┌──────────────────────── Browser (React SPA on Amplify) ────────────────────────┐
                         │  MediaPipe outlines (local)   MediaRecorder   Transcribe Streaming (Cognito)   │
                         └───────────────┬─────────────────────┬──────────────────────────────────────────┘
                                         │ HTTPS               │ presigned PUT (video, teacher photo)
                                         ▼                     ▼
                              API Gateway HTTP API            S3 media bucket
                                         │                     ▲
        ┌──────────────┬─────────────────┼──────────────┬──────┴───────┬─────────────────┐
        ▼              ▼                 ▼              ▼              ▼                 ▼
  recipes.create  recipes.finish   live.observe    live.speak     compare.handler   answers.handler
  list_ / get     (starts SFN)     (Bedrock Nova)  (Polly Kajal)  (Bedrock Nova)    (Strands revise)
  (+ Translate)        │
        │              ▼
        │     Step Functions "BuildRecipe"
        │       ┌─ Parallel "ListenAndWatch" ─────────────────────────────┐
        │       │  Branch 1: StartTranscribe → Wait 15s → Status → Done? │
        │       │            → CollectTranscript (segments)              │
        │       │  Branch 2: AnalyzeVideo (Bedrock Nova video)           │
        │       └────────────────────────────────────────────────────────┘
        │              ▼
        │       WriteRecipe (Strands agent) → ExtractFrames (ffmpeg) → Finalize (READY)
        │       any error ──► MarkFailed (friendly message, status FAILED)
        ▼
     DynamoDB "Recipes" (recipe items + cached translations)
```

### The live loop (record screen)
1. MediaPipe draws outlines on a canvas over the video, every frame, on the device.
2. About every **6 seconds**, or after **more than 4 seconds of silence**, the browser sends to `POST /live/observe`: a small JPEG frame, the speech since the last call, the current notes, recent questions, and the elapsed time.
3. The Lambda asks Bedrock Nova (as Annapurna) and returns `{ notes[], ingredients[], question | null }`.
4. Rules: at most one call in flight; a failed call is skipped silently; at most **one question every 30 seconds**; near-duplicate questions are filtered on both client and server.
5. A question shows as a speech bubble and is spoken with Polly (`POST /speak`). Nani's first speech after a question is saved as the answer.
6. Recording auto-stops at **12:00**, with a warning from 10:00.

### After Stop
1. `POST /recipes` creates the item (status `UPLOADING`) and returns presigned URLs.
2. The browser uploads the video and teacher photo straight to S3, with a progress bar.
3. `POST /recipes/{id}/finish` saves the live notes and Q&A, sets status `PROCESSING`, and starts Step Functions. A retry keeps the live notes from the first attempt.
4. The pipeline moves through the stages `TRANSCRIBING → WATCHING → WRITING → PHOTOS → DONE`. The Processing page polls and shows each one.
5. **Strands agent** merges the transcript, video steps, live notes and Q&A into: description, ingredients (estimates flagged `isEstimate: true`), steps with timestamps, Nani's original words, and open questions.
6. **ffmpeg** grabs one photo per step: the middle of the step, or 1 second before the end for "until / jab tak" cues. The hero image is the last step's photo. A failed grab skips that photo instead of failing the recipe.
7. Status becomes `READY`.

### Translation
- `GET /recipes/{id}?lang=ta` translates dish name, description, ingredients, steps and open questions with Amazon Translate.
- Texts are batched with a delimiter to save calls; if Translate mangles the delimiter, it falls back to one-by-one.
- Results are **cached in DynamoDB per recipe version**, so switching back is instant. Any failure falls back to English.
- UI strings are translated once, offline, by `backend/scripts/translate_ui_strings.py`. Brand words (Andaaz Se, Annapurna, Nani, Dadi) and `{placeholders}` are protected.

### Ask Nani later
The user types answers to open questions → `POST /recipes/{id}/answers` → the Strands agent revises the recipe and bumps `version`. If the agent fails, the answers are still saved and appended to the description as "Nani's answers", so nothing is lost. Revised steps keep the photo of the nearest old step.

---

## 6. API contract

**HTTP routes**

| Method & path | Lambda | Purpose |
|---|---|---|
| `POST /recipes` | `api/recipes.create` | New recipe; returns `recipeId`, `videoUploadUrl`, `teacherPhotoUploadUrl` |
| `POST /recipes/{id}/finish` | `api/recipes.finish` | Save live notes/Q&A, start pipeline (202) |
| `GET /recipes` | `api/recipes.list_` | Recipe summaries, newest first |
| `GET /recipes/{id}?lang=xx` | `api/recipes.get` | Full recipe, translated if `lang` ≠ `en` |
| `POST /live/observe` | `api/live.observe` | Live notes/ingredients/question from one frame + speech |
| `POST /speak` | `api/live.speak` | Polly MP3 (`audio/mpeg`) |
| `POST /recipes/{id}/steps/{index}/compare` | `api/compare.handler` | "Does mine look right?" verdict + advice (max 2 sentences) |
| `POST /recipes/{id}/answers` | `api/answers.handler` | Ask Nani answers → revised recipe |

**Main types** (`frontend/src/api/types.ts`, mirrored by camelCase dicts in `backend/src/common/models.py`):
- `RecipeStatus`: `UPLOADING | PROCESSING | READY | FAILED`
- `PipelineStage`: `TRANSCRIBING | WATCHING | WRITING | PHOTOS | DONE`
- `Recipe`: id, dishName, teacher {name, relation, photoUrl}, heroImageUrl, status, stage, error?, description, videoUrl, ingredients[], steps[], openQuestions[], lang, version, createdAt
- `Ingredient`: name, quantity, isEstimate, originalWords?
- `Step`: index, instruction, startSec, endSec, frameUrl, originalWords, visualCue
- `OpenQuestion`: id, stepIndex | null, questionHi, questionEn, answer?
- `LiveNote`: id, text, kind (`ingredient | technique | answer | tip`), atSec
- `CompareResult`: verdict (`looks_right | not_yet | gone_too_far`), advice

`ApiClient` interface (`frontend/src/api/client.ts`) has two implementations: the **mock client** (now) and an **HTTP client** (Task 12). `src/api/index.ts` picks one.

**Backend environment variables:** `TABLE_NAME`, `BUCKET_NAME`, `STATE_MACHINE_ARN`, `LIVE_MODEL_ID`, `VIDEO_MODEL_ID`, `AGENT_MODEL_ID`, `BEDROCK_REGION` (optional), `AWS_REGION`, `FFMPEG_PATH` (default `/opt/bin/ffmpeg`).

**Error handling built in:**
- Bedrock replies with bad JSON or prose around it → lenient parser (`common/llm.parse_json_loose`); observe returns an empty result, compare returns a safe fallback, never a 500.
- Pipeline errors → `MarkFailed` sets a friendly message; the Processing page shows Retry.
- Videos over 12 minutes → "please trim" message.
- Camera/mic denied → a friendly card with Retry, not a blank screen.

---

## 7. Folder structure

```
Amazon Hacks/
├── PROJECT_CONTEXT.md          ← this file
├── WINTER_HACKS_BRIEF.md       hackathon rules, judging, strategy
├── docs/superpowers/
│   ├── specs/2026-12-18-andaaz-se-design.md   product design (the "why" and "what")
│   └── plans/2026-12-18-andaaz-se.md          18-task build plan (the "how")
├── frontend/
│   ├── vite.config.ts, package.json, index.html
│   └── src/
│       ├── app/          App.tsx (routes), Layout.tsx, NavBar.tsx
│       ├── ui/           Button, Card, PageTransition
│       ├── annapurna/    AnnapurnaAvatar.tsx (SVG + moods)
│       ├── home/         HomePage.tsx
│       ├── record/       RecordSetupPage, RecordPage, useCamera, useRecorder, NotesPanel,
│       │                 QuestionBubble, CameraErrorCard, draft.ts (setup → record handoff)
│       ├── vision/       objectDetector.ts (MediaPipe), DetectionOverlay.tsx, colors.ts
│       ├── live/         observeLoop.ts, silence.ts, questionFilter.ts, answers.ts, speak.ts
│       ├── recipes/      SavedRecipesPage, RecipePage, ProcessingPage, useRecipe, TranslatingChip
│       ├── recipe-book/  RecipeBookPage, AskNaniPanel
│       ├── cook/         CookPage.tsx
│       ├── i18n/         languages.ts, LanguageProvider.tsx, strings/en.json
│       ├── api/          types.ts, client.ts, mockClient.ts, mockData.ts, index.ts
│       └── test/         setup.ts, renderWithApp.tsx
└── backend/
    ├── requirements.txt (strands-agents, pydantic), pytest.ini, .venv/
    ├── src/common/     deps.py (boto3 clients), http.py, llm.py (Bedrock + JSON), media.py (S3),
    │                   models.py, store.py (DynamoDB)
    ├── src/api/        recipes.py, live.py, compare.py, answers.py, translate.py
    ├── src/pipeline/   transcribe.py (start/status/collect), analyze_video.py, build_recipe.py
    │                   (Strands agent), extract_frames.py (ffmpeg), finalize.py, mark_failed.py
    ├── statemachine/   pipeline.asl.json
    ├── scripts/        translate_ui_strings.py
    └── tests/          test_*.py
```

**Languages:** `en` English, `hi` हिन्दी, `bn` বাংলা, `gu` ગુજરાતી, `kn` ಕನ್ನಡ, `ml` മലയാളം, `mr` मराठी, `pa` ਪੰਜਾਬੀ, `ta` தமிழ், `te` తెలుగు, `ur` اردو. Only `en.json` exists so far; the other 10 are generated by the Translate script once AWS is set up.

---

## 8. Progress

Git branch: `andaaz-se` (main holds only the first docs commit). 16 commits so far, all on 18 Dec 2026.

### ✅ Done
| # | Task | State |
|---|---|---|
| 1 | Scaffold, design system, app shell, i18n | Done |
| 2 | API contract, mock client, sample data | Done |
| 3 | Annapurna avatar + animated home | Done |
| 4 | Record setup, camera and recorder hooks | Done |
| 5 | Live in-browser object outlines (MediaPipe) | Done |
| 6 | Record screen: notes, question bubble, observe loop | Done (mock brain) |
| 7 | Processing, saved recipes, recipe page | Done |
| 8 | Recipe book with step photos + Ask Nani | Done |
| 9 | Cook-along with "Does mine look right?" | Done |
| 10 | Recipe store, media, recipe APIs | Code + tests done, **not deployed** |
| 11 | Live observe (Bedrock) + speak (Polly) | Code + tests done, **not deployed** |
| 13 | Pipeline Lambdas + state machine | Code + tests done, **not deployed** |
| 14 | Strands agent builds the recipe | Code + tests done, prompts not tuned on a real clip |
| 15 | Compare photo + Ask Nani answers | Code + tests done, **not deployed** |

### 🟡 In progress (uncommitted)
- **Task 17, language switcher with Amazon Translate:** `backend/src/api/translate.py`, `backend/scripts/translate_ui_strings.py`, `TranslatingChip.tsx` and their tests are written, not committed. `recipes.py` and `models.py` show whole-file diffs that are really line-ending changes; fix before committing.

### ⬜ To do
| # | Task | Blocked by |
|---|---|---|
| 10b | `template.yaml` (SAM), `samconfig.toml`, `build_deps.sh`, Cognito pool, then `sam deploy` | AWS account + CLI |
| 12 | HTTP client (replace mock) + live Hindi transcription in the browser | Deployed API |
| 13b | ffmpeg Lambda layer (`get_ffmpeg.sh`) | Your OK to download ffmpeg |
| 16 | Wire frontend to real backend, host on Amplify | Deployed API + GitHub repo |
| 17 | Finish + commit Translate; generate the 10 UI string files | AWS credentials |
| 18 | Real recording with Nani (Sat evening), README with architecture diagram + AI tools list, `docs/working-backwards.md`, demo video < 3 min, make repo public, submit | Everything above |

---

## 9. What's needed from the owner

1. **AWS account** with Winter Hacks credits and a billing alarm (~$15).
2. **AWS CLI v2 and SAM CLI** installed (Windows MSI). Neither is installed yet. Then `aws configure` with an IAM access key, region `ap-south-1`.
3. **Bedrock model access** in ap-south-1: enable **Amazon Nova Lite and Nova Pro**; fill in the use-case form if asked. The verified model or inference-profile IDs (e.g. `apac.amazon.nova-lite-v1:0`) go into `samconfig.toml`.
4. **Permission to download a static ffmpeg build** for the Lambda layer.
5. **A GitHub repo** for Amplify; it must be public before submitting.
6. **Saturday evening:** record Nani cooking with the deployed app (Hindi mixed with English).

---

## 10. Demo video plan (under 3:00)

- **0:00–0:20** The person and the problem: Nani's "thoda sa", "andaaz se", recipes being lost.
- **0:20–1:50** Live walkthrough: record with Annapurna (outlines, notes, a spoken question Nani answers) → processing → recipe book with step photos → cook-along with "Does mine look right?" → switch to Tamil.
- **1:50–2:30** Where AWS fits: architecture diagram, then the console *while it runs*: Step Functions execution, S3 frames, DynamoDB item, Lambda logs, Bedrock calls.
- **2:30–2:55** Impact, what's next, team.

Writeup is in the Amazon "Working Backwards" style: a 1-page press release plus FAQ, and the list of AI tools used.

---

## 11. Decisions worth knowing

- **Hybrid live AI:** outlines run in the browser (free, instant, works on a phone); thinking runs on Bedrock every ~6 s. A GPU model on SageMaker was rejected (lag, cost, setup time).
- **Mock mode first:** every screen works without AWS, so UI work never waited on the account.
- **Every recording makes a new recipe.** No merging.
- **No login.** One shared demo space.
- **Estimates are always labelled.** Gaps become questions, never invented facts.
- **Media URLs are re-presigned on every read**, so images never expire.
- **MediaPipe files load from CDNs at runtime**, not bundled; `prewarmVision()` starts the download on the setup page.
- **Transcribe batch completion** uses a 15-second Wait loop in Step Functions (3 small Lambdas: start, status, collect).
- **Polly speaks Hindi only** (Kajal). Other languages show questions as text.
- **Python dependencies** are built without Docker: `pip --platform manylinux2014_x86_64 --only-binary=:all:`.

---

## 12. AI tools used (for the writeup)

- **Claude Code** (Anthropic, Claude Opus): planning, design spec, and writing most of the code and tests.
- **Amazon Bedrock Nova** and **Strands Agents**: inside the product (live notes, video understanding, recipe writing, photo compare).
- **MediaPipe EfficientDet-Lite0**: in-browser object detection.

*Add any other AI tools used by the team before submitting.*
