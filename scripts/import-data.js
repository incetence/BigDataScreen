require('dotenv').config();

const { createPool } = require('../server/db');
const {
  normalizeHost,
  normalizeMod,
  normalizeTsar,
  projectPath,
  readDatFile,
} = require('../server/dat-parser');

async function main() {
  const pool = createPool();

  try {
    await importHosts(pool);
    await importMods(pool);
    await importTsar(pool, 'disk_tsar.dat');
    await importTsar(pool, 'pref_tsar.dat');
  } finally {
    await pool.end();
  }
}

async function importHosts(pool) {
  const rows = readDatFile(projectPath('host_detail.dat')).rows.map(normalizeHost);
  await pool.query(
    `INSERT INTO host_detail (hostid, hostname, owner, model, location1, location2)
     VALUES ?
     ON DUPLICATE KEY UPDATE
       hostname = VALUES(hostname),
       owner = VALUES(owner),
       model = VALUES(model),
       location1 = VALUES(location1),
       location2 = VALUES(location2)`,
    [rows],
  );
  console.log(`Imported host_detail: ${rows.length}`);
}

async function importMods(pool) {
  const rows = readDatFile(projectPath('mod_detail.dat')).rows.map(normalizeMod);
  await pool.query(
    `INSERT INTO mod_detail (\`mod\`, \`type\`, description, unit, tag)
     VALUES ?
     ON DUPLICATE KEY UPDATE
       \`type\` = VALUES(\`type\`),
       description = VALUES(description),
       unit = VALUES(unit),
       tag = VALUES(tag)`,
    [rows],
  );
  console.log(`Imported mod_detail: ${rows.length}`);
}

async function importTsar(pool, filename) {
  const rows = readDatFile(projectPath(filename)).rows.map(normalizeTsar);
  let imported = 0;

  for (let offset = 0; offset < rows.length; offset += 1000) {
    const chunk = rows.slice(offset, offset + 1000);
    await pool.query(
      `INSERT INTO tsar_detail (ts, collected_at, hostid, \`type\`, \`mod\`, value, tag)
       VALUES ?
       ON DUPLICATE KEY UPDATE
         collected_at = VALUES(collected_at),
         value = VALUES(value),
         tag = VALUES(tag)`,
      [chunk],
    );
    imported += chunk.length;
  }

  console.log(`Imported ${filename}: ${imported}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
