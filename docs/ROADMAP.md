# Demon Grid: roadmap to v3

Every step left until v3 is finished, in build order. `PLAN.md` has the design rules these steps follow, and `LOG.md` has the research behind them.

- **You** marks what only you can do, such as buying, signing up and sending messages.
- A step is finished when its "Done when" is true, the tests and type check pass, and `LOG.md` is updated.
- Tick steps off here as they are finished.

| Release | Steps | What players get |
|---|---|---|
| v2: public launch | 1–20 | Daily boards, streaks and stats, on a public site that updates itself |
| v3 | 21–30 | Rarity score, custom mode and thumbnails, released together |

There is no launch date. The waits are up to 2 weeks for permission (step 1) and about a week of testing (step 19).

---

# v2: public launch

## Groundwork

### [ ] 1. Ask for permission
Do this first, because the 2-week wait starts here.
- Draft one message each for AREDL, Pointercrate and Level Thumbnails. Say what the game is, which data it uses, how often it asks for it (about 21 requests a day), and how they are credited.
- Ask Level Thumbnails whether we may keep small copies of their pictures. It is only needed for v3, but asking now avoids a wait later.
- **You:** send them, and note the date in `LOG.md`.
- Pointercrate: asked, and said yes (2026-12-28).
- AREDL: asked by 2026-12-28, waiting for an answer.
- Level Thumbnails: not asked yet.

**If AREDL or Pointercrate says no:** stop and rethink before going further. **If they don't answer:** the launch can go ahead after 2 weeks.

**Done when** all three messages are sent.

### [x] 2. Get the domain
- **You:** choose and buy the name. Done: `demongrid.com`, bought through Cloudflare on 2026-12-29.
- Don't share any other address for the game before launch. Saved games and streaks belong to the address, so moving loses them.

**Done when** you own the domain.

### [x] 3. Recreate the GitHub repository
GitHub still held old commits with a personal address. The local history is clean: all commits use the noreply address. Do this before step 11, because recreating the repository also deletes its secrets.
- Make a full backup copy of the local repository, including the `v1` tag.
- **You:** delete `Epis562/demon-grid` on GitHub. This can't be undone, so check the backup first.
- Create it again with the same name, this time public. Push `main` and `v1`.
- Check that the new repository has no old commits and that the noreply address is still set locally.

**Done when** the new public repository has the full clean history.

### [x] 4. Make boards survive automatic refreshes
Once data refreshes daily, categories and levels change without anyone watching.
- `categories.ts`: keep every category, and apply the 40-level minimum only when generating a board. Before this, a shared link stopped working as soon as one of its categories drops to 39 levels.
- `board.ts`: `boardFromId` accepts those smaller categories if the board can still be filled.
- Tests: a link with a 39-level category opens, and the generator never uses that category.

**Done when** both tests pass.

## Daily boards

### [x] 5. Measure difficulty
- New `src/game/difficulty.ts`. It finds the square with the fewest well-known answers and returns Easy, Medium or Hard. The limits are in `PLAN.md` section 4.
- Keep the limits together at the top of the file, because the test week will probably change them.
- Tests: boards on each side of both limits.

**Done when** any board can be given a difficulty.

### [x] 6. Generate daily boards
- New `src/game/daily.ts`: turns a date into a board number and back, says which difficulty a date has, and checks a daily file. `src/game/dailyPlanner.ts` picks the boards.
- New `scripts/daily.ts`, run with `npm run daily`. It writes `public/data/daily/<date>.json` until the next 7 days are ready, and today's if it's missing.
- Each file holds the number, date, difficulty, the six categories (ID, label, description and group) and the valid level IDs of each square. A file is about 8 KB, and 22 KB at most.
- **New levels:** on each run, answers are worked out again for days that haven't started. This way a level added this week counts on next week's board. If a board is no longer fair or no longer matches its difficulty, it is replaced.
- Files for today and past days are never changed.
- Add `public/data/daily/` to `.gitignore` on `main`. The real files live on the `data` branch (step 12).
- Tests: 60 days in a row follow the difficulty and 3-day category rules, and running it twice never changes today's file.

**Done when** `npm run daily` creates 7 valid boards after today's.

