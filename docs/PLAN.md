# Demon Grid: plan

An Immaculate Grid-style game. The player fills a 3×3 board with Geometry Dash extreme demons, and each level must match both its row category and its column category.

This file covers the current design and what is left to build. `LOG.md` has the history and the measurements behind each decision, and `IDEAS.md` has ideas that aren't planned yet.

## 1. Where it stands

**v1 is built and being playtested.** It has:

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

A category needs at least 40 levels. The generator picks six by weight and accepts the board only if:

- no group appears more than twice
- no row crosses a column that excludes, contains or nearly repeats it
- every square has 10 to 300 answers
- nine different levels can fill the board

The limits and weights are at the top of `src/game/board.ts`. Use the smallest square as a first estimate of difficulty, but famous levels are easier to recall, so tune by playtesting.

## 3. What's left

### Finish v1
1. **Playtest:** over 20 boards played. Keep adjusting the categories and limits as problems come up. If the boards aren't fun, fix that before starting v2.
2. **Test on more browsers:** a real phone, Safari and Firefox.

### v2: public launch
3. **Daily boards**, with a streak counter and sharing. See section 4.
4. **Automatic data refresh:** a scheduled GitHub Action that runs the snapshot script and redeploys.
5. **People categories:** published or created by a named person. First check that enough people have 40 levels. "Verified by" was checked and mostly won't work.
6. **Permission and credit:** ask AREDL and Pointercrate whether this use of their data is fine. The page footer already credits both.
7. **Hosting** on any static host, over https, which the copy buttons need. Before making the repository public, delete and recreate it, because GitHub still holds old commits with a personal address.

### v3: after launch
8. **Rarity score** for daily boards. See section 5.
9. **Level thumbnails** on solved squares, and other data sources.

## 4. Daily boards (v2)

- Boards are generated ahead of time by a script, one file per date. Each file stores its **categories and valid answer IDs**, so a list change can't alter a puzzle in progress.
- The day changes at 00:00 UTC for everyone.
- Avoid any category used in the previous 3 days.
- Keep a queue of 7 days so a bad board can be swapped out.

Answers are present in the browser, so a determined player can look them up. That is fine for a casual game. Public leaderboards would need guesses checked on a server.

## 5. Rarity score (v3)

- Needs a small serverless API and database, which only store guess counts.
- The browser sends the date, square and level ID for each correct daily guess. The server checks it against the daily file, then adds to a counter.
- Each square shows the percentage of correct answers that used that level. Lower is better, and an empty square scores 100.
- Limit each browser to one submission per square using a random ID. This deters casual cheating only.
- No names, emails or accounts are stored. Add a short privacy note.

## 6. Sources for later work

| Source | Would add | What we know |
|---|---|---|
| AREDL `/aredl/levels/{level_id}` | Publisher, verification, packs | 1 request per level, so about 29 minutes at 1 per second. Fetch everything once, then only new levels |
| AREDL `/aredl/levels/{level_id}/creators` | Creators | The same again |
| Level Thumbnails (`levelthumbs.prevter.me`) | Pictures for solved squares | Works. The one image tried was 1.1 MB, so it needs a smaller size or our own resizing |
| GDDL (`gdladder.com`) | Tiers, possibly easier demons | The API paths guessed returned 404; needs its real documentation |
| GDBrowser | Downloads, likes, song names | Blocked an automated request, so don't rely on it |

AREDL's base URL is `https://api.aredl.net/v2/api`. It limits how fast requests can be made. Check each source's terms before using it.

## 7. Risks

| Risk | Response |
|---|---|
| AREDL or Pointercrate objects to this use of its data | No usage terms were found in AREDL's API docs, and Pointercrate's haven't been checked. Ask both before launch |
| An API changes | Only the snapshot script calls them, and the last good snapshot stays live |
| Players dispute subjective tags such as "Learny" | AREDL's description is shown, and all answers are revealed at the end |
| Too hard for casual players | Lean towards well-known levels, or add an easier source |
| A shared board changes after a data refresh | Links store the categories, so only its valid answers can shift slightly |
