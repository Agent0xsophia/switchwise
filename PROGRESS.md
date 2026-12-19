# Progress

## Completed

- Product specification and working rules read.
- OpenUI Buildathon requirements reviewed; Application track selected.
- Project-local toolchain installed: React, Vite, OpenUI packages, Express, zod, Vitest, fast-check, Playwright and axe.
- OpenUI, Monid, Nigerian tariff/fuel and appliance-source research completed in `docs/research/`.
- Deterministic TypeScript engine implemented with validation, daily energy, outage allocation, grid/generator costs, ranges, generator sizing/surge warning, battery sizing, solar payback, schedule and evidence-ready result shape.
- Engine test suite green: 8 tests including golden values and property checks.
- Initial source-dated tariff, fuel and appliance data tables added.
- Server endpoint skeleton implemented: `/api/plan`, SSE `/api/plan/:planId/stream`, `/api/tools/monid`, `/api/health`. Keys remain server-only.
- Polished responsive onboarding and native plan flow implemented: scenarios, editable loads, outage/fuel/generator controls, schedule, sizing, fuel sensitivity, local save and evidence disclosure.
- OpenUI Lang client renderer implemented with a 9-component typed custom library. It receives streamed Lang only; raw Lang is never shown. It reports streaming/degraded status and preserves the native plan fallback.
- Provider credentials verified without exposure: Gateway `/models` returned 311 models; Monid free discover returned eligible endpoint candidates.
- Full browser journey passed in Chromium: onboarding → generate plan → save local plan → adjust inputs. Desktop and 390px mobile layouts passed a no-horizontal-overflow check.

## In progress

- Polished React onboarding and plan experience.
- OpenUI custom component library and client streaming renderer.
- Server validation of generated Lang against the result-number allowlist.
- Test API endpoints and full end-to-end journey.

## Blocking / user-owned

- Git repo URL is not yet available in the local working copy. User will provide/clone it; no push has been attempted.
- OpenUI Gateway model name has not been chosen in `.env`. Need inspect current Gateway models before a paid/free provider call.
- Gateway key is valid, but two tested advertised free models returned `insufficient_balance` responses. Add OpenUI credits or configure a valid BYOK model before the live generated-screen demo; until then the UI correctly falls back to the deterministic screen.
- Monid has a valid key but no paid tool run has been authorized. Discover/inspect are free; run needs a reviewed endpoint input mapping and approval.

## Honest limitations

- Reference tariffs and national fuel values are source-dated inputs, not a guarantee of a user’s exact bill or pump price.
- City fuel prices remain user-entered until a verified city-level source is integrated.
- Solar yields are marked planning assumptions until PVGIS integration is added.

## 2026-12-18 evening: cleanup and redesign proposal
- Deleted apps/web/.local-check.ts.
- Client handles SSE `replace` (clears rejected generated screen before fallback). Web build passes.
- Current UI screenshots (docs/review) and reference research (docs/research/design-references.md).
- Redesign proposal and mockups in docs/design-proposal, waiting for user approval. Colours unchanged.
- Still to run after implementation: engine/server/e2e tests.