### [x] 7. Daily rules and saved results
- Save dailies separately from random boards. The current list keeps only the last 20 games, which would delete old results.
- Save whether each daily was finished on its day, because only those count for the streak and stats.
- Work out the current streak, best streak, games played, average score and score chart from the saved results. An unfinished daily today doesn't break the streak until the day is over.
- Search and the answers list must also include levels that have left the main list since the board was made.
- Tests: finishing just before and just after 00:00 UTC, giving up with and without a guess, a missed day, and damaged saved data.

**Done when** the rules in `PLAN.md` section 4 are tested.

### [x] 8. Daily screen
- Add Daily and Unlimited buttons at the top. A visit without a link opens today's daily. Unlimited opens the last random board.
- Links: `#daily-12` opens board 12, and random boards keep their current links. Today's daily shows no code in the address bar, so a bookmark always opens the current day.
- Show the number and difficulty, such as "#12 · Hard". Hide New board on dailies.
- After finishing, show the streak and the time until the next board.
- If the day changes while the page is open, offer the new board without closing the current one.
- Copied results start with `Demon Grid #12 7/9`.
- If the daily doesn't load, say so and offer Unlimited.
- Accept a board whose difficulty doesn't match its weekday, because hand-made boards (step 14) can have any. The planner checks the difficulty of generated boards instead.

**Done when** all of this works in the browser at desktop and phone width.

### [x] 9. Past dailies
- A list of past boards, newest first, with the number, difficulty and your score. Unplayed boards are marked.
- A past daily says that it doesn't count for the streak.
- Links to days that haven't started open today's board with a message. Done in step 8.

**Done when** any past daily can be opened and finished without changing the streak.

### [x] 10. Stats window
- Shows the current and best streak, games played, average score and a bar for each score from 0 to 9.
- Opens from a button at the top, and is offered after finishing a daily.
- Says that stats are only saved in this browser.

**Done when** the numbers match a set of test results.

## Publishing

### [x] 11. Set up Cloudflare
- Add `wrangler.jsonc`, which tells Cloudflare to serve `dist/`. Done, along with `public/_headers` for caching and `npm run deploy`.
- In Cloudflare, turn on Always Use HTTPS (http already redirects, checked 2026-12-29). Still to do: send `www.demongrid.com` to `demongrid.com`.
- Publish once by hand and check https, both copy buttons and that new level data isn't kept back by caching. Done on 2026-12-29.

**Done when** the game opens on the domain. Don't share the address yet.

### [x] 12. Create the data branch and publish automatically
- **You:** create a Cloudflare API token limited to your account and `demongrid.com`. Save it in the GitHub repository's secrets as `CLOUDFLARE_API_TOKEN`, and the account ID as `CLOUDFLARE_ACCOUNT_ID`. Don't paste the token in chat.
- Create a `data` branch holding only `levels.json` and `daily/`. `main` keeps its own `levels.json` for development and tests, refreshed by hand as now.
- New workflow `.github/workflows/publish.yml`. On each push to `main`, it copies the files from `data` over `public/data/`, runs the tests and type check, builds, and publishes.
- Only one publish runs at a time. If anything fails, the live site stays as it is.

**Done when** a push to `main` updates the site, and a failing test stops it.

### [ ] 13. Add the daily job
- The same workflow also runs every day at 22:17 UTC, which avoids GitHub's busy start of the hour. In order: refresh the levels, create daily boards, test, build, save to `data`, publish.
- If the level refresh fails, carry on with the last good data, so daily boards never depend on AREDL being up. Still report the failure.
- GitHub can delay or skip scheduled jobs. The 7 days of ready boards cover about a week of failures.
- In public repositories, GitHub turns off scheduled jobs after 60 days without activity. It doesn't say whether the job's own commits count, so the job fails, and sends an email, once `main` has had no commit for 50 days.
- It can also be started by hand from the repository's Actions tab.
- **You:** check that GitHub's failure emails reach you. Done on 2026-12-30.

**Done when** it has worked 3 days in a row without help, and once with the level refresh made to fail.

### [ ] 14. Preview, swap and hand-make boards
- `npm run daily:preview` lists the coming boards: number, date, difficulty, categories and answers per square.
- Swapping a board or making one by hand must also update its difficulty in `daily/index.json`, which `npm run daily` writes from the board files.
- To swap a board, start the workflow by hand on GitHub and enter its date. It refuses today and past days.
- **Hand-made boards:** you can choose a future board's six categories yourself. They can be existing ones of any size, or custom ones made from a name, a description and a list of levels. Custom categories never appear in unlimited modes.
- Mark these boards as made by hand, so `npm run daily` never replaces them. It still avoids their categories on the days around them. If a data refresh breaks one of the rules below, it warns you instead.
- They need at least 3 answers per square, with a warning below 10, and nine different levels must be able to fill the board. Unknown level IDs are refused.
- They show their real difficulty, with a warning when it doesn't match the weekday.
- Tests: a hand-made board survives another run, and one that can't be filled is refused.

