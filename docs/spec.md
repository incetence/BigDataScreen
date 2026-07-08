# Spec: Data Center Visualization Screen

## Objective
Build a runnable web dashboard that processes the four `.dat` files in this repository, imports the result into MySQL, exposes query APIs, and renders a PC-first data center monitoring screen with responsive mobile support.

Success means a reviewer can configure MySQL, run the import command, start the app, and view host, performance, disk, and trend visualizations from the imported data.

## Tech Stack
- Node.js 24+
- Express for API and static hosting
- MySQL 8 for storage
- mysql2 for database access
- ECharts for charts
- Node built-in test runner for unit tests

## Commands
- Install: `npm install`
- Configure: `Copy-Item .env.example .env`
- Initialize database: `npm run db:init`
- Import data: `npm run db:import`
- Test: `npm test`
- Start: `npm start`
- Dev: `npm run dev`

## Project Structure
- `data/` - SQL schema and optional SQL assets
- `docs/` - project specification and delivery notes
- `scripts/` - database initialization and `.dat` import commands
- `server/` - Express API, MySQL connection, parsers, and analytics helpers
- `public/` - PC dashboard HTML/CSS/JS served by Express
- `tasks/` - implementation plan and task checklist
- `*.dat` - source data files

## Code Style
Use small CommonJS modules with explicit exported functions.

```js
async function fetchOverview(db) {
  const [[hostRow], [metricRow]] = await Promise.all([
    db.queryOne('select count(*) as hostCount from host_detail'),
    db.queryOne('select count(*) as metricCount from mod_detail'),
  ]);

  return {
    hostCount: Number(hostRow.hostCount),
    metricCount: Number(metricRow.metricCount),
  };
}
```

## Testing Strategy
- Parser and data normalization logic: unit tests with `node --test`.
- API query shape: keep SQL centralized and fail fast on invalid parameters.
- Manual browser verification: start the app and check that charts render without console-visible failure messages.
- MySQL integration verification: run `npm run db:init` and `npm run db:import` when a local MySQL service is available.

## Boundaries
- Always: keep source `.dat` files unchanged, validate API query parameters, document required environment variables, run tests before Git commit.
- Ask first: changing the source data files, using a hosted database, adding authentication, force-pushing unless explicitly requested.
- Never: commit database passwords, remove source datasets, or hard-code local credentials.

## Success Criteria
- MySQL schema can be created with `npm run db:init`.
- All four `.dat` files can be imported with `npm run db:import`.
- APIs return overview, time series, host ranking, and distribution data from MySQL.
- PC dashboard displays KPI cards, trend charts, distribution charts, and host table.
- Layout adapts to mobile width using responsive CSS.
- `npm test` passes.
- Changes are committed to Git and the remote repository URL is documented.

## Open Questions
- The作业统计表 location is not present in this repository. The Git URL can be added once the table file or system is provided.
