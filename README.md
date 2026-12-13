# Petal Break ✿

**A break that ends.** Petal Break is a tiny pixel-garden web app you open instead of a social feed.
Each day you get one short break: three little puzzles, about five minutes in all. Then it tells
you you're done and sends you off to do something else.

Every game you finish waters its own plant, so over the days a cozy cherry-blossom garden grows.

<p align="center">
  <img src="docs/screenshots/08-garden-grown.png" width="230" alt="The garden after two weeks, with lavender, mint and tulips in bloom">
  <img src="docs/screenshots/04b-five-petals-playing.png" width="230" alt="Five Petals, a five-letter word guessing game">
  <img src="docs/screenshots/03b-leaf-hunt-playing.png" width="230" alt="Leaf Hunt, a themed word search">
  <img src="docs/screenshots/02b-twin-blooms-playing.png" width="230" alt="Twin Blooms, a memory pairs game">
</p>

> **Live demo:** `https://<your-username>.github.io/<repo-name>/` (see [Deploy](#deploy))

## Why

Feeds are designed never to run out. Petal Break is designed around the opposite rules:

| Feeds | Petal Break |
|---|---|
| Infinite content | Three puzzles a day, the same for everyone |
| Autoplay and "one more" | Every game has a hard end, then a "you're done" screen |
| Streaks and loss aversion | No streaks. Plants never wilt; missing a day costs nothing |
| Notifications, ads, accounts | None. Works offline, data stays on your device |

## The games (phase 1)

| Game | Plant | How it plays |
|---|---|---|
| **Five Petals** | Lavender | Guess a hidden five-letter word with six hearts. ✿ = right spot, • = in the word. |
| **Leaf Hunt** | Mint | Find six themed words in an 8×8 grid by dragging (or tapping first and last letters). Three-minute vine timer. |
| **Twin Blooms** | Tulips | Flip cards to match eight pairs of pixel icons in as few moves as possible. |

The order of the three games is shuffled daily. Plants grow through six stages
(seed, sprout, seedling, budding, blooming, full bloom), and the cherry trees gain blossoms with every finished break.

## Under the hood

The interesting parts are the generators, all written from scratch and deterministic, so there is no server:

- **Seeded daily content.** The local date is hashed (FNV-1a) into a `mulberry32` PRNG, with an independent
  stream per purpose (`rngFor(date, 'leaf-hunt')`). Answers walk through a fixed shuffle of the answer list,
  so no word repeats for 605 days. → [`src/lib/rng.ts`](src/lib/rng.ts)
- **Word search by backtracking.** Words are placed longest-first by depth-first search over every
  (row, col, direction) candidate in seeded random order, undoing writes on dead ends. A word may cross
  others but never hide entirely inside one (RAIN inside RAINBOW), and finished grids are rejected if the
  filler letters accidentally spell a target word a second time, so every word has exactly one answer.
  → [`src/games/leafHunt/generator.ts`](src/games/leafHunt/generator.ts)
- **Correct duplicate-letter scoring.** Two-pass scoring where exact matches claim letters first.
  → [`src/games/fivePetals/logic.ts`](src/games/fivePetals/logic.ts)
- **Pixel art in code.** A small `PixelCanvas` toolkit draws sprites procedurally (circles, implicit curves
  like the heart equation, polygons, auto-outlining, dithered shading) and renders them as run-length-merged
  SVG rects. Every sprite in the app, including the garden, plants at each growth stage and card icons,
  is generated this way: no image assets. → [`src/pixel/`](src/pixel)
- **Resumable sessions.** Each game's in-progress state is persisted to `localStorage`, so closing the tab
  mid-puzzle resumes exactly where you left off.

### Stack

React 19, TypeScript, Vite, Vitest, `vite-plugin-pwa` (installable, offline). No backend, no router,
no state library: one React context over a versioned `localStorage` save.

### Accessibility

- Feedback never relies on colour alone (petal and dot marks on tiles, text labels on everything).
- Full keyboard play: physical typing in Five Petals, arrow-key grid navigation in Leaf Hunt.
- Screen-reader labels and polite live regions for every move.
- `prefers-reduced-motion` turns off flips, falling petals and sparkles.
- Body text is ink on cream (high contrast); pixel fonts are reserved for short labels.

## Project layout

```
src/
  games/
    fivePetals/   logic, answer list, generated valid-word list, UI
    leafHunt/     backtracking generator, themes, UI
    twinBlooms/   seeded deck, UI
    types.ts      game metadata (names, plants, colours, rules)
  pixel/          PixelCanvas toolkit, sprites, plants, garden scene
  components/     handheld frame, garden, session flow, done/week/info screens
  lib/            rng, dates, storage, session ordering, growth rules
  __tests__/      Vitest suites
scripts/          word list builder, icon renderer, screenshot walkthrough
```

## Run it

Requires Node 20.19+ or 22.12+ (current LTS recommended).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 25 unit tests
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## Deploy

The repo includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which tests, builds
and publishes to GitHub Pages on every push to `main`.

1. Push the project to a GitHub repository.
2. In the repo go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Push to `main` (or run the workflow manually). The site appears at `https://<user>.github.io/<repo>/`.

Vite is configured with `base: './'`, so the build works under any repository name without changes.

## Roadmap

- **Phase 2:** Anagram sprint, mini sudoku (with a uniqueness-checking solver), sequence recall,
  maths sprint, and a breathing exercise to close the session. The daily session then picks 3 of N.
- **Phase 3:** An entropy-based solver that rates each Five Petals guess by expected information gain,
  adaptive difficulty (a per-game skill rating that tunes grid size and time limits toward a ~70% success
  rate), and a stats page.

## Credits

- All pixel art is generated in code for this project.
- Fonts: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) and
  [Nunito](https://fonts.google.com/specimen/Nunito), SIL Open Font License, bundled via Fontsource.
- Guess-checking word list built from the [`word-list`](https://www.npmjs.com/package/word-list) npm
  package (MIT). The daily answer list is hand-picked.

## License

MIT. See [LICENSE](LICENSE).
