# Project log

What has been done on the game, newest day first. Within a day, entries are in the order they happened. Simulation figures were correct when written and change with the data and settings.

## 2026-12-30

- **Automatic publishing (roadmap step 12):** added `.github/workflows/publish.yml`. Each push to `main` takes the level data and daily boards from the `data` branch, tests, builds and publishes. A failure at any point leaves the live site as it is. The first run took about 20 seconds.
- Checked that a failing test stops the publish, using a temporary branch. The live site stayed on the previous version.
- **Daily job (roadmap step 13):** the publish workflow also runs at 22:17 UTC every day, or by hand. It refreshes the levels, creates the next board, tests, builds, saves to `data` and publishes. If the refresh fails twice, it carries on with the last good data and reports the failure at the end.
- GitHub may turn off scheduled jobs after 60 days without activity, and doesn't say whether the job's own commits count. The job sends a warning after 50 days without a commit on `main`. Automatic workarounds were left out, because GitHub disabled a popular one for breaking its terms.
- If a push and the daily job overlap, both run, one after the other.

## 2026-12-29

- **Daily boards (roadmap step 6):** `npm run daily` creates today's board and the next 7, each saved with its categories and answers. Boards for later days get fresh answers on every run and are replaced if they break a rule. Today's and past boards never change, and a damaged one stops the run.
- A replaced board also avoids the categories of the 3 days after it, so replacing one never forces the next ones to change.
- Simulated 729 days: every day got a board, and none repeated. Compared with random boards, the 3-day rule makes common categories a little rarer (Wave 25% to 19%, 2.2 28% to 18%) and players more common (26% to 36% of boards). Left as it is. A file is typically 8 KB and at most 22 KB.
- The hardest square typically has 20 answers on Easy days, 14 on Medium and 12 on Hard.
- Board #1 is provisionally 2026-12-28. It will be reset to the first day of the test week.
- Bought `demongrid.com` through Cloudflare (roadmap step 2).
- **Daily results (roadmap step 7):** dailies are saved by date, apart from random boards, and never dropped. The streak and stats are worked out from them, and only count boards finished on their day with at least one guess. Not on screen yet.
- A finished daily is final, so a second tab that still shows it unfinished can't overwrite it.
- Search and the answers list now include answers that moved to the legacy list after the board was made. An answer that AREDL deletes completely can't be shown, because its name is no longer in the data.
- Saved games are checked more strictly, so a damaged one is dropped instead of breaking the page.
- Decided to allow hand-made daily boards before launch (roadmap step 14), so they can have themes and use small or custom categories, such as levels by one creator. Automatic creator and verifier categories wait until after v3.
- **Daily screen (roadmap step 8):** the game opens on today's board, with Daily and Unlimited buttons at the top. Dailies show their number and difficulty and, once finished, the streak and the time until the next board. `#daily-12` links open a daily, and results start with `Demon Grid #12 7/9`.
- A visit without a link used to open the last random board. Unlimited does that now.
- The browser's back button returns to the previous mode after switching between Daily and Unlimited.
- A link to a board that isn't out yet opens today's with a message. Giving up on today's board before guessing warns that it won't count for the streak.
- Daily files may now have any difficulty, for hand-made boards. The planner still replaces generated boards that don't match their weekday.
- The new buttons and label take up height, so on short windows (about 650 px) the buttons under the board need scrolling.
- **Past dailies (roadmap step 9):** a Past boards button next to the daily's number lists earlier boards, newest first, with the difficulty, date and score, or whether they are unplayed or in progress. Past boards say that they don't count for the streak.
- `npm run daily` also writes `daily/index.json`, which lists every board's date and difficulty. The list uses it instead of downloading every board. A damaged past board is left out with a warning.
- **Stats window (roadmap step 10):** a Stats button next to the daily's number, and a link after finishing one, show the current and best streak, boards played, average score and a bar for each score. It says what counts, and that stats are saved only in this browser.
- **Cloudflare (roadmap step 11):** added `wrangler.jsonc`, which serves `dist/` on `demongrid.com` only, because saved games belong to one address. `npm run deploy` tests, builds and publishes. Requests for plain files are free and unlimited on Cloudflare.
- `public/_headers` lets browsers keep the files in `assets/`, whose names change with their contents. Everything else, including level data, is checked for a new version on each visit. Tested with Cloudflare's local server.
- Published to `https://demongrid.com` for the first time. Checked live: https and the redirect from http, compression, caching, missing boards, and a game from first guess to streak. Both copy buttons work on a phone.

