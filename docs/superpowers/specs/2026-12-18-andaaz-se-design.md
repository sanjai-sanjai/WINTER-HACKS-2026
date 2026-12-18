# Andaaz Se (with Annapurna, the AI recipe keeper): Design

*Winter Hacks 2026 (WeMakeDevs × AWS Builder Center). Written Fri 18 Dec 2026. Deadline: Sun 20 Dec, 11:59 PM IST. Target: submit by 8 PM.*

## Intent

Family recipes are lost because they live in grandma's hands and memory: "thoda sa", "andaaz se", "jab tak ho jaye". Even when families film her cooking, a long, shaky video doesn't teach a beginner how to cook the dish.

**Andaaz Se** puts an AI companion, **Annapurna** (named after the giver of food), in the kitchen while grandma cooks. Annapurna watches, listens, takes notes, and asks questions where something is unclear instead of guessing. She turns the session into a recipe book that looks real. Later, she guides the grandchild through cooking it, step by step, on camera.

**USP:** *Other apps write down Nani's recipe. Andaaz Se teaches you to cook it like her.*

**Who it's for:** young Indians (students, people working in other cities) who want to keep and cook their family's dishes, especially winter dishes like gajar ka halwa.

**Why:** to win Winter Hacks and, above all, land one of the top-10 Amazon fast-track interviews. Judges see only a demo video under 3 minutes plus the repo and writeup. So the flagship moments must work for real on video, and the AWS architecture must be shown working.

## Team and process constraint

The user (with Claude) builds the whole app. Teammates may help later with testing or polish. So the code must be split into **independent feature modules** with a written API contract and a **mock mode**: the UI runs on fake data without AWS, so teammates can work on any screen alone.

## The user flow

