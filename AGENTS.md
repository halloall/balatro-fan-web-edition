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
- Use `import.meta.env.BASE_URL` for runtime asset URLs (`src/art.js`, `src/sound.js`). Keep public asset paths in CSS and `index.html` root-absolute (`/art/...`, `/fonts/...`) so Vite rewrites them for the deploy base. GitHub Pages deploys on pushes to `main` with `.github/workflows/deploy-pages.yml`; `vite.config.js` reads the Pages base path from `PAGES_BASE_PATH`, and local/Freebuff builds keep `/`.
- Respect `prefers-reduced-motion`. Reuse the existing card-motion and speed-setting code. Card motion captures only hand/tray/shelf elements and keeps the old node for ghosts, so do not serialize `outerHTML` in the render loop.
- Keep tooltips in sync with live state. Use the shared builders in `src/ui/common.js` (`tipPill`, `tipBlock`, `cardTipData`, `tagTip`, `jokerPreviewState`) instead of writing ad-hoc tooltip HTML; `cardTipMarkup` is the internal builder used by `cardEl`. Tooltips sit inside their trigger and stay `pointer-events: none`; hover bridges are `::before` pseudo-elements on the `.bal-tip`/`.card-tip` wrappers.
- Keep `.modal` entry animation without `animation-fill-mode: both` (or `forwards`): a retained `transform` makes fixed-position tooltips anchor to the scrolling modal instead of the viewport.
- `src/style.css` holds base tokens, buttons, cards, modals, collection, and shared components. `src/theme.css` holds the current table, HUD, shop, pack, scoring, and responsive theme. Do not add CSS for removed legacy layouts (old topbar/sidebar/action-bar/blind-card/shop-card/pack-offer markup).
- Keep hot paths lean: reuse `effectiveJokers` results instead of repeated `hasEffective` calls, guard `sound.init()`/`fadeOutMusic()` no-ops, and avoid redundant localStorage reads/writes. Save meta with `saveMeta()` so its dedupe cache stays current; `persist()` updates `state.saveInfo` directly.
- Keep the fan-project notice and artwork, font, and music credits intact.
- Do not commit `node_modules/`, `dist/`, `.env*`, secrets, or local site IDs.

## Layout

- `src/main.js`: state, actions, storage (`persist` updates `state.saveInfo` directly and remembers the last saved meta), render scheduling, FLIP card motion, UI scaling (metrics cached), scoring animation, and the `window.__balatro` debug hook.
- `src/game/`: pure rules and state transitions: `core.js` (RNG, cards, jokers, hand evaluation, pricing), `run.js` (run/antes/blinds/draw/sort), `round.js` (play/discard/scoring), `shop.js`, `cashout.js`, `consumables.js`. `index.js` re-exports the public game API.
- `src/ui.js` composes screens; `src/ui/` renders them: `screens.js` (title, deck select, game/pack/cashout, score overlay), `table.js` (HUD, trays, hand, shop, sidebar), `modals.js` (menus, deck view, run info, settings, profile), `collection.js`, and `common.js` (shared markup, cards, tooltips, chips). `src/art.js` resolves artwork and `src/sound.js` plays SFX and cross-faded music loops.
- `src/data.js`, `src/i18n.js`, `src/i18n-data.js`, `src/profile.js`, `src/settings.js`: game data, text, profile, and settings logic. Styles: `src/style.css` (base/shared) and `src/theme.css` (current layout and responsive theme).
- `public/`: fonts, artwork, and audio loops. `scripts/`: checks and asset tools; `process-music.mjs` builds `public/audio/` from `resources/balatro_music.mp3`. `vite.config.js` and `.github/workflows/deploy-pages.yml`: GitHub Pages build and deploy. `worker/` and `deploy.json`: Freebuff Sites hosting.

## Before finishing

Run `bun scripts/engine-check.mjs` (67 checks) and `bun run build`. Check UI changes in a browser at desktop and phone sizes, including tooltips, modals, and a played hand when those areas change. Remove temporary screenshots before finishing.
