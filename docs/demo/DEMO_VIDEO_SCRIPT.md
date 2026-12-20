# Andaaz Se — demo video script

**Length:** 2:50 (YouTube limit is under 3:00, so keep 10 seconds spare)
**Judged on:** Idea and impact · Built on AWS · Design and usability · Working execution · Demo video
**Rule to remember:** the judges only see this video. If it isn't on screen, it didn't happen. AWS has to be seen *working*, not just named.

How to read this script:
- **SCREEN** is what the viewer sees.
- **SAY** is your voice-over. Read it slowly, like you're telling a friend. About 145 words a minute.
- Times are targets. If a part runs long, cut words, not screens.

---

## Part 1 — The person and the problem (0:00 – 0:22)

**SCREEN:** Real footage of Nani (or Mom) cooking gajar ka halwa. Close-up of her hand dropping ghee into the kadhai with no spoon. Then her face, smiling, talking.

**SAY:**
> "This is my Nani. She has made gajar ka halwa every winter for forty years, and she has never measured anything.
> When I ask her how much ghee, she says 'thoda sa'. How long? 'Jab tak ho jaye.' *Andaaz se.*
> I have hours of her on my phone. I still can't cook it like her. And one day, I won't be able to ask."

*(Change "forty years" to whatever is true for her. Keep the last line, and pause after it.)*

**On-screen text (last 3 seconds):**
`Family recipes live in Nani's hands, not on paper.`

---

## Part 2 — Meet Annapurna (0:22 – 0:32)

**SCREEN:** Open the live app on your phone (screen recording). Home page: "Keep the taste of home." Annapurna is animated. Tap **Record a family recipe**.

**SAY:**
> "So we built Andaaz Se. It has a kitchen helper called Annapurna, named after the goddess who feeds everyone.
> Her job is simple: watch Nani cook once, and turn it into a recipe anyone in the family can follow."

---

## Part 3 — Setting up (0:32 – 0:40)

**SCREEN:** "Let's capture a recipe." Type the dish name, Nani's name, pick **Grandmother**, add her photo. Camera and Microphone both show **Ready**. Tap **Start with Annapurna**.

**SAY:**
> "You add the dish, who's cooking, and her photo, because this recipe belongs to her."

---

## Part 4 — Recording live: the wow moment (0:40 – 1:12)

**SCREEN:** The live record screen. Film the pan, not her face. Make sure these are visible, one by one:
1. Coloured outlines appear around the kadhai, bowl and carrots.
2. Nani says "six to seven carrots" and the **Ingredients** panel adds *carrots* while she's still talking.
3. **Live notes** list new lines, e.g. "Roast the cashews first".
4. She goes quiet. Annapurna asks a question **out loud in Hindi**, and it shows on screen.
5. Nani answers. Tap **Stop recording**.

**SAY** (talk over it, keep her audio low underneath):
> "Now Nani just cooks, the way she always does.
> Annapurna is watching the pan. Those outlines are her seeing what's on the stove.
> She's also listening. When Nani says 'six to seven carrots', it goes straight into the ingredients list.
> Little things she does without thinking, like roasting the cashews first, become notes.
> And when something isn't clear, Annapurna doesn't guess. She asks."

*(Pause and let the viewer hear Annapurna's question and Nani's answer. That 4-second exchange is the best moment in the video.)*

---

## Part 5 — Building the recipe (1:12 – 1:20)

**SCREEN:** "Turning memories into recipes." The stages tick: Listening → Understanding → Writing the recipe → Collecting step photos → **Recipe knowledge updated ✨**.

