# Balatro · Fan Web Edition

A fan-made browser version of **Balatro**, the poker roguelike by LocalThunk (published by Playstack). Build poker hands, buy Jokers, and beat the Ante 8 Showdown — all in the browser.

> **Fan project.** Not affiliated with or endorsed by LocalThunk or Playstack. If you enjoy this, buy the real Balatro — it is better than any fan version.
>
> - Official game: <https://www.playbalatro.com/>
> - Rules reference and artwork source: <https://balatrowiki.org/>

## Run locally

```sh
bun install
bun run dev
```

Open the URL printed by Vite. The server binds to `0.0.0.0` so it also works in a Freebuff Cloud preview.

```sh
bun run build     # production build in dist/
bun run preview   # serve the production build
```

## Why not LÖVE?

The original Balatro is built with LÖVE (Lua). LÖVE does not run in a normal web page, so this project uses plain browser JavaScript (ES modules), CSS and the Vite build tool instead. There is no game framework, no WASM build and no official game code. The whole game engine lives in `src/game/` and runs directly in the browser.

## What is included

- **Core rules:** 52-card deck, 12 poker hand types, 8 antes plus Endless mode, 4 hands / 3 discards / hand size 8 / 5 Joker slots / 2 consumable slots (modified by decks and vouchers).
- **Content:** 76 Jokers, 23 Boss Blinds plus 5 Showdown Blinds, 22 Tarots, 12 Planets, 14 Spectrals, 26 Vouchers, 21 Tags, 5 decks (Red, Blue, Yellow, Checkered, Black), and 5 booster pack types in Normal, Jumbo and Mega sizes.
- **Systems:** Chips × Mult scoring with Joker order and retriggers, Blueprint / Brainstorm, editions (Foil, Holographic, Polychrome, Negative), enhancements, seals, hand levels, shop with rerolls and vouchers, cash-out with interest and hands bonus, skip-for-Tag, Boss Blind reroll (Director's Cut), booster packs (Arcana and Spectral packs deal a hand of cards to target), save/continue with `localStorage`, run stats and Endless mode after Ante 8.
- **Interface:** Built to match the original Balatro UI: the m6x11 pixel font, a paint-swirl table that shifts palette each Ante, and a dark slate sidebar with the blind banner, boss rule line, blind token, Round score, live Chips × Mult boxes, Run Info / Options, tile-style Hands / Discards / money / Ante / Round and the deck pile. Jokers and consumables sit directly on the swirl; the shop uses two clean shelves with pop-up card details; packs show large cards over the table; scoring plays over the round table with the HUD counters updating live and one floating event line. Screens: title with the BAL·Ace·TRO logo over a red/blue paint swirl, Profile tile, Play / Options / How to Play / Collection dock and Language tile; deck select with seed input; blind select columns with Select / Skip Blind / tag token; fanned hand with a hover name/chip tooltip, Play Hand, Sort Hand (Rank / Suit) and Discard; card positions animate with FLIP motion when cards are selected, sorted, played, discarded or drawn; Cash Out window; marquee-sign Shop; packs; Joker/consumable detail windows; deck view; run info; How to Play; Collection with Jokers, Tarots, Planets, Spectrals, Vouchers, Tags, Decks and Bosses tabs; Profile with name, stats, and profile export/import (JSON file, copy, paste); Language picker; credits; settings (screen fit, sound on/off, music volume, animation speed); toasts; keyboard shortcuts; reduced-motion support; procedural Web Audio sound effects; and five looping music tracks that follow the scene (Main, Shop, Arcana, Celestial, Boss). The table auto-scales to fit any window size or browser zoom, and switches to a stacked, scrollable layout on phones and small windows.
- **Collection and profile:** Items are added to the Collection when you see them in a run, shop or pack. A fresh profile starts with the basic commons, all Tarots, the standard Planets and all five decks, like the original. The Profile window lets you rename the player, export stats, Collection progress and settings to a JSON file, copy the JSON, or import a profile from a file or pasted JSON. Importing never changes or deletes the current saved run.
- **Languages:** English, Español, Français, Deutsch, Português (Brasil), Italiano, 简体中文 and 日本語. Simplified Chinese and Japanese fully localize the interface, game data (hands, Jokers, Bosses, Tarots, Planets, Spectrals, Vouchers, Tags, decks, packs, enhancements, editions and seals) and in-run messages. The other languages use English for game data. The choice is saved in `localStorage`. Noto Sans SC/JP subsets cover every Chinese and Japanese character used by the interface and data; Latin text still uses m6x11.
- **Music and sound:** Five looping tracks are split from `resources/balatro_music.mp3` into `public/audio/` by `scripts/process-music.mjs` (times are listed in `resources/README.md`). The Main Theme plays in menus, normal rounds, and Buffoon and Standard packs. The Shop Theme plays in the shop, the Arcana Theme in Arcana and Spectral packs, the Celestial Theme in Celestial (Planet) packs, and the Boss Theme in Boss rounds. Music starts after the first click or key press, loops seamlessly, pauses in hidden tabs, follows the Sound toggle, and has its own volume slider in Settings. Sound effects are generated in code with Web Audio.
- **Artwork:** Real card, Joker, Boss, Tarot, Planet, Spectral, Voucher, pack, deck, key art and tag icons downloaded from [balatrowiki.org](https://balatrowiki.org/) into `public/art/`. The eight paint-swirl table backgrounds (`public/art/ui/bg-1.png` … `bg-8.png`) and the red/blue title swirl (`public/art/ui/bg-title.png`) are original images generated by `scripts/make-backgrounds.mjs` in the spirit of the game's animated shader. Font: **m6x11** by Daniel Linssen. See `public/art/credits.txt`.

## Controls

- **Click** a card to select it (up to 5). Click **PLAY HAND** or press **Space** to play. Press **D** to discard, **S** to change the sort order.
- **Esc** closes a window, skips the score animation, or opens the menu. **M** opens the menu.
- Consumables with targets need selected cards in your hand: use them during a round, or inside an Arcana/Spectral pack.

## Project layout

```
index.html            page shell and metadata
src/main.js           app state, actions, save/load, scoring animation
src/i18n.js           interface languages and dictionaries
src/i18n-data.js      Chinese and Japanese names and rules text for game data
src/profile.js        profile normalization, Collection discovery, export/import
src/settings.js       settings defaults and normalization
src/data.js           static game data (hands, Jokers, bosses, vouchers, tags, decks)
src/game/             pure game engine: core, run, round, consumables, cashout, shop
src/ui/               render functions: screens, modals, Collection, shared card/art helpers
src/ui.js             screen composer
src/art.js            artwork URL helpers
src/sound.js          procedural Web Audio sound effects and looping music
src/style.css         base styles
src/theme.css         authentic Balatro look (m6x11 font, swirl table, slate HUD, shelves)
public/art/           downloaded wiki artwork plus generated ui/bg-*.png swirls (including bg-title.png)
public/fonts/         m6x11.woff2 pixel font and Noto Sans SC/JP UI subsets
public/audio/         five looping music tracks split from the source MP3
scripts/engine-check.mjs   engine rule tests (67 assertions)
scripts/fetch-art.mjs      artwork downloader
scripts/make-backgrounds.mjs   generates the eight table swirls and the title swirl
scripts/process-music.mjs     splits and encodes the music loops (requires ffmpeg)
scripts/browser-bot.js     dev-only Playwright bot used to play full runs in the browser
resources/            source music, reference media and track notes (not built)
vite.config.js        Vite build config (base path from PAGES_BASE_PATH)
.github/workflows/deploy-pages.yml   GitHub Pages deploy workflow
worker/index.js       Freebuff Sites asset worker
deploy.json           Freebuff Sites deploy manifest
```

## Checks and development

```sh
bun scripts/engine-check.mjs   # rules and scoring checks
bun run build                  # production build
```

To rebuild the music loops after changing `resources/balatro_music.mp3`:

```sh
FFMPEG=/path/to/ffmpeg bun scripts/process-music.mjs
```

The engine check covers hand evaluation (including secret hands, Four Fingers, Shortcut, Smeared, Stone cards), scoring order, Joker synergies, editions, bosses, Tarots, Planets, Spectrals, packs, vouchers, tags, shop pricing, cash-out and victory/Endless transitions.

## Credits

- **Balatro** created by **LocalThunk**, published by **Playstack**.
- Card, Joker, Boss, Tag, Voucher, pack, deck and key artwork downloaded from **[balatrowiki.org](https://balatrowiki.org/)** for this non-commercial fan project. Wiki text and files are under CC BY-NC-SA 3.0 unless noted otherwise. All game art belongs to its rightful owners.
- **m6x11** pixel font by **Daniel Linssen**: <https://managore.itch.io/m6x11> (free to use with attribution).
- **Noto Sans SC** and **Noto Sans JP** UI subsets by Google, used under the SIL Open Font License 1.1. Only the characters used by the Chinese and Japanese interface are included.
- **Music:** the Balatro soundtrack by LocalThunk, split into loops for this non-commercial fan project. All rights belong to LocalThunk and Playstack. Sound effects are original and generated in code.
- The paint-swirl table backgrounds and the red/blue title swirl are original procedural artwork generated for this project with `scripts/make-backgrounds.mjs`, styled after the original game's background shader. Interface layout and styling follow the original Balatro screens so players feel at home; the code, engine and sound effects are original and written for fun and learning.

## Deploy on GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` runs the engine checks, builds the game, and deploys `dist/` to GitHub Pages on every push to `main`. You can also start it from **Actions → Deploy to GitHub Pages → Run workflow**. In **Settings → Pages**, the **Source** must be **GitHub Actions**.

The site is published at <https://halloall.github.io/balatro-fan-web-edition/>. The workflow reads the Pages base path and passes it to Vite through `PAGES_BASE_PATH`, so artwork, fonts, and music load from the repository sub-path. Local and Freebuff builds use the root path.

## Deploy on Freebuff Sites

The build produces `dist/`. `deploy.json` points Freebuff Sites at `worker/index.js` (serves `dist/` through the `ASSETS` binding) and `assetsDirectory: ./dist`. Any static host can also serve `dist/` directly.