## 2026-12-18 night: V3 black/yellow design applied (user approved)
- v3.css loaded last; pokter.xyz palette copied (ink #111214 dark default, paper #f3f1eb light, yellow #f0b90b, pale tile #f7e7ad, gold text #8d5c00 in light).
- Landing rewritten: compact hero that fits a 1366x768 laptop, price strip from dated reference data, facts, how it works, plan preview, sample plan, blog cards, close band, footer. Stories moved to the Blog.
- Onboarding is one page: sample chips, live monthly total, three groups, one "See my plan" button; errors on submit.
- Blog index grid with photos; new posts generator-vs-grid, band-a-to-band-e, inverter-or-generator.
- Theme toggle is a sun/moon icon only. Nav: How it works, Sample plan, Blog, Plan my power.
- Photos in apps/web/public/photos are placeholders and labelled on the page; replace before submission.
- Tests: playwright 14/14 (docs/review/v3), vitest 12/12, build passes, axe WCAG AA 0 violations dark/light desktop/mobile.

## 2026-12-18 night: user feedback fixes
- Hero photo removed; hero now shows a live sample-cost panel (grid vs generator split, cheapest option). No third-party names in the UI: footer sources line removed, source chips and plan evidence say "Reference price, dated" without publisher or links.
- "Home" header button removed (logo returns home). "All guides" is now a bordered pill.
- Footer text enlarged (17-19px). Form labels stack above inputs, units sit on the label line, live total card and load list respaced, custom-appliance row aligned.

## 2026-12-18 late: Nebius + Monid chosen
- User has  Nebius credit and  Monid credit. Model provider set to MODEL_PROVIDER=nebius (official base https://api.tokenfactory.nebius.com/v1); NEBIUS_API_KEY in .env is still empty, so the reading falls back until the key is pasted.
- Monid live fuel news is implemented and working: approved fixed mappings (Tavily /search news 7 days, fallback Exa /search/lite), maxCost .008, 6h cache. Plan page has a "Check fuel news" block; results are context only and never change plan numbers. Two paid runs used so far (~.016 total).

## 2026-12-19 00:25: OpenUI reading live on Nebius
- NEBIUS_API_KEY pasted; MODEL_PROVIDER=nebius, MODEL_BASE_URL=https://api.tokenfactory.nebius.com/v1, MODEL_NAME=Qwen/Qwen3-30B-A3B-Instruct-2507. Health shows provider nebius, model ok.
- Gateway prompt now ships pre-formatted approved Stat lines and battery table; model only selects and arranges. Validator ignores component names inside strings, accepts whole-naira forms, and incremental checks run only after the root line is complete (fixed false rejects).
- Real browser run: reading generated in about 7-8 s, validated, rendered in OpenUI. Tests: typecheck ok, vitest 12/12, playwright 14/14, build ok.
## 2026-12-19 09:55: V4 ochre yellow and images
- Yellow: user said the BNB yellow was too bright and used too much. Option B ochre #c08a12 approved (mockups in docs/design-proposal/v4). Full-strength ochre stays only on the main button, the price strip and the closing band; underline, pills and tags use a soft tint. Dark/light both checked.
- Sample plan section: text and card now centred and balanced (was stuck in the left column of a 2-column grid).
- Images: every blog card now has one (added How it works, Sample plan, Questions, Partners). Article pages for those four plus The problem and A night without power have a placeholder photo with caption. Who it's for cards (Families, Shops, Clinics) now have a photo. All generated placeholder photos, labelled in the articles, 40-130 KB each.
- Tests: typecheck ok, vitest 12/12, playwright 14/14 (axe WCAG AA 0 violations), build ok.

## 2026-12-19 - Final phase
Done: small fixes, V4 ochre, what-if taps, Monid price extraction + Use this price, e2e tests, README rewritten, screenshots in docs/screenshots, demo script in docs/demo-script.md. Left for the user (needs their accounts): record ~60s demo, upload to YouTube/Loom, push to GitHub, submit form with Best Use of Monid ticked, post on X/LinkedIn tagging @openuidev.

Rerun 2026-12-19 11:26: typecheck, build, 15/15 unit, 16/16 Playwright all pass.

2026-12-19: First public push to github.com/Agent0xsophia/switchwise as agent0xsophia. Not pushed: .env, node_modules, competitor/reference screenshots (docs/research, docs/design-proposal, docs/review), probe.ts.

2026-12-19: Submission is on burnthechat.com (not Devpost). Entry: name, one line, Application track, repo, ~1 min video, select Best Use of Monid, optional Leaderboard; plus a public X/LinkedIn post tagging @openuidev with the project link.

2026-12-19 (uncommitted, awaiting user's push): public no-key demo mode (banner, reading/what-if/Monid say 'off in this public demo'; what-if numbers computed in the browser), wake-up notice for hosted API, keep-alive workflow, Vercel + Render config, Playwright starts the API. Verified: typecheck, 15 unit, 16 e2e, offline production build checked in a browser (no console errors; Amaka N26,025; fuel after keep N1,313). Roadmap: docs/ROADMAP.md.

2026-12-19 (uncommitted): Render dropped at user request. Whole product now on Vercel: site + one serverless function (api/index.mjs from apps/server). API is stateless: browser POSTs input to /api/plan/stream and /api/whatif/stream, SSE comes straight back; health reports aiEnabled so the site turns the OpenUI/Monid features off when no key is attached and on again when keys are added. Verified: typecheck, 15 unit, 16 e2e, bundled function health/400 check.

2026-12-19: LIVE at https://switchwise.vercel.app (Vercel project switchwise in team agent0xsophia, GitHub auto-deploy on push). Build uses Build Output API (scripts/build-vercel.mjs). Verified live: /api/health 200 (aiEnabled false), SPA routes 200, /api/nope 404, browser flow no errors, N26,025, what-if +N3,841.

2026-12-19: Live AI fixes. Server: the OpenUI reading was cancelled on current Node because req 'close' fires after the body is read; it now aborts only on a real client disconnect. Monid: when the first query names no price, a second read-only 'price ... naira per litre' query runs (social hosts excluded) and up to 3 headlines are kept. brand/ (X kit) added to .gitignore. E2E review/accessibility mocks updated to the current /api/plan/stream URL. Verified: typecheck, 15 unit, 16 e2e.

2026-12-19: README rewritten (problem, solution, builder, architecture, stack, Monid second query, roadmap link). Fixed the broken naira sign (the file was saved with double-encoded UTF-8).