1. **Home:** a beautiful animated landing page (Annapurna's character, warm winter and kitchen theme). The navigation bar has **Home · Record · Saved Recipes**, plus a **language switcher** at the top. Mobile-first.
2. **Record setup:** before recording, the user enters the dish name, who is teaching (name, relation, e.g. "Nani"), and the teacher's photo (taken or uploaded), and picks the spoken language.
3. **Record (the wow screen):**
   - The full camera view is recorded.
   - **Live outlines:** a deep-learning model running in the browser draws coloured outlines and boxes with labels on objects it detects (bowl, pan, spoon, knife, some vegetables).
   - **Annapurna** is animated, top-left. She reacts with idle, listening, noticing and asking moods.
   - **Live notes** sit below her, in a nice card list. New notes slide in one by one as Annapurna notices things ("2 tbsp ghee", "carrots grated fine", "low flame").
   - **Interactive questions:** when there's silence or a knowledge gap, Annapurna asks a question, shown as a speech bubble and spoken aloud (e.g. "Nani, how long on low flame?"). Grandma's spoken answer is captured and becomes a note.
   - Annapurna also names the exact ingredients she sees ("ghee", "grated carrot") as chips on screen.
4. **Stop:** the video uploads and full analysis runs. A **"Recipe knowledge updated ✨"** moment shows the pipeline progress, then a "View recipe" button.
5. **Saved Recipes:** cards with the dish image, dish name and who taught it.
6. **Recipe page:** dish image, description, and who told this recipe (name, relation, photo). Two big buttons:
   - **📖 View recipe note:** looks like a real recipe book (paper texture, handwritten-style headings, page-like layout). It has ingredients with estimated quantities labeled as estimates, numbered steps with the **photo captured from the video at that step**, a "watch this step" clip, and grandma's original words in quotes. Points that are still unclear show as "Ask Nani later", where answers can be typed in to update the recipe.
   - **👩‍🍳 Let's start cooking:** opens the camera with Annapurna guiding step by step from the saved recipe. She reads each step aloud. The user taps Next or says "next". A **"Does mine look right?"** button compares the user's pan with grandma's photo for that step and gives short advice ("Not yet. Hers is darker brown. Cook 3–4 more minutes."). Live outlines show here too.
7. **Language:** the switcher changes the UI and the recipe content instantly to any Indian language Amazon Translate supports (Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi, Tamil, Telugu, Urdu, and others it supports). Translated recipes are cached, so switching back is instant.
8. **Responsive:** every screen works on a phone. Recording and cooking on a phone is the main case.

## Goals, in build-priority order (if time runs short, cut from the bottom)

1. App shell: Home, nav, routing, design system, mock mode.
2. Record screen with camera, live in-browser outlines, and the animated Annapurna plus notes panel.
3. Live Annapurna brain: live transcription, notes from AWS, and spoken questions. *(Builder's call: this moved ahead of the pipeline, because the one real family recording must capture the live AI.)*
4. Upload, then the post-recording pipeline, then a saved recipe, then the recipe page and recipe book with step photos.
5. Cook-along mode with "Does mine look right?".
6. Language switcher (UI strings plus recipe translation).
7. "Ask Nani later" typed answers that update the recipe.

## Non-goals

- Login or accounts. One shared demo space.
- Social, sharing, search, ratings.
- A native mobile app. A responsive web app only.
- Pixel-perfect live segmentation of every Indian ingredient. Live outlines cover what in-browser models know; exact ingredient names come from Bedrock.
- Spoken questions in every language. Polly speaks Hindi and Indian English. Other languages show questions as text.

## Anti-goals (these count as failure even if it technically works)

- Fake "live AI" that is pre-scripted. Everything on screen must really come from the models.
- Silently inventing exact quantities. Estimates are labeled, and gaps become questions.
- A demo built on stock or downloaded video. The demo is a real family recording.
- Breaking hackathon rules: no code before 17 Dec, AWS visibly shown in the demo video, and AI tools listed in the writeup.
- A pretty UI that breaks on a phone.

## Constraints

- **Time:** about 2.5 days. Goals 1–3 must be solid before 4–7 get attention.
- **AWS account:** not created yet. The user must create it, set a billing alarm, and enable Bedrock model access. Until then, build everything that needs no AWS (goals 1–2 and the UI in mock mode).
- **Region:** ap-south-1 (Mumbai) by default. If a needed Bedrock model or feature (e.g. Nova video input) isn't there, use the nearest region that has it, for Bedrock and its S3 input only.
- **Budget:** free credits. No always-on servers or GPUs. Live Bedrock calls are rate-limited (about one every 5–8 seconds while recording).
- **Recorded video:** 5–10 minutes. Phone browsers produce WebM or MP4.
- **Recording schedule (builder's call):** a short test clip (anyone making chai while talking) as soon as the record screen works. The **real family recording happens once, with the full live app, on Saturday evening (Sunday morning at the latest)**, so it captures Annapurna live. The fallback, if the live brain isn't ready, is to record with outlines and notes only.
- **Every recording makes a new recipe (builder's call).** No merging into existing recipes. "Recipe knowledge updated" means the new recipe was built and saved.
- **Who builds what (user's decision):** the user and Claude build **everything**, including the language switcher, recipe-book styling, Saved Recipes polish, and the Let's start cooking screen. There's no planned teammate handoff, but feature modules and mock mode stay, so teammates can still help with testing or polish if needed.
- **Demo language (user's decision):** grandma speaks **Hindi mixed with English**. Transcribe (streaming and batch) uses hi-IN, with Hindi-English mixing handled. Polly speaks questions with a Hindi voice. Prompts and test clips are tuned for Hindi and Hinglish first.
- **Hackathon AWS rule:** an AWS open-source project or AWS services must be used and shown in the video. No specific tool (Kiro, Q, Builder Center post) is required.

## Approaches considered (for the live AI)

- **A: Hybrid (chosen).** Live outlines come from an in-browser deep-learning model (MediaPipe Tasks Vision / TensorFlow.js): instant, free, works on a phone. Live speech-to-text uses Amazon Transcribe Streaming. Every few seconds, Annapurna's brain sends one frame plus recent speech plus current notes to Amazon Bedrock (Nova) and gets back new notes, ingredient names, and an optional question, which Amazon Polly speaks. After recording, a Step Functions pipeline does the deep analysis.
- **B: All on AWS live, with a GPU segmentation model on SageMaker.** Rejected: lag over mobile internet, hourly GPU cost, and about a day of setup.
- **C: No live AI, analysis only after recording.** Rejected: it loses the flagship wow moment.

## The how (decided)

**Frontend:** React + Vite + TypeScript, Tailwind CSS, Framer Motion for animation, React Router. Mobile-first. Hosted on **AWS Amplify Hosting**. Feature folders: `home/`, `record/`, `recipes/`, `recipe-book/`, `cook/`, `i18n/`, with shared `components/` and an `api/` client that has a **mock implementation** behind one switch.

**Live layer (record and cook screens):**
- MediaPipe Object Detector in the browser draws coloured, labeled outlines on a canvas over the video.
- Amazon Transcribe Streaming from the browser for live captions, in the chosen language. Credentials come from a **Cognito Identity Pool guest role** allowed only to stream to Transcribe.
- The "observe" loop runs about every 6 seconds, or when silence lasts more than about 4 seconds. It sends a small JPEG frame, the transcript since the last call, and the current notes to `POST /live/observe`. That's a Lambda calling Bedrock Nova (Converse API), which returns `{ notes[], ingredients[], question? }`. At most one question every 30 seconds.
- Questions are spoken with **Amazon Polly** (Hindi or Indian English voice) through `POST /speak`.
- The browser records the whole session (MediaRecorder) and keeps the live notes and Q&A to send along at the end.

**After recording:**
1. The video uploads to **S3** via a presigned URL (multipart if large), along with the live notes, Q&A, teacher info and teacher photo.
2. A **Step Functions** "BuildRecipe" workflow runs, in parallel:
   - batch **Transcribe** on the full video (better accuracy than live), and
   - **Bedrock Nova** video understanding, which returns steps with timestamps and visual cues.
3. A **Strands Agents** Lambda merges the transcript, video steps, live notes and Q&A into the recipe: description, ingredients with estimates, steps with timestamps, original words, and remaining unclear points.
4. An **ffmpeg Lambda** grabs one frame per step plus the best "final dish" frame, saved to S3.
5. The recipe is saved to **DynamoDB** with status READY. The UI polls status to show pipeline progress.

**Recipe and cook-along APIs (API Gateway HTTP API → Python Lambdas):** list recipes, get a recipe, get a recipe translated (**Amazon Translate**, cached in DynamoDB), compare a photo for a step (Bedrock vision: user photo vs grandma's step frame), and submit "Ask Nani later" answers (re-run the agent and save a new version).

**Infrastructure:** **AWS SAM**, which is AWS open source. One template for the backend. Amplify for the frontend.

## Left to the builder

- Exact JSON schemas, prompts and Bedrock model IDs. Check model and region availability on day one; pick the smallest model that gives good results.
- Animation details and illustration style for Annapurna (Lottie, SVG or CSS), and recipe-book styling.
- Which MediaPipe model to use, and how to draw outlines (boxes vs soft contours).
- How Transcribe batch completion is detected.
- The README architecture diagram, writeup, and "working backwards" one-pager.

## Success looks like

- On a phone, recording shows live outlines, Annapurna's moving notes, and at least one sensible spoken question that grandma answers.
- After Stop, a recipe-book page appears with correct-looking steps and real photos from the video.
- Cook-along walks through the steps, and "Does mine look right?" gives believable feedback on a real pan.
- Switching to Tamil, Hindi or another language changes the page in about 1–2 seconds the first time, and instantly after that.
- It's deployed at a public Amplify URL. The demo video shows the Step Functions run, the S3 frames, and the DynamoDB item while it runs.
