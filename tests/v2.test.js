// v2 шинэ функцуудын тест
const request = require('supertest');
const { open } = require('../src/db');
const { seed } = require('../src/seed');
const { createApp } = require('../src/app');
let app; let db; const t = {};
const A = (k) => ({ Authorization: 'Bearer ' + t[k] });
beforeAll(async () => {
  db = open(':memory:'); seed(db); app = createApp(db, { secret: 'test' });
  for (const [k, e] of [['c', 'demo@dern.mn'], ['t', 'ganbat@dern.mn'], ['a', 'admin@dern.mn']]) t[k] = (await request(app).post('/api/auth/login').send({ email: e, password: 'Demo1234!' })).body.token;
});

test('UTC-43 Засварт сэлбэг бүртгэхэд агуулахын үлдэгдэл хасагдана', async () => {
  const part = db.prepare("SELECT * FROM parts WHERE sku='SSD-256'").get();
  const r = await request(app).post('/api/requests/1/parts').set(A('t')).send({ part_id: part.id, qty: 2 });
  expect(r.status).toBe(201);
  expect(db.prepare('SELECT quantity FROM parts WHERE id=?').get(part.id).quantity).toBe(part.quantity - 2);
});
test('UTC-44 Үлдэгдлээс их сэлбэг бүртгэхгүй', async () => {
  const part = db.prepare("SELECT * FROM parts WHERE sku='GPU-GT1030'").get();
  expect((await request(app).post('/api/requests/1/parts').set(A('t')).send({ part_id: part.id, qty: 99 })).status).toBe(400);
});
test('UTC-45 Аналитик автомат дүгнэлт ба хугацааны шүүлтүүр', async () => {
  const all = (await request(app).get('/api/analytics').set(A('a'))).body;
  const d30 = (await request(app).get('/api/analytics?days=30').set(A('a'))).body;
  expect(all.insights.length).toBeGreaterThanOrEqual(3);
  expect(d30.total).toBeLessThanOrEqual(all.total);
});
test('UTC-46 CSV экспорт', async () => {
  const r = await request(app).get('/api/analytics/export.csv').set(A('a'));
  expect(r.status).toBe(200); expect(r.headers['content-type']).toMatch(/text\/csv/);
  expect(r.text.split('\n').length).toBeGreaterThan(100);
});
test('UTC-47 Автомат хуваарилалт бүх ажлыг оноох', async () => {
  const date = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  await request(app).post('/api/schedule/auto?date=' + date).set(A('t'));
  const s = (await request(app).get('/api/schedule?date=' + date).set(A('t'))).body;
  expect(s.jobs.every((j) => j.technician_id)).toBe(true);
});
test('UTC-48 Мэдлэгийн сангийн "тус болсон" үнэлгээ', async () => {
  await request(app).post('/api/kb/2/feedback').send({ helpful: true });
  expect(db.prepare('SELECT helpful_yes FROM kb_articles WHERE id=2').get().helpful_yes).toBe(1);
});
test('UTC-49 Тоогүй нууц үгийг татгалзана', async () => {
  expect((await request(app).post('/api/auth/register').send({ name: 'A', email: 'p@x.mn', password: 'abcdefgh' })).status).toBe(400);
});
