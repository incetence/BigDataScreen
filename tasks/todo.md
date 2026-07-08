# Task List

- [x] Task: Create Node project skeleton
  - Acceptance: scripts and env example exist
  - Verify: `npm test`
  - Files: `package.json`, `.env.example`, `server/`

- [x] Task: Implement DAT parsing and MySQL import
  - Acceptance: four data files map to `host_detail`, `mod_detail`, and `tsar_detail`
  - Verify: parser tests and `npm run db:import`
  - Files: `server/dat-parser.js`, `scripts/import-data.js`, `data/schema.sql`

- [x] Task: Implement dashboard APIs
  - Acceptance: overview, trends, hosts, and distributions return JSON
  - Verify: `npm start` plus API checks
  - Files: `server/app.js`, `server/queries.js`

- [x] Task: Implement PC dashboard and mobile responsive layout
  - Acceptance: charts and host table render from API data
  - Verify: browser check at `http://localhost:3000`
  - Files: `public/index.html`, `public/styles.css`, `public/app.js`

- [x] Task: Finalize README and Git delivery
  - Acceptance: run instructions, MySQL setup, and repository URL are documented
  - Verify: `npm test`, `git status`, Git commit
  - Files: `README.md`
