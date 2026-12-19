// Нийтийн болон харилцагчийн дэлгэцүүд
const Views = {};

Views.home = async (main) => {
  main.innerHTML = `
  <section class="hero">
    <h1>Компьютерийн асуудлаа хурдан шийдье</h1>
    <p>Засварын хүсэлт илгээж, цагаа товлож, үнийн саналаа онлайнаар аваарай. Жижиг асуудлыг мэдлэгийн сангийн зааврын тусламжтай өөрөө засах боломжтой.</p>
    <div class="actions">
      <a class="btn primary" href="#/requests/new">Засварын хүсэлт илгээх</a>
      <a class="btn" href="#/diagnose">Асуудлаа оношлох</a>
    </div>
  </section>
  <section class="grid3">
    <article class="card"><h2>1. Хүсэлт илгээх</h2><p>Төхөөрөмж, асуудлаа тайлбарлаж, газар дээр очих, салбарт авчрах эсвэл хүргэлтээр илгээх хэлбэрээ сонгоно.</p></article>
    <article class="card"><h2>2. Үнийн санал авах</h2><p>Мэргэжилтэн оношлоод ажлын болон сэлбэгийн үнийн санал илгээнэ. Та зөвшөөрсний дараа ажил эхэлнэ.</p></article>
    <article class="card"><h2>3. Явцаа хянах</h2><p>Засварын төлөв бүрийг "Миний хүсэлтүүд" хэсгээс шууд харна.</p></article>
  </section>
  <section class="card">
    <h2>Түгээмэл зааврууд</h2>
    <ul class="list" id="topKb"><li>Ачааллаж байна…</li></ul>
    <a href="#/kb">Мэдлэгийн санг бүхэлд нь үзэх →</a>
  </section>`;
  const kb = await API.get('/api/kb');
  $('#topKb').innerHTML = kb.slice(0, 5).map((a) => `<li><a href="#/kb/${a.id}">${esc(a.title)}</a> <span class="muted">· ${esc(L.cat[a.category])}</span></li>`).join('');
};

Views.login = (main) => {
  main.innerHTML = `
  <section class="card narrow">
    <h1>Нэвтрэх</h1>
    <form id="f" novalidate>
      <label for="email">Имэйл</label><input id="email" type="email" autocomplete="email" required>
      <label for="password">Нууц үг</label><input id="password" type="password" autocomplete="current-password" required>
      <p class="error" id="err" role="alert"></p>
      <button class="btn primary" type="submit">Нэвтрэх</button>
    </form>
    <p>Бүртгэлгүй юу? <a href="#/register">Бүртгүүлэх</a></p>
    <details class="demo"><summary>Туршилтын бүртгэлүүд</summary>
      <p>Харилцагч: demo@dern.mn · Техникч: ganbat@dern.mn · Админ: admin@dern.mn<br>Нууц үг: Demo1234!</p></details>
  </section>`;
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await API.post('/api/auth/login', { email: $('#email').value.trim(), password: $('#password').value });
      API.setSession(r.token, r.user); toast('Амжилттай нэвтэрлээ');
      location.hash = r.user.role === 'customer' ? '#/requests' : '#/staff';
    } catch (x) { $('#err').textContent = x.message; }
  };
};

Views.register = (main) => {
  main.innerHTML = `
  <section class="card narrow">
    <h1>Бүртгүүлэх</h1>
    <form id="f" novalidate>
      <fieldset><legend>Бүртгэлийн төрөл</legend>
        <label class="inline"><input type="radio" name="type" value="individual" checked> Хувь хэрэглэгч</label>
        <label class="inline"><input type="radio" name="type" value="organization"> Байгууллага</label>
      </fieldset>
      <div id="orgBox" hidden><label for="org">Байгууллагын нэр</label><input id="org"></div>
      <label for="name">Овог нэр / хариуцсан ажилтан</label><input id="name" autocomplete="name" required>
      <label for="email">Имэйл</label><input id="email" type="email" autocomplete="email" required>
      <label for="phone">Утас</label><input id="phone" type="tel" autocomplete="tel">
      <label for="address">Хаяг</label><input id="address" autocomplete="street-address">
      <label for="password">Нууц үг (8+ тэмдэгт)</label><input id="password" type="password" autocomplete="new-password" required minlength="8">
      <p class="error" id="err" role="alert"></p>
      <button class="btn primary" type="submit">Бүртгэл үүсгэх</button>
    </form>
  </section>`;
  document.querySelectorAll('input[name=type]').forEach((r) => { r.onchange = () => { $('#orgBox').hidden = r.value !== 'organization' || !r.checked; }; });
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    const type = document.querySelector('input[name=type]:checked').value;
    try {
      const r = await API.post('/api/auth/register', { account_type: type, org_name: $('#org').value.trim(), name: $('#name').value.trim(), email: $('#email').value.trim(), phone: $('#phone').value.trim(), address: $('#address').value.trim(), password: $('#password').value });
      API.setSession(r.token, r.user); toast('Бүртгэл амжилттай үүслээ'); location.hash = '#/requests/new';
    } catch (x) { $('#err').textContent = x.message; }
  };
};

