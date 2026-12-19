// API-тай харилцах ба нийтлэг туслах функцууд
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
  setSession(token, user) {
    this.token = token; this.user = user;
    localStorage.setItem('dern_token', token); localStorage.setItem('dern_user', JSON.stringify(user));
  },
  logout() { this.token = null; this.user = null; localStorage.removeItem('dern_token'); localStorage.removeItem('dern_user'); },
};

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (n == null ? '—' : Number(n).toLocaleString('mn-MN') + '₮');
const L = {
  cat: { hardware: 'Тоног төхөөрөмж', software: 'Програм хангамж', network: 'Сүлжээ', virus: 'Вирус', data: 'Өгөгдөл сэргээх', other: 'Бусад' },
  mode: { onsite: 'Газар дээр нь очих', dropoff: 'Салбарт авчрах', courier: 'Шуудан/хүргэлтээр' },
  urg: { low: 'Бага', medium: 'Дунд', high: 'Өндөр', critical: 'Яаралтай' },
  status: { new: 'Шинэ', quoted: 'Үнийн санал илгээсэн', accepted: 'Зөвшөөрсөн', scheduled: 'Цаг товлогдсон', in_progress: 'Засвар хийгдэж байна', completed: 'Дууссан', declined: 'Татгалзсан', cancelled: 'Цуцалсан' },
  diff: { easy: 'Хялбар', medium: 'Дунд', hard: 'Хэцүү' },
};
function localTime(utc) {
  if (!utc) return '—';
  const d = new Date(String(utc).replace(' ', 'T') + 'Z');
  return d.toLocaleString('mn-MN', { timeZone: 'Asia/Ulaanbaatar', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function toast(msg, type = 'ok') {
  const t = $('#toast'); t.textContent = msg; t.className = 'show ' + type;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.className = ''; }, 3500);
}
const badge = (s) => `<span class="badge s-${esc(s)}">${esc(L.status[s] || s)}</span>`;
