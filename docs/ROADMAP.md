# Switchwise roadmap (proposal after the buildathon)

This is a proposal. Nothing below is built yet. The buildathon version stays free, key-free and private by default: plans live in the visitor's browser.

## The decision

We build for **households and small businesses from day one**. Households are the growth engine and stay free. Small businesses are the revenue engine and pay a small monthly fee per site. To keep that affordable for a small team, it is **one product with two faces**, not two products.

| | Households (free) | Small businesses (paid) |
|---|---|---|
| Same | Engine, plan screen, what-ifs, Monid signals, diary | Engine, plan screen, what-ifs, Monid signals, diary |
| Only theirs | Saved home, monthly bill-vs-fuel diary | Several sites, site templates (POS, freezer, cold room, clinic), printable monthly report, savings vs today's way |
| Pay | Nothing, ever | Per site, per month (price is a hypothesis to test) |
| Why they join | Honest number, cheaper way to run the home | Prove and cut the biggest running cost; a report for the owner or accountant |

## The one rule for everything

The engine stays the only calculator. AI and new data sources (Monid, partner quotes, live tariffs) can only **suggest inputs**, and a number enters a plan only after the user accepts it. This is what makes Switchwise trustworthy in a market full of guesses, and it is what partners will trust too.

## How we will know it works

We track four numbers from week 2 and review them every week. Without them we are guessing.

| Number | What it means | Target |
|---|---|---|
| Plans kept or adjusted after a what-if | The plan changed someone's mind | 30% of plans that use a what-if |
| Estimate vs real spend | We said ₦26,025; they spent ₦29,000. Why? | Median error under 15% after 3 diaries |
| Businesses that pay | Someone voted with money | 5 of 15 pilot businesses by week 12 |
| Weeks a user keeps coming back | The product is worth returning to | 25% of signed-in users in week 4 |

**When to stop and think (kill criteria).** If after 8 weeks fewer than 3 of 15 pilot businesses will pay even a small fee, we drop the business fee and keep the free tool plus partner leads. If fewer than 15% of what-if users keep or adjust a plan, the what-if is not landing, and we fix it before building anything new. In both cases we do not add features until we know why.

## Step 0: Launch properly (weeks 1-2)

- The Vercel site goes live with no keys; anyone who forks the repo can add their own key. The README says how.
- A short privacy note (NDPR): no accounts yet, plans stay in the browser, no personal data leaves it.
- A one-question feedback form ("Was this number close to your real spend?") and a Discord or WhatsApp channel for users.
- Count the four numbers above without personal data. Anonymised counts only.

## Step 1: The trust loop (weeks 1-6)

This comes first because every number rests on assumptions: running watts, fuel use per kWh, outage hours. The fastest way to become trusted is to compare our estimate with what the user actually spent.

- Optional sign-in (email link, no password). Without it everything works as today.
- **Power diary:** each month the user enters the bill and the fuel bought. Switchwise shows the gap, explains it in plain words ("your freezer ran 6 hours a day, not 4"), and improves its assumptions for that user.
- An **accuracy card**: "We estimated ₦26,025. You spent ₦29,000. The difference is mostly fuel: 11 litres more."
- Business version: the diary is per site, and the monthly report comes straight from it.

## Step 2: Two faces (weeks 3-8)

- Household profiles: saved home, appliance wattages from a nameplate photo (the user confirms the number), sharing a plan with a family member.
- **Business sites:** several locations under one owner, templates for common setups (POS shop, cold room, small clinic, phone-charging kiosk), staff adding appliances, and a one-page printable monthly report: spend, savings, what changed.
- Landlords and estates: one profile per flat, totals per building. This is the cheapest path into many households at once.

## Step 3: Monid as the price desk (weeks 4-10)

Monid stops being a demo and becomes the reason to come back. Every item is a suggestion with its source and date, and a plan changes only when the user taps it.

- **Band-change and tariff alerts:** NERC and DisCo announcements (band reclassification, tariff reviews) by email, with the user's plan if the change happens.
- **Fuel price by state:** daily petrol and diesel prices from the news, not just the national figure.
- **Solar equipment in naira:** panel, inverter and battery prices from the exchange rate and dealer listings, so solar payback is not a stale guess.
- **Generator deals:** when a found deal beats the plan's assumption, show it beside the generator option.

Guardrails: a cost cap per call, a cache, allow-listed read-only sources, no social posts as price evidence, and a visible source and date on every value. Track the monthly Monid spend against revenue; it must stay small.

## Step 4: Test payment (weeks 6-12)

- **Switchwise for Business**, per site per month. The price is a hypothesis (a small fee compared with what one month of fuel waste costs); the pilot decides it. 30 days free.
- **Paystack** first (cards, bank transfer, USSD, the rails Nigerian businesses use), **Flutterwave** as the second rail. Stripe only if we expand abroad.
- Billing only covers the business features. Safety advice (generator sizing, surge warning) is never paid.
- Pilot with 10-15 real businesses: cold rooms, pharmacies, POS shops, small clinics. We go in person, set up their profile, and come back a month later to compare the report with their real spend.

## Step 5: Partner money (weeks 8-16)

Once businesses use it, partners pay for what Switchwise knows:

- **Solar and installer leads:** a business that sees "you would save ₦X a month" is a warm lead. The partner pays for the lead or the job, disclosed on every offer.
- **Fuel marketers compared by price per litre delivered.** Monid collects the offers; the engine shows what each means for that site.
- **Checkout for partner services** (survey, installation, tune-up) through Paystack and Flutterwave, with a clear referral fee.
- **OpenUI for partners:** partners embed our engine's quote cards, drawn by OpenUI, in their own apps and websites through a small API. This is where OpenUI earns its place long after the event.

## Step 6: Channels and scale (weeks 14-24)

- **WhatsApp and Telegram:** the same plan as an OpenUI-rendered message (OpenUI channels). Many small businesses and many homes will never open a website, but they will tap a reply.
- **Prepaid meters:** the user enters top-ups instead of a bill; the engine handles prepaid tariffs.
- **Real solar yield:** city-level PVGIS data and a shading step, replacing planning factors.
- **Estate and cooperative dashboards:** building totals, shared generator costs split fairly.

## Not now (deliberately later)

- **A consumer subscription.** Households stay free. Partner money and business fees are the business.
- **Community benchmarks** ("homes like yours pay...") until we have enough real diary data. Labelled as synthetic until then.
- **Lending, credit scoring or holding customer money** beyond a paid booking.
- **Stripe** before we leave Nigeria.

## How we will work

One feature at a time, and at most two workstreams (one for households, one for businesses) running together. Every new feature must answer one of the four numbers above; if it does not, it waits. Every money figure on screen still shows its formula, source and date, and still comes from the engine, never from a model.
