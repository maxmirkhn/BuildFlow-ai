const assert = require('node:assert/strict');
const Module = require('node:module');
const { test } = require('node:test');

process.env.JWT_SECRET = 'test-secret-for-auth-controller';
process.env.NODE_ENV = 'production';

const state = {
  existing: null,
  createError: null,
  created: null,
  loginUser: null,
  loginQuery: false,
};

const User = {
  findOne(criteria) {
    if (state.loginQuery && criteria.email) {
      return { select: async () => state.loginUser };
    }
    return Promise.resolve(state.existing);
  },
  async create(data) {
    if (state.createError) throw state.createError;
    state.created = data;
    return {
      _id: 'user-id',
      toPublic: () => ({ _id: 'user-id', name: data.name, email: data.email }),
    };
  },
};

const modelPath = require.resolve('../models/User');
const modelModule = new Module(modelPath, module);
modelModule.filename = modelPath;
modelModule.loaded = true;
modelModule.exports = User;
require.cache[modelPath] = modelModule;

const { register, login } = require('../controllers/authController');

function makeResponse() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    cookie(name, value, options) {
      this.cookieData = { name, value, options };
      return this;
    },
  };
}

test('signup validation, duplicate handling, and login use production auth cookies', async () => {
  let res = makeResponse();
  await register({ body: { name: 'User', email: 'invalid', password: 'password123' } }, res);
  assert.equal(res.statusCode, 400);

  res = makeResponse();
  await register({ body: { name: 'User', email: 'user@example.com', password: 'short' } }, res);
  assert.equal(res.statusCode, 400);

  state.existing = null;
  state.createError = null;
  res = makeResponse();
  await register(
    { body: { name: ' New User ', email: 'NEW@EXAMPLE.COM ', password: 'password123' } },
    res,
  );
  assert.equal(res.statusCode, 201);
  assert.equal(state.created.name, 'New User');
  assert.equal(state.created.email, 'new@example.com');
  assert.deepEqual(res.body.user, {
    _id: 'user-id',
    name: 'New User',
    email: 'new@example.com',
  });
  assert.equal(res.cookieData.options.httpOnly, true);
  assert.equal(res.cookieData.options.secure, true);
  assert.equal(res.cookieData.options.sameSite, 'lax');

  state.existing = { _id: 'existing-user' };
  res = makeResponse();
  await register(
    { body: { name: 'User', email: 'new@example.com', password: 'password123' } },
    res,
  );
  assert.equal(res.statusCode, 409);

  state.existing = null;
  state.createError = Object.assign(new Error('duplicate key'), { code: 11000 });
  res = makeResponse();
  await register(
    { body: { name: 'User', email: 'new@example.com', password: 'password123' } },
    res,
  );
  assert.equal(res.statusCode, 409);

  state.createError = null;
  state.loginQuery = true;
  state.loginUser = { matchPassword: async () => false };
  res = makeResponse();
  await login({ body: { email: 'new@example.com', password: 'wrong-password' } }, res);
  assert.equal(res.statusCode, 401);

  state.loginUser = {
    _id: 'user-id',
    matchPassword: async () => true,
    toPublic: () => ({ _id: 'user-id' }),
  };
  res = makeResponse();
  await login({ body: { email: 'new@example.com', password: 'correct-password' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.cookieData.options.sameSite, 'lax');
  assert.equal(res.cookieData.options.secure, true);
});