## 2026-12-28

- **Permission (roadmap step 1):** asked AREDL and Pointercrate whether the game may use their data. Pointercrate said yes. AREDL hasn't answered yet, and Level Thumbnails hasn't been asked.

## 2026-12-27

- **Small categories (roadmap step 4):** a shared link or saved game keeps working when one of its categories drops below 40 levels. The minimum moved from `categories.ts` to the generator in `board.ts`. New boards are unchanged: 3,000 seeds gave the same boards before and after.
- **Difficulty (roadmap step 5):** added `src/game/difficulty.ts`, which rates a board Easy, Medium or Hard by the well-known answers in its hardest square. Over 3,000 random boards, 28% are Easy, 28% Medium and 44% Hard, so daily boards can be found for every difficulty.
- Decided to make the GitHub repository public when it is recreated, instead of at launch. Backed up the full local history, including `v1`, outside the project first.
- Added the AGPL-3.0 licence (version 3 only). It covers the code, not the level data from AREDL and Pointercrate.
- Searched the files and full history for secrets and personal details, and found none. Recreated `Epis562/demon-grid` as a public repository with the clean history (roadmap step 3).

## 2026-12-26

- Animated the background embers. They rise from the ground in two layers at different speeds and fade out behind the board. They stay still for people who ask their device for reduced motion.
- Fixed a blank page when opening the game over plain http, such as on a phone over Wi-Fi. Creating a board used a browser function that only exists on https and localhost. The copy buttons still need https or localhost.
- On touch devices the game now scrolls inside a fixed page, so the browser's address bar doesn't slide away and resize the layout.
- Hover effects now need a mouse. On phones, the last square tapped stayed highlighted.

### Player category research
- Compared completions on Pointercrate and AREDL for the top players. Accounts can be matched by the record videos they share on the same level, which also finds renamed players, such as Laysah (Laser on AREDL) and Cookie (notTheGolden).
- Pointercrate also has records below its top 150. Using both sites for every level beats using Pointercrate for the top 150 only: wPopoff goes from 69 main-list levels to 127, and kloone from 62 to 145.
- wPopoff and Doggie only have their verifications on AREDL (3 and 9 levels), so Pointercrate supplies nearly all of their completions.
- 23 of Pointercrate's top 150 are unrated and aren't on AREDL's main list, so the game can't use them.
- Neither API lists a GRIEF completion by Zoink today.

### Player categories
- Added "Completed by" categories for Zoink (200 levels), wPopoff (127), Trick (129), Doggie (105) and Zeronium (1,055), chosen because they are well known. There are now 78 categories.
- Completions and verifications from AREDL and Pointercrate are combined for every level. The snapshot stores them in `completedBy`, and account IDs are in `src/data/players.ts`.
- Kept Zeronium despite his 1,055 levels. Long is larger (about 1,190), and over 3,000 boards he appears on 5.5% and doesn't change the typical hardest square (15 answers). His squares are easier, with about 100 answers against 43 for the other players.
- Left the Player group at the default weight of 1. About 27% of boards have a player, and each player is on 4% to 7%. A weight of 2 would raise that to 44% of boards.
- Renamed `scripts/fetch-aredl.ts` to `fetch-data.ts`, because it now calls Pointercrate too. It refuses to save if a player loses all, or over 5%, of their completions.
- Refreshed the level data. No levels were added, and 44 changed position.

### #1001+ category
- Added a #1001+ position category with 677 levels, making 79 categories. Over 5,000 boards it appears on 10.3%, its typical square has 92 answers, and the typical hardest square stays at 15.
- Position categories together stay on about 41% of boards, so the other three each appear less: Top 150 went from 10.0% to 7.6%, and the other two from about 17% to 13%.
- It can't cross Zoink, wPopoff, Trick or Doggie, who have fewer than 10 levels there, or six broad categories such as 2.1 and Long, which share over 300.

### Docs
- Moved `IDEAS.md`, `LOG.md` and `PLAN.md` into `docs/`.
- Shortened `PLAN.md` to the current design and the work that's left, because this log covers the history.

