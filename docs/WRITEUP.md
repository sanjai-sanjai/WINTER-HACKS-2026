# Andaaz Se: writeup

*Winter Hacks 2026 · WeMakeDevs × AWS Builder Center*
*Written the Amazon "Working Backwards" way: the customer first, then the press release, then the FAQ.*

**Live app:** https://main.d3947eo65y6nse.amplifyapp.com · **Video:** _add YouTube link_ · **Code:** _add GitHub link_

---

## 1. The customer

Riya is 21 and studies in Pune. Her Nani lives in Lucknow and makes gajar ka halwa every winter. Riya has filmed her cooking it three times. She still can't make it, because the videos say "thoda sa ghee" and "jab tak ho jaye", and the real knowledge is in what Nani *sees*: the colour of the carrots, how thick the milk has become.

*(Riya is a composite of us and our friends, not a real interviewee.)*

**Her problem, in one line:** *"I have Nani's recipe on video, and I still can't cook it like her."*

What makes it hard today:
- **No measurements.** Grandmothers cook *andaaz se*, by feel.
- **The knowledge is visual.** Words can't hold "cook till it looks like this".
- **Families live apart.** You can't stand next to her and watch.
- **Raw video doesn't help.** A 20-minute shaky clip is impossible to follow while cooking.
- **Time runs out.** When grandparents are gone, the taste goes with them.

Winter makes it sharper: gajar ka halwa, pinni and til laddoo come once a year, when families gather.

## 2. Press release

> **Andaaz Se turns Nani's cooking into a recipe the whole family can cook, in her own words**
>
> *India, 20 December 2026.* Today we're launching Andaaz Se, a free web app that keeps family recipes the way grandmothers actually cook them.
>
> You prop your phone in the kitchen and Nani cooks as she always does. Annapurna, the app's AI kitchen companion, watches and listens. She outlines what's on the stove, writes down every ingredient Nani names, notes the little things she does without thinking, and when something isn't clear she asks, out loud in Hindi, instead of guessing.
>
> A few minutes later the family has a recipe book. Every step has a photo from Nani's own video and a clip to watch. Her words sit under each step. Amounts she never measured get a sensible estimate, clearly marked. Anything still uncertain goes into "Ask Nani later", so the recipe gets better with every phone call.
>
> Then anyone can cook it. Annapurna walks you through each step; say "aage" to move on. Not sure? Tap "Does mine look right?" and she compares your pan with Nani's at the same moment. The whole recipe works in English and 10 Indian languages.
>
> "Other apps write down Nani's recipe," says the team behind it. "We wanted something that teaches you to cook it like her."
>
> Andaaz Se works in Chrome or Safari on any phone, with nothing to install. Try it at https://main.d3947eo65y6nse.amplifyapp.com.

## 3. How it works

**While Nani cooks**
- The browser draws live outlines with MediaPipe, so there's no lag and no server cost.
- Her voice streams to **Amazon Transcribe** (Hindi + English) through a **Cognito** guest identity.
- Every few seconds a camera frame plus her latest words go through **API Gateway → Lambda → Amazon Bedrock (Nova 2 Lite)**. Nova returns the ingredients it sees or hears, new notes, and a question when something is unclear.
- **Amazon Polly** (Kajal, Hindi voice) speaks the question aloud.
- The video uploads straight from the phone to **S3** with a presigned URL.

**After "Stop": an AWS Step Functions pipeline**
1. **Transcribe** writes the full transcript with timestamps, while **Nova** watches the whole video and finds the steps. These two run side by side.
2. A **Strands agent** on Nova writes the recipe from her words, the video steps and the live notes. It is told to use only what she said or showed.
3. A **Lambda with ffmpeg** cuts one photo per step into S3.
4. The recipe is saved in **DynamoDB**. Unmeasured amounts get a typical home estimate, marked as an estimate.

**Reading and cooking**
- **Amazon Translate** serves each recipe in 10 Indian languages, cached per language.
- "Does mine look right?" sends your photo and Nani's frame for that step to **Nova**, which says *looks right*, *not quite yet* or *gone a bit far*, and why.
- The app is hosted on **AWS Amplify**. Everything runs in **ap-south-1 (Mumbai)**.

