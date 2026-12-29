# Demon Grid

Fill a 3×3 grid with Geometry Dash levels that match both their row and column.

Needs Node 24 or newer.

| Command | What it does |
|---|---|
| `npm install` | Installs dependencies |
| `npm run dev` | Starts the game locally. Run `npm run daily` first, or the daily board won't load |
| `npm test` | Runs the tests |
| `npm run build` | Type-checks and builds the site into `dist/` |
| `npm run fetch-data` | Refreshes `public/data/levels.json` from AREDL and Pointercrate |
| `npm run daily` | Creates the daily boards for today and the next 7 days |

- `src/game/categories.ts`: the categories
- `src/game/board.ts`: the fairness rules and category weights
- `docs/PLAN.md`: the design
- `docs/ROADMAP.md`: the steps left until v3

Level data comes from [AREDL](https://aredl.net/). Player completions also come from [Pointercrate](https://pointercrate.com/).

## Licence

The code is licensed under the [GNU AGPL, version 3](LICENSE). The licence doesn't cover the level data in `public/data/`, which comes from AREDL and Pointercrate.
