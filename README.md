# Petal Break ✿

**A break that ends.** Petal Break is a tiny pixel-garden web app you open instead of a social feed.
You get three short breaks a day, whenever you need them. In each one you pick a couple of little
puzzles, about five minutes, and then it tells you you're done and sends you off to do something else.

Every game you finish waters its own plant. Skip days or spend hours on feeds and the garden slowly
droops; come back and it perks up again.

<p align="center">
  <img src="docs/screenshots/09-garden-grown.png" width="200" alt="A tended garden with lavender, mint, sunflowers and tulips in bloom">
  <img src="docs/screenshots/02-pick-a-game.png" width="200" alt="Picking a game for a break">
  <img src="docs/screenshots/03b-peek-a-bloom-playing.png" width="200" alt="Peek-a-Bloom, a procedurally drawn hidden-object scene">
  <img src="docs/screenshots/11-garden-wilting.png" width="200" alt="The same garden drooping after five days away">
</p>

> **Live demo:** <https://eshaha-r.github.io/petal-break/>

## Why

Feeds are designed never to run out. Petal Break is designed around the opposite rules:

| Feeds | Petal Break |
|---|---|
| Infinite content | Three breaks a day, two short games each |
| Autoplay and "one more" | Every break has a hard end, then a "go do something" screen |
| Use it all at once | Breaks are spaced out (1 hour by default) so they last the whole day |
| Punishing streaks | Gentle wilting: plants droop and fade, but never die or shrink |
| Notifications, ads, tracking | None. Works offline; optional sign-in only to sync your own garden |

## What's new in v2

- **Free choice.** Three breaks a day at any time. Pick any game, up to two per break. Every break gets fresh puzzles.
- **Peek-a-Bloom**, a new hidden-object game. Scenes are drawn procedurally in code, so there are no image assets and no AI API.
- **Harder Leaf Hunt.** 10×10 grid, eight words in all eight directions (most of them diagonal or backwards), plus decoy half-words.
- **Gentle wilting** on missed days and heavy feed days, with quick recovery.
- **Feed check-in.** Log roughly how long you spent on Instagram, YouTube and other feeds; it affects the garden.
- **Fertiliser** for perfect games, well-spaced days and a 15-minute phone-down rest.
- **Phone + computer.** Optional email sign-in with automatic sync (Supabase), or a no-account transfer code.
- **Loophole-proofing.** Clock rollback, refresh-to-reroll and back-to-back breaks are all handled (see below).

## The games

| Game | Plant | How it plays |
|---|---|---|
| **Five Petals** | Lavender | Guess a hidden five-letter word with six hearts. ✿ = right spot, • = in the word. |
| **Leaf Hunt** | Mint | Find eight themed words in a 10×10 grid, in any of eight directions, before the vine fills (4 min). |
| **Peek-a-Bloom** | Sunflowers | Spot six objects in a cluttered pixel scene. Colour matters: look-alikes in other colours are decoys. |
| **Twin Blooms** | Tulips | Flip cards to match eight pairs of pixel icons in as few moves as possible. |

Plants grow through six stages (seed to full bloom); the cherry trees gain blossom with every break.

## Garden rules

- **Growth**: each finished game is one growth point for its plant. Fertiliser adds two.
- **Thirst** is replayed day by day from your history, so it is a pure function of the save
  ([`src/lib/growth.ts`](src/lib/growth.ts)):
  a past day without a break adds 1, every break takes 2 away, a heavy feed day (2h+ / 4h+) adds 1 / 2 and a light
  one (under 30 min) takes 1 away. Thirst maps to four moods: happy, thirsty, droopy, very wilted. Plants never die.
- **Fertiliser**: the first perfect game each day, three breaks in a day at least two hours apart, or a 15-minute
  phone-down rest (the page must stay visible and untouched; the Wake Lock API keeps the screen on).

## Loopholes, and how they are closed

| Loophole | Fix |
|---|---|
| Winding the device clock back to replay a day or skip a gap | The save remembers the latest time it has seen; the app's clock never goes backwards. |
| Refreshing mid-game for an easier puzzle | Puzzles are seeded by date + break number, and game state is saved on every move. |
| Backing out of a game you are losing | Once you press play, that game is locked into the break until it is finished. |
| Taking all three breaks back to back | A minimum gap between breaks (default 1 h). Lowering the gap only takes effect tomorrow. |
| Playing three on the phone and three on the PC | Synced devices share one day; offline merges keep only the earliest three breaks. |
| Closing the app mid-break to "save" the break | An unfinished break still counts and is closed automatically the next day. |

## Under the hood

Everything content-related is generated in the browser and deterministic, so there is no game server:

- **Seeded content.** The date and break number are hashed (FNV-1a) into a `mulberry32` PRNG, with an independent
  stream per purpose. Five Petals walks a fixed shuffle of 621 answers three slots per day.
  → [`src/lib/rng.ts`](src/lib/rng.ts)
