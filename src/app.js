// Dern-Support – Express аппликейшн (REST API + статик front-end)
const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { priorityScore, availableSlots, planDay, localToUtc, toLocalHour } = require('./priority');

const CATS = ['hardware', 'software', 'network', 'virus', 'data', 'other'];
const MODES = ['onsite', 'dropoff', 'courier'];
const URG = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['new', 'quoted', 'accepted', 'scheduled', 'in_progress', 'completed', 'declined', 'cancelled'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function createApp(db, opts = {}) {
  const SECRET = opts.secret || process.env.JWT_SECRET || 'dev-secret-change-me';
  const app = express();
  app.use(express.json({ limit: '100kb' }));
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
    if (!password || String(password).length < 8) return err(res, 400, 'Нууц үг хамгийн багадаа 8 тэмдэгт байна');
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
    const u = email && db.prepare('SELECT * FROM users WHERE email=?').get(String(email).toLowerCase());
    if (!u || !bcrypt.compareSync(String(password || ''), u.password_hash)) return err(res, 401, 'Имэйл эсвэл нууц үг буруу');
    res.json({ token: sign(u), user: publicUser(u) });
  });

  app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

  // ---------- засварын хүсэлт ----------
  app.get('/api/slots', auth, (req, res) => {
    const date = String(req.query.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return err(res, 400, 'Огноо YYYY-MM-DD хэлбэртэй байна');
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
    if (b.date && b.hour !== undefined) { sets.push('appointment_at=?'); args.push(localToUtc(b.date, Number(b.hour))); }
    if (!sets.length) return err(res, 400, 'Өөрчлөх утга алга');
    db.prepare(`UPDATE service_requests SET ${sets.join(',')} WHERE id=?`).run(...args, r.id);
    res.json(loadRequest(r.id));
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

  // ---------- аналитик ----------
  app.get('/api/analytics', auth, role('admin'), (req, res) => {
    const byCategory = db.prepare('SELECT issue_category k, COUNT(*) n FROM service_requests GROUP BY issue_category ORDER BY n DESC').all();
    const byWeek = db.prepare("SELECT strftime('%Y-%W', created_at) k, COUNT(*) n FROM service_requests GROUP BY k ORDER BY k").all();
    const byStatus = db.prepare('SELECT status k, COUNT(*) n FROM service_requests GROUP BY status').all();
    const avgHours = db.prepare("SELECT ROUND(AVG((julianday(completed_at)-julianday(created_at))*24),1) h FROM service_requests WHERE status='completed' AND completed_at IS NOT NULL").get().h;
    const quotes = db.prepare("SELECT SUM(status='accepted') a, SUM(status='declined') d, COUNT(*) n FROM quotes").get();
    const topParts = db.prepare('SELECT p.name k, SUM(rp.qty) n FROM request_parts rp JOIN parts p ON p.id=rp.part_id GROUP BY p.id ORDER BY n DESC LIMIT 5').all();
    const revenue = db.prepare("SELECT COALESCE(SUM(q.total),0) s FROM quotes q JOIN service_requests r ON r.id=q.request_id WHERE q.status='accepted' AND r.status='completed'").get().s;
    res.json({ byCategory, byWeek, byStatus, avgHours, quotes, topParts, revenue, total: db.prepare('SELECT COUNT(*) c FROM service_requests').get().c });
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
