const fs = require('node:fs');
const path = require('node:path');

function parseTsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.length > 0);
  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = lines[0].split('\t');
  const rows = lines.slice(1).map((line, index) => {
    const values = line.split('\t');
    if (values.length !== headers.length) {
      throw new Error(`Invalid TSV field count on data line ${index + 2}: expected ${headers.length}, got ${values.length}`);
    }

    return Object.fromEntries(headers.map((header, fieldIndex) => [header, values[fieldIndex]]));
  });

  return { headers, rows };
}

function readDatFile(filePath) {
  return parseTsv(fs.readFileSync(filePath, 'utf8'));
}

function normalizeHost(row) {
  return [
    requireValue(row.hostid, 'hostid'),
    requireValue(row.hostname, 'hostname'),
    requireValue(row.owner, 'owner'),
    requireValue(row.model, 'model'),
    requireValue(row.location1, 'location1'),
    requireValue(row.location2, 'location2'),
  ];
}

function normalizeMod(row) {
  return [
    requireValue(row.mod, 'mod'),
    requireValue(row.type, 'type'),
    requireValue(row.desc, 'desc'),
    row.unit || '',
    requireValue(row.tag, 'tag'),
  ];
}

function normalizeTsar(row) {
  const ts = Number(requireValue(row.ts, 'ts'));
  const value = Number(requireValue(row.value, 'value'));
  if (!Number.isFinite(ts) || !Number.isFinite(value)) {
    throw new Error(`Invalid tsar row numeric value: ${JSON.stringify(row)}`);
  }

  return [
    ts,
    toMysqlDate(ts),
    requireValue(row.hostid, 'hostid'),
    requireValue(row.type, 'type'),
    requireValue(row.mod, 'mod'),
    value,
    requireValue(row.tag, 'tag'),
  ];
}

function requireValue(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    throw new Error(`Missing required field: ${fieldName}`);
  }
  return value;
}

function toMysqlDate(timestampMs) {
  const shanghaiOffsetMs = 8 * 60 * 60 * 1000;
  return new Date(timestampMs + shanghaiOffsetMs).toISOString().slice(0, 19).replace('T', ' ');
}

function projectPath(...segments) {
  return path.resolve(__dirname, '..', ...segments);
}

module.exports = {
  normalizeHost,
  normalizeMod,
  normalizeTsar,
  parseTsv,
  projectPath,
  readDatFile,
  toMysqlDate,
};