Views.myRequests = async (main) => {
  const rows = await API.get('/api/requests');
  main.innerHTML = `
  <div class="head"><h1>Миний хүсэлтүүд</h1><a class="btn primary" href="#/requests/new">+ Шинэ хүсэлт</a></div>
  ${rows.length ? `<div class="table-wrap"><table><caption class="sr">Миний засварын хүсэлтүүд</caption>
    <thead><tr><th>№</th><th>Төхөөрөмж</th><th>Ангилал</th><th>Цаг</th><th>Үнэ</th><th>Төлөв</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td><a href="#/requests/${r.id}">#${r.id}</a></td><td>${esc(r.device_type)} ${esc(r.brand || '')}</td><td>${esc(L.cat[r.issue_category])}</td><td>${localTime(r.appointment_at)}</td><td>${money(r.quote_total)}</td><td>${badge(r.status)}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="card">Танд одоогоор хүсэлт алга.</p>'}`;
};

Views.newRequest = async (main) => {
  const org = API.user.account_type === 'organization';
  const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  main.innerHTML = `
  <section class="card">
    <h1>Засварын хүсэлт илгээх</h1>
    <form id="f" novalidate class="form2">
      <div><label for="device">Төхөөрөмж</label>
        <select id="device" required><option value="">— сонгох —</option><option>Зөөврийн компьютер</option><option>Суурин компьютер</option><option>Принтер</option><option>Роутер</option><option>Бусад</option></select></div>
      <div><label for="brand">Брэнд, загвар</label><input id="brand" placeholder="ж: Lenovo T480"></div>
      <div><label for="cat">Асуудлын ангилал</label>
        <select id="cat" required>${Object.entries(L.cat).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div><label for="urg">Яаралтай байдал</label>
        <select id="urg">${Object.entries(L.urg).map(([k, v]) => `<option value="${k}" ${k === 'medium' ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="full"><label for="desc">Асуудлын тайлбар</label><textarea id="desc" rows="4" required placeholder="Юу болсон, хэзээнээс эхэлсэн, ямар алдаа гарч байгааг бичнэ үү"></textarea></div>
      <fieldset class="full"><legend>Үйлчилгээний хэлбэр</legend>
        ${org ? '<label class="inline"><input type="radio" name="mode" value="onsite" checked> Газар дээр нь очих</label>' : ''}
        <label class="inline"><input type="radio" name="mode" value="dropoff" ${org ? '' : 'checked'}> Салбарт авчрах</label>
        <label class="inline"><input type="radio" name="mode" value="courier"> Шуудан/хүргэлтээр илгээх</label>
      </fieldset>
      <div><label for="date">Товлох өдөр</label><input id="date" type="date" min="${today}" value="${today}"></div>
      <div><label for="hour">Цаг</label><select id="hour"></select></div>
      <p class="error full" id="err" role="alert"></p>
      <div class="full"><button class="btn primary" type="submit">Хүсэлт илгээх</button></div>
    </form>
  </section>`;
  async function loadSlots() {
    const s = await API.get('/api/slots?date=' + $('#date').value);
    $('#hour').innerHTML = s.slots.length ? s.slots.map((x) => `<option value="${x.hour}">${x.label} (${x.free} сул)</option>`).join('') : '<option value="">Сул цаг алга</option>';
  }
  $('#date').onchange = loadSlots; loadSlots();
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await API.post('/api/requests', { device_type: $('#device').value, brand: $('#brand').value, issue_category: $('#cat').value, urgency: $('#urg').value, description: $('#desc').value, service_mode: document.querySelector('input[name=mode]:checked').value, date: $('#date').value, hour: $('#hour').value });
      toast('Хүсэлт #' + r.id + ' илгээгдлээ'); location.hash = '#/requests/' + r.id;
    } catch (x) { $('#err').textContent = x.message; }
  };
};

Views.requestDetail = async (main, id) => {
  const r = await API.get('/api/requests/' + id);
  const staff = API.user.role !== 'customer';
  main.innerHTML = `
  <div class="head"><h1>Хүсэлт #${r.id}</h1>${badge(r.status)}</div>
  <section class="grid2">
    <article class="card"><h2>Мэдээлэл</h2>
      <dl class="dl">
        <dt>Харилцагч</dt><dd>${esc(r.customer_name)}${r.org_name ? ' · ' + esc(r.org_name) : ''}</dd>
        <dt>Төхөөрөмж</dt><dd>${esc(r.device_type)} ${esc(r.brand || '')}</dd>
        <dt>Ангилал</dt><dd>${esc(L.cat[r.issue_category])}</dd>
        <dt>Яаралтай</dt><dd>${esc(L.urg[r.urgency])}</dd>
        <dt>Хэлбэр</dt><dd>${esc(L.mode[r.service_mode])}</dd>
        <dt>Товлосон цаг</dt><dd>${localTime(r.appointment_at)}</dd>
        <dt>Техникч</dt><dd>${esc(r.technician_name || '—')}</dd>
        ${staff ? `<dt>Ач холбогдол</dt><dd>${r.priority_score}/100</dd>` : ''}
      </dl>
      <h3>Тайлбар</h3><p>${esc(r.description)}</p>
    </article>
    <article class="card" id="quoteBox"><h2>Үнийн санал</h2>
      ${r.quote ? `<dl class="dl"><dt>Ажлын хөлс</dt><dd>${money(r.quote.labour_cost)}</dd><dt>Сэлбэг</dt><dd>${money(r.quote.parts_cost)}</dd><dt><strong>Нийт</strong></dt><dd><strong>${money(r.quote.total)}</strong></dd><dt>Тайлбар</dt><dd>${esc(r.quote.note || '—')}</dd><dt>Төлөв</dt><dd>${esc({ pending: 'Хариу хүлээж байна', accepted: 'Зөвшөөрсөн', declined: 'Татгалзсан' }[r.quote.status])}</dd></dl>` : '<p class="muted">Үнийн санал хараахан ирээгүй байна. Мэргэжилтэн оношилсны дараа илгээнэ.</p>'}
      ${!staff && r.quote && r.quote.status === 'pending' ? '<div class="actions"><button class="btn primary" id="acc">Зөвшөөрөх</button><button class="btn" id="dec">Татгалзах</button></div>' : ''}
      ${!staff && ['new', 'quoted', 'accepted', 'scheduled'].includes(r.status) ? '<p><button class="btn link" id="cancel">Хүсэлтээ цуцлах</button></p>' : ''}
    </article>
  </section>
  <div id="staffBox"></div>`;
  if (!staff && r.quote && r.quote.status === 'pending') {
    const respond = async (d) => { try { await API.post(`/api/requests/${r.id}/quote/respond`, { decision: d }); toast(d === 'accepted' ? 'Үнийн саналыг зөвшөөрлөө' : 'Татгалзлаа'); Views.requestDetail(main, id); } catch (x) { toast(x.message, 'bad'); } };
    $('#acc').onclick = () => respond('accepted'); $('#dec').onclick = () => respond('declined');
  }
  if ($('#cancel')) {
    $('#cancel').onclick = async () => {
      if (!confirm('Хүсэлт #' + r.id + '-ийг цуцлах уу?')) return;
      try { await API.post(`/api/requests/${r.id}/cancel`); toast('Хүсэлт цуцлагдлаа'); Views.requestDetail(main, id); } catch (x) { toast(x.message, 'bad'); }
    };
  }
  if (staff) Staff.requestTools($('#staffBox'), r, () => Views.requestDetail(main, id));
};

Views.kb = async (main) => {
  main.innerHTML = `
  <h1>Мэдлэгийн сан</h1>
  <form class="search" id="sf" role="search">
    <label for="q" class="sr">Хайх</label><input id="q" placeholder="Асуудлаа бичиж хайна уу (ж: Wi-Fi, удаан, асахгүй)">
    <label for="c" class="sr">Ангилал</label><select id="c"><option value="">Бүх ангилал</option><option value="hardware">Тоног төхөөрөмж</option><option value="software">Програм хангамж</option><option value="network">Сүлжээ</option></select>
    <button class="btn primary">Хайх</button>
  </form>
  <p><a href="#/diagnose">Аль заавар хэрэгтэйгээ мэдэхгүй байна уу? Алхам алхмаар оношлох →</a></p>
  <div id="res" class="grid2"></div>`;
  async function run() {
    const list = await API.get(`/api/kb?q=${encodeURIComponent($('#q').value)}&category=${$('#c').value}`);
    $('#res').innerHTML = list.length ? list.map((a) => `<article class="card"><h2><a href="#/kb/${a.id}">${esc(a.title)}</a></h2><p>${esc(a.symptoms)}</p><p class="muted">${esc(L.cat[a.category])} · ${esc(L.diff[a.difficulty])}</p></article>`).join('') : '<p class="card">Илэрц олдсонгүй. <a href="#/requests/new">Засварын хүсэлт илгээх</a></p>';
  }
  $('#sf').onsubmit = (e) => { e.preventDefault(); run(); }; run();
};

Views.article = async (main, id) => {
  const a = await API.get('/api/kb/' + id);
  main.innerHTML = `
  <article class="card">
    <p><a href="#/kb">← Мэдлэгийн сан</a></p>
    <h1>${esc(a.title)}</h1>
    <p class="muted">${esc(L.cat[a.category])} · Түвшин: ${esc(L.diff[a.difficulty])}</p>
    <h2>Шинж тэмдэг</h2><p>${esc(a.symptoms)}</p>
    <h2>Засах алхмууд</h2><ol class="steps">${a.steps.split('\n').map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="helpful" id="fb"><span>Энэ заавар тус болсон уу?</span><button class="btn sm" data-h="1">Тийм</button><button class="btn sm" data-h="0">Үгүй</button></div>
    <div class="note">Асуудал шийдэгдээгүй бол <a href="#/requests/new">засварын хүсэлт илгээнэ үү</a>.</div>
  </article>`;
  $('#fb').querySelectorAll('button').forEach((b) => { b.onclick = async () => {
    await API.post(`/api/kb/${a.id}/feedback`, { helpful: b.dataset.h === '1' });
    $('#fb').innerHTML = b.dataset.h === '1' ? '<span>Баярлалаа! Таны үнэлгээ бүртгэгдлээ.</span>' : '<span>Баярлалаа. <a href="#/requests/new">Мэргэжилтэнд хандах</a></span>';
  }; });
};

Views.diagnose = async (main) => {
  const path = [];
  main.innerHTML = '<section class="card narrow"><h1>Асуудлаа оношлох</h1><div id="d" aria-live="polite"></div></section>';
  async function show(nodeId) {
    const n = await API.get('/api/diagnose/' + nodeId);
    const d = $('#d');
    if (n.question) {
      d.innerHTML = `<p class="muted">Алхам ${path.length + 1}</p><p class="q">${esc(n.question)}</p>
        <div class="actions"><button class="btn primary" id="y">Тийм</button><button class="btn" id="n">Үгүй</button>${path.length ? '<button class="btn link" id="b">← Буцах</button>' : ''}</div>`;
      $('#y').onclick = () => { path.push(nodeId); show(n.yes_id); };
      $('#n').onclick = () => { path.push(nodeId); show(n.no_id); };
      if (path.length) $('#b').onclick = () => show(path.pop());
    } else {
      d.innerHTML = `<h2>Дүгнэлт</h2><p>${esc(n.advice)}</p>
        ${n.article ? `<p><a class="btn primary" href="#/kb/${n.article.id}">Заавар: ${esc(n.article.title)}</a></p>` : ''}
        <p><a href="#/requests/new">Засварын хүсэлт илгээх</a> · <button class="btn link" id="r">Дахин эхлэх</button></p>`;
      $('#r').onclick = () => { path.length = 0; show(1); };
    }
    d.querySelector('button, a')?.focus();
  }
  show(1);
};
