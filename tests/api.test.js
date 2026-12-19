// Интеграцийн тест: REST API
const request = require('supertest');
const { open } = require('../src/db');
const { seed } = require('../src/seed');
const { createApp } = require('../src/app');

let app; let db; const tok = {};
const login = async (email) => (await request(app).post('/api/auth/login').send({ email, password: 'Demo1234!' })).body.token;
beforeAll(async () => {
  db = open(':memory:'); seed(db); app = createApp(db, { secret: 'test' });
  tok.c = await login('demo@dern.mn'); tok.t = await login('ganbat@dern.mn'); tok.a = await login('admin@dern.mn');
});
const auth = (t) => ({ Authorization: 'Bearer ' + t });

describe('Бүртгэл ба нэвтрэлт', () => {
  test('UTC-10 Хувь хэрэглэгч бүртгүүлэх', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Тест', email: 'test1@mail.mn', password: 'Password1' });
    expect(r.status).toBe(201); expect(r.body.user.account_type).toBe('individual'); expect(r.body.token).toBeTruthy();
  });
  test('UTC-11 Байгууллагын бүртгэлд байгууллагын нэр заавал', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'IT', email: 'org@x.mn', password: 'Password1', account_type: 'organization' });
    expect(r.status).toBe(400);
  });
  test('UTC-12 Давхардсан имэйлээр бүртгэхгүй', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Тест', email: 'DEMO@dern.mn', password: 'Password1' });
    expect(r.status).toBe(409);
  });
  test('UTC-13 Богино нууц үг татгалзана', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Тест', email: 'short@mail.mn', password: '123' });
    expect(r.status).toBe(400);
  });
  test('UTC-14 Буруу нууц үгээр нэвтрэхгүй', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'demo@dern.mn', password: 'wrong' });
    expect(r.status).toBe(401);
  });
  test('UTC-15 Токенгүй хүсэлт 401', async () => {
    expect((await request(app).get('/api/requests')).status).toBe(401);
  });
});

describe('Засварын хүсэлт ба үнийн санал', () => {
  let rid;
  test('UTC-16 Харилцагч хүсэлт илгээнэ', async () => {
    const r = await request(app).post('/api/requests').set(auth(tok.c)).send({ device_type: 'Зөөврийн компьютер', issue_category: 'hardware', description: 'Дэлгэц асахгүй байна', service_mode: 'dropoff', urgency: 'high' });
    expect(r.status).toBe(201); expect(r.body.status).toBe('new'); expect(r.body.priority_score).toBeGreaterThan(0); rid = r.body.id;
  });
  test('UTC-17 Хувь хэрэглэгч газар дээр очих үйлчилгээ захиалж чадахгүй', async () => {
    const r = await request(app).post('/api/requests').set(auth(tok.c)).send({ device_type: 'PC', issue_category: 'hardware', description: 'Дэлгэц асахгүй байна', service_mode: 'onsite' });
    expect(r.status).toBe(400);
  });
  test('UTC-18 Хэт богино тайлбар татгалзана', async () => {
    const r = await request(app).post('/api/requests').set(auth(tok.c)).send({ device_type: 'PC', issue_category: 'hardware', description: 'муу', service_mode: 'dropoff' });
    expect(r.status).toBe(400);
  });
  test('UTC-19 Техникч үнийн санал илгээхэд төлөв "quoted" болно', async () => {
    const r = await request(app).post(`/api/requests/${rid}/quote`).set(auth(tok.t)).send({ labour_cost: 40000, parts_cost: 85000, note: 'SSD' });
    expect(r.status).toBe(201); expect(r.body.total).toBe(125000);
    expect((await request(app).get(`/api/requests/${rid}`).set(auth(tok.c))).body.status).toBe('quoted');
  });
  test('UTC-20 Сөрөг үнэ татгалзана', async () => {
    expect((await request(app).post(`/api/requests/${rid}/quote`).set(auth(tok.t)).send({ labour_cost: -5 })).status).toBe(400);
  });
  test('UTC-21 Харилцагч үнийн санал зөвшөөрнө', async () => {
    const r = await request(app).post(`/api/requests/${rid}/quote/respond`).set(auth(tok.c)).send({ decision: 'accepted' });
    expect(r.status).toBe(200); expect(r.body.status).toBe('accepted');
  });
  test('UTC-22 Харилцагч бусдын хүсэлтийг харж чадахгүй', async () => {
    const other = db.prepare("SELECT id FROM service_requests WHERE customer_id != (SELECT id FROM users WHERE email='demo@dern.mn') LIMIT 1").get().id;
    expect((await request(app).get(`/api/requests/${other}`).set(auth(tok.c))).status).toBe(404);
  });
  test('UTC-23 Харилцагч үнийн санал илгээх эрхгүй', async () => {
    expect((await request(app).post(`/api/requests/${rid}/quote`).set(auth(tok.c)).send({ labour_cost: 1 })).status).toBe(403);
  });
  test('UTC-24 Дүүрсэн цагт товлохгүй', async () => {
    const date = '2030-01-07';
    for (let i = 0; i < 3; i++) {
      const r = await request(app).post('/api/requests').set(auth(tok.c)).send({ device_type: 'PC', issue_category: 'software', description: 'Windows удаан байна', service_mode: 'dropoff', date, hour: 10 });
      expect(r.status).toBe(201);
    }
    const r4 = await request(app).post('/api/requests').set(auth(tok.c)).send({ device_type: 'PC', issue_category: 'software', description: 'Windows удаан байна', service_mode: 'dropoff', date, hour: 10 });
    expect(r4.status).toBe(409);
    const s = await request(app).get('/api/slots?date=' + date).set(auth(tok.c));
    expect(s.body.slots.find((x) => x.hour === 10)).toBeUndefined();
  });
});

