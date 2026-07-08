require('dotenv').config();

const fs = require('node:fs');
const { createPool } = require('../server/db');
const { projectPath } = require('../server/dat-parser');

async function main() {
  const database = process.env.MYSQL_DATABASE || 'datacenter_screen';
  if (!/^[a-zA-Z0-9_]+$/.test(database)) {
    throw new Error('MYSQL_DATABASE may only contain letters, numbers, and underscores.');
  }

  const pool = createPool({ withoutDatabase: true });
  const schema = fs.readFileSync(projectPath('data', 'schema.sql'), 'utf8');

  await pool.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await pool.query(`USE \`${database}\``);

  for (const statement of schema.split(/;\s*(?:\r?\n|$)/).map((part) => part.trim()).filter(Boolean)) {
    await pool.query(statement);
  }

  await pool.end();
  console.log(`Database initialized: ${database}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
