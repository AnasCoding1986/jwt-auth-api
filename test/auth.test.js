// Runs the real app over HTTP. Only the three database calls are replaced, so no MongoDB is needed.
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';
process.env.NODE_ENV = 'production';
console.error = () => {};

const User = require('../src/models/User');
const app = require('../src/app');

const users = [];
// Mongoose queries can be awaited or chained with select().
const query = (doc) => ({
  select: () => query(doc),
  then: (ok, fail) => Promise.resolve(doc ? User.hydrate(doc) : null).then(ok, fail),
});
User.findOne = ({ email }) => query(users.find((u) => u.email === email));
User.findById = (id) => query(users.find((u) => String(u._id) === id));
// Only the final write is replaced, so the real validation and password hashing still run.
User.collection.insertOne = async (doc) => { users.push(doc); return { acknowledged: true, insertedId: doc._id }; };

let server, base;
test.before(() => new Promise((ready) => {
  server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; ready(); });
}));
test.after(() => server.close());

const call = async (path, body, token) => {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const ana = { name: 'Ana', email: 'ana@example.com', password: 'secret123' };

test('register stores a hash and returns a working token', async () => {
  const { status, body } = await call('/api/auth/register', ana);
  assert.equal(status, 201);
  assert.equal(body.password, undefined);
  assert.notEqual(users[0].password, ana.password);
  assert.equal(jwt.verify(body.token, 'test-secret').id, String(users[0]._id));
  assert.equal((await call('/api/auth/me', null, body.token)).status, 200);
});

test('the same email cannot register twice', async () => {
  assert.equal((await call('/api/auth/register', ana)).status, 400);
});

test('login needs the right password', async () => {
  assert.equal((await call('/api/auth/login', ana)).status, 200);
  assert.equal((await call('/api/auth/login', { ...ana, password: 'wrong' })).status, 401);
});

test('missing fields and query objects are refused', async () => {
  assert.equal((await call('/api/auth/register', { email: 'b@example.com' })).status, 400);
  assert.equal((await call('/api/auth/login', { email: { $gt: '' }, password: 'secret123' })).status, 400);
});

test('the profile needs a valid token', async () => {
  assert.equal((await call('/api/auth/me')).status, 401);
  assert.equal((await call('/api/auth/me', null, 'not-a-token')).status, 401);
  const forged = jwt.sign({ id: String(users[0]._id) }, 'another-secret');
  assert.equal((await call('/api/auth/me', null, forged)).status, 401);
});
