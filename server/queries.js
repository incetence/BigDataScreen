const TREND_METRICS = new Map([
  ['cpu_usage', { label: 'CPU Usage', unit: '%' }],
  ['cpu_wait', { label: 'CPU IO Wait', unit: '%' }],
  ['mem_used', { label: 'Memory Used', unit: 'MB' }],
  ['net_in', { label: 'Network In', unit: 'MB/s' }],
  ['net_out', { label: 'Network Out', unit: 'MB/s' }],
  ['sda_util', { label: 'Disk A Utilization', unit: '%' }],
  ['sdb_util', { label: 'Disk B Utilization', unit: '%' }],
  ['sdc_util', { label: 'Disk C Utilization', unit: '%' }],
  ['sdd_util', { label: 'Disk D Utilization', unit: '%' }],
  ['sde_util', { label: 'Disk E Utilization', unit: '%' }],
]);

function assertTrendMetric(metric) {
  if (!TREND_METRICS.has(metric)) {
    throw Object.assign(new Error(`Unsupported trend metric: ${metric}`), { statusCode: 400 });
  }
  return metric;
}

function assertHostFilter(hostid) {
  const value = hostid || 'all';
  if (value !== 'all' && !/^host\d{3}$/.test(value)) {
    throw Object.assign(new Error(`Unsupported host filter: ${hostid}`), { statusCode: 400 });
  }
  return value;
}

async function fetchOverview(pool) {
  const [rows] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM host_detail) AS hostCount,
      (SELECT COUNT(*) FROM mod_detail) AS metricCount,
      (SELECT COUNT(*) FROM tsar_detail) AS sampleCount,
      (SELECT DATE_FORMAT(MIN(collected_at), '%Y-%m-%d %H:%i:%s') FROM tsar_detail) AS startTime,
      (SELECT DATE_FORMAT(MAX(collected_at), '%Y-%m-%d %H:%i:%s') FROM tsar_detail) AS endTime,
      (SELECT ROUND(AVG(value), 2) FROM tsar_detail WHERE \`mod\` = 'cpu_usage') AS avgCpuUsage,
      (SELECT ROUND(AVG(value), 2) FROM tsar_detail WHERE \`mod\` = 'mem_used') AS avgMemUsed,
      (SELECT ROUND(MAX(value), 2) FROM tsar_detail WHERE tag = 'disk_util_percent') AS maxDiskUtil,
      (
        SELECT COUNT(*) FROM (
          SELECT
            hostid,
            AVG(CASE WHEN \`mod\` = 'cpu_usage' THEN value END) AS cpuUsage,
            MAX(CASE WHEN tag = 'disk_util_percent' THEN value END) AS diskUtil
          FROM tsar_detail
          GROUP BY hostid
          HAVING cpuUsage >= 70 OR diskUtil >= 80
        ) risky_hosts
      ) AS alertHostCount
  `);

  return rows[0];
}

async function fetchTrend(pool, input = {}) {
  const metric = assertTrendMetric(input.metric || 'cpu_usage');
  const hostid = assertHostFilter(input.hostid || 'all');

  const [rows] = await pool.query(
    `SELECT
       UNIX_TIMESTAMP(collected_at) * 1000 AS ts,
       DATE_FORMAT(collected_at, '%m-%d %H:%i') AS label,
       ROUND(AVG(value), 2) AS value
     FROM tsar_detail
     WHERE \`mod\` = ? AND (? = 'all' OR hostid = ?)
     GROUP BY ts, collected_at
     ORDER BY ts`,
    [metric, hostid, hostid],
  );

  return {
    metric,
    hostid,
    label: TREND_METRICS.get(metric).label,
    unit: TREND_METRICS.get(metric).unit,
    points: rows,
  };
}

async function fetchHosts(pool) {
  const [rows] = await pool.query(`
    SELECT
      h.hostid,
      h.hostname,
      h.owner,
      h.model,
      h.location1,
      h.location2,
      ROUND(AVG(CASE WHEN t.\`mod\` = 'cpu_usage' THEN t.value END), 2) AS cpuUsage,
      ROUND(AVG(CASE WHEN t.\`mod\` = 'mem_used' THEN t.value END), 2) AS memUsed,
      ROUND(AVG(CASE WHEN t.\`mod\` = 'net_in' THEN t.value END), 2) AS netIn,
      ROUND(MAX(CASE WHEN t.tag = 'disk_util_percent' THEN t.value END), 2) AS maxDiskUtil
    FROM host_detail h
    LEFT JOIN tsar_detail t ON t.hostid = h.hostid
    GROUP BY h.hostid, h.hostname, h.owner, h.model, h.location1, h.location2
    ORDER BY cpuUsage DESC, maxDiskUtil DESC
  `);

  return rows.map((row) => ({
    ...row,
    status: Number(row.cpuUsage || 0) >= 70 || Number(row.maxDiskUtil || 0) >= 80 ? 'warning' : 'normal',
  }));
}

async function fetchDistributions(pool) {
  const [locations] = await pool.query(`
    SELECT location1 AS name, COUNT(*) AS value
    FROM host_detail
    GROUP BY location1
    ORDER BY location1
  `);

  const [models] = await pool.query(`
    SELECT model AS name, COUNT(*) AS value
    FROM host_detail
    GROUP BY model
    ORDER BY value DESC
  `);

  const [metricTags] = await pool.query(`
    SELECT
      m.tag AS name,
      m.\`type\`,
      ROUND(AVG(t.value), 2) AS value,
      COUNT(t.id) AS sampleCount
    FROM mod_detail m
    LEFT JOIN tsar_detail t ON t.\`mod\` = m.\`mod\`
    GROUP BY m.tag, m.\`type\`
    ORDER BY m.\`type\`, m.tag
  `);

  return { locations, models, metricTags };
}

async function fetchTopDisk(pool) {
  const [rows] = await pool.query(`
    SELECT
      h.hostid,
      h.hostname,
      h.location1,
      ROUND(MAX(t.value), 2) AS value
    FROM tsar_detail t
    JOIN host_detail h ON h.hostid = t.hostid
    WHERE t.tag = 'disk_util_percent'
    GROUP BY h.hostid, h.hostname, h.location1
    ORDER BY value DESC
    LIMIT 10
  `);

  return rows;
}

module.exports = {
  TREND_METRICS,
  assertHostFilter,
  assertTrendMetric,
  fetchDistributions,
  fetchHosts,
  fetchOverview,
  fetchTopDisk,
  fetchTrend,
};