describe('Мэдлэгийн сан ба оношлогоо', () => {
  test('UTC-25 Түлхүүр үгээр хайх', async () => {
    const r = await request(app).get('/api/kb?q=Wi-Fi');
    expect(r.status).toBe(200); expect(r.body.length).toBeGreaterThan(0); expect(r.body[0].title).toMatch(/Wi-Fi/);
  });
  test('UTC-26 Ангиллаар шүүх', async () => {
    const r = await request(app).get('/api/kb?category=network');
    expect(r.body.every((a) => a.category === 'network')).toBe(true);
  });
  test('UTC-27 Нийтлэл үзэхэд үзэлтийн тоо нэмэгдэнэ', async () => {
    const before = db.prepare('SELECT views FROM kb_articles WHERE id=1').get().views;
    await request(app).get('/api/kb/1');
    expect(db.prepare('SELECT views FROM kb_articles WHERE id=1').get().views).toBe(before + 1);
  });
  test('UTC-28 Оношлогоо: асахгүй → тэжээлийн заавар', async () => {
    const n1 = (await request(app).get('/api/diagnose/1')).body;
    const leaf = (await request(app).get('/api/diagnose/' + n1.no_id)).body;
    expect(leaf.article.id).toBe(1);
  });
});

describe('Сэлбэгийн агуулах', () => {
  test('UTC-29 Харилцагч агуулахад хандах эрхгүй', async () => {
    expect((await request(app).get('/api/parts').set(auth(tok.c))).status).toBe(403);
  });
  test('UTC-30 SKU-гаар хайх', async () => {
    const r = await request(app).get('/api/parts?q=SSD').set(auth(tok.t));
    expect(r.body.length).toBeGreaterThanOrEqual(2);
  });
  test('UTC-31 Дуусах дөхсөн сэлбэгийг шүүх', async () => {
    const r = await request(app).get('/api/parts?low=1').set(auth(tok.t));
    expect(r.body.every((p) => p.quantity <= p.min_quantity)).toBe(true);
  });
  test('UTC-32 Шинэ сэлбэг нэмэх ба давхардсан SKU татгалзах', async () => {
    const b = { sku: 'TEST-1', name: 'Тест', category: 'Тест', quantity: 5 };
    expect((await request(app).post('/api/parts').set(auth(tok.a)).send(b)).status).toBe(201);
    expect((await request(app).post('/api/parts').set(auth(tok.a)).send(b)).status).toBe(409);
  });
  test('UTC-33 Үлдэгдэл сөрөг болохгүй', async () => {
    const p = db.prepare("SELECT * FROM parts WHERE sku='TEST-1'").get();
    expect((await request(app).patch(`/api/parts/${p.id}/adjust`).set(auth(tok.t)).send({ delta: -10 })).status).toBe(400);
    expect((await request(app).patch(`/api/parts/${p.id}/adjust`).set(auth(tok.t)).send({ delta: -2 })).body.quantity).toBe(3);
  });
  test('UTC-34 Сэлбэгийн мэдээлэл засах', async () => {
    const p = db.prepare("SELECT * FROM parts WHERE sku='TEST-1'").get();
    const r = await request(app).put(`/api/parts/${p.id}`).set(auth(tok.t)).send({ unit_price: 9900, location: 'Z9' });
    expect(r.body.unit_price).toBe(9900); expect(r.body.location).toBe('Z9');
  });
});

describe('Хуваарь ба аналитик', () => {
  test('UTC-35 Хуваарь ач холбогдлоор эрэмбэлэгдсэн', async () => {
    const r = await request(app).get('/api/schedule?date=2030-01-07').set(auth(tok.t));
    expect(r.status).toBe(200);
    const s = r.body.jobs.map((j) => j.priority_score);
    expect([...s].sort((a, b) => b - a)).toEqual(s);
  });
  test('UTC-36 Аналитик зөвхөн админд', async () => {
    expect((await request(app).get('/api/analytics').set(auth(tok.t))).status).toBe(403);
    const r = await request(app).get('/api/analytics').set(auth(tok.a));
    expect(r.status).toBe(200); expect(r.body.byCategory.length).toBeGreaterThan(0);
  });
});
