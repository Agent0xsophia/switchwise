# Switchwise — project instructions

Switchwise is a decision-support product for Nigerian households and small businesses choosing between grid electricity, generators, and solar/battery. The product must be useful without an account, explain every number, and never present a model guess as a calculation.

## Non-negotiables

- Money is integer kobo and energy is integer watt-hours in the engine. The engine is pure TypeScript: no I/O, API calls, dates or model calls.
- AI/OpenUI is presentation and explanation only. It may only display numbers present in the typed engine result; it cannot calculate or invent prices/dates.
- All price data shows source and date. Any demo, fixture or assumption must be visibly labelled. Never fabricate transactions, source data, outcomes or tests.
- Keys are server-only and never committed. `.env` is ignored.
- Monid is a server-side, capped, cached supplementary live-news signal. It cannot alter a recommendation until a sourced input is explicitly applied and the engine re-runs.
- OpenUI must do real work: generated OpenUI Lang is rendered as a useful screen, with deterministic fallbacks.
- Target Application track: usefulness, interface fit, UX polish. Never reduce it to a chat window.

## Engineering

Use TypeScript strict mode, zod at boundaries, unit/property tests for engine logic, and accessible semantic UI. Test error/degraded states. Preserve user work; ask before payment, deploy, public release, push or submission.

## Design

Sober, clear, high-trust Nigerian energy decision tool. Deep green = grid, amber = generator, blue = solar. Avoid generic dashboards, decorative gradients and unlabelled charts. Every animation must communicate state or a calculation change.

## Current state (2026-12-19)
V4 ochre visual system (see DECISIONS.md); the earlier deep green/amber/blue line is superseded for colour, but keep the meaning (grid / generator / solar) in charts. Full flow built: landing, plan form, plan report, OpenUI reading, what-if taps, Monid fuel price check with Use this price. Keys: NEBIUS_API_KEY (model), MONID_API_KEY, THESYS_API_KEY, all server-only. Playwright: set PLAYWRIGHT_BROWSERS_PATH before running. Tests: 15 unit, 16 e2e. Remaining: user records demo video, pushes repo, ticks Best Use of Monid on the form, posts on X tagging @openuidev.
