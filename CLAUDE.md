# Demon Grid

An Immaculate Grid-style game: fill a 3×3 board with Geometry Dash extreme demons that fit both their row and column category. It's a static site with no backend.

## Keep the docs current

- **`docs/LOG.md`: update it whenever we do something on the game, in the same turn.** This covers code, data, balance changes, decisions and research findings. Add to today's date, creating the heading at the top if needed. Say what changed and why, in a line or two each. Leave out questions that led nowhere and work unrelated to the game.
- **`docs/IDEAS.md`:** the user's list of ideas, which you may edit. Add ideas we come up with, and remove those that are built or dropped. Keep the user's own wording.
- **`docs/PLAN.md`:** the design. Correct it when the game stops matching it.
- **`docs/ROADMAP.md`:** the steps left until v3, in build order. Tick off finished steps, and correct later ones when plans change.

## Commands

- `npm run dev`: start the game on Vite's dev server. The daily only loads if `npm run daily` has created today's board
- `npm test`: run all tests (one file: `npx vitest run tests/board.test.ts`)
- `npm run typecheck`: check types
- `npm run build`: check types and build into `dist/`
- `npm run deploy`: test, build and publish to `demongrid.com`, using `wrangler.jsonc`. This changes the live site, so run it only when the user asks. It publishes the local data, not the `data` branch's
- `npm run fetch-data`: refresh `public/data/levels.json` from AREDL and Pointercrate
- `npm run daily`: create the daily boards for today and the next 7 days in `public/data/daily/`, which git ignores, and `index.json`, which lists them all

Run the tests and type check after changing code. Check interface changes in the browser at desktop and phone width.

## Structure

- `scripts/fetch-data.ts`: the only code that calls AREDL and Pointercrate. The game reads the saved snapshot and never calls the APIs.
- `src/data/`: our level format, plus conversion and validation of the two sites' data. `players.ts` lists the players with a category.
- `src/game/`: categories, board generator, difficulty, daily boards, links, rules, search, saved games, streaks and stats. No React here.
- `src/ui/`: React components and `styles.css`
- `tests/`: the board, data and search tests use the real snapshot, so a data refresh can make them fail

Node runs the `.ts` files directly. Keep the `.ts` or `.tsx` extension in imports, and avoid syntax that needs compiling, such as enums.

## Things to know

- **Level IDs are strings.** AREDL lists some levels twice, as Solo and 2P entries with the same in-game ID. The 2P entry is `<id>_2p`.
- **Missing data is `null` and must never match a category.**
- **Category IDs appear in share links and saved games.** Renaming or removing one breaks them, so mention it when you do.
- **The generator only draws categories with at least 40 main-list levels** (`MIN_LEVELS` in `board.ts`). `buildCategories` returns smaller ones too, so that old links keep working.
- **Fairness rules and weights are at the top of `src/game/board.ts`.** A new group whose categories exclude or contain each other must be added to `NO_CROSSING`, and to `exclusive` in `tests/board.test.ts`.
- **A daily board must never change once its day has started (00:00 UTC).** `FIRST_DAY` in `daily.ts` sets the numbering. It's provisional until the test week, then fixed.
- **Measure balance changes.** A category's rarity depends on what it can pair with, not only its weight. Compare a few thousand boards before and after, using a throwaway script outside the project that imports `buildCategories` and `generateBoard`.

## Git

- The GitHub repository is public, so anything pushed can be read by anyone. Commit or push only when the user asks.
- **Pushing to `main` publishes the live site**, through `.github/workflows/publish.yml`.
- The `data` branch holds only the live site's `levels.json` and `daily/`. The daily job in the same workflow updates it at 22:17 UTC. Never merge it with `main`.
- Commits must use the GitHub noreply address set in this clone's local git config. The global config has a personal address, so set the local one again in a new clone.
- Don't put personal details, such as email addresses, in project files.
