# Demon Grid: plan

An Immaculate Grid-style game. The player fills a 3×3 board with Geometry Dash levels, and each level must match both its row category and its column category.

Figures marked "measured" come from the live AREDL API on 2026-12-24. Steps 1–4 of section 9 are built; step 5, playtesting, is next.

## 1. Decisions for you

The rest of the plan assumes the defaults below.

| # | Question | Default |
|---|---|---|
| 1 | Do wrong guesses use up one of the 9 guesses? | Yes, as in Immaculate Grid |
| 2 | Include the 37 legacy levels? | No, main list only |
| 3 | How few answers may a square have? | 10 (raised from 5 after playtesting) |
| 4 | Is the game for extreme demon fans, or everyone? | Extreme demon fans first; a wider mode needs another data source |
| 5 | What is the game called? | Demon Grid |

## 2. Game rules

- The board is 3×3, with 3 row categories and 3 column categories.
- The player has 9 guesses. Right or wrong, each guess uses one.
- A level can be used only once per board. Trying to reuse one is blocked and costs nothing.
- The game ends when the guesses run out, the board is full, or the player gives up.
- The end screen shows the score out of 9, every valid answer for each square, and a shareable emoji grid.
- Hovering over, clicking or tapping a category shows its description. AREDL supplies these for tags.

**Search box:** autocompletes level names after 2 characters and ignores case and punctuation. It shows names only, because position or tags would give answers away. AREDL adds suffixes to some names, such as `OVERDRIVE (smango23)`. Those stay visible so players can tell levels apart.

**Modes**

| Mode | Version | Notes |
|---|---|---|
| Unlimited random | v1 | The link lists the six categories, so a board can be shared |
| Daily | v2 | Same board for everyone, with a streak counter |
| Rarity score | v3 | Needs a backend |

## 3. Data

### AREDL

Base URL: `https://api.aredl.net/v2/api`. The endpoints below are public and need no key.

| Endpoint | Gives | Requests |
|---|---|---|
| `/aredl/levels` | Name, position, tag IDs, enjoyment, NLW and GDDL tier, song ID, in-game level ID | 1 (about 1 MB) |
| `/aredl/tags` | Tag name, description and category | 1 |
| `/aredl/statistics/records` | Record count for every level | 1 |
| `/aredl/profile/user/{id}` | Everything a player has completed | 1 per player |
| `/aredl/levels/{level_id}` | Publisher, verification, packs | 1 per level |
| `/aredl/levels/{level_id}/creators` | Creators | 1 per level |

### Pointercrate

Base URL: `https://pointercrate.com/api`. Public, no key. Used only for player completions, which are combined with AREDL's.

| Endpoint | Gives | Requests |
|---|---|---|
| `/v2/demons/listed/` | In-game level ID of every ranked demon | 1 per 100 demons |
| `/v1/players/{id}/` | A player's records and verifications | 1 per player |

### Coverage

Measured on AREDL, out of 1,715 levels:

| Field | Levels |
|---|---|
| Tags | 1,709 |
| Enjoyment | 1,670 |
| NLW tier | 1,463 |
| Song ID | 1,426 |
| GDDL tier | 350 (too few to use) |

### Snapshot instead of live calls

A script saves the data to a JSON file that ships with the site. This keeps the game fast, keeps it working if AREDL is down, and avoids loading their server.

- **v1** uses AREDL's first three endpoints, plus player completions from both sites, so a refresh is about 21 requests for 5 players.
- **People categories (v2)** need the per-level endpoints. At 1 request per second, fetching details for every level takes about 29 minutes, and creators would take the same again. Do this once, then fetch only new levels daily and re-check old ones on a slow rotation.
- The script refuses to replace a good snapshot if the new one fails validation or has lost more than 5% of its levels.

### Our own level format

Every source is converted to this shape, keyed by in-game level ID.

AREDL lists 21 levels twice, as separate Solo and 2P entries with the same in-game ID. The 2P entry gets `_2p` added to its key, as in AREDL's own URLs. They count as two different levels.

```ts
interface Level {
  id: string;              // in-game level ID, plus "_2p" for 2P entries
  name: string;            // as shown, including any suffix
  baseName: string;        // suffix removed, used by name categories
  position: number;
  legacy: boolean;
  tags: string[];          // AREDL tag names
  enjoyment: number | null;
  nlwTier: string | null;
  songId: number | null;
  records: number | null;  // accepted records, not counting verifications
  completedBy: string[];   // chosen players, from AREDL and Pointercrate
  publisher?: string;      // v2
  creators?: string[];     // v2
  verifier?: string;       // v2
}
```

Missing data is `null` and never matches a category. A level with no enjoyment score must not count as "below 40".

### Later sources

| Source | Would add | What I found |
|---|---|---|
| Level Thumbnails (`levelthumbs.prevter.me`) | Pictures for solved squares | Works. The one image I tried was 1.1 MB, so it needs a smaller size or our own resizing |
| GDDL (`gdladder.com`) | Tiers, possibly easier demons | The API paths I guessed returned 404; needs its real documentation |
| GDBrowser | Downloads, likes, song names | Blocked my automated request, so don't rely on it |

Check each source's terms before using it.

## 4. Categories

A category is a small rule over the level format:

```ts
interface Category {
  id: string;
  label: string;
  description: string;
  group: string;           // used to avoid clashes
  matches(level: Level): boolean;
}
```

