// Dern-Support – Express аппликейшн (REST API + статик front-end)
const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { priorityScore, availableSlots, planDay, localToUtc, toLocalHour, WORK_HOURS } = require('./priority');

const CATS = ['hardware', 'software', 'network', 'virus', 'data', 'other'];
const MODES = ['onsite', 'dropoff', 'courier'];
const URG = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['new', 'quoted', 'accepted', 'scheduled', 'in_progress', 'completed', 'declined', 'cancelled'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function createApp(db, opts = {}) {
  const SECRET = opts.secret || process.env.JWT_SECRET || 'dev-secret-change-me';
  const app = express();
  app.use(express.json({ limit: '100kb' }));
  // Аюулгүй байдлын HTTP толгой (v2)
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'",
      'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
    });
    next();
  });
  app.use('/vendor/chart.js', express.static(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist')));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // ---------- туслах функцууд ----------
  const err = (res, code, message) => res.status(code).json({ error: message });
  const sign = (u) => jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: '8h' });
  const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, account_type: u.account_type, org_name: u.org_name, address: u.address });

  function auth(req, res, next) {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return err(res, 401, 'Нэвтрэх шаардлагатай');
    try {
      const p = jwt.verify(token, SECRET);
      const u = db.prepare('SELECT * FROM users WHERE id=?').get(p.id);
      if (!u) return err(res, 401, 'Хэрэглэгч олдсонгүй');
      req.user = u; next();
    } catch { return err(res, 401, 'Токен хүчингүй эсвэл хугацаа дууссан'); }
  }
  const role = (...roles) => (req, res, next) => (roles.includes(req.user.role) ? next() : err(res, 403, 'Энэ үйлдлийг хийх эрхгүй'));
  const isStaff = (u) => u.role === 'technician' || u.role === 'admin';
  const techCount = () => db.prepare("SELECT COUNT(*) c FROM users WHERE role='technician'").get().c;

  // Огноо шалгах: YYYY-MM-DD, бодит огноо, өнөөдрөөс хойш (Улаанбаатарын цаг)
  function validDate(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d))) return false;
    const t = new Date(d + 'T00:00:00Z');
    if (Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== d) return false;
    const todayUB = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
    return d >= todayUB;
  }
  const validHour = (h) => WORK_HOURS.includes(Number(h));

  // Нэвтрэх оролдлогын хязгаар: 15 минутад 5 буруу оролдлого (v2)
  const fails = new Map();
  const FAIL_WINDOW = 15 * 60 * 1000;
  const failKey = (req, email) => `${String(email || '').toLowerCase()}|${req.ip}`;
  function tooMany(key) {
    const f = fails.get(key); if (!f) return false;
    if (Date.now() - f.first > FAIL_WINDOW) { fails.delete(key); return false; }
    return f.n >= 5;
  }
  function addFail(key) { const f = fails.get(key); if (!f || Date.now() - f.first > FAIL_WINDOW) fails.set(key, { n: 1, first: Date.now() }); else f.n++; }

  function loadRequest(id) {
    return db.prepare(`SELECT r.*, u.name customer_name, u.account_type, u.org_name, u.phone customer_phone, u.address customer_address,
        t.name technician_name
      FROM service_requests r JOIN users u ON u.id=r.customer_id LEFT JOIN users t ON t.id=r.technician_id WHERE r.id=?`).get(id);
  }

  // ---------- нэвтрэлт ----------
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, phone, account_type = 'individual', org_name, address } = req.body || {};
    if (!name || !String(name).trim()) return err(res, 400, 'Нэрээ оруулна уу');
    if (!email || !EMAIL_RE.test(email)) return err(res, 400, 'Имэйл хаяг буруу байна');
    if (!password || String(password).length < 8 || !/[A-Za-zА-Яа-яӨөҮүЁё]/.test(password) || !/\d/.test(password)) return err(res, 400, 'Нууц үг хамгийн багадаа 8 тэмдэгт, үсэг ба тоо агуулсан байна');
    if (!['individual', 'organization'].includes(account_type)) return err(res, 400, 'Бүртгэлийн төрөл буруу');
    if (account_type === 'organization' && !org_name) return err(res, 400, 'Байгууллагын нэрийг оруулна уу');
    const exists = db.prepare('SELECT id FROM users WHERE email=?').get(String(email).toLowerCase());
    if (exists) return err(res, 409, 'Энэ имэйлээр бүртгэл үүссэн байна');
    const info = db.prepare(`INSERT INTO users (name,email,password_hash,phone,role,account_type,org_name,address) VALUES (?,?,?,?, 'customer', ?,?,?)`)
      .run(String(name).trim(), String(email).toLowerCase(), bcrypt.hashSync(password, 10), phone || null, account_type, account_type === 'organization' ? org_name : null, address || null);
    const u = db.prepare('SELECT * FROM users WHERE id=?').get(info.lastInsertRowid);
    res.status(201).json({ token: sign(u), user: publicUser(u) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const key = failKey(req, email);
    if (tooMany(key)) return err(res, 429, 'Олон удаа буруу оролдсон тул 15 минутын дараа дахин оролдоно уу');
    const u = email && db.prepare('SELECT * FROM users WHERE email=?').get(String(email).toLowerCase());
    if (!u || !bcrypt.compareSync(String(password || ''), u.password_hash)) { addFail(key); return err(res, 401, 'Имэйл эсвэл нууц үг буруу'); }
    fails.delete(key);
    res.json({ token: sign(u), user: publicUser(u) });
  });

  app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

  // ---------- засварын хүсэлт ----------
  app.get('/api/slots', auth, (req, res) => {
    const date = String(req.query.date || '');
    if (!validDate(date)) return err(res, 400, 'Огноо буруу эсвэл өнгөрсөн байна');
    res.json({ date, slots: availableSlots(db, date, Math.max(1, techCount())) });
  });

  app.post('/api/requests', auth, role('customer'), (req, res) => {
    const b = req.body || {};
    if (!b.device_type) return err(res, 400, 'Төхөөрөмжийн төрлийг сонгоно уу');
    if (!CATS.includes(b.issue_category)) return err(res, 400, 'Асуудлын ангилал буруу');
    if (!b.description || String(b.description).trim().length < 10) return err(res, 400, 'Асуудлаа дор хаяж 10 тэмдэгтээр тайлбарлана уу');
    if (!MODES.includes(b.service_mode)) return err(res, 400, 'Үйлчилгээний хэлбэр буруу');
    if (b.service_mode === 'onsite' && req.user.account_type !== 'organization') return err(res, 400, 'Газар дээр очих үйлчилгээ зөвхөн байгууллагын харилцагчид');
    const urgency = URG.includes(b.urgency) ? b.urgency : 'medium';
    let appt = null;
    if (b.date && b.hour !== undefined && b.hour !== '') {
      if (!validDate(b.date)) return err(res, 400, 'Огноо буруу эсвэл өнгөрсөн байна');
      if (!validHour(b.hour)) return err(res, 400, 'Ажлын цаг 09:00–17:00 хооронд байна');
      const free = availableSlots(db, b.date, Math.max(1, techCount())).some((s) => s.hour === Number(b.hour));
      if (!free) return err(res, 409, 'Сонгосон цаг дүүрсэн байна, өөр цаг сонгоно уу');
      appt = localToUtc(b.date, Number(b.hour));
    }
    const created = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const score = priorityScore({ urgency, account_type: req.user.account_type, service_mode: b.service_mode, created_at: created });
    const info = db.prepare(`INSERT INTO service_requests (customer_id,device_type,brand,issue_category,description,service_mode,urgency,appointment_at,priority_score,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(req.user.id, b.device_type, b.brand || null, b.issue_category, String(b.description).trim(), b.service_mode, urgency, appt, score, created);
    res.status(201).json(loadRequest(info.lastInsertRowid));
  });

  app.get('/api/requests', auth, (req, res) => {
    const where = []; const args = [];
    if (!isStaff(req.user)) { where.push('r.customer_id=?'); args.push(req.user.id); }
    if (req.query.status && STATUSES.includes(req.query.status)) { where.push('r.status=?'); args.push(req.query.status); }
    const rows = db.prepare(`SELECT r.*, u.name customer_name, u.org_name, u.account_type, t.name technician_name,
        (SELECT total FROM quotes q WHERE q.request_id=r.id ORDER BY q.id DESC LIMIT 1) quote_total
      FROM service_requests r JOIN users u ON u.id=r.customer_id LEFT JOIN users t ON t.id=r.technician_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.created_at DESC LIMIT 300`).all(...args);
    res.json(rows);
  });

  app.get('/api/requests/:id', auth, (req, res) => {
    const r = loadRequest(req.params.id);
    if (!r) return err(res, 404, 'Хүсэлт олдсонгүй');
    if (!isStaff(req.user) && r.customer_id !== req.user.id) return err(res, 404, 'Хүсэлт олдсонгүй');
    r.quote = db.prepare('SELECT * FROM quotes WHERE request_id=? ORDER BY id DESC LIMIT 1').get(r.id) || null;
    r.parts = db.prepare('SELECT p.id,p.sku,p.name,rp.qty,p.unit_price FROM request_parts rp JOIN parts p ON p.id=rp.part_id WHERE rp.request_id=?').all(r.id);
    res.json(r);
  });

  app.patch('/api/requests/:id', auth, role('technician', 'admin'), (req, res) => {
    const r = loadRequest(req.params.id);
    if (!r) return err(res, 404, 'Хүсэлт олдсонгүй');
    const b = req.body || {};
    const sets = []; const args = [];
    if (b.status !== undefined) {
      if (!STATUSES.includes(b.status)) return err(res, 400, 'Төлөв буруу');
      sets.push('status=?'); args.push(b.status);
      if (b.status === 'completed') sets.push("completed_at=datetime('now')");
    }
    if (b.technician_id !== undefined) {
      const t = b.technician_id === null ? null : db.prepare("SELECT id FROM users WHERE id=? AND role='technician'").get(b.technician_id);
      if (b.technician_id !== null && !t) return err(res, 400, 'Техникч олдсонгүй');
      sets.push('technician_id=?'); args.push(b.technician_id);
    }
    if (b.date !== undefined || b.hour !== undefined) {
      if (!validDate(b.date) || !validHour(b.hour)) return err(res, 400, 'Огноо эсвэл цаг буруу (09:00–17:00)');
      sets.push('appointment_at=?'); args.push(localToUtc(b.date, Number(b.hour)));
    }
    if (!sets.length) return err(res, 400, 'Өөрчлөх утга алга');
    db.prepare(`UPDATE service_requests SET ${sets.join(',')} WHERE id=?`).run(...args, r.id);
    res.json(loadRequest(r.id));
  });

  // Харилцагч хүсэлтээ цуцлах (v2)
  app.post('/api/requests/:id/cancel', auth, role('customer'), (req, res) => {
    const r = loadRequest(req.params.id);
    if (!r || r.customer_id !== req.user.id) return err(res, 404, 'Хүсэлт олдсонгүй');
    if (!['new', 'quoted', 'accepted', 'scheduled'].includes(r.status)) return err(res, 400, 'Энэ шатанд цуцлах боломжгүй');
    db.prepare("UPDATE service_requests SET status='cancelled' WHERE id=?").run(r.id);
    res.json(loadRequest(r.id));
  });

  // Засварт ашигласан сэлбэг бүртгэх – агуулахаас автоматаар хасна (v2)
  app.post('/api/requests/:id/parts', auth, role('technician', 'admin'), (req, res) => {
    const r = loadRequest(req.params.id); if (!r) return err(res, 404, 'Хүсэлт олдсонгүй');
    const qty = Number(req.body.qty || 1); const p = db.prepare('SELECT * FROM parts WHERE id=?').get(req.body.part_id);
    if (!p) return err(res, 404, 'Сэлбэг олдсонгүй');
    if (!Number.isInteger(qty) || qty < 1) return err(res, 400, 'Тоо ширхэг буруу');
    if (p.quantity < qty) return err(res, 400, `Агуулахад ${p.quantity} ширхэг л байна`);
    db.transaction(() => {
      db.prepare('INSERT INTO request_parts (request_id,part_id,qty) VALUES (?,?,?) ON CONFLICT(request_id,part_id) DO UPDATE SET qty=qty+excluded.qty').run(r.id, p.id, qty);
      db.prepare("UPDATE parts SET quantity=quantity-?, updated_at=datetime('now') WHERE id=?").run(qty, p.id);
    })();
    res.status(201).json(db.prepare('SELECT p.id,p.sku,p.name,rp.qty,p.unit_price FROM request_parts rp JOIN parts p ON p.id=rp.part_id WHERE rp.request_id=?').all(r.id));
  });

  // Үнийн санал
  app.post('/api/requests/:id/quote', auth, role('technician', 'admin'), (req, res) => {
    const r = loadRequest(req.params.id);
    if (!r) return err(res, 404, 'Хүсэлт олдсонгүй');
    const labour = Number(req.body.labour_cost); const parts = Number(req.body.parts_cost || 0);
    if (!Number.isInteger(labour) || labour < 0 || !Number.isInteger(parts) || parts < 0) return err(res, 400, 'Үнийн дүн буруу');
    const q = db.prepare('INSERT INTO quotes (request_id,labour_cost,parts_cost,total,note) VALUES (?,?,?,?,?)').run(r.id, labour, parts, labour + parts, req.body.note || null);
    db.prepare("UPDATE service_requests SET status='quoted' WHERE id=?").run(r.id);
    res.status(201).json(db.prepare('SELECT * FROM quotes WHERE id=?').get(q.lastInsertRowid));
  });

  app.post('/api/requests/:id/quote/respond', auth, role('customer'), (req, res) => {
    const r = loadRequest(req.params.id);
    if (!r || r.customer_id !== req.user.id) return err(res, 404, 'Хүсэлт олдсонгүй');
    const q = db.prepare("SELECT * FROM quotes WHERE request_id=? AND status='pending' ORDER BY id DESC LIMIT 1").get(r.id);
    if (!q) return err(res, 400, 'Хариу өгөх үнийн санал алга');
    const decision = req.body.decision;
    if (!['accepted', 'declined'].includes(decision)) return err(res, 400, 'Шийдвэр буруу');
    db.prepare('UPDATE quotes SET status=? WHERE id=?').run(decision, q.id);
    const status = decision === 'declined' ? 'declined' : (r.appointment_at ? 'scheduled' : 'accepted');
    db.prepare('UPDATE service_requests SET status=? WHERE id=?').run(status, r.id);
    res.json(loadRequest(r.id));
  });

  // ---------- мэдлэгийн сан ----------
  app.get('/api/kb', (req, res) => {
    const q = String(req.query.q || '').trim(); const cat = req.query.category;
    const where = []; const args = [];
    if (q) { where.push('(title LIKE ? OR symptoms LIKE ? OR steps LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    if (['hardware', 'software', 'network'].includes(cat)) { where.push('category=?'); args.push(cat); }
    res.json(db.prepare(`SELECT id,title,category,symptoms,difficulty,views FROM kb_articles ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY views DESC`).all(...args));
  });
  app.get('/api/kb/:id', (req, res) => {
    const a = db.prepare('SELECT * FROM kb_articles WHERE id=?').get(req.params.id);
    if (!a) return err(res, 404, 'Нийтлэл олдсонгүй');
    db.prepare('UPDATE kb_articles SET views=views+1 WHERE id=?').run(a.id);
    res.json(a);
  });
  app.post('/api/kb/:id/feedback', (req, res) => {
    const a = db.prepare('SELECT id FROM kb_articles WHERE id=?').get(req.params.id);
    if (!a) return err(res, 404, 'Нийтлэл олдсонгүй');
    const col = req.body.helpful ? 'helpful_yes' : 'helpful_no';
    db.prepare(`UPDATE kb_articles SET ${col}=${col}+1 WHERE id=?`).run(a.id);
    res.json({ ok: true });
  });
  app.get('/api/diagnose/:node', (req, res) => {
    const n = db.prepare('SELECT * FROM diagnostic_nodes WHERE id=?').get(req.params.node);
    if (!n) return err(res, 404, 'Алхам олдсонгүй');
    if (n.article_id) n.article = db.prepare('SELECT id,title FROM kb_articles WHERE id=?').get(n.article_id);
    res.json(n);
  });

  // ---------- сэлбэгийн агуулах ----------
  app.get('/api/parts', auth, role('technician', 'admin'), (req, res) => {
    const q = String(req.query.q || '').trim(); const where = []; const args = [];
    if (q) { where.push('(name LIKE ? OR sku LIKE ? OR category LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    if (req.query.category) { where.push('category=?'); args.push(req.query.category); }
    if (req.query.low === '1') where.push('quantity <= min_quantity');
    res.json(db.prepare(`SELECT * FROM parts ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY category, name`).all(...args));
  });
  function validPart(b, partial) {
    const req = ['sku', 'name', 'category'];
    if (!partial) for (const k of req) if (!b[k] || !String(b[k]).trim()) return `${k} талбарыг бөглөнө үү`;
    for (const k of ['quantity', 'min_quantity', 'unit_price']) if (b[k] !== undefined && (!Number.isInteger(Number(b[k])) || Number(b[k]) < 0)) return `${k} сөрөг биш бүхэл тоо байна`;
    return null;
  }
  app.post('/api/parts', auth, role('admin', 'technician'), (req, res) => {
    const b = req.body || {}; const v = validPart(b); if (v) return err(res, 400, v);
    if (db.prepare('SELECT id FROM parts WHERE sku=?').get(b.sku)) return err(res, 409, 'Ийм SKU код бүртгэлтэй байна');
    const info = db.prepare('INSERT INTO parts (sku,name,category,quantity,min_quantity,unit_price,location) VALUES (?,?,?,?,?,?,?)')
      .run(b.sku.trim(), b.name.trim(), b.category.trim(), Number(b.quantity || 0), Number(b.min_quantity ?? 2), Number(b.unit_price || 0), b.location || null);
    res.status(201).json(db.prepare('SELECT * FROM parts WHERE id=?').get(info.lastInsertRowid));
  });
  app.put('/api/parts/:id', auth, role('admin', 'technician'), (req, res) => {
    const p = db.prepare('SELECT * FROM parts WHERE id=?').get(req.params.id);
    if (!p) return err(res, 404, 'Сэлбэг олдсонгүй');
    const b = { ...p, ...req.body }; const v = validPart(b); if (v) return err(res, 400, v);
    db.prepare("UPDATE parts SET sku=?,name=?,category=?,quantity=?,min_quantity=?,unit_price=?,location=?,updated_at=datetime('now') WHERE id=?")
      .run(b.sku, b.name, b.category, Number(b.quantity), Number(b.min_quantity), Number(b.unit_price), b.location, p.id);
    res.json(db.prepare('SELECT * FROM parts WHERE id=?').get(p.id));
  });
  app.patch('/api/parts/:id/adjust', auth, role('admin', 'technician'), (req, res) => {
    const p = db.prepare('SELECT * FROM parts WHERE id=?').get(req.params.id);
    if (!p) return err(res, 404, 'Сэлбэг олдсонгүй');
    const delta = Number(req.body.delta);
    if (!Number.isInteger(delta) || delta === 0) return err(res, 400, 'Өөрчлөлтийн тоо буруу');
    if (p.quantity + delta < 0) return err(res, 400, 'Үлдэгдэл сөрөг болох боломжгүй');
    db.prepare("UPDATE parts SET quantity=quantity+?, updated_at=datetime('now') WHERE id=?").run(delta, p.id);
    res.json(db.prepare('SELECT * FROM parts WHERE id=?').get(p.id));
  });

  // ---------- хуваарь ----------
  app.get('/api/technicians', auth, role('technician', 'admin'), (req, res) => {
    res.json(db.prepare("SELECT id,name,email FROM users WHERE role='technician' ORDER BY name").all());
  });
  app.get('/api/schedule', auth, role('technician', 'admin'), (req, res) => {
    const date = String(req.query.date || new Date().toISOString().slice(0, 10));
    const jobs = db.prepare(`SELECT r.id,r.device_type,r.brand,r.issue_category,r.urgency,r.status,r.service_mode,r.appointment_at,r.technician_id,r.priority_score,
        u.name customer_name,u.org_name,u.address, t.name technician_name
      FROM service_requests r JOIN users u ON u.id=r.customer_id LEFT JOIN users t ON t.id=r.technician_id
      WHERE r.appointment_at LIKE ? AND r.status IN ('accepted','scheduled','in_progress')`).all(`${date}%`);
    const techs = db.prepare("SELECT id,name FROM users WHERE role='technician'").all();
    res.json({ date, jobs: planDay(jobs, techs).map((j) => ({ ...j, local_hour: toLocalHour(j.appointment_at) })), technicians: techs });
  });

  // Хуваарилагдаагүй бүх ажлыг санал болгосон техникчид нэг дор оноох (v2)
  app.post('/api/schedule/auto', auth, role('technician', 'admin'), (req, res) => {
    const date = String(req.query.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return err(res, 400, 'Огноо буруу');
    const jobs = db.prepare("SELECT id,technician_id,priority_score,appointment_at FROM service_requests WHERE appointment_at LIKE ? AND status IN ('accepted','scheduled','in_progress')").all(`${date}%`);
    const plan = planDay(jobs, db.prepare("SELECT id,name FROM users WHERE role='technician'").all());
    let n = 0;
    db.transaction(() => plan.forEach((j) => { if (!j.technician_id && j.suggested_technician_id) { db.prepare("UPDATE service_requests SET technician_id=?, status=CASE WHEN status='accepted' THEN 'scheduled' ELSE status END WHERE id=?").run(j.suggested_technician_id, j.id); n++; } }))();
    res.json({ assigned: n });
  });

  // ---------- аналитик (v2: хугацааны шүүлтүүр, автомат дүгнэлт, CSV) ----------
  function analytics(days) {
    const since = days ? `datetime('now','-${days} days')` : "'0000'";
    const W = `WHERE r.created_at >= ${since}`;
    const q = (sql) => db.prepare(sql).all();
    const byCategory = q(`SELECT issue_category k, COUNT(*) n FROM service_requests r ${W} GROUP BY k ORDER BY n DESC`);
    const byWeek = q(`SELECT strftime('%Y-%W', created_at) k, COUNT(*) n FROM service_requests r ${W} GROUP BY k ORDER BY k`);
    const byStatus = q(`SELECT status k, COUNT(*) n FROM service_requests r ${W} GROUP BY k`);
    const byWeekday = q(`SELECT CAST(strftime('%w', datetime(created_at,'+8 hours')) AS INTEGER) k, COUNT(*) n FROM service_requests r ${W} GROUP BY k ORDER BY k`);
    const byDevice = q(`SELECT device_type k, COUNT(*) n FROM service_requests r ${W} GROUP BY k ORDER BY n DESC`);
    const avgHours = db.prepare(`SELECT ROUND(AVG((julianday(completed_at)-julianday(created_at))*24),1) h FROM service_requests r ${W} AND status='completed' AND completed_at IS NOT NULL`).get().h;
    const quotes = db.prepare(`SELECT COALESCE(SUM(q.status='accepted'),0) a, COALESCE(SUM(q.status='declined'),0) d, COUNT(*) n FROM quotes q JOIN service_requests r ON r.id=q.request_id ${W}`).get();
    const topParts = q(`SELECT p.name k, SUM(rp.qty) n FROM request_parts rp JOIN parts p ON p.id=rp.part_id JOIN service_requests r ON r.id=rp.request_id ${W} GROUP BY p.id ORDER BY n DESC LIMIT 5`);
    const revenue = db.prepare(`SELECT COALESCE(SUM(q.total),0) s FROM quotes q JOIN service_requests r ON r.id=q.request_id ${W} AND q.status='accepted' AND r.status='completed'`).get().s;
    const total = db.prepare(`SELECT COUNT(*) c FROM service_requests r ${W}`).get().c;
    const lowStock = db.prepare('SELECT COUNT(*) c FROM parts WHERE quantity <= min_quantity').get().c;
    const kb = db.prepare('SELECT COALESCE(SUM(helpful_yes),0) y, COALESCE(SUM(helpful_no),0) n, COALESCE(SUM(views),0) v FROM kb_articles').get();
    // Сүүлийн 4 долоо хоногийг өмнөх 4 долоо хоногтой харьцуулах
    const last4 = db.prepare("SELECT COUNT(*) c FROM service_requests WHERE created_at >= datetime('now','-28 days')").get().c;
    const prev4 = db.prepare("SELECT COUNT(*) c FROM service_requests WHERE created_at >= datetime('now','-56 days') AND created_at < datetime('now','-28 days')").get().c;
    const trend = prev4 ? Math.round(((last4 - prev4) / prev4) * 100) : null;
    const days7 = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
    const catMn = { hardware: 'тоног төхөөрөмж', software: 'програм хангамж', network: 'сүлжээ', virus: 'вирус', data: 'өгөгдөл сэргээх', other: 'бусад' };
    const insights = [];
    if (byCategory[0] && total) insights.push(`Хамгийн их давтагдаж буй асуудал: ${catMn[byCategory[0].k]} (${Math.round(byCategory[0].n / total * 100)}%). Энэ чиглэлээр техникчийн нөөц, мэдлэгийн сангийн заавар нэмэхийг зөвлөж байна.`);
    if (trend !== null) insights.push(`Сүүлийн 4 долоо хоногт хүсэлт өмнөх 4 долоо хоногоос ${trend >= 0 ? trend + '%-иар өссөн' : Math.abs(trend) + '%-иар буурсан'} (${prev4} → ${last4}).`);
    const busiest = [...byWeekday].sort((a, b) => b.n - a.n)[0];
    if (busiest) insights.push(`Хамгийн ачаалалтай өдөр: ${days7[busiest.k]} гараг — тухайн өдөр нэмэлт техникч хуваарилах нь зүйтэй.`);
    if (quotes.n) insights.push(`Үнийн саналын ${Math.round(quotes.a / quotes.n * 100)}% нь зөвшөөрөгдсөн${quotes.d / quotes.n > 0.15 ? ' — татгалзалт өндөр байгаа тул үнийн бодлогыг хянах' : ''}.`);
    if (lowStock) insights.push(`${lowStock} төрлийн сэлбэг доод хэмжээндээ хүрсэн — нийлүүлэлт захиалах шаардлагатай.`);
    if (kb.y + kb.n) insights.push(`Мэдлэгийн сангийн зааврыг уншигчдын ${Math.round(kb.y / (kb.y + kb.n) * 100)}% нь "тус болсон" гэж үнэлсэн.`);
    return { days: days || null, byCategory, byWeek, byStatus, byWeekday, byDevice, avgHours, quotes, topParts, revenue, total, lowStock, kb, trend, insights };
  }
  const parseDays = (d) => ([30, 90, 365].includes(Number(d)) ? Number(d) : null);
  app.get('/api/analytics', auth, role('admin'), (req, res) => res.json(analytics(parseDays(req.query.days))));
  app.get('/api/analytics/export.csv', auth, role('admin'), (req, res) => {
    const days = parseDays(req.query.days);
    const since = days ? `datetime('now','-${days} days')` : "'0000'";
    const rows = db.prepare(`SELECT r.id, r.created_at, r.device_type, r.issue_category, r.urgency, r.service_mode, r.status, r.priority_score, r.completed_at,
      (SELECT total FROM quotes q WHERE q.request_id=r.id ORDER BY id DESC LIMIT 1) quote_total FROM service_requests r WHERE r.created_at >= ${since} ORDER BY r.id`).all();
    const head = Object.keys(rows[0] || { id: 0 });
    const csv = [head.join(','), ...rows.map((r) => head.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="dern-requests.csv"' }).send('\uFEFF' + csv);
  });

  app.use('/api', (req, res) => err(res, 404, 'API олдсонгүй'));
  // eslint-disable-next-line no-unused-vars
  app.use((e, req, res, next) => {
    if (e.type === 'entity.parse.failed') return err(res, 400, 'JSON буруу');
    console.error(e); return err(res, 500, 'Серверийн алдаа');
  });
  return app;
}

module.exports = { createApp };
