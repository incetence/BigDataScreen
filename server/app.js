const express = require('express');
const path = require('node:path');

const {
  fetchDistributions,
  fetchHosts,
  fetchOverview,
  fetchTopDisk,
  fetchTrend,
} = require('./queries');

function createApp(pool) {
  const app = express();

  app.use(express.json());
  app.use('/vendor/echarts', express.static(path.dirname(require.resolve('echarts/dist/echarts.min.js'))));
  app.use(express.static(path.resolve(__dirname, '..', 'public')));

  app.get('/api/health', asyncHandler(async (_request, response) => {
    await pool.query('SELECT 1 AS ok');
    response.json({ ok: true });
  }));

  app.get('/api/overview', asyncHandler(async (_request, response) => {
    response.json(await fetchOverview(pool));
  }));

  app.get('/api/trend', asyncHandler(async (request, response) => {
    response.json(await fetchTrend(pool, request.query));
  }));

  app.get('/api/hosts', asyncHandler(async (_request, response) => {
    response.json(await fetchHosts(pool));
  }));

  app.get('/api/distributions', asyncHandler(async (_request, response) => {
    response.json(await fetchDistributions(pool));
  }));

  app.get('/api/top-disk', asyncHandler(async (_request, response) => {
    response.json(await fetchTopDisk(pool));
  }));

  app.use((error, _request, response, _next) => {
    const statusCode = error.statusCode || 500;
    response.status(statusCode).json({
      error: statusCode === 500 ? 'Internal server error' : error.message,
    });
  });

  return app;
}

function asyncHandler(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

module.exports = { createApp };