*(This really takes about 3 to 4 minutes. Cut the wait in editing. Add a small "3 minutes later" label so nobody thinks you're hiding it.)*

**SAY:**
> "After she stops, Annapurna goes through the whole video again, listens to every word, and writes the recipe."

---

## Part 6 — The recipe book (1:20 – 1:45)

**SCREEN:**
1. **Recipes** tab: "My family recipes", with the halwa card and Nani's photo. Tap it.
2. Recipe page: dish photo, "Who told this recipe", the story. Tap **Read recipe book**.
3. **Method** tab: Step 1 with the photo from her video. Tap **Watch this step** and her clip plays.
4. Scroll to the quote card: *Nani's original words*.
5. **Ingredients** tab: "milk · about 1 litre" with the **Estimate** tag.
6. Scroll to **Ask Nani later**.

**SAY:**
> "Here it is. Every step has a real photo from her video, so 'cook till it looks right' finally means something. Tap a step and you see her doing it.
> Her own words stay under each step, because they're the best part.
> Where she never gave an amount, Annapurna gives a sensible one and marks it as an estimate.
> And anything she wasn't sure about goes into 'Ask Nani later', so the recipe gets better every time you call her."

---

## Part 7 — Any Indian language (1:45 – 1:52)

**SCREEN:** Tap the globe at the top. Choose **தமிழ்** (Tamil). The whole recipe changes. Switch to **हिन्दी**. Then back to English.

**SAY:**
> "Families are spread across India, so the whole app switches between ten Indian languages."

---

## Part 8 — Cooking it yourself (1:52 – 2:12)

**SCREEN:**
1. Tap **Start cooking**. "Before we start cooking": tick off a few ingredients. Tap **Start cook-along**.
2. Step card with Annapurna speaking. Say **"aage"** out loud and it moves to the next step.
3. Point the camera at your pan. Tap **Does mine look right?** The verdict shows, e.g. "Not quite yet".
4. Tap **Finish**: "You made a little piece of home."

**SAY:**
> "Then it's my turn. Annapurna walks me through each step. I just say 'aage' when I'm ready.
> And when I'm not sure, I ask: does mine look right? She compares my pan with Nani's, and tells me honestly."

---

## Part 9 — Where AWS fits (2:12 – 2:40)

**SCREEN:** Show `architecture.svg` (in this folder) for 8 seconds. Then switch to the AWS console, Mumbai region, **while a recording is processing**:
1. **Step Functions** → `andaaz-pipeline` → the run's graph, with steps turning green.
2. **Lambda** → search `WriteRecipeFn` (or `AnalyzeVideoFn`) → Monitor → View CloudWatch logs → the log from this run.
3. **DynamoDB** → `RecipesTable` → Explore items → the new recipe with its steps.
4. **S3** → the media bucket → `frames/` folder with the step photos.

**SAY:**
> "Everything runs on AWS in Mumbai.
> While recording, the browser streams Nani's voice to Amazon Transcribe, and every few seconds a frame goes to Amazon Bedrock. Nova 2 Lite spots ingredients and writes notes. Amazon Polly gives Annapurna her Hindi voice.
> When she stops, Step Functions runs the pipeline: Transcribe, Nova watching the full video, and a Strands agent writing the recipe. Lambda pulls step photos, S3 keeps them, DynamoDB saves the recipe, and Amazon Translate handles the languages. It's all hosted on Amplify."

---

## Part 10 — Impact and team (2:40 – 2:52)

**SCREEN:** Side by side: Nani's halwa and yours. Then the end card:
`Andaaz Se — Nani's recipe, saved the way she cooks it.`
Live link + GitHub repo link + team names.

**SAY:**
> "Every family has a dish they're scared of losing. Andaaz Se keeps it the way she made it, in her own words.
> Next, we want families to share recipes with each other, and to let Nani hear the recipe read back in her own language.
> We're [team names]. Thank you."

---

## Before you record

**Phone and app**
- Use the live link on your phone: https://main.d3947eo65y6nse.amplifyapp.com
- Turn on Do Not Disturb, charge to 80%+, and clean the camera lens.
- Delete the old "pranavi" test recording so the Recipes page looks clean.
- Record the phone screen with the built-in screen recorder, and turn on **microphone audio** in its settings so Annapurna's voice is captured.

**The kitchen recording (Part 4)**
- Prop the phone so it sees the pan from above and slightly to the side. Good light from a window or tube light.
- Ask Nani to say quantities out loud in her own words: "six to seven carrots", "aadha litre doodh".
- Keep it 2 to 5 minutes. Short clips give fewer step photos; very long ones take longer to process.
- Do a full test run first. Only the second run is "the real one".

**The AWS part (Part 9)**
- Open these tabs before recording, all set to **Asia Pacific (Mumbai)**: Step Functions, Lambda, DynamoDB, S3.
- Start a recording on the phone, stop it, then record the console while the run is still going. "While it runs" is what the judges asked for.
- Zoom the browser to 125% so text is readable in the video.

**Voice-over**
- Record the voice-over separately in a quiet room, phone close to your mouth. Read from this script, but say it your way. If a line feels stiff, change the words.
- Smile while you speak. It sounds warmer, honestly.
- Leave Nani's real voice in wherever she speaks. That is what makes this feel human.

**Editing (CapCut, Clipchamp or any editor)**
- Add captions for everything: many judges watch without sound, and Nani's Hindi needs English subtitles.
- Use soft background music at about 10% volume, and drop it entirely when Nani or Annapurna talks.
- Export 1080p. Upload to YouTube as **Unlisted**, then open the link in a private window to check it plays while signed out.
- Check the final length is **under 3:00**.

## Final check before submitting
- [ ] Video is under 3:00
- [ ] The problem is clear in the first 20 seconds
- [ ] One complete journey is shown: record → recipe → cook
- [ ] AWS console shown **while it runs** (Step Functions, Lambda, DynamoDB, S3)
- [ ] Architecture diagram on screen
- [ ] Captions on
- [ ] Opens in a private / signed-out window
- [ ] Live link and GitHub link in the video description
