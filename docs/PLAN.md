# Demon Grid: plan

An Immaculate Grid-style game. The player fills a 3×3 board with Geometry Dash extreme demons, and each level must match both its row category and its column category.

This file covers the design, including the parts that aren't built yet. `ROADMAP.md` has the steps left to build, `LOG.md` has the history and the measurements behind each decision, and `IDEAS.md` has the user's ideas.

## 1. Where it stands

**v1 is done** (2026-12-26, tagged `v1`), after more than 20 playtest games. v2, the public launch, is next. v1 has:

- unlimited random boards that can be shared by link
- 79 categories, and a generator that only accepts fair boards
- level search, saved games, answers at the end and a copyable result
- a saved snapshot of level data from AREDL and Pointercrate, refreshed by hand
- layouts for desktop and phone

It isn't hosted yet.

## 2. Current design

### Decisions

| Question | Answer |
|---|---|
| Who is it for? | Extreme demon fans first. A wider mode needs another data source |
| Which levels? | AREDL's main list only, without legacy levels |
| Do wrong guesses use up one of the 9 guesses? | Yes, as in Immaculate Grid |
| What costs nothing? | Reusing a placed level, or repeating a wrong guess in the same square. Both are blocked |
| What does search show? | Names only, because position or tags would give answers away |

### Data

- The game reads `public/data/levels.json` and never calls an API. This keeps it fast and working when a source is down.
- **AREDL** supplies the levels, tags, positions, enjoyment, NLW tiers and record counts.
- **Pointercrate** is used only for player completions, which are combined with AREDL's.
- A refresh takes about 21 requests. It is refused if the new data fails validation.
- Missing data is `null` and never matches a category.

### Boards

The generator only uses categories with at least 40 levels. Shared links and saved games still open if one of theirs drops below that. The generator picks six by weight and accepts the board only if:

- no group appears more than twice
- no row crosses a column that excludes, contains or nearly repeats it
- every square has 10 to 300 answers
- nine different levels can fill the board

The limits and weights are at the top of `src/game/board.ts`. Use the smallest square as a first estimate of difficulty, but famous levels are easier to recall, so tune by playtesting.

## 3. What's left

`ROADMAP.md` has every step. In short:

- **v2, the public launch:** daily boards with streaks and stats, automatic data refreshes, and hosting.
- **v3:** rarity score, custom mode and thumbnails, released together.

Decisions for the launch:

| Question | Answer |
|---|---|
| Hosting | Cloudflare, on `demongrid.com`. v3's server and database can run there too |
| Repository | Public, under AGPL-3.0. Recreated on 2026-12-27 to remove old commits with a personal address |
| Data refresh | Every day, by a GitHub Action that saves to a separate `data` branch |
| Permission | Pointercrate said yes on 2026-12-28. AREDL has been asked. Launch on its yes, or after 2 weeks without an answer |
| Analytics | Cloudflare Web Analytics, which uses no cookies |
| Feedback | A form linked in the footer |
| People categories | Dropped from the generator, because no publisher or creator checked has 40 levels. Hand-made daily boards can use them |

Keep adjusting the categories and limits in `src/game/` as playtesting turns up problems.

## 4. Daily boards (v2)

- Boards are generated ahead of time by a script, one file per date. Each file stores its **categories and valid answer IDs**, so a list change can't alter a puzzle in progress.
- The day changes at 00:00 UTC for everyone. The site opens on today's board. If the day changes while a board is open, the new one is offered and the old one stays.
- Avoid any category used in the previous 3 days.
- Keep a queue of 7 days. Boards go live automatically, but any future one can be previewed and swapped.
- Boards can also be made by hand, with small or custom categories that unlimited modes don't use. They need at least 3 answers per square, are never replaced automatically, and show their real difficulty even if it doesn't match the weekday.
- Boards are numbered, such as "Demon Grid #12", and `#daily-12` links to one. Today's board shows no code in the address bar, so a bookmark always opens the current day.
- `daily/index.json` lists the date and difficulty of every board, so the list of past boards doesn't need each file.
- Random boards are under Unlimited, next to Daily at the top.

**Difficulty** follows the week and is shown on the board. It counts the well-known answers in the square that has the fewest. A level is well known if it's in the top 100 or has 250 or more records.

| Days | Difficulty | Well-known answers in the hardest square |
|---|---|---|
| Monday to Wednesday | Easy | 6 or more |
| Thursday to Saturday | Medium | 3 to 5 |
| Sunday | Hard | 0 to 2 |

**Streak:** a board counts if it's finished before 00:00 UTC on its day, whatever the score. Giving up counts after at least one guess. Past boards can be played from a list, but don't count. A finished result is final.

**Stats** use the same boards as the streak: current and best streak, games played, average score, and how often each score was reached. The Stats button is next to the daily's number, and the window says that they are saved only in this browser.

Answers are present in the browser, so a determined player can look them up. That is fine for a casual game. Public leaderboards would need guesses checked on a server.

## 5. Rarity score (v3)

- Daily boards only. It needs a small server and database, which store guess counts.
- The browser sends the date, square and level ID for each correct daily guess. The server checks it against the daily file, then adds to a counter.
- Each square shows the percentage of correct answers that used that level, right after the guess. Lower is better, and an empty square scores 100. The total is out of 900.
- Percentages update until 00:00 UTC and are then final. Late plays are scored against the final numbers without changing them.
- Limit each browser to one submission per square using a random ID. This deters casual cheating only.
- No names, emails or accounts are stored. The privacy note explains what is sent.

## 6. Custom mode (v3)

- Unlimited boards made from the player's settings: categories on or off, a position range and a difficulty. Players can also pick all six categories by hand.
- If the settings can't make a fair board, allow as few as 3 answers per square and warn the player. If that fails too, say which setting to change.
- No streak, stats or rarity score.

## 7. Thumbnails (v3)

- Solved squares show the level's picture, from our own small copies.
- This needs permission from Level Thumbnails. If they refuse or don't answer, v3 is released without pictures.

## 8. Sources for later work

| Source | Would add | What we know |
|---|---|---|
| AREDL `/aredl/levels/{level_id}` | Publisher, creators, verification, packs, GDDL tier | 1 request per level, so about 29 minutes at 1 per second. Fetch everything once, then only new levels |
| Level Thumbnails (`levelthumbs.prevter.me`) | Pictures for solved squares | Works. All 50 levels checked have a picture. Adding `/small` to the address gives 59 to 277 KB, which still needs our own resizing |
| GDDL (`gdladder.com`) | Tiers, possibly easier demons | The API paths guessed returned 404; needs its real documentation |
| GDBrowser | Downloads, likes, song names | Blocked an automated request, so don't rely on it |

AREDL's base URL is `https://api.aredl.net/v2/api`. It limits how fast requests can be made. Check each source's terms before using it.

## 9. Risks

| Risk | Response |
|---|---|
| AREDL objects to this use of its data | No usage terms were found in its API docs. It has been asked, and Pointercrate has already agreed |
| An API changes | Only the snapshot script calls them, and the last good snapshot stays live |
| Players dispute subjective tags such as "Learny" | AREDL's description is shown, and all answers are revealed at the end |
| Too hard for casual players | Easy daily boards early in the week, and an Easy setting in custom mode. Later, an easier source |
| The daily job stops running | 7 days of boards are always ready, and GitHub emails when a job fails |
| More players than the free server allows | The game works without percentages. Move to Cloudflare's $5 a month plan |
| A shared board changes after a data refresh | Links store the categories, so only its valid answers can shift slightly |
