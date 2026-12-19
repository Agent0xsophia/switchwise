# Switchwise

**Tell us what you power. Get today's cheapest, safest way to run it.**

Switchwise is a power-cost cockpit for Nigerian homes and small businesses. It turns your appliances, tariff band, hours without light and backup setup into one honest monthly number, the cheapest change that would lower it, and a screen that lets you test each change with a tap.

Built for **Burn The Chat**, the OpenUI Buildathon (Application track, Best Use of Monid).

![Landing page](docs/screenshots/01-landing.png)

## What it does

1. **Answer three short groups of questions** (no account): where power arrives (state, DisCo, band, hours of outage), your backup (generator size, petrol or diesel, pump price) and what runs when the light goes. Start from a sample household or shop if you like.

   ![Plan form](docs/screenshots/02-form.png)

2. **Get your plan.** One monthly total (grid bill plus generator fuel) with a range, the split between grid and fuel, generator fit with motor-surge warning, four options side by side, a fuel-price slider, battery sizing and a solar-payback reference. Every number shows its formula, source and date.

   ![Plan](docs/screenshots/03-plan.png)

3. **Tap a change and see it drawn.** "Fuel goes up 20%", "Four more hours without light", "Add a chest freezer", "Run on diesel instead". Each tap recalculates your plan with the engine, and OpenUI draws a now-versus-then screen from those two engine results. Keep it, or undo it.

   ![What-if drawn by OpenUI](docs/screenshots/05-whatif.png)

4. **Your reading.** OpenUI also draws a plain-language reading of the whole plan, streamed live while the answer arrives.

   ![OpenUI reading](docs/screenshots/04-reading.png)

5. **Fuel price check (Monid).** Monid searches recent Nigerian fuel-price news for your city. When a story writes a price per litre, Switchwise suggests it with the story and date. Nothing changes until you tap **Use this price**; then the plan recalculates with that price as your input.

   ![Monid fuel price check](docs/screenshots/06-fuel-check.png)

Light and dark mode, phone and desktop:

<p><img src="docs/screenshots/07-mobile-landing.png" width="260" alt="Mobile landing, light mode"> <img src="docs/screenshots/08-mobile-plan.png" width="260" alt="Mobile plan, light mode"></p>

## How OpenUI is used

The model never calculates. The deterministic engine (`packages/engine`) produces every naira, litre, kVA and kWh figure. The server turns the engine result into **pre-formatted OpenUI Lang lines** (Stat lines, tables) and the model only chooses and arranges them into a screen:

```
cost = Stat("Monthly power cost", "â‚¦26,025", "Grid bill plus generator fuel")
root = Stack("normal", [
  Card("Your month", "default", [cost]),
  Card("What to do today", "blue", [Text("Start with the cheapest change.", "normal")])
])
```

That Lang streams over SSE and is drawn **while it arrives** by a typed custom React component library (`Stack`, `Card`, `Text`, `Stat`, `Alert`, `Progress`, `Timeline`, `Table`, `Button`). A server-side validator rejects any screen containing a number that is not in the engine results, any unknown component or any markdown, so a bad model answer can never show a made-up price. If the model is slow or down, the native plan stays and the page says why.

The reading and every what-if are generated live on **Nebius Token Factory** (`Qwen/Qwen3-30B-A3B-Instruct-2507`, OpenAI-compatible API). Typical time is 3 to 8 seconds.

## How Monid is used

The server calls Monid's `/v1/run` with fixed, reviewed, read-only news-search mappings (Tavily news search, Exa as fallback), a per-call `maxCost`, a 6-hour cache and a 3-result limit. Prices are read from the news text with a strict rule: a figure must sit next to a litre unit and be between â‚¦500 and â‚¦10,000 per litre. Social-media posts are ignored, and when several stories agree the most common price wins. A found price is a **suggestion** shown with its story and date. It only enters the calculation after the user taps it.

## Trust model

- Money is integer kobo; energy is watt-hours. The engine is pure TypeScript with no network, dates or model calls.
- AI only presents engine numbers. The validator enforces it on every streamed screen.
- Tariffs and fuel prices are dated references, labelled as such, and every one can be replaced with your own bill or pump price.
- No account, no analytics, no payment, no switching or equipment control. Saved plans stay in your browser.
- Sample households (Amaka, Musa, Chinwe) are synthetic and labelled.

## Run locally

Requirements: Node 22 or newer and npm.

```bash
npm install
cp .env.example .env    # Windows: copy .env.example .env
# fill in the keys below, never commit .env
npm run dev
```

Open http://127.0.0.1:5173. The API runs on http://127.0.0.1:8787 (`/api/health` shows what is configured).

| Variable | Purpose |
|---|---|
| `MODEL_PROVIDER=nebius` | Generates the OpenUI reading and what-if screens |
| `NEBIUS_API_KEY` | Nebius Token Factory key (or `MODEL_PROVIDER=gateway` with `THESYS_API_KEY`) |
| `MODEL_BASE_URL`, `MODEL_NAME` | Model endpoint and model id |
| `MONID_API_KEY` | Monid key for the fuel price check |
| `APP_ORIGIN` | Browser origin allowed to call the API |

Without keys everything still works: the plans, the what-if engine numbers, and the native fallbacks.

## Tests

```bash
npm run typecheck
npm test                 # engine golden/property tests, validator, Monid price parsing
npm run build
npx playwright test      # Windows PowerShell: $env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.playwright"
```

Current: 15 unit tests and 16 browser tests (full journey, what-if keep/undo, Monid tap-to-use, blog routing, theme, WCAG AA accessibility in light and dark, phone and desktop) all pass.

## Deploy

The whole product runs on one Vercel project (https://switchwise.vercel.app), in the agent0xsophia team, with auto-deploy on every push to `main`. `npm run build:vercel` (`scripts/build-vercel.mjs`) writes Vercel's Build Output API layout: the static site from `apps/web/dist`, and the whole API as one Node function at `/api/*` (bundled with esbuild). Every API call is self-contained: the browser sends its input, the engine calculates, and OpenUI streams back.

- **Public demo (no keys):** the function reports `aiEnabled: false`; the site then says the OpenUI drawings and the Monid check are off, while every plan and number still calculates in the browser. No credit is spent.
- **To switch the AI on later:** add `NEBIUS_API_KEY`, `MODEL_PROVIDER=nebius`, `MODEL_NAME` and `MONID_API_KEY` in Vercel > Settings > Environment Variables and redeploy. The site switches on by itself from the health check. Keys stay server-side only.

Local development (`npm run dev`) runs the same API on port 8787.
## Limitations

- Tariffs and fuel prices are dated national or band references, not your exact bill or station price.
- Running watts, fuel use (litres/kWh) and outage hours are your inputs or planning assumptions; measure yours where you can.
- Solar yield is a city planning estimate, not a PVGIS or site survey, and solar payback is before any quote.
- Battery sizing is a reference estimate, not an installed-system quote.
- Photos in the blog are placeholders.

## Layout

- `apps/web`: React + Vite UI, OpenUI Lang renderer, what-if taps, Monid fuel check.
- `apps/server`: Express API, SSE streaming, OpenUI prompts and validator, Monid adapter.
- `packages/engine`: pure deterministic engine.
- `data`: dated tariff, fuel and appliance references.
- `docs`: research, design proposals, screenshots, review runs and the submission pack.
