const assert = require('node:assert/strict');
const test = require('node:test');

const { createApp } = require('./app');

test('dashboard API returns 400 for unsupported trend metric', async () => {
  const app = createApp({
    query() {
      throw new Error('Database should not be queried for invalid metric input');
    },
  });

  const server = app.listen(0);
  const { port } = server.address();

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/trend?metric=bad_metric`);
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.match(body.error, /Unsupported trend metric/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
