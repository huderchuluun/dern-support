// Hash-д суурилсан маршрутчлал ба цэс
function renderNav() {
  const u = API.user;
  let links = [['#/', 'Нүүр'], ['#/kb', 'Мэдлэгийн сан'], ['#/diagnose', 'Оношлогоо']];
  if (!u) links.push(['#/login', 'Нэвтрэх'], ['#/register', 'Бүртгүүлэх']);
  else if (u.role === 'customer') links.push(['#/requests', 'Миний хүсэлтүүд'], ['#/requests/new', 'Шинэ хүсэлт']);
  else {
    links = [['#/staff', 'Самбар'], ['#/staff/requests', 'Хүсэлтүүд'], ['#/schedule', 'Хуваарь'], ['#/parts', 'Агуулах'], ['#/kb', 'Мэдлэгийн сан']];
    if (u.role === 'admin') links.push(['#/analytics', 'Аналитик']);
  }
  const cur = location.hash || '#/';
  $('#nav').innerHTML = links.map(([h, t]) => `<a href="${h}" ${cur === h ? 'aria-current="page"' : ''}>${t}</a>`).join('')
    + (u ? `<span class="who">${esc(u.name)}</span><button class="btn sm" id="logout">Гарах</button>` : '');
  if (u) $('#logout').onclick = () => { API.logout(); toast('Системээс гарлаа'); location.hash = '#/'; };
}

const routes = [
  [/^#?\/?$/, Views.home],
  [/^#\/login$/, Views.login],
  [/^#\/register$/, Views.register],
  [/^#\/kb$/, Views.kb],
  [/^#\/kb\/(\d+)$/, Views.article],
  [/^#\/diagnose$/, Views.diagnose],
  [/^#\/requests$/, Views.myRequests, 'customer'],
  [/^#\/requests\/new$/, Views.newRequest, 'customer'],
  [/^#\/requests\/(\d+)$/, Views.requestDetail, 'any'],
  [/^#\/staff$/, Staff.home, 'staff'],
  [/^#\/staff\/requests$/, Staff.requests, 'staff'],
  [/^#\/parts$/, Staff.parts, 'staff'],
  [/^#\/schedule$/, Staff.schedule, 'staff'],
  [/^#\/analytics$/, Staff.analytics, 'admin'],
];

let routeSeq = 0;
async function router() {
  const my = ++routeSeq; // хуучин хүсэлтийн хариу шинэ хуудсыг дарж бичихээс сэргийлнэ
  const main = $('#main');
  const hash = location.hash || '#/';
  renderNav();
  $('#nav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
  for (const [re, view, need] of routes) {
    const m = hash.match(re);
    if (!m) continue;
    const u = API.user;
    if (need && !u) { toast('Эхлээд нэвтэрнэ үү', 'bad'); location.hash = '#/login'; return; }
    if ((need === 'customer' && u.role !== 'customer') || (need === 'staff' && u.role === 'customer') || (need === 'admin' && u.role !== 'admin')) {
      main.innerHTML = '<p class="card">Энэ хуудсанд хандах эрхгүй байна.</p>'; return;
    }
    main.innerHTML = '<p class="muted">Ачааллаж байна…</p>';
    try { await view(main, m[1]); } catch (e) { if (my === routeSeq) main.innerHTML = `<p class="card error">${esc(e.message)}</p>`; }
    if (my !== routeSeq) return;
    main.focus({ preventScroll: true }); window.scrollTo(0, 0);
    return;
  }
  main.innerHTML = '<p class="card">Хуудас олдсонгүй. <a href="#/">Нүүр хуудас</a></p>';
}

window.addEventListener('hashchange', router);
// v2: үсгийн хэмжээ ба өндөр тодролын тохиргоо (хадгалагдана)
function initA11y() {
  let fs = Number(localStorage.getItem('dern_fs') || 16);
  const apply = () => {
    document.documentElement.style.setProperty('--fs', fs + 'px');
    const hc = localStorage.getItem('dern_hc') === '1';
    document.body.classList.toggle('hc', hc); $('#contrast').setAttribute('aria-pressed', String(hc));
  };
  $('#fsUp').onclick = () => { fs = Math.min(22, fs + 2); localStorage.setItem('dern_fs', fs); apply(); };
  $('#fsDown').onclick = () => { fs = Math.max(14, fs - 2); localStorage.setItem('dern_fs', fs); apply(); };
  $('#contrast').onclick = () => { localStorage.setItem('dern_hc', localStorage.getItem('dern_hc') === '1' ? '0' : '1'); apply(); };
  apply();
}

window.addEventListener('DOMContentLoaded', () => {
  initA11y();
  $('#menuBtn').onclick = () => { const o = $('#nav').classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', String(o)); };
  router();
});
