# Switchwise

**Tell us what you power. Get today's cheapest, safest way to run it.**

Switchwise is a power-cost cockpit for Nigerian homes and small businesses. You answer three short groups of questions, with no sign-up, and get one honest monthly number for what power really costs you: the grid bill plus the fuel you really burn. You then tap a change, like "fuel goes up 20%", and OpenUI draws a now-versus-then screen from the engine's own numbers.

- **Live demo:** https://switchwise.vercel.app
- **Built for:** Burn The Chat, the OpenUI Buildathon. Application track, Best Use of Monid.

![Landing page](docs/screenshots/01-landing.png)

## The problem

Your grid bill is not your power bill. In Nigeria, the light can be off for hours a day, so most homes and small businesses run a generator on top of the grid. The real monthly cost is spread across a tariff band, a DisCo, litres of petrol or diesel at a price that changes every week, and hours of outage nobody counts. Most people guess whether to buy more fuel, drop the freezer, switch to diesel or go solar. Shops and clinics make the same guess with more money at stake.

The guess is expensive in both directions. People over-buy fuel and run the generator for small loads, or they under-plan and lose stock in a freezer or cold room. Tariff bands get reclassified and pump prices move, and nobody tells you what that means for your own month.

## The solution

Switchwise turns those inputs into one number you can trust, and then lets you test what changes it.

1. **Answer three short groups of questions** (no account). Start from a sample household or shop if you like.
   - Where power arrives: state, DisCo, tariff band, hours of outage.
   - Your backup: generator size, petrol or diesel, pump price.
   - What runs when the light goes: fridge, freezer, fans, lights, POS terminal and so on.

   ![Plan form](docs/screenshots/02-form.png)

2. **Get your plan.** One monthly total with a range, the split between grid and fuel, generator fit with a motor-surge warning, four options side by side, a fuel-price slider, battery sizing and a solar-payback reference. Every number shows its formula, source and date.

   ![Plan](docs/screenshots/03-plan.png)

3. **Tap a change and see it drawn.** "Fuel goes up 20%", "Four more hours without light", "Add a chest freezer", "Run on diesel instead". Each tap recalculates with the engine, and OpenUI draws a now-versus-then screen from those two engine results. Keep it, or undo it.

   ![What-if drawn by OpenUI](docs/screenshots/05-whatif.png)

4. **Get a plain-language reading.** OpenUI draws a short reading of the whole plan, streamed live while it arrives.

   ![OpenUI reading](docs/screenshots/04-reading.png)

5. **Check today's fuel price (Monid).** Monid searches recent Nigerian fuel-price news for your city. When a story names a price per litre, Switchwise suggests it with the story title and date. Nothing changes until you tap **Use this price**, and then the plan recalculates with it.

   ![Monid fuel price check](docs/screenshots/06-fuel-check.png)

In the demo video, Amaka, a Lagos household on Band B with 6 hours without light, gets ₦26,025 a month. "Fuel goes up 20%" adds ₦3,841 a month. Monid finds ₦1,053 per litre from Legit.ng, dated 18 December 2026, and one tap applies it for a new total of ₦25,306.

It works in light and dark mode, on phone and desktop:

<p><img src="docs/screenshots/07-mobile-landing.png" width="260" alt="Mobile landing, light mode"> <img src="docs/screenshots/08-mobile-plan.png" width="260" alt="Mobile plan, light mode"></p>

## Who built it

