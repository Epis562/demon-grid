# GD Grid

Fill a 3×3 grid with Geometry Dash levels that match both their row and column. "GD Grid" is a working title.

Needs Node 24 or newer.

| Command | What it does |
|---|---|
| `npm install` | Installs dependencies |
| `npm run dev` | Starts the game locally |
| `npm test` | Runs the tests |
| `npm run build` | Type-checks and builds the site into `dist/` |
| `npm run fetch-data` | Refreshes `public/data/levels.json` from AREDL |

- `src/game/categories.ts`: the categories
- `src/game/board.ts`: the fairness rules and category weights
- `PLAN.md`: the design and what comes next

Level data comes from [AREDL](https://aredl.net/).
