const charts = {};
let hosts = [];

const palette = ['#21d4b4', '#f2ba4b', '#5ca8ff', '#ff6b6b', '#7bdc65', '#c690ff'];

window.addEventListener('DOMContentLoaded', () => {
  charts.trend = echarts.init(document.getElementById('trendChart'));
  charts.location = echarts.init(document.getElementById('locationChart'));
  charts.model = echarts.init(document.getElementById('modelChart'));
  charts.disk = echarts.init(document.getElementById('diskChart'));

  document.getElementById('refreshButton').addEventListener('click', loadDashboard);
  document.getElementById('metricSelect').addEventListener('change', loadTrend);
  document.getElementById('hostSelect').addEventListener('change', loadTrend);
  window.addEventListener('resize', () => Object.values(charts).forEach((chart) => chart.resize()));

  loadDashboard();
});

async function loadDashboard() {
  setStatus('正在加载 MySQL 监控数据...');

  try {
    const [overview, hostRows, distributions, topDisk] = await Promise.all([
      requestJson('/api/overview'),
      requestJson('/api/hosts'),
      requestJson('/api/distributions'),
      requestJson('/api/top-disk'),
    ]);

    hosts = hostRows;
    renderOverview(overview);
    renderHostOptions(hostRows);
    renderHostTable(hostRows);
    renderDistributions(distributions);
    renderDiskTop(topDisk);
    await loadTrend();
    setStatus(`数据时间范围：${overview.startTime || '--'} 至 ${overview.endTime || '--'}`);
  } catch (error) {
    setStatus(`加载失败：${error.message}`, true);
  }
}

async function loadTrend() {
  const metric = document.getElementById('metricSelect').value;
  const hostid = document.getElementById('hostSelect').value;
  const trend = await requestJson(`/api/trend?metric=${encodeURIComponent(metric)}&hostid=${encodeURIComponent(hostid)}`);

  document.getElementById('trendMeta').textContent = `${trend.label} / ${trend.unit}`;
  charts.trend.setOption({
    color: ['#21d4b4'],
    tooltip: { trigger: 'axis' },
    grid: { top: 28, right: 24, bottom: 36, left: 54 },
    xAxis: {
      type: 'category',
      data: trend.points.map((point) => point.label),
      axisLabel: { color: '#94a3ad', hideOverlap: true },
      axisLine: { lineStyle: { color: '#2c3440' } },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#94a3ad' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
    },
    series: [{
      name: trend.label,
      type: 'line',
      smooth: true,
      showSymbol: false,
      areaStyle: { opacity: 0.18 },
      data: trend.points.map((point) => Number(point.value)),
    }],
  });
}

function renderOverview(data) {
  setText('hostCount', formatInteger(data.hostCount));
  setText('metricCount', formatInteger(data.metricCount));
  setText('sampleCount', formatInteger(data.sampleCount));
  setText('alertHostCount', formatInteger(data.alertHostCount));
  setText('avgCpuUsage', `${formatDecimal(data.avgCpuUsage)}%`);
  setText('maxDiskUtil', `${formatDecimal(data.maxDiskUtil)}%`);
}

function renderHostOptions(rows) {
  const select = document.getElementById('hostSelect');
  const current = select.value;
  select.innerHTML = '<option value="all">全部主机</option>';

  rows.forEach((host) => {
    const option = document.createElement('option');
    option.value = host.hostid;
    option.textContent = host.hostid;
    select.appendChild(option);
  });

  select.value = rows.some((host) => host.hostid === current) ? current : 'all';
}

function renderHostTable(rows) {
  document.getElementById('tableMeta').textContent = `${rows.length} 台主机`;
  const tbody = document.getElementById('hostTable');
  tbody.innerHTML = '';

  rows.forEach((host) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="badge ${host.status}">${host.status === 'warning' ? '关注' : '正常'}</span></td>
      <td>${escapeHtml(host.hostname)}</td>
      <td>${escapeHtml(host.owner)}</td>
      <td>${escapeHtml(host.model)}</td>
      <td>${escapeHtml(host.location1)} / ${escapeHtml(host.location2)}</td>
      <td>${formatDecimal(host.cpuUsage)}%</td>
      <td>${formatDecimal(host.memUsed)}</td>
      <td>${formatDecimal(host.maxDiskUtil)}%</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderDistributions(data) {
  charts.location.setOption({
    color: palette,
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: '#94a3ad' } },
    series: [{
      type: 'pie',
      radius: ['46%', '72%'],
      center: ['50%', '43%'],
      label: { color: '#edf2f6' },
      data: data.locations,
    }],
  });

  charts.model.setOption({
    color: palette,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { top: 18, right: 16, bottom: 36, left: 42 },
    xAxis: {
      type: 'category',
      data: data.models.map((item) => item.name),
      axisLabel: { color: '#94a3ad', interval: 0, rotate: 20 },
      axisLine: { lineStyle: { color: '#2c3440' } },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#94a3ad' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
    },
    series: [{ type: 'bar', barWidth: 22, data: data.models.map((item) => Number(item.value)) }],
  });
}

function renderDiskTop(rows) {
  charts.disk.setOption({
    color: ['#f2ba4b'],
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { top: 18, right: 24, bottom: 30, left: 76 },
    xAxis: {
      type: 'value',
      axisLabel: { color: '#94a3ad', formatter: '{value}%' },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map((item) => item.hostid),
      axisLabel: { color: '#94a3ad' },
      axisLine: { lineStyle: { color: '#2c3440' } },
    },
    series: [{
      type: 'bar',
      data: rows.map((item) => Number(item.value)),
      label: { show: true, position: 'right', color: '#edf2f6', formatter: '{c}%' },
    }],
  });
}

async function requestJson(url) {
  const response = await fetch(url);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `${response.status} ${response.statusText}`);
  }
  return data;
}

function setStatus(message, isError = false) {
  const line = document.getElementById('statusLine');
  line.textContent = message;
  line.classList.toggle('error', isError);
}

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

function formatInteger(value) {
  return Number(value || 0).toLocaleString('zh-CN');
}

function formatDecimal(value) {
  return Number(value || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[char]));
}
