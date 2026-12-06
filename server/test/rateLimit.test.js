const assert = require('node:assert/strict');
const { test } = require('node:test');
const express = require('express');
const helmet = require('helmet');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit');

// Small app with the real limiters and fake handlers (no database needed)
function startApp() {
  const app = express();
  app.use(helmet());
  app.use(express.json());
  app.post('/login', loginLimiter, (req, res) => {
    if (req.body.password === 'right') return res.json({ ok: true });
    res.status(401).json({ error: 'Invalid email or password' });
  });
  app.post('/register', registerLimiter, (req, res) => res.status(201).json({ ok: true }));
  return new Promise((resolve) => {
    const server = app.listen(0, () => resolve(server));
  });
}

async function post(server, path, body, headers = {}) {
  const { port } = server.address();
  return fetch(`http://127.0.0.1:${port}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

test('login is limited per email after 10 failed attempts', async () => {
  const server = await startApp();
  try {
    for (let i = 0; i < 10; i++) {
      const res = await post(server, '/login', { email: 'victim@example.com', password: 'wrong' });
      assert.equal(res.status, 401);
    }
    // 11th failed attempt for the same email (any casing) is blocked
    const blocked = await post(server, '/login', { email: ' VICTIM@example.com', password: 'wrong' });
    assert.equal(blocked.status, 429);
    assert.match((await blocked.json()).error, /Too many login attempts/);

    // Other accounts are not affected (all users share the proxy IP in production)
    const other = await post(server, '/login', { email: 'other@example.com', password: 'right' });
    assert.equal(other.status, 200);
  } finally {
    server.close();
  }
});

test('successful logins do not count toward the limit', async () => {
  const server = await startApp();
  try {
    for (let i = 0; i < 15; i++) {
      const res = await post(server, '/login', { email: 'me@example.com', password: 'right' });
      assert.equal(res.status, 200);
    }
  } finally {
    server.close();
  }
});

test('register is limited per visitor IP from the proxy headers', async () => {
  const server = await startApp();
  try {
    for (let i = 0; i < 5; i++) {
      const res = await post(server, '/register', {}, { 'x-forwarded-for': '203.0.113.7' });
      assert.equal(res.status, 201);
    }
    const blocked = await post(server, '/register', {}, { 'x-forwarded-for': '203.0.113.7' });
    assert.equal(blocked.status, 429);

    // A different visitor behind the same proxy can still sign up
    const other = await post(server, '/register', {}, { 'x-forwarded-for': '198.51.100.9' });
    assert.equal(other.status, 201);
  } finally {
    server.close();
  }
});

test('security headers are set and X-Powered-By is hidden', async () => {
  const server = await startApp();
  try {
    const res = await post(server, '/register', {}, { 'x-forwarded-for': '192.0.2.1' });
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(res.headers.get('strict-transport-security'));
    assert.ok(res.headers.get('content-security-policy'));
    assert.equal(res.headers.get('x-powered-by'), null);
  } finally {
    server.close();
  }
});
