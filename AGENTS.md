# AGENTS.md

## Commands

- Install: `bun install --frozen-lockfile`
- Dev server: `bun run dev`
- Build: `bun run build`
- Engine checks: `bun scripts/engine-check.mjs`

## Rules

- Use plain ES modules, CSS, and Vite. Do not add a framework without a clear need.
- Keep game logic in `src/game/` pure. Keep DOM, rendering, and storage code outside it.
- `src/data.js` is the English source of truth. Render its text through `dataName`, `dataDesc`, `dataShort`, or `dataBonus` from `src/i18n-data.js`.
- Add interface text to `src/i18n.js` and use `t()`. Add Chinese and Japanese game-data text to `src/i18n-data.js`. Other languages fall back to English.
- Refresh the Noto Sans SC/JP font subsets when Chinese or Japanese uses new glyphs.
- Keep save keys, the profile format, and profile import/export compatible with existing saves.
- Respect `prefers-reduced-motion`. Reuse the existing card-motion and speed-setting code.
- Keep the fan-project notice and artwork/font credits intact.
- Do not commit `node_modules/`, `dist/`, `.env*`, secrets, or local site IDs.

## Layout

- `src/main.js`: state, actions, storage, motion, UI scaling.
- `src/game/`: run, round, scoring, shop, cash-out, consumables.
- `src/ui/`: screen renderers and shared card/art helpers.
- `src/data.js`, `src/i18n.js`, `src/i18n-data.js`, `src/profile.js`: game data, text, and profile logic.
- `public/`: fonts and artwork. `scripts/`: checks and asset tools. `worker/` and `deploy.json`: hosting.

## Before finishing

Run the engine checks and the production build. Check UI changes in a browser at desktop and phone sizes.
