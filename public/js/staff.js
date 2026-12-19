// Ажилтны (техникч, админ) дэлгэцүүд (v3)
const Staff = {};
const mnDate = () => { const d = new Date(Date.now() + 8 * 3600000); const wd = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба']; return `${d.getUTCFullYear()} оны ${d.getUTCMonth() + 1}-р сарын ${d.getUTCDate()}, ${wd[d.getUTCDay()]} гараг`; };
const COLS = [['new', 'Шинэ', 'inbox'], ['quoted', 'Үнийн санал', 'coins'], ['scheduled', 'Товлогдсон', 'calendar'], ['in_progress', 'Засварт', 'wrench'], ['completed', 'Дууссан', 'check']];

Staff.home = async (main) => {
  main.innerHTML = skeleton(4);
  const date = todayUB();
  const [sch, reqs, low] = await Promise.all([API.get('/api/schedule?date=' + date), API.get('/api/requests'), API.get('/api/parts?low=1')]);
  const by = (s) => reqs.filter((r) => r.status === s).length;
  const week = Array.from({ length: 8 }, (_, i) => { const from = Date.now() - (7 - i) * 86400000; return reqs.filter((r) => { const t = new Date(r.created_at.replace(' ', 'T') + 'Z').getTime(); return t >= from - 86400000 && t < from; }).length; });
  const h = new Date(Date.now() + 8 * 3600000).getUTCHours();
  main.innerHTML = `<div class="page-h"><div><h1>${h < 12 ? 'Өглөөний мэнд' : h < 18 ? 'Өдрийн мэнд' : 'Оройн мэнд'}, ${esc(API.user.name.split(' ').pop())} 👋</h1><p>${mnDate()}</p></div>
    <div class="flex-row"><a class="btn" href="#/schedule">${ic('calendar')} Хуваарь</a><a class="btn primary" href="#/staff/requests">${ic('kanban')} Хүсэлтийн самбар</a></div></div>
  ${low.length ? `<div class="alert">${ic('alert')}<div><b>${low.length} төрлийн сэлбэг дуусах дөхсөн.</b> <span class="muted">${low.slice(0, 3).map((p) => esc(p.name)).join(', ')}${low.length > 3 ? '…' : ''}</span></div><a class="btn sm" href="#/parts">Агуулах ${ic('arrowR')}</a></div>` : ''}
  <section class="grid g4">
    <a class="kpi" href="#/schedule"><div class="t">Өнөөдрийн ажил <span class="ico-box">${ic('calendar')}</span></div><strong data-count="${sch.jobs.length}">0</strong><div class="d">${sch.jobs.filter((j) => !j.technician_id).length} оноогоогүй</div></a>
    <a class="kpi" href="#/staff/requests"><div class="t">Шинэ хүсэлт <span class="ico-box warn">${ic('inbox')}</span></div><strong data-count="${by('new')}">0</strong><div class="d">${spark(week, 'var(--warn)')}</div></a>
    <a class="kpi" href="#/staff/requests"><div class="t">Засварт байгаа <span class="ico-box vio">${ic('wrench')}</span></div><strong data-count="${by('in_progress') + by('scheduled')}">0</strong><div class="d">${by('quoted')} үнийн санал хүлээгдэж буй</div></a>
    <a class="kpi" href="#/parts"><div class="t">Дуусах дөхсөн сэлбэг <span class="ico-box bad">${ic('box')}</span></div><strong data-count="${low.length}">0</strong><div class="d">Нийлүүлэлт захиалах</div></a>
  </section>
  <div class="grid g-side mt2">
    <section class="card"><div class="card-h"><h2>Өнөөдрийн хуваарь</h2><a class="small" href="#/schedule">Бүгд ${ic('arrowR')}</a></div>
      ${sch.jobs.length ? sch.jobs.map((j) => `<a class="req-row" href="#/requests/${j.id}"><span class="time">${String(j.local_hour).padStart(2, '0')}:00</span><span class="bar-u ${j.urgency}"></span>
        <div class="grow"><b>${esc(j.device_type)} · ${esc(L.cat[j.issue_category])}</b><div class="muted small">${esc(j.org_name || j.customer_name)} · ${esc(L.mode[j.service_mode])}</div></div>
        <span class="muted small">${esc(j.technician_name || 'Оноогоогүй')}</span><span class="score ${j.priority_score >= 70 ? 'hi' : j.priority_score >= 40 ? 'mid' : ''}">${j.priority_score}</span></a>`).join('') : empty('calendar', 'Өнөөдөр товлосон ажил алга', 'Шинэ хүсэлтүүдийг шалгаад цаг товлоорой.')}</section>
    <aside><div class="card"><h2>Шуурхай үйлдэл</h2><div class="grid">
      <a class="quick" href="#/staff/requests">${ic('coins')}<span><b>Үнийн санал илгээх</b><br><small>${by('new')} хүсэлт хүлээж байна</small></span></a>
      <a class="quick" href="#/schedule">${ic('sparkles')}<span><b>Автомат хуваарилалт</b><br><small>Ачааллаар техникч оноох</small></span></a>
      <a class="quick" href="#/parts">${ic('box')}<span><b>Сэлбэг хайх, шинэчлэх</b><br><small>Агуулахын үлдэгдэл</small></span></a>
      ${API.user.role === 'admin' ? `<a class="quick" href="#/analytics">${ic('chart')}<span><b>Аналитик</b><br><small>Чиг хандлага, дүгнэлт</small></span></a>` : ''}</div></div></aside></div>`;
  countUp(main);
};

Staff.requests = async (main) => {
  main.innerHTML = `<div class="page-h"><div><h1>Засварын хүсэлтүүд</h1><p>Төлөвөөр ангилсан самбар · картан дээр дарж дэлгэрэнгүйг үзнэ</p></div>
    <div class="flex-row"><div class="input-ico">${ic('search')}<label for="q" class="sr">Хайх</label><input id="q" placeholder="Хайх: харилцагч, төхөөрөмж, №"></div>
    <div class="seg" role="group" aria-label="Харагдац"><button data-v="board" aria-pressed="true">${ic('kanban')} Самбар</button><button data-v="table" aria-pressed="false">${ic('list')} Хүснэгт</button></div></div></div>
    <div id="list">${skeleton(2)}</div>`;
  const rows = await API.get('/api/requests'); let view = 'board';
  const render = () => {
    const q = $('#q').value.trim().toLowerCase();
    const f = rows.filter((r) => !q || [r.id, r.customer_name, r.org_name, r.device_type, r.brand].join(' ').toLowerCase().includes(q));
    if (view === 'board') {
      $('#list').innerHTML = `<div class="kanban">${COLS.map(([s, t, i]) => { const items = f.filter((r) => (s === 'scheduled' ? ['accepted', 'scheduled'].includes(r.status) : r.status === s)).sort((a, b) => b.priority_score - a.priority_score); const shown = s === 'completed' ? items.slice(0, 8) : items;
        return `<div class="col"><div class="col-h"><span>${ic(i)} ${t}</span><span class="n">${items.length}</span></div>${shown.map((r) => `<a class="kc ${r.urgency}" href="#/requests/${r.id}">
          <div class="r1"><span>#${r.id}</span><span>${ago(r.created_at)}</span></div><b>${esc(r.device_type)} ${esc(r.brand || '')}</b>
          <div class="muted small">${esc(r.org_name || r.customer_name)}</div>
          <div class="r3"><span>${ic(L.catIcon[r.issue_category])} ${esc(L.cat[r.issue_category])}</span><span class="score ${r.priority_score >= 70 ? 'hi' : r.priority_score >= 40 ? 'mid' : ''}">${r.priority_score}</span></div></a>`).join('') || '<p class="muted small center">Хоосон</p>'}${items.length > shown.length ? `<p class="muted small center">+${items.length - shown.length} бусад</p>` : ''}</div>`; }).join('')}</div>`;
    } else {
      $('#list').innerHTML = `<div class="table-wrap"><table><caption class="sr">Хүсэлтийн жагсаалт</caption><thead><tr><th>№</th><th>Харилцагч</th><th>Төхөөрөмж</th><th>Ангилал</th><th>Яаралтай</th><th>Цаг</th><th>Техникч</th><th>Оноо</th><th>Төлөв</th></tr></thead>
        <tbody>${f.slice(0, 120).map((r) => `<tr><td><a href="#/requests/${r.id}"><b>#${r.id}</b></a></td><td>${esc(r.org_name || r.customer_name)}</td><td>${esc(r.device_type)}</td><td>${esc(L.cat[r.issue_category])}</td><td>${urgTag(r.urgency)}</td><td>${localTime(r.appointment_at)}</td><td>${esc(r.technician_name || '—')}</td><td><span class="score ${r.priority_score >= 70 ? 'hi' : r.priority_score >= 40 ? 'mid' : ''}">${r.priority_score}</span></td><td>${badge(r.status)}</td></tr>`).join('')}</tbody></table></div>`;
    }
  };
  $('#q').oninput = debounce(render, 150);
  $$('[data-v]', main).forEach((b) => { b.onclick = () => { view = b.dataset.v; $$('[data-v]', main).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); render(); }; });
  render();
};

