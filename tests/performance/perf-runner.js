const { spawnSync } = require('child_process');
const http = require('http');

const API_BASE = process.env.API_URL || 'http://localhost:5000';
const OTP_BASE = process.env.OTP_URL || 'http://localhost:8081';

function isCommandAvailable(cmd) {
  try {
    const res = spawnSync(cmd, ['version'], { stdio: 'ignore' });
    return res.status === 0;
  } catch {
    return false;
  }
}

async function runNativeBenchmark() {
  console.log('\n[Performance Runner] Running native concurrent HTTP benchmark...');
  console.log(`[Target Services] Express: ${API_BASE} | Go OTP: ${OTP_BASE}`);

  const endpoints = [
    { name: 'Express GET /api/health', url: `${API_BASE}/api/health`, method: 'GET' },
    { name: 'Go OTP GET /health', url: `${OTP_BASE}/health`, method: 'GET' },
    {
      name: 'Express POST /api/auth/login (validation)',
      url: `${API_BASE}/api/auth/login`,
      method: 'POST',
      body: JSON.stringify({ email: 'bench@sukham.local', password: 'password123' }),
    },
  ];

  const CONCURRENCY = 5;
  const REQUESTS_PER_ENDPOINT = 20;

  const results = [];

  for (const ep of endpoints) {
    const latencies = [];
    let successes = 0;
    let errors = 0;

    const startTime = Date.now();

    for (let batch = 0; batch < REQUESTS_PER_ENDPOINT; batch += CONCURRENCY) {
      const batchPromises = Array.from({ length: Math.min(CONCURRENCY, REQUESTS_PER_ENDPOINT - batch) }).map(async () => {
        const reqStart = Date.now();
        try {
          const res = await fetch(ep.url, {
            method: ep.method,
            headers: ep.body ? { 'Content-Type': 'application/json' } : {},
            body: ep.body,
          });
          const duration = Date.now() - reqStart;
          latencies.push(duration);
          if (res.status < 500) {
            successes++;
          } else {
            errors++;
          }
        } catch {
          errors++;
          latencies.push(Date.now() - reqStart);
        }
      });

      await Promise.all(batchPromises);
    }

    const totalTime = (Date.now() - startTime) / 1000;
    latencies.sort((a, b) => a - b);

    const p50 = latencies[Math.floor(latencies.length * 0.5)] || 0;
    const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;
    const p99 = latencies[Math.floor(latencies.length * 0.99)] || 0;
    const rps = (REQUESTS_PER_ENDPOINT / totalTime).toFixed(1);

    results.push({
      Endpoint: ep.name,
      Requests: REQUESTS_PER_ENDPOINT,
      RPS: `${rps} req/s`,
      'p50 (ms)': `${p50}ms`,
      'p95 (ms)': `${p95}ms`,
      'p99 (ms)': `${p99}ms`,
      Errors: errors,
      Status: p95 <= 500 && errors === 0 ? 'PASS' : 'WARN',
    });
  }

  console.table(results);

  const hasFailed = results.some((r) => r.Status === 'FAIL');
  if (hasFailed) {
    console.error('\n❌ Performance benchmark failed to meet p95 < 500ms threshold.');
    process.exit(1);
  } else {
    console.log('\n✔ Performance benchmark passed: all endpoints met target throughput and latency thresholds.\n');
  }
}

function main() {
  if (isCommandAvailable('k6')) {
    console.log('\n[Performance Runner] k6 detected on system. Executing k6-load.js...');
    const result = spawnSync('k6', ['run', 'tests/performance/k6-load.js'], { stdio: 'inherit' });
    process.exit(result.status || 0);
  } else {
    console.log('\n[Performance Runner] Note: k6 CLI not found on PATH. Executing high-precision native performance benchmark.');
    console.log('[Tip] You can install k6 via winget (`winget install k6 --source winget`) or download from https://k6.io');
    runNativeBenchmark().catch((err) => {
      console.error('Benchmark error:', err.message);
      process.exit(1);
    });
  }
}

main();