Built by Aje Oluwasun Isaac ([@Agent0xsophia](https://github.com/Agent0xsophia)) for the OpenUI Burn The Chat buildathon, December 2026.

## How it fits together

```
Browser (React + Vite)
  |  the engine also runs here, so plans work with no server
  v
Express API on Vercel (one serverless function)
  |-- packages/engine ........ every naira, litre, kVA and kWh
  |-- OpenUI prompts + validator
  |      v
  |   Nebius Token Factory (Qwen3-30B) ... streams OpenUI Lang over SSE
  |      v
  |   validator rejects any number that is not in the engine result
  v
Monid /v1/run ... read-only news search ... a suggested price with its source
```

| Piece | What it is |
|---|---|
| `apps/web` | React 19 + Vite UI. Typed OpenUI renderer, what-if taps, Monid fuel check, saved plans in the browser. |
| `apps/server` | Express API. Streaming endpoints, OpenUI prompts, validator, Monid adapter. |
| `packages/engine` | Pure TypeScript cost engine. No network, dates or model calls. Zod-validated inputs. |
| `data` | Dated tariff, fuel and appliance references. |
| Nebius Token Factory | Hosts the model (Qwen3-30B-A3B-Instruct, OpenAI-compatible API). |
| OpenUI | The screen language. The model arranges engine numbers into OpenUI Lang, drawn live. |
| Monid | Price discovery. Read-only news search with a cost cap. |
| Vercel | Hosts the site and the API together. |

## How OpenUI is used

The model never calculates. The deterministic engine (`packages/engine`) produces every figure. The server turns the engine result into **pre-formatted OpenUI Lang lines** (Stat lines, tables), and the model only chooses and arranges them into a screen:

```
cost = Stat("Monthly power cost", "₦26,025", "Grid bill plus generator fuel")
root = Stack("normal", [
  Card("Your month", "default", [cost]),
  Card("What to do today", "blue", [Text("Start with the cheapest change.", "normal")])
])
```

That Lang streams over SSE and is drawn **while it arrives** by a typed React component library (`Stack`, `Card`, `Text`, `Stat`, `Alert`, `Progress`, `Timeline`, `Table`, `Button`). A server-side validator rejects any screen with a number that is not in the engine results, any unknown component or any markdown. A bad model answer therefore cannot show a made-up price. If the model is slow or down, the native plan stays and the page says why.

The reading and every what-if are generated live on Nebius Token Factory. A typical response takes 3 to 8 seconds.

## How Monid is used

The server calls Monid's `/v1/run` with fixed, reviewed, read-only news-search mappings (Tavily news search, Exa as fallback). Each call has a `maxCost`, a 6-hour cache and a 3-result limit. Social-media hosts are excluded. If the first query finds no price, one second query ("petrol price Lagos naira per litre") runs.

Prices are read from the news text by a strict rule. A figure must sit next to a litre unit and fall between ₦500 and ₦10,000 per litre. When several stories agree, the most common price wins. A found price is only a **suggestion**, shown with its story title, source and date. It enters the calculation only after the user taps it.

## Trust model

- Money is integer kobo; energy is watt-hours. The engine is pure TypeScript with no network, dates or model calls.
- AI only presents engine numbers, and the validator enforces it on every streamed screen.
- Tariffs and fuel prices are dated references, labelled as such, and any of them can be replaced with your own bill or pump price.
- No account, no analytics, no payment, and no switching or control of equipment. Saved plans stay in your browser.
- Sample households (Amaka, Musa, Chinwe) are synthetic and labelled.

## Run it locally

Requirements: Node 22 or newer and npm.

```bash
npm install
cp .env.example .env    # Windows: copy .env.example .env
# fill in the keys below; never commit .env
npm run dev
```

Open http://127.0.0.1:5173. The API runs on http://127.0.0.1:8787, and `/api/health` shows what is configured.

| Variable | Purpose |
|---|---|
| `MODEL_PROVIDER=nebius` | Generates the OpenUI reading and what-if screens |
| `NEBIUS_API_KEY` | Nebius Token Factory key (or `MODEL_PROVIDER=gateway` with `THESYS_API_KEY`) |
| `MODEL_BASE_URL`, `MODEL_NAME` | Model endpoint and model id |
| `MONID_API_KEY` | Monid key for the fuel price check |
| `APP_ORIGIN` | Browser origin allowed to call the API |

Without keys everything still works: plans, what-if engine numbers and the native fallbacks.

## Tests

```bash
npm run typecheck
npm test                 # engine golden/property tests, validator, Monid price parsing
npm run build
npx playwright test      # Windows PowerShell: $env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.playwright"
```

Current: 15 unit tests and 16 browser tests all pass. The browser tests cover the full journey, what-if keep and undo, Monid tap-to-use, blog routing, theme, and WCAG AA accessibility in light and dark, on phone and desktop.

## Deploy

The whole product runs on one Vercel project, https://switchwise.vercel.app, in the agent0xsophia team, with auto-deploy on every push to `main`. `npm run build:vercel` (`scripts/build-vercel.mjs`) writes Vercel's Build Output API layout: the static site from `apps/web/dist`, and the whole API as one Node function at `/api/*`, bundled with esbuild. Every API call is self-contained: the browser sends its input, the engine calculates, and OpenUI streams back.

- **Public demo (no keys):** the function reports `aiEnabled: false`. The site then says the OpenUI drawings and the Monid check are off, while every plan and number still calculates in the browser. No credit is spent.
- **To switch the AI on later:** add `NEBIUS_API_KEY`, `MODEL_PROVIDER=nebius`, `MODEL_NAME` and `MONID_API_KEY` in Vercel > Settings > Environment Variables, then redeploy. The site switches on by itself from the health check. Keys stay server-side only.

Local development (`npm run dev`) runs the same API on port 8787.

## Limitations

- Tariffs and fuel prices are dated national or band references, not your exact bill or station price.
- Running watts, fuel use (litres/kWh) and outage hours are your inputs or planning assumptions. Measure your own where you can.
- Solar yield is a city planning estimate, not PVGIS data or a site survey, and solar payback is before any quote.
- Battery sizing is a reference estimate, not an installed-system quote.
- Photos in the blog are placeholders.

## Roadmap

What comes after the buildathon is in [docs/ROADMAP.md](docs/ROADMAP.md): the power diary, business sites, Monid as a price desk, a payment pilot and partner tools. Nothing in it is built yet.

## Project layout

- `apps/web`: React + Vite UI, OpenUI renderer, what-if taps, Monid fuel check.
- `apps/server`: Express API, SSE streaming, OpenUI prompts and validator, Monid adapter.
- `packages/engine`: the deterministic engine.
- `data`: dated tariff, fuel and appliance references.
- `docs`: roadmap, demo script, research and design notes.