**Done when** you have swapped one future board and made another by hand with a custom category.

## Launch

### [ ] 15. Test on real devices
- **You:** try it on a real phone. Test Safari on an iPhone or Mac, and Firefox, borrowing devices if needed.
- Check the board, search with the phone keyboard open, closing windows by tapping outside, category descriptions, copy buttons, the day change and long level names.
- The game uses recent browser features, so it needs roughly Chrome 122, Safari 17.4 or Firefox 127. Confirm this, and show older browsers a message instead of a blank page.

**Done when** a full daily has been played on each, and the problems found are fixed.

### [ ] 16. Footer, privacy note and feedback
- **You:** create the feedback form, and turn on Cloudflare Web Analytics for the site.
- Add footer links to the form, the privacy note and the source code. Keep the credits.
- The privacy note says that games are saved in the browser, visits are counted without cookies, and the form is run by another company.

**Done when** all the links work and a test visit appears in the analytics.

### [ ] 17. Link previews and icons
- Add a 1200×630 preview picture, a title and a description, so links look good on Discord, Reddit and X or Bluesky.
- Add a home screen icon for phones.

**Done when** a link pasted in Discord shows the picture.

### [ ] 18. Prepare the code for the public
- Already done on 2026-12-27: the AGPL-3.0 licence, and a first search for secrets and personal details.
- Update the README: a link to the game, a picture, and how to run it.
- Search the files and the full history again for secrets and personal details.
- Update `CLAUDE.md` for the `data` branch and the new commands.

**Done when** the search finds nothing and you have read the README as a stranger would.

### [ ] 19. Test week
- Just before it starts, set `FIRST_DAY` in `src/game/daily.ts` to its first day and delete all earlier daily files, including those on the `data` branch. Never change it after that.
- **You:** send the real address to a few players and ask them to play every day for a week. That covers all three difficulties.
- Compare their scores with each day's difficulty, and change the limits from step 5 if needed.
- Fix what they find. Restart the week only if the streaks or the day change were broken.

**Done when** 7 days have passed without a streak or publishing problem.

### [ ] 20. Launch
- Check that step 1 allows it.
- Set the version to 2.0.0 and tag it `v2`.
- Draft the posts for Reddit, Discord and X or Bluesky, with a picture of a finished board. Check r/geometrydash's rules on self-promotion, and ask Discord moderators first.
- **You:** post them.
- For the first week, check the job, the analytics and the form every day.

**Done when** the posts are up and the first week has no open serious problems. **v2 is then finished.**

---

# v3: rarity score, custom mode and thumbnails

The three parts are released together, so they are built on a separate `v3` branch. Fixes for the live game go to `main` and are merged into `v3`.

### [ ] 21. Set up the v3 branch
- Create the `v3` branch. Each push publishes it to a separate test address on Cloudflare with its own test database.
- The test address must never touch the real site or its data.

**Done when** the test address shows the `v3` branch.

## Rarity score

### [ ] 22. Build the rarity server
- A small Cloudflare Worker beside the site, in `server/`, with a D1 database.
- Two tables: right guesses (date, square, random player ID, level) and counts (date, square, level, number).
- `POST /api/guess` accepts a guess only if the date is today in UTC, the level is a valid answer in that day's file, and the player hasn't already solved that square or used that level.
- `GET /api/rarity/<date>` returns the numbers for the levels a player used. It doesn't list other levels, because that would show answers.
- Limit how many requests one visitor can send.
- **Capacity:** Cloudflare's free plan allows 100,000 database writes a day. At 3 per right guess, that is about 3,700 perfect boards a day. Beyond that, move to the $5 a month plan.
- Tests: every reason to refuse a guess, and two players guessing at the same time.

**Done when** the tests pass and the test address stores guesses.

### [ ] 23. Lock each day's numbers
- After 00:00 UTC the server refuses guesses for the old day, so its numbers no longer change.
- A scheduled task then deletes that day's individual guesses and random IDs. Only the counts stay.

