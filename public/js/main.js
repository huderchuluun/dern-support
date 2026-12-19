// Апп бүрхүүл: толгой, хажуугийн цэс, маршрутчлал, хүртээмжийн тохиргоо (v3)
const NAV = {
  public: [['#/', 'Нүүр', 'home'], ['#/kb', 'Мэдлэгийн сан', 'book'], ['#/diagnose', 'Оношлогоо', 'steth']],
  customer: [['#/', 'Нүүр', 'home'], ['#/requests', 'Миний хүсэлтүүд', 'inbox'], ['#/requests/new', 'Шинэ хүсэлт', 'plus'], ['#/kb', 'Мэдлэгийн сан', 'book'], ['#/diagnose', 'Оношлогоо', 'steth']],
  staff: [['Үндсэн'], ['#/staff', 'Самбар', 'grid'], ['#/staff/requests', 'Хүсэлтүүд', 'kanban'], ['#/schedule', 'Хуваарь', 'calendar'], ['#/parts', 'Агуулах', 'box'], ['Мэдлэг'], ['#/kb', 'Мэдлэгийн сан', 'book'], ['#/diagnose', 'Оношлогоо', 'steth']],
};
const isStaff = () => API.user && API.user.role !== 'customer';

function renderShell() {
  const u = API.user; const cur = location.hash || '#/';
  const curBase = cur.startsWith('#/requests/') && cur !== '#/requests/new' ? (isStaff() ? '#/staff/requests' : '#/requests') : cur;
  const links = isStaff() ? [] : (u ? NAV.customer : NAV.public);
  $('#topnav').innerHTML = links.map(([h, t]) => `<a href="${h}" ${curBase === h ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  $('#acct').innerHTML = u
    ? `<div class="dd" id="ud"><button class="userbtn" aria-haspopup="true" aria-expanded="false"><span class="avatar">${initials(u.name)}</span><span class="nm">${esc(u.name)}</span>${ic('chevD')}</button>
        <div class="dd-menu" role="menu"><div class="row"><div><b>${esc(u.name)}</b><div class="muted tiny">${esc(u.email)} · ${{ customer: u.account_type === 'organization' ? 'Байгууллага' : 'Харилцагч', technician: 'Техникч', admin: 'Админ' }[u.role]}</div></div></div><hr>
        ${a11yRows()}<hr><button class="row" id="logout" role="menuitem">${ic('logout')} Гарах</button></div></div>`
    : `<div class="dd" id="ud"><button class="iconbtn" aria-label="Хүртээмжийн тохиргоо" aria-haspopup="true" aria-expanded="false">${ic('settings')}</button><div class="dd-menu" role="menu">${a11yRows()}</div></div>
       <a class="btn ghost" href="#/login">Нэвтрэх</a><a class="btn primary" href="#/register">Бүртгүүлэх</a>`;
  const sb = $('#sidebar');
  if (isStaff()) {
    const items = [...NAV.staff]; if (u.role === 'admin') items.splice(5, 0, ['#/analytics', 'Аналитик', 'chart']);
    sb.hidden = false;
    sb.innerHTML = items.map((x) => (x.length === 1 ? `<div class="sec">${x[0]}</div>` : `<a href="${x[0]}" ${curBase === x[0] ? 'aria-current="page"' : ''}>${ic(x[2])} ${x[1]}${x[0] === '#/parts' && window._low ? `<span class="cnt">${window._low}</span>` : ''}</a>`)).join('')
      + `<div class="sec">Тусламж</div><div class="sb-help"><b>${ic('phone')} 7000-1234</b><p class="tiny muted">Даваа–Бямба 09:00–17:00</p></div>`;
  } else { sb.hidden = true; sb.innerHTML = ''; }
  $('#main').classList.toggle('wide', isStaff());
  bindShell();
}
function a11yRows() {
  const fs = Number(localStorage.getItem('dern_fs') || 16);
  return `<div class="row"><span>${ic('type')} Үсгийн хэмжээ</span><div class="seg"><button data-fs="-2" aria-label="Жижигрүүлэх">A−</button><button data-fs="2" aria-label="Томруулах">A+</button></div></div>
    <div class="row"><span>${ic('moon')} Харанхуй горим</span><input type="checkbox" id="dk" ${localStorage.getItem('dern_dark') === '1' ? 'checked' : ''} aria-label="Харанхуй горим"></div>
    <div class="row"><span>${ic('contrast')} Өндөр тодрол</span><input type="checkbox" id="hc" ${localStorage.getItem('dern_hc') === '1' ? 'checked' : ''} aria-label="Өндөр тодрол"></div>
    <div class="row tiny muted">Одоогийн хэмжээ: ${fs}px</div>`;
}
function applyPrefs() {
  document.documentElement.style.setProperty('--fs', (Number(localStorage.getItem('dern_fs') || 16)) + 'px');
  document.body.classList.toggle('dark', localStorage.getItem('dern_dark') === '1');
  document.body.classList.toggle('hc', localStorage.getItem('dern_hc') === '1');
}
function bindShell() {
  const dd = $('#ud'); if (dd) {
    const btn = dd.querySelector('button');
    btn.onclick = (e) => { e.stopPropagation(); const o = dd.classList.toggle('open'); btn.setAttribute('aria-expanded', String(o)); };
    dd.querySelector('.dd-menu').onclick = (e) => e.stopPropagation();
    $$('[data-fs]', dd).forEach((b) => { b.onclick = () => { const v = Math.max(14, Math.min(22, Number(localStorage.getItem('dern_fs') || 16) + Number(b.dataset.fs))); localStorage.setItem('dern_fs', v); applyPrefs(); $('.row.tiny', dd).textContent = 'Одоогийн хэмжээ: ' + v + 'px'; }; });
    $('#dk', dd).onchange = (e) => { localStorage.setItem('dern_dark', e.target.checked ? '1' : '0'); applyPrefs(); };
    $('#hc', dd).onchange = (e) => { localStorage.setItem('dern_hc', e.target.checked ? '1' : '0'); applyPrefs(); };
    const lo = $('#logout', dd); if (lo) lo.onclick = () => { API.logout(); toast('Системээс гарлаа'); location.hash = '#/'; };
  }
}
document.addEventListener('click', () => { const dd = $('#ud'); if (dd) { dd.classList.remove('open'); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const dd = $('#ud'); if (dd) dd.classList.remove('open'); } });

const routes = [
  [/^#?\/?$/, Views.home], [/^#\/login$/, Views.login], [/^#\/register$/, Views.register],
  [/^#\/kb$/, Views.kb], [/^#\/kb\/(\d+)$/, Views.article], [/^#\/diagnose$/, Views.diagnose],
  [/^#\/requests$/, Views.myRequests, 'customer'], [/^#\/requests\/new$/, Views.newRequest, 'customer'], [/^#\/requests\/(\d+)$/, Views.requestDetail, 'any'],
  [/^#\/staff$/, Staff.home, 'staff'], [/^#\/staff\/requests$/, Staff.requests, 'staff'], [/^#\/parts$/, Staff.parts, 'staff'],
  [/^#\/schedule$/, Staff.schedule, 'staff'], [/^#\/analytics$/, Staff.analytics, 'admin'],
];

let routeSeq = 0;
async function router() {
  const my = ++routeSeq; // хуучин хүсэлтийн хариу шинэ хуудсыг дарж бичихээс сэргийлнэ (BUG-02)
  const main = $('#main'); const hash = location.hash || '#/';
  if (API.user && API.user.role !== 'customer' && hash === '#/') { location.hash = '#/staff'; return; }
  renderShell();
  $('#topnav').classList.remove('open'); $('#sidebar').classList.remove('open');
  for (const [re, view, need] of routes) {
    const m = hash.match(re); if (!m) continue;
    const u = API.user;
    if (need && !u) { toast('Эхлээд нэвтэрнэ үү', 'bad'); location.hash = '#/login'; return; }
    if ((need === 'customer' && u.role !== 'customer') || (need === 'staff' && u.role === 'customer') || (need === 'admin' && u.role !== 'admin')) {
      main.innerHTML = `<div class="card">${empty('shield', 'Хандах эрхгүй', 'Энэ хуудсыг зөвхөн эрх бүхий хэрэглэгч үзнэ.', '<a class="btn" href="#/">Нүүр хуудас</a>')}</div>`; return;
    }
    main.classList.remove('page-in');
    try { await view(main, m[1]); } catch (e) { if (my === routeSeq) main.innerHTML = `<div class="card">${empty('alert', 'Алдаа гарлаа', e.message)}</div>`; }
    if (my !== routeSeq) return;
    void main.offsetWidth; main.classList.add('page-in'); applyDyn(main);
    main.focus({ preventScroll: true }); window.scrollTo(0, 0);
    document.title = (($('h1', main) || {}).textContent || 'Dern-Support').trim() + ' · Dern-Support';
    return;
  }
  main.innerHTML = `<div class="card">${empty('help', 'Хуудас олдсонгүй', 'Хаяг буруу байж магадгүй.', '<a class="btn primary" href="#/">Нүүр хуудас</a>')}</div>`;
}

window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', async () => {
  applyPrefs();
  $('#menuBtn').onclick = (e) => { e.stopPropagation(); const t = isStaff() ? $('#sidebar') : $('#topnav'); const o = t.classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', String(o)); };
  if (isStaff()) { try { window._low = (await API.get('/api/parts?low=1')).length; } catch { /* */ } }
  router();
});