| Group | Examples | Version |
|---|---|---|
| Version | 2.1, 2.2, 2.0, 1.9PS | v1 |
| Length | Medium, Long, XL, XXL | v1 |
| Gamemode | Wave, Ship, Cube, UFO, Ball | v1 |
| Gameplay | Timings, Memory, High CPS, Duals | v1 |
| Other | NONG, 2P, Circles | v1 |
| Position | Top 150, #151–500, #501–1000, #1001+ | v1 |
| Enjoyment | 70 or more, 80 or more | v1 |
| Records | Under 25, 100+, 250+, 500+ | v1 |
| NLW tier | 8 categories; small neighbouring tiers are merged, such as Extreme / Insane | v1 |
| Name | One word, starts with S, 5 characters or fewer, contains a digit | v1 |
| Player | Completed by Zoink, wPopoff, Trick, Doggie or Zeronium | v1 |
| People | Published, created or verified by a named person | v2 |

A category needs at least 40 matching levels to be used. v1 has **79 usable categories**.

## 5. Grid generator

1. Pick 6 categories at random: 3 rows and 3 columns. Each pick chooses a group first, using weights, then a category in that group. This stops large groups, such as starting letters, from crowding out the rest.
2. Reject the board if any group appears more than twice.
3. Reject it if a row and a column share a group whose categories exclude or nest inside each other: Version, Length, Position, Enjoyment, Records, NLW tier or Name. Position and NLW tier can't cross each other either, because both rank difficulty. Gamemode, Gameplay and Other can cross, since levels often have several of those tags.
4. Reject it if any square has fewer than 10 or more than 300 answers.
5. Reject it if any two categories on the board share over 90% of the smaller one, because the other then adds almost nothing.
6. Reject it unless 9 different levels can fill the board (a bipartite matching check).
7. Otherwise accept it. If not, try again.

Measured over 20,000 tries per setting, before group weights were added:

| Answers per square | Tries accepted | Average tries needed |
|---|---|---|
| 3–300 | 15.2% | 7 |
| 5–300 | 9.7% | 10 |
| 5–150 | 5.0% | 20 |
| **10–300 (used now)** | **4.0%** | **25** |

In the built game, the slowest of 3,000 boards took about 15 ms. Step 6 never rejected a board in these tests, but it is cheap and guarantees the board can be solved.

In 3,000 boards, the most common category (Wave) was on 26% and the rarest were on about 1%. Change `GROUP_WEIGHTS` or `CATEGORY_WEIGHTS` in `src/game/board.ts` if boards feel repetitive. 1.9PS is weighted down to appear about as often as 2.0.

**Difficulty:** use the smallest square on the board as a first estimate. Answer count isn't the same as difficulty, because famous levels are easier to recall, so tune this through playtesting.

## 6. Technology

| Part | Choice | Why |
|---|---|---|
| Site | Vite, React, TypeScript | Simple static build |
| Styling | Plain CSS | One main screen; no framework needed |
| Tests | Vitest | Works with Vite |
| Saved games | `localStorage` | No accounts needed |
| Hosting | Any static host | No server in v1 or v2 |
| Daily refresh | Scheduled GitHub Action | Runs the snapshot script and redeploys |
| Backend (v3) | Small serverless API and database | Only stores guess counts |

```
gd-guessing-game/
  scripts/
    fetch-data.ts         download, validate, write snapshot
    make-daily.ts         v2: write upcoming daily boards
  public/data/
    levels.json           snapshot
    daily/                v2: one file per date
  src/
    data/                 level format, loading
    game/                 categories, generator, rules (no UI code)
    ui/                   board, search box, results
  tests/
```

`src/game/` has no UI code, so the scripts, site and tests all use the same rules.

## 7. Daily boards (v2)

- Boards are generated ahead of time. Each daily file stores its **categories and valid answer IDs**, so a list change can't alter a puzzle in progress.
- The day changes at 00:00 UTC for everyone.
- Avoid any category used in the previous 3 days.
- Keep a queue of 7 days so you can swap out a bad board.

Answers are present in the browser, so a determined player can look them up. That is fine for a casual game; public leaderboards would need guesses checked on a server.

## 8. Rarity score (v3)

- The browser sends the date, square and level ID for each correct daily guess.
- The server checks the answer against the daily file, then adds to a counter.
- Each square shows the percentage of correct answers that used that level. Lower is better, and an empty square scores 100.
- Limit each browser to one submission per square using a random ID. This deters casual cheating only.
- No names, emails or accounts are stored. Add a short privacy note.

## 9. Build order

### v1: playable prototype
1. **Project setup and snapshot script.** Done when `levels.json` is created and passes validation.
2. **Categories and generator.** Done when tests show that 1,000 seeded boards all meet the section 5 rules, and the same seed always gives the same board.
3. **Game rules.** Done when tests cover right, wrong and repeated guesses, and every way a game can end.
4. **Interface.** Done when a full game works with mouse, keyboard and phone, and survives a page refresh.
5. **Playtest.** Play at least 20 boards, then adjust the categories and limits.

### v2: public launch
6. Daily boards, streaks and sharing.
7. Automatic daily data refresh.
8. People categories.
9. AREDL credit and hosting.

### v3: after launch
10. Rarity backend.
11. Thumbnails and other data sources.

**Stop and check after step 5.** If the boards aren't fun, fix the categories before building anything from v2.

## 10. Risks

| Risk | Response |
|---|---|
| AREDL objects to this use of its data | I found no usage terms in the API docs. Ask in their Discord before launch, and credit them |
| The API changes | Only the snapshot script talks to it, and the last good snapshot stays live |
| Players dispute subjective tags such as "Learny" | Show AREDL's description and reveal all answers at the end |
| Too hard for casual players | Lean towards well-known levels, or add an easier source |
| A shared random board changes after a data refresh | Solved: links store the categories, so the board stays the same. Its valid answers can still shift slightly |
| Player names change or include alternates | Match people by AREDL's user ID, not by name |
