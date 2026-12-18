# Winter Hacks 2026: Battle Brief

*Researched 17 Dec 2026. Sources are at the bottom.*

## The facts

| | |
|---|---|
| Organizer | WeMakeDevs with AWS Builder Center (Bharat Builds Tour, Event 03) |
| Window | **Thu 17 Dec, 8:00 AM IST to Sun 20 Dec, 11:59 PM IST.** The form closes at midnight and "Deadlines are strict." |
| Who can enter | University students in India, 18 or older. Online. Free. |
| Team | 1 to 4 people, from any college or city. Each member registers with their own account. One team per person. |
| Theme | **Winter and the festive season**: something that helps people get through winter, or makes a seasonal celebration better. |
| Prizes | AWS credits: 1st place $3,000, 2nd to 8th place $1,000 each. Everyone who submits gets a certificate. |
| Amazon fast-track | Up to 10 students from the top projects. **Only final-year (2027) and pre-final-year (2028) students.** The project replaces the screening round. The role is a 6-month internship or full-time. You don't need to win a prize to be picked, and winning one doesn't guarantee a pick. |
| Submission | (1) A **public** GitHub repo. (2) A **YouTube** video, public or unlisted, **under 3 minutes**, that opens when signed out. (3) A short writeup covering the problem, the build, and where AWS fits. **List every AI tool you used.** |
| Judging | Video only. No live demo, no call. |

## Rules that can get you disqualified

- **No code written before 8 AM, 17 Dec.** "Old projects do not count." A repo whose history doesn't match the event dates disqualifies the whole team. Start a fresh repo and commit often.
- AWS is **mandatory** to win, and the video must *show* AWS working. Naming it in the writeup isn't enough.
- Fake student status means disqualification and a possible ban.
- AI coding tools are allowed, but you must disclose them.
- Libraries, templates, and public APIs are fine. Only what you add during the event is judged.

## Do this today, before anything else

1. **Verify your student status on AWS Builder Center (SheerID).** For the fast-track, the rules say your status must be verified *"before the hackathon you enter"*, and some students get asked for extra documents. If you haven't done this yet, do it right now, then ask in the WeMakeDevs Discord whether a same-day verification still counts for the fast-track.
2. Check in on wemakedevs.org/aws/winter, and make sure each teammate is checked in.
3. Create an AWS account (new accounts get up to $200 in credits), apply on the Winter Hacks credits form, and **set a billing alarm**.
4. Join the Discord.

## Judging criteria, and what wins

Projects are scored on five things: **Idea and impact · Built on AWS · Design and usability · Working execution · Demo video**

What the organizers have said about past winners:
- "A small problem solved well beats a big one solved vaguely."
- "One feature that runs beats five that almost do."
- "Clean and obvious beats clever and confusing."
- "Would someone who isn't on your team know what to do with it?"

What earlier winners had in common (First Commit and Environmental Hacks):
- **One specific person with one specific pain**: Suraksha (an agentic companion for an aging parent), Beacon Night Shift (an on-call agent that fixes the 3 AM page by voice), WristHeat, Dhuaan ("a weather forecast for smoke"), Teesri Shikayat ("a tripwire for dirty tap water").
- **Indian context, memorable names.**
- **Deployed with a live link**: Amplify, Lambda function URLs, CloudFront, API Gateway in ap-south-1.
- **Agentic AI shows up a lot**, and solo builders won too (Beacon, Vayu, Teesri Shikayat).

## Recommended stack (fast to build, lots of AWS)

- **Brain:** Amazon Bedrock (Nova or Claude) with **Strands Agents**, which is AWS open source and listed by the organizers.
- **Backend:** Lambda + API Gateway (or a Lambda function URL), with DynamoDB for state.
- **Frontend:** a React or Next.js app hosted on **Amplify**.
- **Optional:** Polly and Transcribe for Hindi or regional-language voice, SNS or EventBridge Scheduler for alerts, S3 for media.
- **Region:** ap-south-1 (Mumbai).

## Four-day plan

| Day | Goal |
|---|---|
| **Thu 17** | Lock the idea within 2–3 hours. Create the repo with a first commit. Get a "hello world" path running end to end: UI → API Gateway → Lambda → Bedrock → back to the UI. Deploy it on Amplify **today**. |
| **Fri 18** | Build the single core feature properly. Add the real data source and the agent's tools. No new features after tonight. |
| **Sat 19** | Make it work end to end for the main user story. Polish the UI just enough that a stranger can use it. Show the link to someone who hasn't heard your pitch. Write the video script and record a first take. |
| **Sun 20** | Final video. README with an architecture diagram. Writeup, including the AI-tool disclosure. Check that the video opens while signed out. **Submit by 8 PM IST, not 11:59 PM.** |

## Demo video, under 3 minutes (this is your score)

- 0:00–0:20: the person and the problem. Make it human, with a real stat or a news headline.
- 0:20–1:50: a live walkthrough of the single main user journey.
- 1:50–2:30: "Where AWS fits": the architecture diagram, plus the AWS console showing Lambda logs, the DynamoDB table, and Bedrock calls *while it runs*.
- 2:30–2:55: impact, what's next, and the team.

## The Amazon angle

- Write the writeup the **Amazon "Working Backwards"** way: start from the customer, then add a short press-release-style summary and FAQ.
- Build a story for each Leadership Principle you hit: Customer Obsession, Bias for Action, Dive Deep, Deliver Results. The interview will dig into this project.
- After the 20th, if you're shortlisted, you go straight into Amazon's standard process, so keep practicing DSA.

## Sources

- https://www.wemakedevs.org/aws/winter
- https://www.wemakedevs.org/aws/winter/rules
- https://www.wemakedevs.org/aws/winter/judges
- https://www.wemakedevs.org/blogs/announcing-winter-hacks
- https://www.wemakedevs.org/aws/first-commit/projects
- https://www.wemakedevs.org/aws/env/projects
