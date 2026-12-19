# Decisions

## 2026-12-18 — Deterministic engine before model

All money, energy and sizing output is calculated in a pure TypeScript package. This prevents AI arithmetic errors and lets the product work if a provider is slow or unavailable. The UI shows formulas, source labels and assumptions.

## 2026-12-18 — OpenUI Gateway as primary model provider

OpenUI Gateway is the primary model path because OpenUI must do material work for the Buildathon. The integration uses a small, typed component library and OpenUI Lang. A deterministic native template remains the fallback.

## 2026-12-18 — Monid REST, not MCP

The server uses Monid REST with a server-only Bearer key, a low `maxCost`, a query/result cache and a read-only endpoint allow-list. The interactive MCP path needs OAuth and is not the right execution route for application backend work.

## 2026-12-18 — Sourced and dated energy inputs

Tariff and fuel values live in versioned data files. A known reference tariff or national fuel price must never be misrepresented as the user’s exact bill or station price. Users can override inputs and the UI labels those values as user-provided.

## 2026-12-18 - V3 visual system (user approved)
We use the pokter.xyz colour system: ink-dark background by default, warm paper in light mode, yellow for actions and highlight, pale yellow tiles, faint grid lines and square accents. Only colour and surface treatment were borrowed. The form lives on its own page, and stories live in the Blog. The theme toggle is an icon-only sun/moon button. Light-mode yellow text is darkened to #8d5c00 for AA contrast.

## 2026-12-18 - Nebius Token Factory for the OpenUI reading
The OpenUI Lang reading is generated through Nebius Token Factory (OpenAI-compatible). OpenUI Gateway free models returned insufficient balance. Monid runs only approved, fixed-input news search endpoints with a per-call cost cap and cache; its output is context and never feeds the cost engine.

## 2026-12-19 - V4 ochre, what-if taps, Monid tap-to-use (user approved)
Yellow toned to a dull ochre (#c8922a dark, #b07a12 light) after user feedback that the bright yellow was too much. What-if presets rerun the engine and OpenUI draws a now/then screen; keep or undo. Monid extracts per-litre prices from Nigerian fuel news and only suggests them; the plan changes only when the user taps Use this price. That is our Best Use of Monid.

## 2026-12-19 - One host: Vercel only (user request)
No Render. Site and API both on Vercel (static + serverless function), same origin. Public deploy runs with no keys: API reports aiEnabled false, site says the OpenUI drawings and Monid check are off. Keys, if ever added in Vercel settings, switch them on without code changes. The API holds no session state so it survives serverless cold starts.
