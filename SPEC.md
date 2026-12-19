# Switchwise build specification

## Product and users

Switchwise helps Nigerian households and small businesses decide how to run critical loads when the grid is unreliable. The primary flows are Amaka (a household managing a petrol generator), Musa (a shop protecting refrigeration) and Chinwe (a clinic/home user protecting critical loads). Their present workaround is guesswork: fuel purchases, oversized or undersized equipment and static solar quotes.

The first useful outcome is a plan in under 90 seconds, without an account: choose a reference scenario or enter location/DisCo/band, loads, outage hours and generator/fuel details; then receive a schedule, costs, sizing warnings and evidence.

## Page map and flows

1. **Onboarding:** sample scenario, state/DisCo/band, outage window, fuel/generator, appliance selection and quantities. Inputs remain editable.
2. **Plan:** daily kWh, grid/generator cost comparison, monthly fuel range, 24-hour grid/outage timeline, generator fit, fuel sensitivity, battery/solar reference, methods and source/assumption labels.
3. **Generated plan region:** OpenUI Lang streamed from a typed deterministic result into a custom constrained library. While streaming it displays a clear status. On invalid/slow/unavailable provider output it falls back to the native plan labelled degraded.
4. **Saved plans:** localStorage only; no account, payment or analytics.
5. **Evidence:** inline source and method disclosure. Future: complete dedicated source panel and printable/share export.

## Acceptance criteria

- Valid input produces identical engine output every time; no negative, NaN or non-integer money outputs.
- Tariff/fuel source and date are visible or described as user/reference input; demo/synthetic values are never presented as live.
- Editing outage, generator capacity, fuel price or loads recomputes the plan without losing other state.
- Generator warning includes power factor, safety margin and motor start-surge disclosure.
- Browser path works: onboarding → generate → plan → save → adjust input.
- Keyboard-operable controls, labelled form fields, visible status and responsive no-overflow layouts.
- Provider failure leaves the deterministic plan usable and labels the reason; no raw OpenUI Lang is displayed.

## Architecture and boundaries

`packages/engine` is pure TypeScript with zod schemas and no network/model access. `apps/server` validates every input, calculates a result, stores it only in process memory for a short stream window and streams OpenUI Lang by SSE. `apps/web` owns local user state and local saved plans.

`THESYS_API_KEY` and `MONID_API_KEY` are server-only environment variables. The model is untrusted: a production hardening pass must validate generated Lang against the component schema and number allowlist before display. User free text cannot become a system instruction. Request size is capped, rate limiting is applied and no PII/analytics is required.

## Integration design

OpenUI Gateway receives a server-only prompt plus typed engine result and may use only nine declared components. Monid REST uses server-only Bearer auth. Discover/inspect are free; a paid run must use a reviewed read-only endpoint, low `maxCost`, result limits and a cache. Monid signal is informational only until an explicit sourced input updates the engine.

## States and recovery

Loading: skeleton/status. Streaming: progressive generated region while deterministic plan remains visible. No plan: onboarding. Model failure: generated region states degraded and native plan remains. Data failure: user retains inputs and can enter their own price. Offline: saved local plan. Demo: reference-input badge. No account, financial action, automatic load switching or equipment purchase is within scope.

## Verification map

Engine formulas → Vitest golden and property tests. Input/API boundary → zod and API smoke request. Full core journey → Playwright. Responsive desktop/mobile → Chromium no-overflow check. Provider integration → one real, source-labeled Gateway and Monid discovery check; no paid Monid run until approved.

## Added 2026-12-19
What-if: presets (fuel +20%, outage +4h, add chest freezer, diesel instead of petrol) rerun the pure engine; OpenUI Lang compares now vs then from both engine results, validated the same way. Keep applies the new inputs locally; Undo discards. Monid: searches Nigerian fuel-price news per city, extracts per-litre prices only from news text (₦500-10,000/L), ignores social posts; the value is suggested with story and date and applied only on user tap.