- **Word search by backtracking.** Words are placed longest-first by depth-first search over every
  (row, col, direction) candidate in seeded random order, undoing writes on dead ends. v2 adds weighted
  directions, a cap of two "easy" (left-to-right or top-to-bottom) words, and near-miss decoys written into empty
  cells. Finished grids are rejected if any word can be read twice. → [`src/games/leafHunt/generator.ts`](src/games/leafHunt/generator.ts)
- **Procedural hidden-object scenes.** A backdrop (attic, picnic, toy shelves) is drawn with the pixel toolkit,
  then about 40 objects are placed by rejection sampling: six targets that are unique by (shape, colour), and
  decoys that are deliberately half look-alikes. Every target keeps its centre clear, which the tests check for
  every break of 60 days. → [`src/games/peekABloom/scene.ts`](src/games/peekABloom/scene.ts)
- **Mergeable saves.** The save is a set of breaks with random ids. `mergeSaves` is commutative and idempotent
  (unions by id, a finished game beats one in progress), which makes the same function work for transfer codes
  and for cloud sync. → [`src/lib/sync.ts`](src/lib/sync.ts)
- **Offline-first sync.** localStorage is the source of truth on each device; Supabase (Postgres with row-level
  security, one row per user) is pulled, merged and pushed on sign-in, on focus and after changes. The Supabase
  client is lazy-loaded only when the build is configured for it. → [`src/lib/cloud.ts`](src/lib/cloud.ts)
- **Pixel art in code.** A small `PixelCanvas` toolkit draws every sprite procedurally (implicit curves,
  polygons, auto-outlining, dithering). Wilting is a palette swap plus a shear "droop" of the same sprite.
  → [`src/pixel/`](src/pixel)

### Stack

React 19, TypeScript, Vite, Vitest, `vite-plugin-pwa` (installable, offline), optional `@supabase/supabase-js`.
No router, no state library: one React context over a versioned, migrated `localStorage` save.

### Accessibility

- Feedback never relies on colour alone; Peek-a-Bloom names each target's colour for screen readers.
- Full keyboard play, including an arrow-key cursor in Peek-a-Bloom.
- Screen-reader labels and polite live regions for every move.
- `prefers-reduced-motion` turns off flips, falling petals and sparkles.

## Screen time: what's possible

A website cannot read iOS Screen Time or Android usage stats, so v2 uses an honest manual check-in.
The thirst rule takes minutes per day from any source, and the app accepts `?screentime=<minutes>` in its URL,
so an automation can report it later. Real automatic linking (planned for v3) needs a native app: Android's
`UsageStatsManager` can read per-app usage with the user's permission; Apple's Screen Time API only shows usage
inside a sandboxed report extension, so an iOS version would react to limits rather than read exact minutes.

## Project layout

```
src/
  games/
    fivePetals/   logic, answer list, generated valid-word list, UI
    leafHunt/     backtracking generator with decoys, themes, UI
    peekABloom/   procedural hidden-object scenes, UI
    twinBlooms/   seeded deck, UI
    types.ts      game metadata (names, plants, colours, rules, perfect scores)
  pixel/          PixelCanvas toolkit, icons, plants (with wilting), garden scene
  components/     handheld frame, garden, break flow, done, rest, week, more/sync screens
  lib/            rng, dates, storage + migration, breaks, growth/thirst/fertiliser, sync, cloud
  __tests__/      Vitest suites
supabase/         schema.sql for optional cloud sync
docs/             screenshots, SYNC_SETUP.md
scripts/          word list builder, icon renderer, screenshot walkthrough
```

## Run it

Requires Node 20.19+ or 22.12+ (current LTS recommended).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 50 unit tests
npm run build      # type-check + production build into dist/
```

## Deploy

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) tests, builds and publishes to GitHub Pages on every
push to `main` (repo **Settings → Pages → Source: GitHub Actions**). Vite uses `base: './'`, so the build works under
any repository name.

Sign-in sync is optional and off until two repository variables are set. Step-by-step guide:
[`docs/SYNC_SETUP.md`](docs/SYNC_SETUP.md).

## Roadmap

- **v3:** native companion for automatic screen-time input, adaptive difficulty (a per-game skill rating that tunes
  grid size and timers toward a ~70% success rate), an entropy-based Five Petals helper, and more games
  (mini sudoku with a uniqueness-checking solver, anagram sprint, breathing closer).

## Credits

- All pixel art is generated in code for this project.
- Fonts: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and
  [Nunito](https://fonts.google.com/specimen/Nunito), SIL Open Font License, bundled via Fontsource.
- Guess-checking word list built from the [`word-list`](https://www.npmjs.com/package/word-list) npm package (MIT).

## License

MIT. See [LICENSE](LICENSE).
