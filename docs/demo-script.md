# Demo video script (60-75 seconds) and submission checklist

## Before you record

1. Start the app: `npm run dev` in `switchwise/`, open http://127.0.0.1:5173.
2. Check the API: http://127.0.0.1:8787/api/health should show the Nebius model and Monid as configured.
3. Set browser zoom to 100%, window about 1440 wide. Pick light mode for the recording (it reads best on video).
4. Have one plan already loaded once, so the model is warm. Then reload for a clean take.
5. Record with Loom (free) or Windows Game Bar (Win + G). Cap 720p or 1080p.
6. If a screen is slow, don't cut it: showing the stream drawing in is the point.

## Script (spoken lines in quotes)

| Time | On screen | Say |
|---|---|---|
| 0-6s | Landing page, slow scroll | "In Nigeria the light can be off for hours a day. Most families guess whether to buy fuel, cut appliances or go solar. Switchwise answers that with numbers." |
| 6-10s | Click **Plan your power** | "No account. Three short groups of questions." |
| 10-18s | Form: tap the sample household, show state/band and outage hours, generator and petrol price | "Your tariff band, hours without light, generator and pump price, and what runs when the light goes." |
| 18-24s | Plan page appears; highlight the monthly total | "One honest number: your grid bill plus what you really spend on fuel." |
| 24-32s | OpenUI reading streams in, cards appear one by one | "OpenUI is drawing your reading live. The model never calculates. It only lays out numbers the engine already made, and every screen is checked so it can't invent a price." |
| 32-42s | Tap **Fuel goes up 20%**; the OpenUI now/then screen streams in | "Now the real question: what if? Tap fuel goes up twenty percent. OpenUI draws now versus then in seconds." |
| 42-46s | Tap **Keep this plan** | "Keep it, or undo." |
| 46-56s | Fuel price check section: Monid results load, show the price with its story and date | "Monid checks recent Nigerian fuel-price news for your city. Here's a story saying fuel is a certain price per litre, with its date." |
| 56-60s | Tap **Use this price**; the total updates | "One tap, and your plan recalculates with today's price. Nothing changes without you." |
| 60-70s | Scroll back to the top; close on the logo | "Switchwise. Tell us what you power. Get today's cheapest, safest way to run it. Built with OpenUI and Monid." |

Keep it under 75 seconds. Judges watch many demos.

## After recording

1. Upload to YouTube (Unlisted is fine) or Loom; copy the link.
2. Commit and push to your GitHub repo (you own Git).
3. On https://www.burnthechat.com/ (signed in as the same account that saved the first entry), open your entry ("Make another entry" / edit) and fill:
   - **Name** and **one line** on what it does.
   - **Track: Application.**
   - **Repo link:** https://github.com/Agent0xsophia/switchwise
   - **Demo video:** the link from step 1.
   - **Best Use of Monid:** select it. The demo must show Monid working (it does: the fuel price check and "Use this price").
   - **Leaderboard:** keep it selected if you want the Hottest Build (most upvotes) prize.
   - Live link is optional; a video is enough.
4. Post **publicly** on X and/or LinkedIn, tagging **@openuidev** (or OpenUI) and including the project link. A live post is required: your entry only counts once it is verified. Use the same project link as the entry.

   > Nigerian power costs are a guessing game: grid band + petrol + outages. Switchwise turns it into one honest monthly number, lets you tap "what if fuel goes up 20%" and have OpenUI draw the comparison live, and checks real fuel-price news through Monid. Model never calculates; the engine does, and every screen is validated. Built for the @openuidev Buildathon. [video link] [repo link]

5. Finish before **Dec 20** closes (PT; that is early morning Dec 21 Lagos time). Voting closes **Dec 21**, winners are announced **Dec 22**. You can edit the entry until close, but changing the repo link means a new post and a new review.
