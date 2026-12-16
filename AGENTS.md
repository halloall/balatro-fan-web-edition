# AGENTS.md

## Commands

- Install: `bun install --frozen-lockfile`
- Dev server: `bun run dev`
- Build: `bun run build`
- Engine checks: `bun scripts/engine-check.mjs`

## Rules

- Use plain ES modules, CSS, and Vite. Do not add a framework without a clear need.
- Keep game rules and state transitions in `src/game/`. Keep DOM, rendering, and storage code outside it.
- `src/data.js` is the English source of truth. Render its text with `dataName`, `dataDesc`, `dataShort`, or `dataBonus` from `src/i18n-data.js`, and pass the English text as the last argument.
- Add interface text to `EN`, `ZH`, and `JA` in `src/i18n.js`; other languages fall back to English. Add Chinese and Japanese game data to `src/i18n-data.js`.
- Reuse existing Chinese and Japanese characters when possible so the Noto Sans SC/JP subsets in `public/fonts/` keep covering the UI.
- Keep save keys, the profile format, and profile import/export compatible with existing saves.
- Respect `prefers-reduced-motion`. Reuse the existing card-motion and speed-setting code.
- Keep the fan-project notice and artwork/font credits intact.
- Do not commit `node_modules/`, `dist/`, `.env*`, secrets, or local site IDs.

## Layout

- `src/main.js`: state, actions, storage, motion, UI scaling.
- `src/game/`: run, round, scoring, shop, cash-out, consumables.
- `src/ui.js` composes screens; `src/ui/` renders them. `src/art.js` and `src/sound.js` handle artwork and audio.
- `src/data.js`, `src/i18n.js`, `src/i18n-data.js`, `src/profile.js`: game data, text, and profile logic. Styles: `src/style.css`, `src/theme.css`.
- `public/`: fonts and artwork. `scripts/`: checks and asset tools. `worker/` and `deploy.json`: hosting.

## Before finishing

Run the engine checks and the production build. Check UI changes in a browser at desktop and phone sizes.
