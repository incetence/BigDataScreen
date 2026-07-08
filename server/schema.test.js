const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const { projectPath } = require('./dat-parser');

test('schema quotes MySQL-sensitive column names', () => {
  const schema = fs.readFileSync(projectPath('data', 'schema.sql'), 'utf8');

  assert.match(schema, /`mod` VARCHAR\(64\) NOT NULL PRIMARY KEY/);
  assert.match(schema, /`type` ENUM\('disk', 'pref'\) NOT NULL/);
  assert.doesNotMatch(schema, /\n\s+mod VARCHAR\(64\)/);
  assert.doesNotMatch(schema, /\n\s+type ENUM/);
});
