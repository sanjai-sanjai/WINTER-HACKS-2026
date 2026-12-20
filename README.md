# Andaaz Se

**Other apps write down Nani's recipe. Andaaz Se teaches you to cook it like her.**

Built for **Winter Hacks 2026** (WeMakeDevs × AWS Builder Center), 17–20 Dec 2026.

- **Live app:** https://main.d3947eo65y6nse.amplifyapp.com (best on a phone, in Chrome or Safari)
- **Demo video:** _add YouTube link_
- **Writeup:** [docs/WRITEUP.md](docs/WRITEUP.md)

---

## The problem

Indian grandmothers cook *andaaz se*, by feel. "Thoda sa ghee." "Jab tak ho jaye." The real recipe lives in their hands and eyes: the colour of the carrots, how thick the milk gets. Their grandchildren live in hostels and other cities. They have hours of video on their phones and still can't cook the dish. And one day there is no one left to ask.

## What Andaaz Se does

An AI kitchen companion called **Annapurna** (named after the goddess who feeds everyone) watches Nani cook once, and turns it into a recipe anyone in the family can follow.

1. **Record.** Nani cooks the way she always does. Annapurna:
   - draws live outlines around the kadhai, bowls and vegetables;
   - listens to her Hindi + English, and adds ingredients to a live list as she names them;
   - writes notes on what she does ("roast the cashews first");
   - asks a question out loud in Hindi when Nani goes quiet or something is unclear, instead of guessing.
2. **Preserve.** When recording stops, AWS goes through the whole video and writes a **recipe book**:
   - every step has a photo cut from her video, and a "Watch this step" clip;
   - her own words stay under each ingredient and step;
   - amounts she never said get a sensible home amount, clearly tagged **Estimate**;
   - anything uncertain goes into **Ask Nani later**. Type in her answer and the recipe updates.
3. **Cook again.** A prep checklist, then a step-by-step cook-along:
   - say "next" or "aage" to move on;
   - tap **Does mine look right?** and Annapurna compares your pan with Nani's at the same step.
4. **Any language.** The app and every recipe switch between English and 10 Indian languages: Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi, Tamil, Telugu and Urdu.

## Architecture

![Andaaz Se architecture on AWS](docs/demo/architecture.svg)

Everything runs in **ap-south-1 (Mumbai)**.

| AWS service | What it does in Andaaz Se |
|---|---|
| **AWS Amplify** | Hosts the React web app |
| **Amazon API Gateway** (HTTP API) | One API for the app: recipes, live observe, speak, compare, answers |
| **AWS Lambda** (Python 3.12) | 16 functions: the API and every pipeline step |
| **Amazon Bedrock**, Nova 2 Lite | Live: names ingredients, writes notes and asks questions from a camera frame plus her latest words. After: watches the full video to find steps. Cook-along: compares your pan with hers |
| **Strands Agents** on Bedrock | Writes the final recipe from her words, the video steps and the live notes, without inventing ingredients |
| **Amazon Transcribe** | Streaming during recording (browser, via a Cognito guest identity), then a full timestamped transcript after |
| **Amazon Polly** (Kajal, Hindi) | Annapurna's voice |
| **Amazon Translate** | Recipes in 10 Indian languages, cached per language |
| **AWS Step Functions** | The pipeline: Transcribe and video analysis side by side → write recipe → cut step photos → save |
| **Amazon S3** | Videos (uploaded straight from the phone with presigned URLs), step photos, transcripts |
| **Amazon DynamoDB** | Recipes, live notes, answers, translations |
| **Amazon Cognito** | Guest identity so the browser can stream audio to Transcribe |

In the browser, **MediaPipe** (EfficientDet-Lite0) draws the live outlines, so they appear instantly with no server cost.

### The pipeline

```
Stop recording
  └─ Step Functions: andaaz-pipeline
       ├─ ListenAndWatch (parallel)
       │    ├─ Transcribe: full transcript with timestamps
       │    └─ AnalyzeVideo: Nova 2 Lite watches the video, returns steps with times
       ├─ WriteRecipe: Strands agent on Nova writes ingredients, steps, estimates, open questions
       ├─ ExtractFrames: Lambda + ffmpeg cuts one photo per step into S3
       └─ Finalize: recipe saved to DynamoDB, status READY
            (any failure → MarkFailed with a plain-English message for the cook)
```

## Repository layout

```
frontend/              React 19 + Vite + TypeScript + Tailwind + Framer Motion
  src/home/            Home page and Annapurna
  src/record/          Setup, camera, live recording screen
  src/live/            Live notes, ingredients, questions, speech streaming
  src/vision/          MediaPipe object outlines
  src/recipes/         Processing, saved recipes, recipe page
  src/recipe-book/     Recipe book and Ask Nani later
  src/cook/            Prep checklist, cook-along, voice commands, finish page
  src/i18n/            Language switcher and 11 language files
  src/api/             HTTP client and an offline mock client
backend/
  template.yaml        SAM stack: API, Lambdas, Step Functions, S3, DynamoDB
  speech/template.yaml Speech stack: Transcribe/Translate role + Cognito identity pool
  statemachine/        Step Functions definition
  src/api/             API Lambdas (recipes, live, compare, answers, translate)
  src/pipeline/        Pipeline Lambdas (transcribe, analyze_video, build_recipe, extract_frames, finalize)
  src/common/          Bedrock, AWS clients, JSON helpers
  tests/               pytest suite
docs/                  Design, plan, demo script, architecture diagram, writeup
```

## Run it

### Frontend only, with sample data (no AWS needed)

```bash
cd frontend
npm install
echo VITE_API_MODE=mock > .env.mock
npm run dev -- --mode mock
```

Open the printed URL. All screens work with sample recipes.

### Frontend against a real backend

Copy `frontend/.env.example` to `frontend/.env.local` and fill in the API URL and Cognito identity pool ID from the stack outputs, then run `npm run dev`. To test the camera on a phone over your local network, run `npm run dev:phone` (HTTPS).

### Deploy the backend

Needs the AWS CLI, the SAM CLI and Python 3.12. Bedrock access to `global.amazon.nova-2-lite-v1:0` is needed in the account that runs the main stack.

```bash
cd backend
python -m venv .venv && .venv/Scripts/pip install -r requirements.txt pytest boto3
bash scripts/build_deps.sh          # packages Linux wheels into build/, no Docker
sam deploy                          # settings in samconfig.toml
```

The main stack takes two parameters:
- `SpeechRoleArn`: the role from `speech/template.yaml`.
- `FfmpegLayerArn`: a Lambda layer with a static ffmpeg binary at `/opt/bin/ffmpeg`.

During the hackathon, Transcribe and Translate ran in a second AWS account, because the main account's plan blocked them. `speech/template.yaml` creates a role there that only the main stack's Lambda role can assume. In a single account you can deploy both stacks side by side.

### Tests

```bash
cd backend && .venv/Scripts/python -m pytest -q     # 76 tests
cd frontend && npm test                             # 76 tests
```

## Team

_Add team names and roles._

## AI tools used

See the full disclosure in [docs/WRITEUP.md](docs/WRITEUP.md#ai-tools-we-used). In short:
- **Inside the product:** Amazon Bedrock (Nova 2 Lite), Strands Agents, Amazon Transcribe, Amazon Polly, Amazon Translate, MediaPipe.
- **To build it:** Claude Code (Claude Opus 5.5) for planning, code, tests, debugging and docs.
