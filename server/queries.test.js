const assert = require('node:assert/strict');
const test = require('node:test');

const { assertHostFilter, assertTrendMetric } = require('./queries');

test('assertTrendMetric accepts supported dashboard metrics', () => {
  assert.equal(assertTrendMetric('cpu_usage'), 'cpu_usage');
  assert.equal(assertTrendMetric('sda_util'), 'sda_util');
});

test('assertTrendMetric rejects unsupported metrics', () => {
  assert.throws(() => assertTrendMetric('cpu_usage;drop table tsar_detail'), /Unsupported trend metric/);
});

test('assertHostFilter accepts all and host ids only', () => {
  assert.equal(assertHostFilter('all'), 'all');
  assert.equal(assertHostFilter('host020'), 'host020');
  assert.throws(() => assertHostFilter('server-001'), /Unsupported host filter/);
});