### Under 25 records
- After over 20 playtest games, lowered "Under 25 records" to a weight of 0.5. It felt too common, and it is very hard when crossed with a position category other than Top 150, because the levels left are little known.
- Over 10,000 boards per setting, it went from 11.7% of boards to 6.7%, and those hard crossings went from 1.9% to 1.1%. A weight of 0.25 would give 3.7% and 0.6%.
- The other record categories each appear 1 to 2 points more often, because they share the group's weight.
- Then blocked it from crossing any position category except Top 150. It is now on 6.3% of boards, over 6,000 boards.
- Position categories after the block: any on 38.9% of boards, #151–500 on 12.8%, #501–1000 on 12.3%, #1001+ on 9.4% and Top 150 on 7.0%.
- 55 main-list levels have 1,000 or more records, so a 1000+ category is possible. It would be on about 2% of boards.
- Changed the record categories to under 50, 250+, 500+ and 1000+. Under 50 has 743 levels instead of 473, so there are more to choose from, and 100+ was too broad to be interesting. Under 50 keeps the 0.5 weight and the position block.
- Over 6,000 boards: under 50 is on 5.9%, 250+ on 12.8%, 500+ on 8.4% and 1000+ on 2.5%. There are still 79 categories.
- Links and saved games that use the old under 25 or 100+ categories no longer open.
- Removed the position block again. With 743 levels to choose from it's no longer needed, and it made the category too easy: all of the current top 20 have under 50 records, so those popular levels answered most squares.
- Over 10,000 boards, under 50 went from 5.3% to 6.5% of boards. Its squares that a top 20 level can answer went from 77% to 73%, and boards where that works for all three of its squares went from 48% to 39%. So the problem is smaller but not gone. Left as it is for now.

### v1 done
- Marked v1 as done after more than 20 playtest games, and tagged it `v1`. Testing on a real phone, Safari and Firefox moves to v2.

### Roadmap to v3
- Added `ROADMAP.md` with the 30 steps left until v3. `PLAN.md` keeps the design, with the new decisions added.
- **v2:** daily boards that get harder through the week, streaks for finishing, playable past days, stats, a daily automatic refresh saved to a `data` branch, and hosting on Cloudflare with our own domain. The repository becomes public at launch under AGPL-3.0.
- **v3:** rarity score, custom mode and thumbnails, released together. PvP and easier demons wait until after v3.
- Dropped the publisher and creator categories. Looked up the 12 most frequent publishers in a sample of 100 levels, and the 10 most frequent creators in a sample of 40. The most anyone had was 7 published and 33 created (Realvet). 14 of those 40 levels list no creators.
- Tried a difficulty measure: the fewest well-known answers in any square, where well known means top 100 or 250+ records (416 levels). Over 10,000 boards the median is 3, 34% have 5 or more in every square, and about 13% have a square with none.
- Simulated 2,800 daily boards with the weekly difficulty and the 3-day category rule. Every day got a board, usually within 3 tries. The typical smallest square has about 20 answers on easy days, 15 on medium and 12 on hard.
- Position ranges for custom mode work down to the top 100, where 17 categories have 40 levels.
- Level Thumbnails has a picture for all 50 levels checked. The smallest size is 59 to 277 KB, so we would shrink them ourselves.
- Pointercrate's API docs don't mention usage terms.

## 2026-12-25

### Playtest feedback and research
- Added `IDEAS.md` for ideas from playtesting.
- Checked AREDL for record data. One request returns the record count of every level, and one request per player returns everything they have completed. No login is needed.
- "Verified by" categories mostly won't work: even Zoink (15) and Zeronium (37) have fewer than 40 verified levels on the main list.
- Checked Pointercrate. Its API is public and includes level IDs, verifiers and records. Its records haven't been compared with AREDL's yet.

