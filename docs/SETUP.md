# Toolchain setup (18 Dec 2026)

## Machine (verified)
- Node v26.14.0 (LTS), npm 11.21.3, Git 2.45.2, Python 3.15.2, VS Code, Docker, WSL present.
- PowerShell execution policy is Restricted (npm.ps1 blocked); use `npm.cmd` or `npx.cmd`.
- winget and gh CLI not installed.
- Agent terminal runs as a sandbox user; global installs are avoided. All tools are project-local.

## Project install (all in `switchwise/node_modules`)
- Workspaces: `packages/engine`, `apps/web`, `apps/server`.
- Web: react 19, react-dom, vite 7, @vitejs/plugin-react, @openuidev/react-ui 0.20.6,
  @openuidev/react-lang 1.3.1, @openuidev/react-headless 0.20.6, zustand 4.5.x, zod 4.
- Server: express 5, cors, zod 4; dev with tsx.
- Dev: typescript, vitest, fast-check, tsx, concurrently, @playwright/test, @axe-core/playwright, @types/node.
- Playwright Chromium downloaded into `.playwright/` (gitignored). Set
  `PLAYWRIGHT_BROWSERS_PATH=<repo>\.playwright` before running Playwright.

## Decisions made during setup
- zustand pinned to ^4.5.7 because @openuidev/react-headless requires it (no --force).
- `@openuidev/lang-core` postinstall is telemetry and was DENIED (`npm install-scripts deny`).
  Revisit if upstream removes it; never send telemetry in this project.
- esbuild postinstall approved (required by Vite/tsx).

## Known issues
- esbuild needs unsandboxed execution on this machine ("Cannot read directory ... Access is denied").
- `npm audit`: 9 advisories, all transitive inside OpenUI (KaTeX prototype pollution via
  react-components; zod <4.6.6 inside @ag-ui/core). No fix available upstream. Mitigation:
  never render untrusted KaTeX with `trust: true`; cap request sizes; pin versions.

## Smoke checks (all passed, 18 Dec 2026 17:13 WAT)
- `vitest run` -> 1 passed. `npm run build` -> vite build OK. `playwright test` -> 1 passed.
