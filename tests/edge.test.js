// Хилийн нөхцөлийн тестүүд (v1-ийн туршилтаар илэрсэн дутагдлууд)
const request = require('supertest');
const { open } = require('../src/db');
const { seed } = require('../src/seed');
const { createApp } = require('../src/app');
let app; let tc; let tt;
beforeAll(async () => {
  const db = open(':memory:'); seed(db); app = createApp(db, { secret: 'test' });
  tc = (await request(app).post('/api/auth/login').send({ email: 'demo@dern.mn', password: 'Demo1234!' })).body.token;
  tt = (await request(app).post('/api/auth/login').send({ email: 'ganbat@dern.mn', password: 'Demo1234!' })).body.token;
});
const base = { device_type: 'PC', issue_category: 'software', description: 'Windows удаан байна', service_mode: 'dropoff' };

test('UTC-37 Өнгөрсөн өдөрт цаг товлохгүй', async () => {
  const r = await request(app).post('/api/requests').set('Authorization', 'Bearer ' + tc).send({ ...base, date: '2020-01-01', hour: 10 });
  expect(r.status).toBe(400);
});
test('UTC-38 Буруу огноо (2026-13-45) татгалзана', async () => {
  const r = await request(app).post('/api/requests').set('Authorization', 'Bearer ' + tc).send({ ...base, date: '2026-13-45', hour: 10 });
  expect(r.status).toBe(400);
});
test('UTC-39 Харилцагч шинэ хүсэлтээ цуцалж чадна', async () => {
  const r = await request(app).post('/api/requests').set('Authorization', 'Bearer ' + tc).send(base);
  const c = await request(app).post(`/api/requests/${r.body.id}/cancel`).set('Authorization', 'Bearer ' + tc);
  expect(c.status).toBe(200); expect(c.body.status).toBe('cancelled');
});
test('UTC-40 5 удаа буруу нууц үг оруулсны дараа түр хаана', async () => {
  for (let i = 0; i < 5; i++) await request(app).post('/api/auth/login').send({ email: 'sarnai@dern.mn', password: 'bad' });
  const r = await request(app).post('/api/auth/login').send({ email: 'sarnai@dern.mn', password: 'Demo1234!' });
  expect(r.status).toBe(429);
});
test('UTC-41 Аюулгүй байдлын HTTP толгой (CSP, X-Frame-Options) илгээнэ', async () => {
  const r = await request(app).get('/');
  expect(r.headers['content-security-policy']).toBeTruthy();
  expect(r.headers['x-frame-options']).toBe('DENY');
});
test('UTC-42 Ажилтан цаг өөрчлөхөд ажлын цагаас гадуурх цаг татгалзана', async () => {
  const r = await request(app).patch('/api/requests/1').set('Authorization', 'Bearer ' + tt).send({ date: '2030-01-07', hour: 23 });
  expect(r.status).toBe(400);
});