### Board balance
- Raised the minimum answers per square from 5 to 10. The hardest square on a typical board went from 9 answers to 14.
- Added record count categories: under 25, 100+, 250+ and 500+. Verifications aren't counted. The snapshot now stores record counts.
- Merged small neighbouring NLW tiers, giving 8 NLW categories. Left out the "Fuck" tier because its 32 levels are spread over the whole list.
- Changed group weights: Name 2 → 3, NLW tier 1 → 0.5, Position 2 → 1.
- Stopped Position and NLW tier categories from crossing, because both rank difficulty. They can still be on the same side of a board.
- Gave 1.9PS a weight of 0.25. It appeared on 5.0% of boards against 1.2% for 2.0, and now appears on about 1.5%.
- Category labels now shrink to fit, because long tier names were splitting across lines on phones.
- Links and saved games that use the old separate NLW tiers no longer open.

### Category rarity
- Simulated 10,000 boards and measured all 73 categories. They range from 27.48% (2.2) to 0.71% (Bossfight).
- Enjoyment categories and NONG are common because their groups are small. Lowering the weights of Enjoyment and Other would fix this. Not changed.
- Bossfight has exactly 40 levels, the minimum, so it disappears if it loses one.

### Repository
- Created the private GitHub repository `Epis562/gd-guessing-game`.
- Switched the project to a GitHub noreply address and rewrote both commits to use it. GitHub still holds the old commits by ID, so delete and recreate the repository before ever making it public.
- Added this log and `CLAUDE.md`.

### Name
- Named the game Demon Grid, replacing the working title "GD Grid" in the game, copied results and docs. Renamed the GitHub repository to `Epis562/demon-grid`. The project folder is still called `gd-guessing-game`, and saved games keep their old storage key so none are lost.
- Tightened the header on phones so the longer name and the buttons stay on one line.

### Visual redesign
- Restyled the game around the new logo: its four bands of orange, black outline and pixel steps are now used for squares, buttons and dialogs, over a dark cave. Dashllion and AREDL were the references.
- Moved to one centred column, with the logo and messages above the board and the buttons below it. Squares are wide on desktop, which leaves room for level thumbnails later, and stay square on phones.
- Added a row of nine blocks showing each guess as right, wrong or still to come, and the number of filled squares in the board's empty corner.
- Added a cube that moves along the ground with each guess and jumps when one is right. It is also the site icon. Movement is off for people who ask their device for reduced motion.
- Replaced the Lilita One and Nunito fonts with Saira, whose narrow widths fit long level names. No category label breaks across lines at 375px wide, but 11 level names have a word too long to stay whole there.
- Cropped the logo's empty edges and saved it with a palette: 18 KB to 5 KB, with identical pixels.
- Checked in the browser at phone, tablet and desktop sizes. Not tested on a real phone, in Safari or in Firefox.
- Switched to a gold version of the logo and made the game red. Gold marks things to act on, such as guesses left, the main button and the highlighted search result. The cave, squares, borders and cube are red.
- Gave dialogs and category descriptions a raised frame shaded on all four sides, with the same notched corners as the buttons. Before, only the bottom edge had depth.
- Fixed row labels that didn't fill their row's height in some browsers.
- Made the squares grey with a faint red tint instead of red, so the board stands out from the cave.
- Recoloured the buttons to go with them: New board is gold, the copy buttons are the same tinted grey and Give up is a brighter red.
- Closed the gaps in the corners of the black outline on buttons, squares and guess blocks.

## 2026-12-24

### Planning
- Checked the AREDL API: 1,715 levels, nearly all tagged, no login needed.
- Wrote `PLAN.md`. Decided that wrong guesses use a turn, legacy levels are left out, and the game is for extreme demon fans first.

### v1: playable game
- **Data:** `npm run fetch-data` saves AREDL's levels to `public/data/levels.json`. It refuses to save a snapshot that fails validation or has lost more than 5% of its levels.
- **Level IDs:** AREDL lists 21 levels twice, as Solo and 2P entries with the same in-game ID. The 2P entries use `<id>_2p`.
- **Boards:** a generator that only accepts fair boards. It picks a category group by weight, then a category in that group.
- **Rules:** 9 guesses. Reusing a placed level, or repeating a wrong guess in the same square, is blocked and costs nothing.
- **Interface:** board, level search, answers for every square at the end, copyable result, saved games, and layouts for desktop and phone.
- **Links:** they store the six categories instead of a random seed, so a shared board stays the same after a data refresh.
- Played it in the browser at desktop and phone sizes. Not tested on a real phone, in Safari or in Firefox.
- Set up git and made the first commit.