Architecture diagram: [docs/demo/architecture.svg](demo/architecture.svg)

## 4. FAQ

### For families

**Does Nani need to do anything special?**
No. She cooks and talks as usual. It helps if the phone can see the pan and she says amounts out loud when she knows them.

**What if she speaks only Hindi, or mixes Hindi and English?**
That's what it's built for. Live listening and Annapurna's spoken questions work in Hindi and Indian English. Her words are kept as she said them.

**What if she never says an amount?**
Annapurna gives a typical home amount, tags it **Estimate**, and usually adds a question to "Ask Nani later". She never presents a guess as fact.

**Can I read it in my language?**
Yes: English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Punjabi, Tamil, Telugu and Urdu.

**What if the recording goes wrong?**
If the video shows no cooking, the app says what to do: keep the camera on the pan and stove, then record again. It doesn't show a vague error.

### For judges and builders

**Why not just transcribe the audio?**
Because the knowledge is visual. That's why we use video understanding (Nova), photos per step, a clip per step, and a live comparison of your pan with hers. A transcript alone gives you "thoda sa ghee" and nothing more.

**Why live AI during recording, not only after?**
You only get one take with Nani. If something is unclear, the only time to ask is while she's cooking. So Annapurna asks then.

**How do you stop the AI from making things up?**
- The recipe writer gets the transcript, the video steps and the live notes, and is told to use only those.
- Every estimate is labelled as one.
- Her original words are always shown next to the English instruction.
- Bad timestamps from the model are repaired rather than trusted.

**How much does it cost to run?**
Very little. Nova 2 Lite is one of Bedrock's cheapest models, the live outlines run free in the browser, and everything else is serverless and pay-per-use, so it costs almost nothing while no one is cooking.

**What was hardest?**
- **New-account Bedrock limits.** Bedrock quotas on our new AWS account were 0. A teammate's older account had working limits but was on the Free plan, which blocks Transcribe and Translate. So we split it: Bedrock and the main app run in one account, and a locked-down IAM role in the other account lends Transcribe and Translate to our Lambda only.
- **Nova and system prompts.** Nova 2 Lite ignored our system prompt whenever a video was attached, and replied with a description instead of steps. Every real recording failed until we found it. We now repeat the instructions inside the user message.
- **Strands structured output.** It sometimes skipped the tools and invented ingredients. We now give the agent the full context, validate its output, and fall back to plain JSON when needed.

**What's next?**
- Share recipes with family, and let Nani hear the recipe read back in her language.
- Merge several recordings of the same dish into one recipe.
- Offline recording for kitchens with weak internet.

## 5. Amazon Leadership Principles we leaned on

- **Customer Obsession.** Annapurna asks instead of guessing, marks every estimate, and keeps Nani's own words.
- **Bias for Action.** When our account couldn't use Bedrock, we didn't wait a day for support. We split the work across two accounts with a locked-down cross-account role, the same day.
- **Dive Deep.** "The recipe couldn't be built" turned out to be Nova ignoring system prompts when video is attached. We found it by replaying the real failed recordings, step by step.
- **Deliver Results.** Every real recording now becomes a saved recipe. There are 76 backend and 76 frontend tests, and a live link.

## AI tools we used

**Inside the product**
| Tool | Used for |
|---|---|
| Amazon Bedrock: Amazon Nova 2 Lite | Live notes, ingredients and questions; finding steps in the full video; writing the recipe; "Does mine look right?" |
| Strands Agents (AWS open source) | The recipe-writing agent |
| Amazon Transcribe | Live and full transcripts, Hindi + English |
| Amazon Polly | Annapurna's Hindi voice |
| Amazon Translate | Recipes in 10 Indian languages |
| MediaPipe Object Detector (EfficientDet-Lite0) | Live outlines in the browser |

**To build it**
| Tool | Used for |
|---|---|
| Claude Code (Claude Opus 5.5) | Brainstorming, design doc, build plan, frontend and backend code, tests, debugging, AWS deployment, demo script, README and this writeup |
| Amazon Nova 2 Lite (via a build script) | Translating the app's own button and screen text into 10 Indian languages, reviewed by hand |
| ChatGPT image generation | UI mockups used as the design reference, and the Annapurna and dish artwork cut from them _(team: confirm or correct this line)_ |
