# Andaaz Se

**Other apps write down Nani's recipe. Andaaz Se teaches you to cook it like her.**

> Built for **Winter Hacks 2026** (WeMakeDevs × AWS Builder Center) · Region: `ap-south-1` (Mumbai)

[![Live App](https://img.shields.io/badge/Live_App-AWS_Amplify-FF9900?style=flat-square&logo=awsamplify&logoColor=white)](https://main.d3947eo65y6nse.amplifyapp.com)
[![Built on AWS](https://img.shields.io/badge/Built_on-AWS_Serverless-232F3E?style=flat-square&logo=amazonaws&logoColor=white)](#aws-architecture)
[![Writeup](https://img.shields.io/badge/Docs-Working_Backwards-4B32C3?style=flat-square)](docs/WRITEUP.md)

- **Live Demo:** https://main.d3947eo65y6nse.amplifyapp.com *(open on a mobile browser for live camera & voice)*
- **Architecture & Product Writeup:** [docs/WRITEUP.md](docs/WRITEUP.md)

---

## What It Does

Grandmothers cook *andaaz se* ("by feel")—*"thoda sa ghee"*, *"jab tak ho jaye"*. **Annapurna**, our AI kitchen companion, watches and listens once so anyone in the family can cook the dish later:

1. **Live Kitchen Capture** — In-browser MediaPipe outlines the pan and ingredients while Amazon Transcribe Streaming listens to Hindi + English. Amazon Bedrock (Nova 2 Lite) logs ingredients and cooking notes, and Amazon Polly asks clarifying questions out loud in Hindi when something is unclear.
2. **Serverless Recipe Pipeline** — On stop, AWS Step Functions runs Transcribe and Nova 2 Lite video analysis in parallel, orchestrates a **Strands Agent** to write the recipe without hallucinating quantities, and uses an `ffmpeg` Lambda to cut a step photo and video clip for every step.
3. **Interactive Cook-Along** — Step-by-step voice navigation (*"aage"* / *"next"*), a prep checklist, **Ask Nani later** for follow-up answers, and **Does mine look right?** to compare your pan against Nani's frame at that exact step.
4. **11 Indian Languages** — Instant UI + recipe translation via Amazon Translate (`en`, `hi`, `bn`, `gu`, `kn`, `ml`, `mr`, `pa`, `ta`, `te`, `ur`).

---

## AWS Architecture

![Andaaz Se architecture on AWS](docs/architecture.svg)

| AWS Service | Role in Andaaz Se |
|---|---|
| **AWS Amplify** | Hosts the React 19 + Vite frontend |
| **Amazon API Gateway** | HTTP API for recipes, live observe, Polly speech, photo compare, and Q&A |
| **AWS Lambda** (Python 3.12) | 16 serverless functions powering the API and Step Functions stages |
| **Amazon Bedrock (Nova 2 Lite)** | Multimodal live kitchen notes, full-video step detection, and pan comparison |
| **Strands Agents** | Grounded recipe synthesis from transcript, video timestamps, and live notes |
| **AWS Step Functions** | Orchestrates parallel Transcribe + video analysis → Strands writer → `ffmpeg` frames → DynamoDB |
| **Amazon Transcribe & Polly** | Real-time Hindi/English streaming + batch transcription; Kajal Hindi neural voice |
| **Amazon Translate** | On-demand recipe translation across 10 Indian languages (cached in DynamoDB) |
| **Amazon S3 & DynamoDB** | Direct-to-S3 presigned video uploads, step frames, recipes, and cached translations |
| **Amazon Cognito** | Unauthenticated guest credentials for browser-to-Transcribe WebSocket streaming |

---

## Repository Structure

```text
├── frontend/                  # React 19, TypeScript, Vite, Tailwind CSS, MediaPipe
│   ├── public/                # App artwork and icons
│   └── src/
│       ├── api/               # Typed HTTP & offline mock clients
│       ├── annapurna/         # Animated Annapurna avatar & moods
│       ├── cook/              # Prep checklist, cook-along, voice commands, pan compare
│       ├── home/              # Landing & onboarding experience
│       ├── i18n/              # 11 language packs & switcher
│       ├── live/              # Transcribe streaming, observe loop, Polly playback
│       ├── recipe-book/       # Recipe book view & "Ask Nani later"
│       ├── recipes/           # Saved recipes & live pipeline progress tracker
│       ├── record/            # Camera setup, recording & live notes UI
│       └── vision/            # Client-side MediaPipe object detection & segmentation
├── backend/                   # AWS SAM application (Python 3.12)
│   ├── template.yaml          # Main stack: API Gateway, Lambdas, Step Functions, S3, DynamoDB
│   ├── speech/template.yaml   # Speech stack: Cognito Identity Pool & cross-account role
│   ├── statemachine/          # Step Functions state machine (pipeline.asl.json)
│   ├── scripts/               # Dependency packaging (build_deps.sh) & UI translation helper
│   ├── src/
│   │   ├── api/               # API handlers (recipes, live, compare, answers, translate)
│   │   ├── pipeline/          # Pipeline handlers (transcribe, analyze_video, build_recipe, extract_frames, finalize)
│   │   └── common/            # Bedrock, S3, DynamoDB, and JSON repair utilities
│   └── tests/                 # pytest unit & integration suite
└── docs/
    ├── architecture.svg       # System architecture diagram
    └── WRITEUP.md             # Working Backwards product & engineering writeup
```

---

## Download & Run Guide

### 1. Clone the repository

```bash
git clone https://github.com/sanjai-sanjai/WINTER-HACKS-2026.git
cd WINTER-HACKS-2026
```

### 2. Run the Frontend

**Option A — Offline Mock Mode (no AWS account required):**

```bash
cd frontend
npm install
echo VITE_API_MODE=mock > .env.mock
npm run dev -- --mode mock
```

**Option B — Connect to your deployed AWS backend:**

```bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local with VITE_API_URL and VITE_IDENTITY_POOL_ID from your SAM outputs
npm run dev
```

> To test camera & microphone on a phone over local Wi-Fi, run `npm run dev:phone` (serves over local HTTPS).

### 3. Deploy the Backend (AWS SAM)

Prerequisites: **AWS CLI**, **AWS SAM CLI**, **Python 3.12**, and Bedrock access to `global.amazon.nova-2-lite-v1:0` in `ap-south-1`.

```bash
cd backend
python -m venv .venv
# On Windows PowerShell: .venv\Scripts\Activate.ps1
# On macOS/Linux:        source .venv/bin/activate
pip install -r requirements.txt pytest boto3
bash scripts/build_deps.sh
sam deploy
```

### 4. Run Tests

```bash
# Frontend (83 tests)
cd frontend && npm test

# Backend (79 tests)
cd backend && .venv/Scripts/python -m pytest -q
```

---

## AI Tools Disclosure

- **In the product:** Amazon Bedrock (Nova 2 Lite), Strands Agents, Amazon Transcribe, Amazon Polly, Amazon Translate, MediaPipe (`EfficientDet-Lite0`).
- **During development:** AI coding assistants for scaffolding, tests, and documentation (see [docs/WRITEUP.md](docs/WRITEUP.md#ai-tools-we-used)).