Staff.requestTools = async (box, r, reload) => {
  const [techs, parts] = await Promise.all([API.get('/api/technicians'), API.get('/api/parts')]);
  box.innerHTML = `<h2 class="mt2">${ic('settings')} Ажилтны үйлдэл</h2><section class="grid g3">
    <article class="card"><h3>${ic('coins')} Үнийн санал илгээх</h3>
      <form id="qf" novalidate><div class="field"><label for="lab">Ажлын хөлс (₮)</label><input id="lab" type="number" min="0" step="1000" required placeholder="40000"></div>
      <div class="field"><label for="par">Сэлбэг (₮)</label><input id="par" type="number" min="0" step="1000" value="0"></div>
      <div class="field"><label for="note">Тайлбар</label><input id="note" placeholder="ж: SSD солих, Windows суулгах"></div>
      <div class="price total"><span>Нийт</span><span id="qt">0₮</span></div><button class="btn primary block">${ic('arrowR')} Илгээх</button></form></article>
    <article class="card"><h3>${ic('wrench')} Ажлын удирдлага</h3>
      <form id="mf" novalidate><div class="field"><label for="tech">Техникч</label><select id="tech"><option value="">— оноогоогүй —</option>${techs.map((t) => `<option value="${t.id}" ${t.id === r.technician_id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="stat">Төлөв</label><select id="stat">${Object.entries(L.status).map(([k, v]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <button class="btn primary block">${ic('check')} Хадгалах</button></form></article>
    <article class="card"><h3>${ic('box')} Ашигласан сэлбэг</h3>
      <form id="uf" novalidate><div class="field"><label for="up">Сэлбэг</label><select id="up">${parts.map((p) => `<option value="${p.id}" ${p.quantity ? '' : 'disabled'}>${esc(p.name)} (үлд. ${p.quantity})</option>`).join('')}</select></div>
      <div class="field"><label for="uq">Тоо</label><input id="uq" type="number" min="1" value="1"></div>
      <p class="hint">Бүртгэхэд агуулахын үлдэгдлээс автоматаар хасагдана.</p><button class="btn primary block">${ic('plus')} Бүртгэх</button></form></article></section>`;
  const tot = () => { $('#qt').textContent = money((Number($('#lab').value) || 0) + (Number($('#par').value) || 0)); };
  $('#lab').oninput = tot; $('#par').oninput = tot;
  $('#qf').onsubmit = async (e) => { e.preventDefault(); try { await API.post(`/api/requests/${r.id}/quote`, { labour_cost: Number($('#lab').value), parts_cost: Number($('#par').value || 0), note: $('#note').value }); toast('Үнийн санал илгээгдлээ'); reload(); } catch (x) { toast(x.message, 'bad'); } };
  $('#mf').onsubmit = async (e) => { e.preventDefault(); try { await API.patch(`/api/requests/${r.id}`, { technician_id: $('#tech').value ? Number($('#tech').value) : null, status: $('#stat').value }); toast('Өөрчлөлт хадгалагдлаа'); reload(); } catch (x) { toast(x.message, 'bad'); } };
  $('#uf').onsubmit = async (e) => { e.preventDefault(); try { await API.post(`/api/requests/${r.id}/parts`, { part_id: Number($('#up').value), qty: Number($('#uq').value) }); toast('Сэлбэг бүртгэгдэж, агуулахаас хасагдлаа'); reload(); } catch (x) { toast(x.message, 'bad'); } };
};

Staff.schedule = async (main) => {
  let date = todayUB();
  main.innerHTML = `<div class="page-h"><div><h1>Өдрийн ажлын хуваарь</h1><p>Техникч бүрийн ажлыг цагаар нь харуулна · ач холбогдлын оноогоор эрэмбэлэгдсэн</p></div>
    <div class="flex-row"><button class="iconbtn" id="prev" aria-label="Өмнөх өдөр">${ic('chevL')}</button><label for="dt" class="sr">Өдөр</label><input type="date" id="dt" class="w-auto"><button class="iconbtn" id="nextd" aria-label="Дараагийн өдөр">${ic('chevR')}</button>
    <button class="btn primary" id="auto">${ic('sparkles')} Автоматаар оноох</button></div></div>
    <div class="card mb"><div class="flex-row between"><div class="legend"><span><i class="lg-c"></i>Яаралтай</span><span><i class="lg-h"></i>Өндөр</span><span><i class="lg-m"></i>Дунд</span><span><i class="lg-l"></i>Бага</span><span><i class="lg-s"></i>Санал болгосон (оноогоогүй)</span></div>
    <button class="btn ghost sm" id="how">${ic('help')} Оноог хэрхэн тооцдог вэ?</button></div></div><div id="sch">${skeleton(1)}</div>`;
  const load = async () => {
    $('#dt').value = date;
    const s = await API.get('/api/schedule?date=' + date);
    const hours = [9, 10, 11, 12, 13, 14, 15, 16];
    const cols = [...s.technicians, { id: 0, name: 'Оноогоогүй' }];
    const jobAt = (t, h) => s.jobs.filter((j) => j.local_hour === h && (t.id ? (j.technician_id || j.suggested_technician_id) === t.id : false));
    $('#sch').innerHTML = !s.jobs.length ? `<div class="card">${empty('calendar', 'Энэ өдөр товлосон ажил алга', 'Өөр өдөр сонгох эсвэл шинэ хүсэлтүүдэд цаг товлоорой.')}</div>`
      : `<div class="table-wrap"><div class="sched sched-${s.technicians.length}">
        <div class="hc">${ic('clock')} Цаг</div>${s.technicians.map((t) => { const n = s.jobs.filter((j) => (j.technician_id || j.suggested_technician_id) === t.id).length; return `<div class="hc"><span class="avatar sm">${initials(t.name.replace('Техникч ', ''))}</span><div>${esc(t.name.replace('Техникч ', ''))}<div class="muted tiny">${n} ажил</div></div></div>`; }).join('')}
        ${hours.map((h) => `<div class="tc">${String(h).padStart(2, '0')}:00</div>${s.technicians.map((t) => `<div class="cell">${jobAt(t, h).map((j) => `<a class="job ${j.urgency} ${j.technician_id ? '' : 'sug'}" href="#/requests/${j.id}"><b>#${j.id} ${esc(j.device_type)}</b>${esc(j.org_name || j.customer_name)}<div class="flex-row between"><span>${esc(L.cat[j.issue_category])}</span><span class="score">${j.priority_score}</span></div></a>`).join('')}</div>`).join('')}`).join('')}
      </div></div>`;
    void cols;
  };
  $('#dt').onchange = () => { date = $('#dt').value; load(); };
  const shift = (d) => { const x = new Date(date + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + d); date = x.toISOString().slice(0, 10); load(); };
  $('#prev').onclick = () => shift(-1); $('#nextd').onclick = () => shift(1);
  $('#auto').onclick = async () => { const r = await API.post('/api/schedule/auto?date=' + date); toast(r.assigned ? `${r.assigned} ажил техникчид оноогдлоо` : 'Бүх ажил аль хэдийн оноогдсон'); load(); };
  $('#how').onclick = () => modal({ title: 'Ач холбогдлын оноо (0–100)', ok: 'Ойлголоо', cancel: 'Хаах', body: `<div class="price"><span>Яаралтай байдал</span><b>10 / 25 / 40 / 55</b></div><div class="price"><span>Байгууллагын харилцагч</span><b>+15</b></div><div class="price"><span>Газар дээр очих</span><b>+5</b></div><div class="price"><span>Хүлээсэн хугацаа (цаг тутамд 0.5)</span><b>≤ +25</b></div><p class="muted small mt">Оноогоогүй ажлыг тухайн өдөр хамгийн бага ачаалалтай техникчид санал болгоно (тасархай хүрээтэй).</p>` });
  load();
};

Staff.parts = async (main) => {
  main.innerHTML = `<div class="page-h"><div><h1>Сэлбэгийн агуулах</h1><p>Хайх, үлдэгдэл шинэчлэх, шинэ сэлбэг бүртгэх</p></div><button class="btn primary" id="add">${ic('plus')} Сэлбэг нэмэх</button></div>
    <section class="grid g4" id="sum">${skeleton(1)}</section>
    <div class="card mt2"><div class="flex-row between"><div class="input-ico grow">${ic('search')}<label for="q" class="sr">Хайх</label><input id="q" placeholder="Нэр, SKU, ангиллаар хайх…"></div>
      <label class="flex-row nowrap"><input type="checkbox" id="low"> Зөвхөн дуусах дөхсөн</label></div><div class="chips mt" id="cats"></div></div>
    <div id="list" class="mt2"></div>`;
  let all = await API.get('/api/parts'); let cat = '';
  const sum = () => {
    const low = all.filter((p) => p.quantity <= p.min_quantity).length; const val = all.reduce((s, p) => s + p.quantity * p.unit_price, 0);
    $('#sum').innerHTML = `<div class="kpi"><div class="t">Нийт төрөл <span class="ico-box">${ic('box')}</span></div><strong>${all.length}</strong></div>
      <div class="kpi"><div class="t">Нийт ширхэг <span class="ico-box ok">${ic('grid')}</span></div><strong>${all.reduce((s, p) => s + p.quantity, 0)}</strong></div>
      <div class="kpi"><div class="t">Дуусах дөхсөн <span class="ico-box bad">${ic('alert')}</span></div><strong class="${low ? 'down' : ''}">${low}</strong></div>
      <div class="kpi"><div class="t">Агуулахын үнэлгээ <span class="ico-box vio">${ic('coins')}</span></div><strong class="sm-num">${money(val)}</strong></div>`;
    const cats = [...new Set(all.map((p) => p.category))];
    $('#cats').innerHTML = ['', ...cats].map((c) => `<button class="chip" data-c="${esc(c)}" aria-pressed="${c === cat}">${c ? esc(c) : 'Бүгд'}</button>`).join('');
    $$('#cats [data-c]').forEach((b) => { b.onclick = () => { cat = b.dataset.c; sum(); render(); }; });
  };
  const render = () => {
    const q = $('#q').value.trim().toLowerCase(); const lowOnly = $('#low').checked;
    const rows = all.filter((p) => (!q || (p.name + p.sku + p.category).toLowerCase().includes(q)) && (!cat || p.category === cat) && (!lowOnly || p.quantity <= p.min_quantity));
    $('#list').innerHTML = rows.length ? `<div class="table-wrap"><table><caption class="sr">Сэлбэгийн жагсаалт</caption><thead><tr><th>Сэлбэг</th><th>Ангилал</th><th>Үлдэгдэл</th><th>Тоо</th><th>Үнэ</th><th>Байршил</th><th></th></tr></thead>
      <tbody>${rows.map((p) => { const ratio = Math.min(100, Math.round((p.quantity / Math.max(1, p.min_quantity * 3)) * 100)); const cls = p.quantity <= p.min_quantity ? 'low' : p.quantity <= p.min_quantity * 2 ? 'mid' : '';
        return `<tr><td><b>${esc(p.name)}</b><div class="muted tiny">${esc(p.sku)}</div></td><td><span class="badge plain">${esc(p.category)}</span></td>
        <td><div class="stock ${cls}"><div class="bar"><i data-w="${ratio}%"></i></div>${cls === 'low' ? `<span class="pill-warn">${ic('alert')} доод ${p.min_quantity}</span>` : `<span class="tiny muted">доод ${p.min_quantity}</span>`}</div></td>
        <td><div class="qty"><button data-adj="${p.id}" data-d="-1" aria-label="${esc(p.name)} хасах">−</button><b>${p.quantity}</b><button data-adj="${p.id}" data-d="1" aria-label="${esc(p.name)} нэмэх">+</button></div></td>
        <td>${money(p.unit_price)}</td><td>${esc(p.location || '—')}</td><td><button class="iconbtn" data-edit="${p.id}" aria-label="${esc(p.name)} засах">${ic('edit')}</button></td></tr>`; }).join('')}</tbody></table></div>`
      : `<div class="card">${empty('search', 'Сэлбэг олдсонгүй', 'Хайлтын үгээ өөрчлөх эсвэл шүүлтүүрийг арилгана уу.')}</div>`;
    applyDyn($('#list'));
    $$('[data-adj]').forEach((b) => { b.onclick = async () => { try { const p = await API.patch(`/api/parts/${b.dataset.adj}/adjust`, { delta: Number(b.dataset.d) }); all = all.map((x) => (x.id === p.id ? p : x)); sum(); render(); } catch (x) { toast(x.message, 'bad'); } }; });
    $$('[data-edit]').forEach((b) => { b.onclick = () => form(all.find((p) => p.id === Number(b.dataset.edit))); });
  };
  function form(p = {}) {
    modal({ title: p.id ? 'Сэлбэг засах' : 'Шинэ сэлбэг', ok: 'Хадгалах', body: `<form class="grid2f" novalidate>
      <div class="field"><label for="sku">SKU код</label><input id="sku" value="${esc(p.sku || '')}"></div><div class="field"><label for="nm">Нэр</label><input id="nm" value="${esc(p.name || '')}"></div>
      <div class="field"><label for="ct">Ангилал</label><input id="ct" value="${esc(p.category || '')}" list="catl"><datalist id="catl">${[...new Set(all.map((x) => x.category))].map((c) => `<option value="${esc(c)}">`).join('')}</datalist></div>
      <div class="field"><label for="loc">Байршил</label><input id="loc" value="${esc(p.location || '')}"></div>
      <div class="field"><label for="qt2">Үлдэгдэл</label><input id="qt2" type="number" min="0" value="${p.quantity ?? 0}"></div><div class="field"><label for="mn">Доод хэмжээ</label><input id="mn" type="number" min="0" value="${p.min_quantity ?? 2}"></div>
      <div class="field full"><label for="pr">Нэгжийн үнэ (₮)</label><input id="pr" type="number" min="0" value="${p.unit_price ?? 0}"></div><p class="err full" id="perr"></p></form>`,
    onOpen: { submit: async (bg) => {
      const body = { sku: $('#sku', bg).value, name: $('#nm', bg).value, category: $('#ct', bg).value, location: $('#loc', bg).value, quantity: Number($('#qt2', bg).value), min_quantity: Number($('#mn', bg).value), unit_price: Number($('#pr', bg).value) };
      try { const n = p.id ? await API.put('/api/parts/' + p.id, body) : await API.post('/api/parts', body); all = p.id ? all.map((x) => (x.id === n.id ? n : x)) : [...all, n]; toast('Хадгаллаа'); sum(); render(); return true; } catch (x) { $('#perr', bg).innerHTML = ic('alert') + esc(x.message); return false; }
    } } });
  }
  $('#add').onclick = () => form(); $('#q').oninput = debounce(render, 150); $('#low').onchange = render;
  sum(); render();
};

Staff.analytics = async (main, _id, days = '') => {
  main.innerHTML = skeleton(4);
  const a = await API.get('/api/analytics' + (days ? '?days=' + days : ''));
  const rate = a.quotes.n ? Math.round((a.quotes.a / a.quotes.n) * 100) : 0;
  const wd = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
  const insIcon = ['sparkles', 'trend', 'calendar', 'coins', 'box', 'thumb'];
  main.innerHTML = `<div class="page-h"><div><h1>Удирдлагын аналитик</h1><p>Өгөгдөлд суурилсан хэв шинж, чиг хандлага, зөвлөмж</p></div>
    <div class="flex-row"><div class="seg" role="group" aria-label="Хугацаа">${[['', 'Бүгд'], ['30', '30 хоног'], ['90', '90 хоног'], ['365', '1 жил']].map(([k, v]) => `<button data-r="${k}" aria-pressed="${k === days}">${v}</button>`).join('')}</div>
    <button class="btn" id="csv">${ic('download')} CSV</button></div></div>
  <section class="grid g4">
    <div class="kpi"><div class="t">Нийт хүсэлт <span class="ico-box">${ic('inbox')}</span></div><strong data-count="${a.total}">0</strong><div class="d ${a.trend >= 0 ? 'up' : 'down'}">${ic('trend')} ${a.trend == null ? '—' : (a.trend >= 0 ? '+' : '') + a.trend + '% (28 хоног)'}</div></div>
    <div class="kpi"><div class="t">Дундаж шийдвэрлэх <span class="ico-box warn">${ic('clock')}</span></div><strong data-count="${a.avgHours || 0}" data-suf=" ц">0</strong><div class="d">Зорилт ≤ 48 цаг</div></div>
    <div class="kpi"><div class="t">Үнийн санал зөвшөөрөх <span class="ico-box ok">${ic('check')}</span></div><strong data-count="${rate}" data-suf="%">0</strong><div class="d"><div class="mini-prog grow"><i data-w="${rate}%"></i></div></div></div>
    <div class="kpi"><div class="t">Орлого <span class="ico-box vio">${ic('coins')}</span></div><strong class="sm-num">${money(a.revenue)}</strong><div class="d">Дууссан ажлаас</div></div>
  </section>
  <div class="grid g-side mt2">
    <section class="card"><div class="card-h"><h2>Долоо хоногийн чиг хандлага</h2><span class="muted small">хүсэлтийн тоо</span></div><div class="chart-h"><canvas id="c2" role="img" aria-label="Долоо хоногийн хүсэлтийн тооны график"></canvas></div></section>
    <aside class="card"><h2>${ic('sparkles')} Автомат дүгнэлт</h2>${a.insights.map((t, i) => `<div class="insight"><div class="ico-box ${['', 'ok', 'warn', 'vio', 'bad', 'ok'][i % 6]}">${ic(insIcon[i % 6])}</div><p class="small">${esc(t)}</p></div>`).join('')}</aside>
  </div>
  <section class="grid g3 mt2">
    <article class="card"><h2>Асуудлын ангилал</h2><div class="chart-h"><canvas id="c1" role="img" aria-label="Асуудлын ангиллын график"></canvas></div></article>
    <article class="card"><h2>Гарагийн ачаалал</h2><div class="chart-h"><canvas id="c5" role="img" aria-label="Гарагийн ачааллын график"></canvas></div></article>
    <article class="card"><h2>Төхөөрөмж</h2><div class="chart-h"><canvas id="c4" role="img" aria-label="Төхөөрөмжийн төрлийн график"></canvas></div></article>
  </section>
  <section class="card mt2"><h2>Хамгийн их хэрэглэгдсэн сэлбэг</h2><div class="chart-h sm"><canvas id="c3" role="img" aria-label="Сэлбэгийн хэрэглээний график"></canvas></div></section>`;
  countUp(main); applyDyn(main);
  $$('[data-r]', main).forEach((b) => { b.onclick = () => Staff.analytics(main, null, b.dataset.r); });
  $('#csv').onclick = async () => {
    const res = await fetch('/api/analytics/export.csv' + (days ? '?days=' + days : ''), { headers: { Authorization: 'Bearer ' + API.token } });
    const url = URL.createObjectURL(await res.blob()); const l = document.createElement('a'); l.href = url; l.download = 'dern-requests.csv'; l.click(); URL.revokeObjectURL(url); toast('CSV файл татагдлаа');
  };
  const C = window.Chart; if (!C) return;
  const css = getComputedStyle(document.body); const ink = css.getPropertyValue('--muted').trim() || '#64748b'; const grid = css.getPropertyValue('--line').trim() || '#e2e8f0';
  C.defaults.color = ink; C.defaults.font.family = 'Segoe UI, Inter, Arial';
  const opt = (x = {}) => ({ maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } }, y: { grid: { color: grid }, beginAtZero: true } }, ...x });
  const ctx = $('#c2').getContext('2d'); const g = ctx.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, 'rgba(37,99,235,.35)'); g.addColorStop(1, 'rgba(37,99,235,0)');
  new C($('#c2'), { type: 'line', data: { labels: a.byWeek.map((x) => x.k.slice(5) + '-р д.х'), datasets: [{ data: a.byWeek.map((x) => x.n), borderColor: '#2563eb', backgroundColor: g, fill: true, tension: 0.35, pointRadius: 3, pointBackgroundColor: '#2563eb' }] }, options: opt() });
  const pal = ['#2563eb', '#7c3aed', '#059669', '#f59e0b', '#dc2626', '#0891b2'];
  new C($('#c1'), { type: 'doughnut', data: { labels: a.byCategory.map((x) => L.cat[x.k]), datasets: [{ data: a.byCategory.map((x) => x.n), backgroundColor: pal, borderWidth: 0 }] }, options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, padding: 10 } } } } });
  const maxD = Math.max(...a.byWeekday.map((x) => x.n));
  new C($('#c5'), { type: 'bar', data: { labels: a.byWeekday.map((x) => wd[x.k].slice(0, 3)), datasets: [{ data: a.byWeekday.map((x) => x.n), backgroundColor: a.byWeekday.map((x) => (x.n === maxD ? '#f59e0b' : '#bfdbfe')), borderRadius: 8 }] }, options: opt() });
  new C($('#c4'), { type: 'bar', data: { labels: a.byDevice.map((x) => x.k.replace(' компьютер', '')), datasets: [{ data: a.byDevice.map((x) => x.n), backgroundColor: '#7c3aed', borderRadius: 8 }] }, options: opt() });
  new C($('#c3'), { type: 'bar', data: { labels: a.topParts.map((x) => x.k), datasets: [{ data: a.topParts.map((x) => x.n), backgroundColor: '#059669', borderRadius: 8 }] }, options: opt({ indexAxis: 'y', scales: { x: { grid: { color: grid }, beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } }) });
};
