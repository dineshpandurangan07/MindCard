const assert = require('assert');
const http = require('http');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-smoke-tests-only-32chars';
delete process.env.SMTP_HOST;
delete process.env.LLM_API_KEY;

const { createApp } = require('../src/app');
const { detectCrisis } = require('../src/services/crisisDetector');
const { scorePhq9, scoreGad7, scoreAcademicPressure } = require('../src/services/assessmentsData');

/**
 * @param {string} baseUrl
 * @param {string} path
 * @param {{ method?: string, body?: any, headers?: Record<string, string> }} [options]
 */
async function request(baseUrl, path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, headers: res.headers, data };
}

async function run() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  const { port } = /** @type {import('net').AddressInfo} */ (server.address());
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Static assets & SPA fallback
    const rootRes = await request(baseUrl, '/');
    assert.strictEqual(rootRes.status, 200);
    assert(rootRes.data.includes('MindCare'), 'Root HTML should contain MindCare');

    const cssRes = await request(baseUrl, '/css/styles.css');
    assert.strictEqual(cssRes.status, 200);

    const i18nRes = await request(baseUrl, '/js/i18n.js');
    assert.strictEqual(i18nRes.status, 200);

    const chartRes = await request(baseUrl, '/vendor/chart.umd.js');
    assert.strictEqual(chartRes.status, 200);

    const spaRes = await request(baseUrl, '/some/client/spa/route');
    assert.strictEqual(spaRes.status, 200);
    assert(spaRes.data.includes('app-view'), 'SPA fallback should serve index.html');

    // 2. Health & public config
    const healthRes = await request(baseUrl, '/api/health');
    assert([200, 503].includes(healthRes.status));
    assert.strictEqual(healthRes.data.service, 'mindcare');
    assert.strictEqual(healthRes.data.integrations.smtpConfigured, false);
    assert.strictEqual(healthRes.data.integrations.llmConfigured, false);

    const pubCfg = await request(baseUrl, '/api/config/public');
    assert.strictEqual(pubCfg.status, 200);
    assert.strictEqual(pubCfg.data.helplines.emergencyServices.number, '112');
    assert.strictEqual(pubCfg.data.helplines.mentalHealthHelplines[0].number, '14416');

    // 3. 404 JSON on unknown API path
    const notFoundRes = await request(baseUrl, '/api/does-not-exist');
    assert.strictEqual(notFoundRes.status, 404);
    assert.strictEqual(notFoundRes.data.error.code, 'NOT_FOUND');

    // 4. 401 JSON on protected routes
    for (const p of ['/api/auth/me', '/api/student/dashboard', '/api/counsellor/notes', '/api/admin/overview']) {
      const unauth = await request(baseUrl, p);
      assert.strictEqual(unauth.status, 401, `${p} must require auth`);
      assert.strictEqual(unauth.data.error.code, 'UNAUTHORIZED');
    }

    // 5. 400 JSON validation error on malformed POST
    const badLogin = await request(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'not-an-email', password: '' }
    });
    assert.strictEqual(badLogin.status, 400);
    assert.strictEqual(badLogin.data.error.code, 'VALIDATION_ERROR');

    // 6. Crisis detector multilingual checks (English, Tamil, Hindi + safe)
    assert.strictEqual(detectCrisis('I want to kill myself tonight').triggered, true);
    assert.strictEqual(detectCrisis('எனக்கு தற்கொலை எண்ணம் வருகிறது').triggered, true);
    assert.strictEqual(detectCrisis('enaku saganum pola iruku').triggered, true);
    assert.strictEqual(detectCrisis('मुझे आत्महत्या के विचार आ रहे हैं').triggered, true);
    assert.strictEqual(detectCrisis('mujhe marna chahta hu').triggered, true);
    assert.strictEqual(detectCrisis('I feel stressed about tomorrow exam').triggered, false);

    // 7. Exact PHQ-9, GAD-7, Academic Pressure scoring
    assert.strictEqual(scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 0]).severity, 'minimal');
    assert.strictEqual(scorePhq9([1, 1, 1, 1, 1, 0, 0, 0, 0]).severity, 'mild');
    assert.strictEqual(scorePhq9([2, 2, 2, 1, 1, 1, 1, 0, 0]).severity, 'moderate');
    assert.strictEqual(scorePhq9([2, 2, 2, 2, 2, 2, 2, 1, 0]).severity, 'moderately_severe');
    assert.strictEqual(scorePhq9([3, 3, 3, 3, 3, 3, 2, 0, 1]).severity, 'severe');
    assert.strictEqual(scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 2]).item9Score, 2);

    assert.strictEqual(scoreGad7([0, 0, 0, 0, 0, 0, 0]).severity, 'minimal');
    assert.strictEqual(scoreGad7([1, 1, 1, 1, 1, 0, 0]).severity, 'mild');
    assert.strictEqual(scoreGad7([2, 2, 2, 2, 1, 1, 0]).severity, 'moderate');
    assert.strictEqual(scoreGad7([3, 3, 3, 3, 3, 0, 0]).severity, 'severe');

    assert.strictEqual(scoreAcademicPressure([3, 3, 3, 3, 0, 0]).severity, 'high_pressure');

    console.log('PASS smoke-api: static, SPA fallback, 400/401/404 JSON, health, crisis, and scoring checks passed.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

if (require.main === module) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { run };
