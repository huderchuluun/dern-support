// Ажилтны (техникч, админ) дэлгэцүүд
const Staff = {};

Staff.requests = async (main) => {
  main.innerHTML = `
  <div class="head"><h1>Засварын хүсэлтүүд</h1>
    <label for="st" class="sr">Төлөвөөр шүүх</label>
    <select id="st"><option value="">Бүх төлөв</option>${Object.entries(L.status).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
  <div id="list"></div>`;
  async function load() {
    const rows = await API.get('/api/requests' + ($('#st').value ? '?status=' + $('#st').value : ''));
    $('#list').innerHTML = `<div class="table-wrap"><table><caption class="sr">Хүсэлтийн жагсаалт</caption><thead><tr><th>№</th><th>Харилцагч</th><th>Төхөөрөмж</th><th>Ангилал</th><th>Яаралтай</th><th>Цаг</th><th>Техникч</th><th>Төлөв</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td><a href="#/requests/${r.id}">#${r.id}</a></td><td>${esc(r.org_name || r.customer_name)}</td><td>${esc(r.device_type)}</td><td>${esc(L.cat[r.issue_category])}</td><td>${esc(L.urg[r.urgency])}</td><td>${localTime(r.appointment_at)}</td><td>${esc(r.technician_name || '—')}</td><td>${badge(r.status)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  $('#st').onchange = load; load();
};

Staff.requestTools = async (box, r, reload) => {
  const [techs, parts] = await Promise.all([API.get('/api/technicians'), API.get('/api/parts')]);
  box.innerHTML = `
  <section class="grid2">
    <article class="card"><h2>Үнийн санал илгээх</h2>
      <form id="qf" class="form2" novalidate>
        <div><label for="lab">Ажлын хөлс (₮)</label><input id="lab" type="number" min="0" step="1000" required></div>
        <div><label for="par">Сэлбэг (₮)</label><input id="par" type="number" min="0" step="1000" value="0"></div>
        <div class="full"><label for="note">Тайлбар</label><input id="note" placeholder="ж: SSD солих, Windows суулгах"></div>
        <div class="full"><button class="btn primary">Илгээх</button></div>
      </form></article>
    <article class="card"><h2>Ажлын удирдлага</h2>
      <form id="mf" novalidate>
        <label for="tech">Техникч</label><select id="tech"><option value="">— оноогоогүй —</option>${techs.map((t) => `<option value="${t.id}" ${t.id === r.technician_id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
        <label for="stat">Төлөв</label><select id="stat">${Object.entries(L.status).map(([k, v]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button class="btn primary">Хадгалах</button>
      </form></article>
    <article class="card"><h2>Ашигласан сэлбэг</h2>
      ${r.parts.length ? `<ul>${r.parts.map((p) => `<li>${esc(p.name)} × ${p.qty}</li>`).join('')}</ul>` : '<p class="muted">Бүртгэгдээгүй</p>'}
      <form id="uf" class="form2" novalidate>
        <div><label for="up">Сэлбэг</label><select id="up">${parts.map((p) => `<option value="${p.id}" ${p.quantity ? '' : 'disabled'}>${esc(p.name)} (үлд. ${p.quantity})</option>`).join('')}</select></div>
        <div><label for="uq">Тоо</label><input id="uq" type="number" min="1" value="1"></div>
        <div class="full"><button class="btn primary">Бүртгэх (агуулахаас хасна)</button></div>
      </form></article>
  </section>`;
  $('#uf').onsubmit = async (e) => {
    e.preventDefault();
    try { await API.post(`/api/requests/${r.id}/parts`, { part_id: Number($('#up').value), qty: Number($('#uq').value) }); toast('Сэлбэг бүртгэгдэж, агуулахаас хасагдлаа'); reload(); } catch (x) { toast(x.message, 'bad'); }
  };
  $('#qf').onsubmit = async (e) => {
    e.preventDefault();
    try { await API.post(`/api/requests/${r.id}/quote`, { labour_cost: Number($('#lab').value), parts_cost: Number($('#par').value || 0), note: $('#note').value }); toast('Үнийн санал илгээгдлээ'); reload(); } catch (x) { toast(x.message, 'bad'); }
  };
  $('#mf').onsubmit = async (e) => {
    e.preventDefault();
    try { await API.patch(`/api/requests/${r.id}`, { technician_id: $('#tech').value ? Number($('#tech').value) : null, status: $('#stat').value }); toast('Хадгаллаа'); reload(); } catch (x) { toast(x.message, 'bad'); }
  };
};

Staff.parts = async (main) => {
  main.innerHTML = `
  <div class="head"><h1>Сэлбэгийн агуулах</h1><button class="btn primary" id="add">+ Сэлбэг нэмэх</button></div>
  <form class="search" id="sf" role="search">
    <label for="q" class="sr">Хайх</label><input id="q" placeholder="Нэр, SKU, ангиллаар хайх">
    <label class="inline nowrap"><input type="checkbox" id="low"> Зөвхөн дуусах дөхсөн</label>
    <button class="btn primary">Хайх</button>
  </form>
  <div id="form"></div><div id="list"></div>`;
  async function load() {
    const rows = await API.get(`/api/parts?q=${encodeURIComponent($('#q').value)}${$('#low').checked ? '&low=1' : ''}`);
    $('#list').innerHTML = `<div class="table-wrap"><table><caption class="sr">Сэлбэгийн жагсаалт</caption><thead><tr><th>SKU</th><th>Нэр</th><th>Ангилал</th><th>Үлдэгдэл</th><th>Доод хэмжээ</th><th>Үнэ</th><th>Байршил</th><th>Үйлдэл</th></tr></thead>
    <tbody>${rows.map((p) => `<tr class="${p.quantity <= p.min_quantity ? 'low' : ''}"><td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td><strong>${p.quantity}</strong></td><td>${p.min_quantity}</td><td>${money(p.unit_price)}</td><td>${esc(p.location || '')}</td>
      <td class="nowrap"><button class="btn sm" data-adj="${p.id}" data-d="-1" aria-label="${esc(p.name)} 1-ээр хасах">−1</button> <button class="btn sm" data-adj="${p.id}" data-d="1" aria-label="${esc(p.name)} 1-ээр нэмэх">+1</button> <button class="btn sm" data-edit="${p.id}">Засах</button></td></tr>`).join('')}</tbody></table></div>`;
    $('#list').querySelectorAll('[data-adj]').forEach((b) => { b.onclick = async () => { try { await API.patch(`/api/parts/${b.dataset.adj}/adjust`, { delta: Number(b.dataset.d) }); load(); } catch (x) { toast(x.message, 'bad'); } }; });
    $('#list').querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => form(rows.find((p) => p.id === Number(b.dataset.edit))); });
  }
  function form(p = {}) {
    $('#form').innerHTML = `<section class="card"><h2>${p.id ? 'Сэлбэг засах' : 'Шинэ сэлбэг'}</h2>
      <form id="pf" class="form2" novalidate>
        <div><label for="sku">SKU код</label><input id="sku" value="${esc(p.sku || '')}" required></div>
        <div><label for="nm">Нэр</label><input id="nm" value="${esc(p.name || '')}" required></div>
        <div><label for="ct">Ангилал</label><input id="ct" value="${esc(p.category || '')}" required></div>
        <div><label for="loc">Байршил</label><input id="loc" value="${esc(p.location || '')}"></div>
        <div><label for="qt">Үлдэгдэл</label><input id="qt" type="number" min="0" value="${p.quantity ?? 0}"></div>
        <div><label for="mn">Доод хэмжээ</label><input id="mn" type="number" min="0" value="${p.min_quantity ?? 2}"></div>
        <div><label for="pr">Нэгжийн үнэ (₮)</label><input id="pr" type="number" min="0" value="${p.unit_price ?? 0}"></div>
        <div class="full"><button class="btn primary">Хадгалах</button> <button type="button" class="btn" id="cx">Болих</button></div>
      </form></section>`;
    $('#cx').onclick = () => { $('#form').innerHTML = ''; };
    $('#pf').onsubmit = async (e) => {
      e.preventDefault();
      const body = { sku: $('#sku').value, name: $('#nm').value, category: $('#ct').value, location: $('#loc').value, quantity: Number($('#qt').value), min_quantity: Number($('#mn').value), unit_price: Number($('#pr').value) };
      try { if (p.id) await API.put('/api/parts/' + p.id, body); else await API.post('/api/parts', body); toast('Хадгаллаа'); $('#form').innerHTML = ''; load(); } catch (x) { toast(x.message, 'bad'); }
    };
  }
  $('#add').onclick = () => form();
  $('#sf').onsubmit = (e) => { e.preventDefault(); load(); }; load();
};

Staff.schedule = async (main) => {
  const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  main.innerHTML = `
  <div class="head"><h1>Өдрийн ажлын хуваарь</h1>
    <div class="actions"><label for="dt" class="sr">Өдөр</label><input type="date" id="dt" value="${today}"><button class="btn primary" id="auto">Бүгдийг автоматаар оноох</button></div></div>
  <p class="legend">Ач холбогдлын оноо (0–100) = яаралтай байдал (бага 10 · дунд 25 · өндөр 40 · яаралтай 55) + байгууллага 15 + газар дээр 5 + хүлээсэн хугацаа (цаг тутам 0.5, дээд тал 25). Оноогоогүй ажлыг хамгийн бага ачаалалтай техникчид санал болгоно.</p>
  <div id="sch"></div>`;
  async function load() {
    const s = await API.get('/api/schedule?date=' + $('#dt').value);
    const name = (id) => (s.technicians.find((t) => t.id === id) || {}).name || '—';
    $('#sch').innerHTML = s.jobs.length ? `<div class="table-wrap"><table><caption class="sr">Ач холбогдлоор эрэмбэлсэн ажлууд</caption><thead><tr><th>Эрэмбэ</th><th>Цаг</th><th>Ажил</th><th>Харилцагч</th><th>Яаралтай</th><th>Оноо</th><th>Техникч</th><th></th></tr></thead>
      <tbody>${s.jobs.map((j, i) => `<tr><td>${i + 1}</td><td>${String(j.local_hour).padStart(2, '0')}:00</td><td><a href="#/requests/${j.id}">#${j.id}</a> ${esc(j.device_type)} · ${esc(L.cat[j.issue_category])}</td><td>${esc(j.org_name || j.customer_name)}</td><td>${esc(L.urg[j.urgency])}</td><td><strong>${j.priority_score}</strong></td>
        <td>${j.technician_id ? esc(name(j.technician_id)) : `<em>Санал: ${esc(name(j.suggested_technician_id))}</em>`}</td>
        <td>${j.technician_id ? '' : `<button class="btn sm" data-a="${j.id}" data-t="${j.suggested_technician_id}">Оноох</button>`}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="card">Энэ өдөр товлосон ажил алга.</p>';
    $('#sch').querySelectorAll('[data-a]').forEach((b) => { b.onclick = async () => { await API.patch('/api/requests/' + b.dataset.a, { technician_id: Number(b.dataset.t), status: 'scheduled' }); toast('Техникч оноогдлоо'); load(); }; });
  }
  $('#auto').onclick = async () => { const r = await API.post('/api/schedule/auto?date=' + $('#dt').value); toast(r.assigned + ' ажил оноогдлоо'); load(); };
  $('#dt').onchange = load; load();
};

Staff.analytics = async (main, _id, days = '') => {
  const a = await API.get('/api/analytics' + (days ? '?days=' + days : ''));
  const rate = a.quotes.n ? Math.round((a.quotes.a / a.quotes.n) * 100) : 0;
  const wd = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
  main.innerHTML = `
  <div class="head"><h1>Удирдлагын аналитик</h1>
    <div class="actions"><label for="rng" class="sr">Хугацаа</label>
      <select id="rng"><option value="">Бүх хугацаа</option><option value="30">Сүүлийн 30 хоног</option><option value="90">Сүүлийн 90 хоног</option><option value="365">Сүүлийн 1 жил</option></select>
      <button class="btn" id="csv">CSV татах</button></div></div>
  <section class="kpis">
    <div class="kpi"><span>Нийт хүсэлт</span><strong>${a.total}</strong></div>
    <div class="kpi"><span>Дундаж шийдвэрлэх хугацаа</span><strong>${a.avgHours ?? '—'} цаг</strong></div>
    <div class="kpi"><span>Үнийн санал зөвшөөрөх хувь</span><strong>${rate}%</strong></div>
    <div class="kpi"><span>Орлого (дууссан ажил)</span><strong>${money(a.revenue)}</strong></div>
  </section>
  <section class="card insights" aria-labelledby="insH"><h2 id="insH">Автомат дүгнэлт ба зөвлөмж</h2><ul>${a.insights.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></section>
  <section class="grid2">
    <article class="card"><h2>Асуудлын ангиллаар</h2><canvas id="c1" role="img" aria-label="Асуудлын ангиллын график"></canvas></article>
    <article class="card"><h2>Долоо хоногийн чиг хандлага</h2><canvas id="c2" role="img" aria-label="Долоо хоногийн хүсэлтийн тооны график"></canvas></article>
    <article class="card"><h2>Гарагаар (ачаалал)</h2><canvas id="c5" role="img" aria-label="Гарагийн ачааллын график"></canvas></article>
    <article class="card"><h2>Хамгийн их хэрэглэгдсэн сэлбэг</h2><canvas id="c3" role="img" aria-label="Сэлбэгийн хэрэглээний график"></canvas></article>
    <article class="card"><h2>Төхөөрөмжийн төрлөөр</h2><canvas id="c4" role="img" aria-label="Төхөөрөмжийн төрлийн график"></canvas></article>
  </section>`;
  $('#rng').value = days;
  $('#rng').onchange = () => Staff.analytics(main, null, $('#rng').value);
  $('#csv').onclick = async () => {
    const res = await fetch('/api/analytics/export.csv' + (days ? '?days=' + days : ''), { headers: { Authorization: 'Bearer ' + API.token } });
    const url = URL.createObjectURL(await res.blob()); const l = document.createElement('a'); l.href = url; l.download = 'dern-requests.csv'; l.click(); URL.revokeObjectURL(url);
  };
  const C = window.Chart; if (!C) return;
  const blue = '#1f5fa8';
  // Chart.js тохиргооны объектыг өөрчилдөг тул график бүрт шинэ объект үүсгэнэ (BUG-10)
  const opt = () => ({ plugins: { legend: { display: false } } });
  new C($('#c1'), { type: 'bar', data: { labels: a.byCategory.map((x) => L.cat[x.k]), datasets: [{ data: a.byCategory.map((x) => x.n), backgroundColor: blue }] }, options: opt() });
  new C($('#c2'), { type: 'line', data: { labels: a.byWeek.map((x) => x.k.slice(5) + '-р д.х'), datasets: [{ data: a.byWeek.map((x) => x.n), borderColor: blue, tension: 0.3 }] }, options: opt() });
  new C($('#c5'), { type: 'bar', data: { labels: a.byWeekday.map((x) => wd[x.k]), datasets: [{ data: a.byWeekday.map((x) => x.n), backgroundColor: '#b8860b' }] }, options: opt() });
  new C($('#c3'), { type: 'bar', data: { labels: a.topParts.map((x) => x.k), datasets: [{ data: a.topParts.map((x) => x.n), backgroundColor: '#2e8b57' }] }, options: { ...opt(), indexAxis: 'y' } });
  new C($('#c4'), { type: 'bar', data: { labels: a.byDevice.map((x) => x.k), datasets: [{ data: a.byDevice.map((x) => x.n), backgroundColor: '#6a5acd' }] }, options: opt() });
};

Staff.home = async (main) => {
  const s = await API.get('/api/schedule?date=' + new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10));
  const fresh = await API.get('/api/requests?status=new');
  const low = await API.get('/api/parts?low=1');
  main.innerHTML = `
  <h1>Сайн байна уу, ${esc(API.user.name)}</h1>
  ${low.length ? `<div class="alert" role="alert"><strong>Анхааруулга:</strong> ${low.length} төрлийн сэлбэг дуусах дөхсөн байна. <a href="#/parts">Агуулах руу очих</a></div>` : ''}
  <section class="kpis">
    <a class="kpi" href="#/schedule"><span>Өнөөдрийн ажил</span><strong>${s.jobs.length}</strong></a>
    <a class="kpi" href="#/staff/requests"><span>Шинэ хүсэлт</span><strong>${fresh.length}</strong></a>
  </section>
  <section class="grid3">
    <a class="card tile" href="#/staff/requests"><h2>Хүсэлтүүд</h2><p>Үнийн санал илгээх, техникч оноох</p></a>
    <a class="card tile" href="#/schedule"><h2>Өдрийн хуваарь</h2><p>Ач холбогдлоор эрэмбэлсэн ажлууд</p></a>
    <a class="card tile" href="#/parts"><h2>Сэлбэгийн агуулах</h2><p>Хайх, засах, үлдэгдэл шинэчлэх</p></a>
    ${API.user.role === 'admin' ? '<a class="card tile" href="#/analytics"><h2>Аналитик</h2><p>Чиг хандлага, гүйцэтгэлийн үзүүлэлт</p></a>' : ''}
  </section>`;
};
