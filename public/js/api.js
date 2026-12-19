// API, нийтлэг туслах функц, дүрс (icon), UI бүрэлдэхүүн
const API = {
  token: localStorage.getItem('dern_token'),
  user: JSON.parse(localStorage.getItem('dern_user') || 'null'),
  async req(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(this.token ? { Authorization: 'Bearer ' + this.token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && this.token) { this.logout(); location.hash = '#/login'; }
    if (!res.ok) throw new Error(data.error || 'Алдаа гарлаа');
    return data;
  },
  get(u) { return this.req('GET', u); },
  post(u, b) { return this.req('POST', u, b); },
  put(u, b) { return this.req('PUT', u, b); },
  patch(u, b) { return this.req('PATCH', u, b); },
  setSession(token, user) { this.token = token; this.user = user; localStorage.setItem('dern_token', token); localStorage.setItem('dern_user', JSON.stringify(user)); },
  logout() { this.token = null; this.user = null; localStorage.removeItem('dern_token'); localStorage.removeItem('dern_user'); },
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (n == null ? '—' : Number(n).toLocaleString('mn-MN') + '₮');
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const todayUB = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const initials = (n) => String(n || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

const L = {
  cat: { hardware: 'Тоног төхөөрөмж', software: 'Програм хангамж', network: 'Сүлжээ', virus: 'Вирус', data: 'Өгөгдөл сэргээх', other: 'Бусад' },
  catIcon: { hardware: 'cpu', software: 'code', network: 'wifi', virus: 'shield', data: 'database', other: 'help' },
  mode: { onsite: 'Газар дээр нь очих', dropoff: 'Салбарт авчрах', courier: 'Шуудан, хүргэлтээр' },
  urg: { low: 'Бага', medium: 'Дунд', high: 'Өндөр', critical: 'Яаралтай' },
  status: { new: 'Шинэ', quoted: 'Үнийн санал', accepted: 'Зөвшөөрсөн', scheduled: 'Цаг товлогдсон', in_progress: 'Засвар хийгдэж байна', completed: 'Дууссан', declined: 'Татгалзсан', cancelled: 'Цуцалсан' },
  diff: { easy: 'Хялбар', medium: 'Дунд', hard: 'Хэцүү' },
  dev: { 'Зөөврийн компьютер': 'laptop', 'Суурин компьютер': 'monitor', 'Принтер': 'printer', 'Роутер': 'router', 'Бусад': 'box' },
};

// Lucide загварын энгийн SVG дүрсүүд
const IC = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  steth: '<path d="M4 3v5a5 5 0 0 0 10 0V3"/><path d="M9 13v3a5 5 0 0 0 10 0v-2"/><circle cx="19" cy="12" r="2"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13l3.5 7v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>', chevL: '<path d="m15 18-6-6 6-6"/>', chevD: '<path d="m6 9 6 6 6-6"/>',
  laptop: '<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 20h20"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  printer: '<path d="M6 9V2h12v7"/><rect x="2" y="9" width="20" height="9" rx="2"/><path d="M6 14h12v8H6z"/>',
  router: '<rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 17h.01M10 17h.01M15 13V7M9.5 4.5a8 8 0 0 1 11 0M12 7.5a4 4 0 0 1 6 0"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 20 0M12 20h.01"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  map: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  truck: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  store: '<path d="M3 9 4.5 3h15L21 9M3 9v12h18V9M3 9h18M9 21v-6h6v6"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.1 10.4A6 6 0 1 1 10.3 18M7 6h1v4"/>',
  trend: '<path d="m23 6-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
  thumb: '<path d="M7 10v12M15 5.9 14 10h5.8a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.4 22H7V10l4-8a3 3 0 0 1 3 3.9z"/>',
  thumbD: '<path d="M17 14V2M9 18.1 10 14H4.2a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 5.6 2H17v12l-4 8a3 3 0 0 1-3-3.9z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  sparkles: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/><path d="M19 3v4M17 5h4"/>',
  arrowR: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  kanban: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12A9 9 0 0 1 18.5 5.7L21 8M21 3v5h-5M3 21v-5h5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC.help}</svg>`;

const badge = (s) => `<span class="badge s-${esc(s)}">${esc(L.status[s] || s)}</span>`;
const urgTag = (u) => `<span class="small u-${esc(u)}">${ic('bolt')} ${esc(L.urg[u] || u)}</span>`;
function localTime(utc, opt) {
  if (!utc) return '—';
  const d = new Date(String(utc).replace(' ', 'T') + 'Z');
  return d.toLocaleString('mn-MN', opt || { timeZone: 'Asia/Ulaanbaatar', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function ago(utc) {
  const d = new Date(String(utc).replace(' ', 'T') + 'Z'); const m = Math.round((Date.now() - d) / 60000);
  if (m < 60) return `${Math.max(1, m)} мин өмнө`; if (m < 1440) return `${Math.round(m / 60)} цагийн өмнө`; return `${Math.round(m / 1440)} өдрийн өмнө`;
}

// Toast мэдэгдэл
function toast(msg, type = 'ok') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast ' + type;
  t.innerHTML = `${ic(type === 'bad' ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, 3400);
}

// Модал цонх: Promise буцаана (true = баталсан)
function modal({ title, body, ok = 'Батлах', cancel = 'Болих', danger = false, onOpen }) {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">
      <div class="mh"><h2 id="mt">${esc(title)}</h2><button class="iconbtn" data-x aria-label="Хаах">${ic('x')}</button></div>
      <div class="mb">${body}</div>
      <div class="mf"><button class="btn" data-c>${esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(ok)}</button></div></div>`;
    document.body.appendChild(bg);
    const close = (v) => { bg.remove(); document.removeEventListener('keydown', key); prev?.focus(); resolve(v); };
    const key = (e) => { if (e.key === 'Escape') close(false); };
    document.addEventListener('keydown', key);
    bg.addEventListener('click', (e) => { if (e.target === bg) close(false); });
    $('[data-x]', bg).onclick = () => close(false); $('[data-c]', bg).onclick = () => close(false);
    $('[data-ok]', bg).onclick = async () => {
      if (onOpen && onOpen.submit) { const r = await onOpen.submit(bg); if (r === false) return; close(r); } else close(true);
    };
    if (onOpen && onOpen.init) onOpen.init(bg);
    setTimeout(() => ($('input,select,textarea', bg) || $('[data-ok]', bg)).focus(), 30);
  });
}

// CSP-ийн улмаас inline style ашиглахгүй: data-w-аар өргөнийг JS-ээр олгоно
function applyDyn(root = document) { $$('[data-w]', root).forEach((el) => { requestAnimationFrame(() => { el.style.width = el.dataset.w; }); }); }
// Тоог 0-оос өсгөж харуулах
function countUp(root = document) {
  $$('[data-count]', root).forEach((el) => {
    const target = Number(el.dataset.count); const suf = el.dataset.suf || ''; const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 700); const v = target * (1 - Math.pow(1 - p, 3)); el.textContent = (Number.isInteger(target) ? Math.round(v).toLocaleString('mn-MN') : v.toFixed(1)) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function spark(values, color = 'currentColor') {
  if (!values.length) return '';
  const max = Math.max(...values, 1); const w = 120; const h = 36; const stepX = w / Math.max(1, values.length - 1);
  const pts = values.map((v, i) => `${(i * stepX).toFixed(1)},${(h - 4 - (v / max) * (h - 8)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const skeleton = (n = 3) => `<div class="grid">${Array.from({ length: n }, () => '<div class="skel sk"></div>').join('')}</div>`;
const empty = (icon, title, text, action = '') => `<div class="empty"><div class="ico-box">${ic(icon)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;

// Төлөвийн timeline
const FLOW = ['new', 'quoted', 'scheduled', 'in_progress', 'completed'];
function timeline(status) {
  const icons = { new: 'inbox', quoted: 'coins', scheduled: 'calendar', in_progress: 'wrench', completed: 'check' };
  const labels = { new: 'Хүлээн авсан', quoted: 'Үнийн санал', scheduled: 'Товлогдсон', in_progress: 'Засвар', completed: 'Дууссан' };
  const s = status === 'accepted' ? 'scheduled' : status;
  const bad = status === 'declined' || status === 'cancelled';
  const idx = bad ? 1 : FLOW.indexOf(s);
  return `<div class="timeline" role="list" aria-label="Хүсэлтийн явц">${FLOW.map((k, i) => {
    const cls = bad && i === idx ? 'bad' : i < idx || (s === 'completed') ? 'done' : i === idx ? 'cur' : '';
    return `<div class="tl ${cls}" role="listitem"><div class="dot">${ic(bad && i === idx ? 'x' : (cls === 'done' ? 'check' : icons[k]))}</div>${bad && i === idx ? esc(L.status[status]) : labels[k]}</div>`;
  }).join('')}</div>`;
}
const progressPct = (s) => ({ new: 10, quoted: 30, accepted: 50, scheduled: 55, in_progress: 80, completed: 100, declined: 100, cancelled: 100 }[s] || 0);
