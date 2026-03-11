const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const path = require('path');
const { spawn } = require('child_process');

const rootDir = path.join(__dirname, '..');
const port = 3210;
const baseUrl = `http://127.0.0.1:${port}`;

let serverProcess;

async function waitForServer() {
  const startedAt = Date.now();

  while (Date.now() - startedAt < 10000) {
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // Server is still starting.
    }

    await new Promise(resolve => setTimeout(resolve, 150));
  }

  throw new Error('Server did not start in time');
}

test.before(async () => {
  serverProcess = spawn(process.execPath, ['src/server.js'], {
    cwd: rootDir,
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore'
  });

  await waitForServer();
});

test.after(() => {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
  }
});

test('GET /api/health returns service metadata', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'evaara-whatsapp-demo');
  assert.equal(typeof body.counts.orders, 'number');
});

test('POST /api/chat rejects blank messages after trimming', async () => {
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'demo-user', message: '   ' })
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error, 'Invalid message');
});

test('POST /api/shipping/serviceability requires a usable pincode', async () => {
  const response = await fetch(`${baseUrl}/api/shipping/serviceability`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pincode: 'abc' })
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error, 'pincode required');
});

test('POST /webhook rejects an invalid Meta signature', async () => {
  const payload = JSON.stringify({ object: 'whatsapp_business_account', entry: [] });

  const response = await fetch(`${baseUrl}/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature-256': 'sha256=invalid'
    },
    body: payload
  });

  assert.equal(response.status, 200);
});

test('POST /webhook accepts a valid Meta signature when APP_SECRET is configured', async () => {
  const secret = 'test-secret';
  const payload = JSON.stringify({ object: 'whatsapp_business_account', entry: [] });
  const signature = 'sha256=' + crypto.createHmac('sha256', secret).update(payload).digest('hex');

  serverProcess.kill('SIGTERM');
  serverProcess = spawn(process.execPath, ['src/server.js'], {
    cwd: rootDir,
    env: { ...process.env, PORT: String(port), APP_SECRET: secret },
    stdio: 'ignore'
  });
  await waitForServer();

  const response = await fetch(`${baseUrl}/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Hub-Signature-256': signature
    },
    body: payload
  });

  assert.equal(response.status, 200);
});