**Done when** a past day's numbers stay the same after late plays, and its individual guesses are gone.

### [ ] 24. Show rarity in the game
- After each right guess on a daily, show its percentage on the square.
- Show the total out of 900, and add it to copied results and the stats window as an average and a best.
- Refresh the numbers each time the board is opened. Until the day ends, say that the score isn't final.
- Past dailies use the locked numbers. A level nobody used shows 0%.
- **The game never waits for the server.** If it's down, play carries on without percentages, and unsent guesses are sent when the board is next opened that day.
- Update the privacy note: what is sent, and that it is deleted after the day ends.

**Done when** two browsers see each other's guesses change the numbers, and a game can be finished with the server off.

## Custom mode

### [ ] 25. Boards with a position range
- Build categories from only the levels in a chosen range, and add the range to the board's link. Existing links must keep working.
- Search shows only levels in the range.
- Ranges as small as the top 100 work: 17 categories still have 40 levels there, and all 20 test boards were fair.

**Done when** a linked board with a range opens the same way in another browser.

### [ ] 26. Generate boards from settings
- `generateBoard` accepts the allowed categories, a position range and a difficulty.
- If no fair board is found, lower the minimum from 10 answers per square to 3 and warn the player.
- If that fails too, try relaxing each setting on its own, and name the one that would help. For example: "Too few categories are on for #1–100."
- For exact rows and columns, skip the fairness rules. The board only needs nine different levels that can fill it.
- Tests: tiny ranges, one group only, impossible settings, and a time limit so the page never freezes.

**Done when** every combination in the tests gives a board or a clear message.

### [ ] 27. Custom mode screen
- Add Custom next to Daily and Unlimited.
- Settings: groups that open to show their categories, a position range, and Any, Easy, Medium or Hard.
- A second tab picks all six categories by hand and shows how many answers each square has.
- Remember the last settings, with a button to reset them. Custom boards never count for the streak, stats or rarity.
- Update the welcome text and descriptions for the three modes.

**Done when** both ways of making a board work at desktop and phone width.

## Thumbnails

Skip steps 28 and 29 if Level Thumbnails said no or didn't answer. Then v3 is released without them, and thumbnails go back to `IDEAS.md`.

### [ ] 28. Copy and shrink the pictures
- New `scripts/fetch-thumbnails.ts`: download the small picture of each main-list level, slowly, and save it at about 10–20 KB. All 50 levels checked had one, at 59 to 277 KB.
- Compare two or three sizes on a real board and choose the smallest that still looks sharp.
- Save them on the `data` branch. All 1,677 should take about 17–35 MB in total.
- The daily job adds pictures for new levels, and tries again later when one is missing.

**Done when** every main-list level has a picture or is listed as missing.

### [ ] 29. Show them on solved squares
- The picture fills the square, darkened so that the name and percentage stay readable.
- Load only the pictures for solved squares. Without a picture, the square looks as it does now.
- Credit Level Thumbnails in the footer.

**Done when** a finished board is readable at desktop and phone width, also with pictures blocked.

## Release

### [ ] 30. Release v3
- Test all three modes on a phone, Safari and Firefox, as in step 15. Check that saved games, streaks and links from v2 still work.
- **You:** ask the same players to try the test address for a few days.
- Create the real database, merge `v3` into `main`, set the version to 3.0.0 and tag it `v3`.
- Release just after 00:00 UTC, so that the first day's rarity numbers cover a whole day.
- Update `PLAN.md`, the README and `IDEAS.md`, and announce it where v2 was announced.
- Check the job, the server and the form every day for a week.

**Done when** the first week has no open serious problems. **v3 is then finished.**

---

# Small choices to check

These came up while writing the steps. Change any you disagree with before its step.

| Step | Choice |
|---|---|
| 6 | Board #1 is the first day of the test week, so testers keep their streaks at launch |
| 6 | Coming boards can be seen by anyone who looks at the `data` branch or guesses a file's address. Answers can already be looked up, so this is accepted |
| 12 | `main` keeps its own copy of the level data for tests, so it can be older than the live site's |
| 23 | Random player IDs are deleted after each day, which keeps privacy simple but makes cheating harder to study |
| 25 | Search shows only levels inside the chosen range |

# After v3

PvP, easier demons, and automatic creator and verifier categories for daily boards are in `IDEAS.md`. They are not part of v3.
