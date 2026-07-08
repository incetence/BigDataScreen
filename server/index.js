require('dotenv').config();

const { createApp } = require('./app');
const { createPool } = require('./db');

const port = Number(process.env.PORT || 3000);
const pool = createPool();
const app = createApp(pool);

const server = app.listen(port, () => {
  console.log(`Data center screen running at http://localhost:${port}`);
});

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
