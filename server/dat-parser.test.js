const assert = require('node:assert/strict');
const test = require('node:test');

const {
  normalizeHost,
  normalizeMod,
  normalizeTsar,
  parseTsv,
  toMysqlDate,
} = require('./dat-parser');

test('parseTsv maps tab-separated rows to objects and preserves empty fields', () => {
  const result = parseTsv('mod\ttype\tdesc\tunit\ttag\nload1\tpref\t1 minute load\t\tload_average\n');

  assert.deepEqual(result.headers, ['mod', 'type', 'desc', 'unit', 'tag']);
  assert.deepEqual(result.rows, [
    {
      mod: 'load1',
      type: 'pref',
      desc: '1 minute load',
      unit: '',
      tag: 'load_average',
    },
  ]);
});

test('parseTsv rejects rows with unexpected field counts', () => {
  assert.throws(() => parseTsv('a\tb\n1\t2\t3\n'), /Invalid TSV field count/);
});

test('normalizers produce database-ready rows', () => {
  assert.deepEqual(normalizeHost({
    hostid: 'host001',
    hostname: 'server-001.hismartlab.cn',
    owner: 'owner',
    model: 'Dell R750',
    location1: 'A',
    location2: 'rack01',
  }), ['host001', 'server-001.hismartlab.cn', 'owner', 'Dell R750', 'A', 'rack01']);

  assert.deepEqual(normalizeMod({
    mod: 'cpu_usage',
    type: 'pref',
    desc: 'CPU usage',
    unit: '%',
    tag: 'cpu_percent',
  }), ['cpu_usage', 'pref', 'CPU usage', '%', 'cpu_percent']);
});

test('normalizeTsar validates numbers and adds MySQL datetime', () => {
  assert.deepEqual(normalizeTsar({
    ts: '1782835200000',
    hostid: 'host001',
    type: 'pref',
    mod: 'cpu_usage',
    value: '43.87',
    tag: 'cpu_percent',
  }), [1782835200000, '2026-07-01 00:00:00', 'host001', 'pref', 'cpu_usage', 43.87, 'cpu_percent']);

  assert.equal(toMysqlDate(1782835200000), '2026-07-01 00:00:00');
});
