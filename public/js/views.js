// Нийтийн болон харилцагчийн дэлгэцүүд (v3)
const Views = {};

Views.home = async (main) => {
  main.innerHTML = `
  <section class="hero">
    <div>
      <span class="pill">${ic('sparkles')} Дархан · Ажлын өдрүүдэд 09:00–17:00</span>
      <h1>Компьютерийн асуудлаа хурдан, ил тод шийдье</h1>
      <p>Засварын хүсэлтээ хэдхэн алхмаар илгээж, цагаа сонгон, үнийн саналаа онлайнаар баталгаажуулаарай. Жижиг асуудлыг манай зааврын тусламжтай өөрөө засах боломжтой.</p>
      <form class="search" id="hs" role="search"><label for="hq" class="sr">Заавраас хайх</label>
        <span class="sico">${ic('search')}</span>
        <input id="hq" placeholder="Асуудлаа бичээд хайна уу: Wi-Fi, удаан, асахгүй…" autocomplete="off">
        <button class="btn primary">Хайх</button></form>
      <div class="actions-row">
        <a class="btn accent lg" href="#/requests/new">${ic('wrench')} Засварын хүсэлт илгээх</a>
        <a class="btn lg ghost-w" href="#/diagnose">${ic('steth')} Асуудлаа оношлох</a>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="float f1"><div class="ico-box ok">${ic('check')}</div><div><b>Хүсэлт #165 дууссан</b><span class="tiny">SSD солих · 125,000₮</span></div></div>
      <div class="float f2"><div class="ico-box">${ic('calendar')}</div><div><b>Маргааш 10:00</b><span class="tiny">Техникч Ганбат</span></div></div>
      <div class="float f3"><div class="ico-box vio">${ic('coins')}</div><div><b>Үнийн санал ирлээ</b><span class="tiny">Зөвшөөрөх үү?</span></div></div>
    </div>
  </section>
  <section class="stats" id="stats">
    <div class="stat"><div class="ico-box">${ic('book')}</div><div><strong data-count="0" id="sKb">0</strong><span>засах заавар</span></div></div>
    <div class="stat"><div class="ico-box ok">${ic('user')}</div><div><strong>3</strong><span>мэргэшсэн техникч</span></div></div>
    <div class="stat"><div class="ico-box warn">${ic('clock')}</div><div><strong>≈48 цаг</strong><span>дундаж засварын хугацаа</span></div></div>
    <div class="stat"><div class="ico-box vio">${ic('building')}</div><div><strong>3 хэлбэр</strong><span>газар дээр · салбар · хүргэлт</span></div></div>
  </section>
  <div class="section-t"><div><h2>Хэрхэн ажилладаг вэ?</h2><p class="muted small">Хүсэлт илгээхээс засвар дуусах хүртэл бүх алхмыг онлайнаар хянана</p></div></div>
  <section class="steps-row">
    <div class="step-card"><div class="ico-box">${ic('inbox')}</div><h3>Хүсэлт илгээх</h3><p class="muted small">Төхөөрөмж, асуудлаа сонгоод тайлбарлана.</p></div>
    <div class="step-card"><div class="ico-box warn">${ic('calendar')}</div><h3>Цаг товлох</h3><p class="muted small">Сул цагуудаас өөрт тохирохыг сонгоно.</p></div>
    <div class="step-card"><div class="ico-box vio">${ic('coins')}</div><h3>Үнийн санал</h3><p class="muted small">Оношилгооны дараа ил тод үнийг зөвшөөрнө.</p></div>
    <div class="step-card"><div class="ico-box ok">${ic('check')}</div><h3>Засвар дуусах</h3><p class="muted small">Явцыг алхам бүрээр нь харж хянана.</p></div>
  </section>
  <div class="section-t"><div><h2>Түгээмэл зааврууд</h2><p class="muted small">Хамгийн их уншигдсан, өөрөө засах боломжтой асуудлууд</p></div><a href="#/kb" class="btn sm">Бүгдийг үзэх ${ic('arrowR')}</a></div>
  <section class="grid g3" id="topKb">${skeleton(3)}</section>`;
  $('#hs').onsubmit = (e) => { e.preventDefault(); sessionStorage.setItem('kbq', $('#hq').value); location.hash = '#/kb'; };
  const kb = await API.get('/api/kb');
  $('#sKb').dataset.count = kb.length; countUp($('#stats'));
  $('#topKb').innerHTML = kb.slice(0, 6).map(kbCard).join('');
};

function kbCard(a) {
  return `<a class="card hover kb-card" href="#/kb/${a.id}">
    <div class="top"><div class="ico-box ${a.category === 'network' ? 'ok' : a.category === 'software' ? 'vio' : ''}">${ic(L.catIcon[a.category])}</div>
    <div><h3>${esc(a.title)}</h3><span class="diff ${a.difficulty}">${esc(L.diff[a.difficulty])}</span></div></div>
    <p>${esc(a.symptoms)}</p>
    <div class="foot2"><span>${esc(L.cat[a.category])}</span><span>${ic('eye')} ${a.views}</span></div></a>`;
}

function authSide(title, sub) {
  return `<div class="side"><div><a class="brand" href="#/"><span class="logo">D</span><span class="text-w">Dern-Support</span></a></div>
    <div><h1>${title}</h1><p>${sub}</p><ul>
      <li>${ic('check')} Засварын хүсэлтээ 24/7 илгээнэ</li><li>${ic('check')} Сул цагаас өөрөө сонгож товлоно</li>
      <li>${ic('check')} Үнийн саналыг онлайнаар баталгаажуулна</li><li>${ic('check')} Засварын явцыг алхам бүрээр хянана</li></ul></div>
    <p class="tiny">© 2026 Dern-Support</p></div>`;
}

Views.login = (main) => {
  main.innerHTML = `<section class="auth">${authSide('Тавтай морил!', 'Бүртгэлдээ нэвтэрч засварын хүсэлтүүдээ удирдаарай.')}
    <div class="form"><h1>Нэвтрэх</h1><p class="muted">Имэйл болон нууц үгээ оруулна уу</p>
    <form id="f" novalidate>
      <div class="field"><label for="email">Имэйл</label><div class="input-ico">${ic('user')}<input id="email" type="email" autocomplete="email" required placeholder="name@mail.mn"></div></div>
      <div class="field"><label for="password">Нууц үг</label><div class="input-ico">${ic('shield')}<input id="password" type="password" autocomplete="current-password" required placeholder="••••••••"></div></div>
      <p class="err" id="err" role="alert"></p>
      <button class="btn primary block lg" type="submit" id="sb">Нэвтрэх</button>
    </form>
    <p class="muted small">Бүртгэлгүй юу? <a href="#/register">Шинээр бүртгүүлэх</a></p>
    <div class="demo"><div class="label">Туршилтын бүртгэлээр орох (нууц үг: Demo1234!)</div>
      <div class="chips"><button class="chip" data-e="demo@dern.mn">${ic('user')} Харилцагч</button><button class="chip" data-e="ganbat@dern.mn">${ic('wrench')} Техникч</button><button class="chip" data-e="admin@dern.mn">${ic('chart')} Админ</button></div></div>
    </div></section>`;
  $$('[data-e]').forEach((b) => { b.onclick = () => { $('#email').value = b.dataset.e; $('#password').value = 'Demo1234!'; $('#password').focus(); }; });
  $('#f').onsubmit = async (e) => {
    e.preventDefault(); $('#sb').disabled = true; $('#err').textContent = '';
    try {
      const r = await API.post('/api/auth/login', { email: $('#email').value.trim(), password: $('#password').value });
      API.setSession(r.token, r.user); toast('Сайн байна уу, ' + r.user.name);
      location.hash = r.user.role === 'customer' ? '#/requests' : '#/staff';
    } catch (x) { $('#err').innerHTML = ic('alert') + esc(x.message); $('#sb').disabled = false; }
  };
};

Views.register = (main) => {
  main.innerHTML = `<section class="auth">${authSide('Бүртгэл үүсгэх', 'Хувь хэрэглэгч болон байгууллага аль аль нь бүртгүүлэх боломжтой.')}
    <div class="form"><h1>Бүртгүүлэх</h1>
    <form id="f" novalidate>
      <div class="label" id="tl">Бүртгэлийн төрөл</div>
      <div class="typecards" role="group" aria-labelledby="tl">
        <button type="button" class="pick row" data-t="individual" aria-pressed="true">${ic('user')}<div><b>Хувь хэрэглэгч</b><br><small>Салбарт авчрах, хүргэлт</small></div></button>
        <button type="button" class="pick row" data-t="organization" aria-pressed="false">${ic('building')}<div><b>Байгууллага</b><br><small>Газар дээр нь очиж үйлчилнэ</small></div></button>
      </div>
      <div class="field" id="orgBox" hidden><label for="org">Байгууллагын нэр</label><input id="org" placeholder="ж: Дархан Эмнэлэг"></div>
      <div class="grid2f">
        <div class="field"><label for="name">Овог нэр</label><input id="name" autocomplete="name" required></div>
        <div class="field"><label for="phone">Утас</label><input id="phone" type="tel" autocomplete="tel" placeholder="8800 0000"></div>
      </div>
      <div class="field"><label for="email">Имэйл</label><input id="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="address">Хаяг</label><input id="address" autocomplete="street-address" placeholder="Дүүрэг, баг, гудамж"></div>
      <div class="field"><label for="password">Нууц үг</label><input id="password" type="password" autocomplete="new-password" required aria-describedby="ph">
        <div class="strength" aria-hidden="true"><i id="st"></i></div><div class="hint" id="ph">Хамгийн багадаа 8 тэмдэгт, үсэг ба тоо агуулна</div></div>
      <p class="err" id="err" role="alert"></p>
      <button class="btn primary block lg" type="submit">Бүртгэл үүсгэх</button>
    </form><p class="muted small">Бүртгэлтэй юу? <a href="#/login">Нэвтрэх</a></p></div></section>`;
  let type = 'individual';
  $$('[data-t]').forEach((b) => { b.onclick = () => { type = b.dataset.t; $$('[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); $('#orgBox').hidden = type !== 'organization'; }; });
  $('#password').oninput = () => {
    const v = $('#password').value; const sc = (v.length >= 8) + /[A-Za-zА-Яа-я]/.test(v) + /\d/.test(v) + /[^A-Za-z0-9]/.test(v) + (v.length >= 12);
    const st = $('#st'); st.style.width = (sc * 20) + '%'; st.style.background = sc <= 2 ? 'var(--bad)' : sc <= 3 ? 'var(--warn)' : 'var(--ok)';
  };
  $('#f').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await API.post('/api/auth/register', { account_type: type, org_name: $('#org').value.trim(), name: $('#name').value.trim(), email: $('#email').value.trim(), phone: $('#phone').value.trim(), address: $('#address').value.trim(), password: $('#password').value });
      API.setSession(r.token, r.user); toast('Бүртгэл амжилттай үүслээ'); location.hash = '#/requests/new';
    } catch (x) { $('#err').innerHTML = ic('alert') + esc(x.message); }
  };
};

Views.myRequests = async (main) => {
  main.innerHTML = `<div class="page-h"><div><h1>Миний хүсэлтүүд</h1><p>Засварын хүсэлтүүдийнхээ явцыг эндээс хянана</p></div><a class="btn primary" href="#/requests/new">${ic('plus')} Шинэ хүсэлт</a></div>
    <div class="tabs" role="tablist"></div><div id="list">${skeleton(3)}</div>`;
  const rows = await API.get('/api/requests');
  const groups = { active: rows.filter((r) => !['completed', 'declined', 'cancelled'].includes(r.status)), done: rows.filter((r) => r.status === 'completed'), closed: rows.filter((r) => ['declined', 'cancelled'].includes(r.status)) };
  const tabs = [['active', 'Идэвхтэй'], ['done', 'Дууссан'], ['closed', 'Цуцлагдсан'], ['all', 'Бүгд']];
  let cur = 'active';
  const render = () => {
    $('.tabs', main).innerHTML = tabs.map(([k, t]) => `<button role="tab" aria-selected="${k === cur}" data-k="${k}">${t} <span class="muted">(${k === 'all' ? rows.length : groups[k].length})</span></button>`).join('');
    $$('[data-k]', main).forEach((b) => { b.onclick = () => { cur = b.dataset.k; render(); }; });
    const list = cur === 'all' ? rows : groups[cur];
    $('#list').innerHTML = list.length ? list.map((r) => `
      <a class="card hover req-card" href="#/requests/${r.id}">
        <div class="ico-box">${ic(L.dev[r.device_type] || 'box')}</div>
        <div><div class="flex-row"><b>${esc(r.device_type)} ${esc(r.brand || '')}</b> <span class="muted small">#${r.id}</span></div>
          <div class="meta"><span>${ic(L.catIcon[r.issue_category])} ${esc(L.cat[r.issue_category])}</span><span>${ic('calendar')} ${localTime(r.appointment_at)}</span><span>${ic('coins')} ${money(r.quote_total)}</span></div>
          <div class="mini-prog mt"><i data-w="${progressPct(r.status)}%"></i></div></div>
        <div>${badge(r.status)}</div></a>`).join('')
      : empty('inbox', 'Энд хүсэлт алга', 'Шинэ засварын хүсэлт илгээхэд хэдхэн минут л болно.', '<a class="btn primary" href="#/requests/new">' + ic('plus') + ' Хүсэлт илгээх</a>');
    applyDyn(main);
  };
  render();
};

// ---------- 3 алхамт хүсэлтийн маягт ----------
Views.newRequest = async (main) => {
  const org = API.user.account_type === 'organization';
  const st = { step: 1, device_type: '', brand: '', issue_category: '', urgency: 'medium', description: '', service_mode: org ? 'onsite' : 'dropoff', date: todayUB(), hour: null };
  const devices = ['Зөөврийн компьютер', 'Суурин компьютер', 'Принтер', 'Роутер', 'Бусад'];
  const titles = ['Төхөөрөмж', 'Асуудал', 'Цаг ба хэлбэр', 'Баталгаажуулах'];
  main.innerHTML = `<div class="page-h"><div><div class="crumbs"><a href="#/requests">Миний хүсэлтүүд</a>${ic('chevR')}Шинэ хүсэлт</div><h1>Засварын хүсэлт илгээх</h1><p>4 алхамтай · 2 минут орчим</p></div></div>
    <div class="grid g-side"><section class="card"><div class="wiz-prog" id="wp"></div><div id="wz"></div></section>
    <aside class="card"><h2>${ic('help')} Тусламж</h2><p class="muted small">Асуудлаа аль болох дэлгэрэнгүй бичвэл техникч урьдчилан бэлтгэж ирэх тул засвар хурдан болно.</p>
      <div class="alert info small">${ic('book')}<div>Жижиг асуудал уу? <a href="#/diagnose">Эхлээд оношлоод үзээрэй</a> – засварт хандахгүйгээр шийдэж магадгүй.</div></div>
      <h3>Үйлчилгээний цаг</h3><p class="muted small">Даваа–Бямба · 09:00–17:00<br>Утас: 7000-1234</p></aside></div>`;
  const prog = () => { $('#wp').innerHTML = titles.map((t, i) => `<div class="wiz-step ${i + 1 < st.step ? 'done' : i + 1 === st.step ? 'cur' : ''}"><div class="bar"><i></i></div><div class="t">${i + 1 < st.step ? ic('check') : (i + 1) + '.'} ${t}</div></div>`).join(''); };
  const foot = (canNext, last) => `<div class="wiz-foot">${st.step > 1 ? `<button class="btn" id="back">${ic('chevL')} Буцах</button>` : '<span></span>'}
    <button class="btn primary" id="next" ${canNext ? '' : 'disabled'}>${last ? ic('check') + ' Хүсэлт илгээх' : 'Үргэлжлүүлэх ' + ic('chevR')}</button></div><p class="err" id="err" role="alert"></p>`;
  async function draw() {
    prog(); const w = $('#wz');
    if (st.step === 1) {
      w.innerHTML = `<div class="wiz-panel"><h2>Ямар төхөөрөмж засуулах вэ?</h2><p class="muted small">Нэгийг нь сонгоно уу</p>
        <div class="pick-grid" role="group" aria-label="Төхөөрөмж">${devices.map((d) => `<button class="pick" data-d="${d}" aria-pressed="${st.device_type === d}">${ic(L.dev[d])}<b>${d}</b></button>`).join('')}</div>
        <div class="field mt2"><label for="brand">Брэнд, загвар <span class="muted">(заавал биш)</span></label><input id="brand" value="${esc(st.brand)}" placeholder="ж: Lenovo ThinkPad T480"></div>${foot(!!st.device_type)}</div>`;
      $$('[data-d]', w).forEach((b) => { b.onclick = () => { st.device_type = b.dataset.d; draw(); }; });
      $('#brand').oninput = (e) => { st.brand = e.target.value; };
    } else if (st.step === 2) {
      w.innerHTML = `<div class="wiz-panel"><h2>Ямар асуудал гарсан бэ?</h2>
        <div class="label">Ангилал</div><div class="pick-grid" role="group" aria-label="Асуудлын ангилал">${Object.entries(L.cat).map(([k, v]) => `<button class="pick" data-c="${k}" aria-pressed="${st.issue_category === k}">${ic(L.catIcon[k])}<b>${v}</b></button>`).join('')}</div>
        <div class="field mt2"><div class="label" id="ul">Яаралтай байдал</div><div class="seg" role="group" aria-labelledby="ul">${Object.entries(L.urg).map(([k, v]) => `<button type="button" data-u="${k}" aria-pressed="${st.urgency === k}">${v}</button>`).join('')}</div></div>
        <div class="field"><label for="desc">Асуудлын тайлбар</label><textarea id="desc" rows="4" maxlength="1000" placeholder="Юу болсон, хэзээнээс эхэлсэн, ямар алдаа гарч байгааг бичнэ үү">${esc(st.description)}</textarea><div class="counter" id="cnt"></div></div>
        <div id="sug"></div>${foot(false)}</div>`;
      const valid = () => { const ok = st.issue_category && st.description.trim().length >= 10; $('#next').disabled = !ok; $('#cnt').textContent = `${st.description.trim().length} / 10+ тэмдэгт`; };
      $$('[data-c]', w).forEach((b) => { b.onclick = async () => { st.issue_category = b.dataset.c; $$('[data-c]', w).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); valid(); suggest(); }; });
      $$('[data-u]', w).forEach((b) => { b.onclick = () => { st.urgency = b.dataset.u; $$('[data-u]', w).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }; });
      $('#desc').oninput = (e) => { st.description = e.target.value; valid(); };
      async function suggest() {
        const cat = { hardware: 'hardware', software: 'software', virus: 'software', data: 'software', network: 'network' }[st.issue_category];
        if (!cat) { $('#sug').innerHTML = ''; return; }
        const list = (await API.get('/api/kb?category=' + cat)).slice(0, 3);
        $('#sug').innerHTML = `<div class="suggest"><b>${ic('sparkles')} Магадгүй эдгээр заавар тусална</b>${list.map((a) => `<a href="#/kb/${a.id}" target="_blank" rel="noopener">${ic('book')} ${esc(a.title)}</a>`).join('')}</div>`;
      }
      valid(); suggest();
    } else if (st.step === 3) {
      const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() + 8 * 3600000 + i * 86400000); return d.toISOString().slice(0, 10); });
      const wd = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'];
      w.innerHTML = `<div class="wiz-panel"><h2>Үйлчилгээний хэлбэр ба цаг</h2>
        <div class="label">Хэлбэр</div><div class="pick-grid" role="group" aria-label="Үйлчилгээний хэлбэр">
          <button class="pick row" data-m="onsite" aria-pressed="${st.service_mode === 'onsite'}" ${org ? '' : 'disabled title="Зөвхөн байгууллагын харилцагчид"'}>${ic('building')}<div><b>Газар дээр нь</b><br><small>${org ? 'Техникч очно' : 'Зөвхөн байгууллагад'}</small></div></button>
          <button class="pick row" data-m="dropoff" aria-pressed="${st.service_mode === 'dropoff'}">${ic('store')}<div><b>Салбарт авчрах</b><br><small>Дархан, төв салбар</small></div></button>
          <button class="pick row" data-m="courier" aria-pressed="${st.service_mode === 'courier'}">${ic('truck')}<div><b>Хүргэлтээр</b><br><small>Шуудан, курьер</small></div></button></div>
        <div class="label mt2">Өдөр</div><div class="days" role="group" aria-label="Өдөр">${days.map((d) => { const x = new Date(d + 'T00:00:00Z'); return `<button class="day" data-day="${d}" aria-pressed="${st.date === d}"><span>${wd[x.getUTCDay()]}</span><b>${x.getUTCDate()}</b></button>`; }).join('')}</div>
        <div class="label mt2">Цаг</div><div class="slots" id="slots" role="group" aria-label="Сул цаг">${skeleton(1)}</div>
        <p class="hint">Цагаа одоо сонгохгүй бол техникч тантай холбогдож товлоно.</p>${foot(true)}</div>`;
      $$('[data-m]', w).forEach((b) => { b.onclick = () => { if (b.disabled) return; st.service_mode = b.dataset.m; $$('[data-m]', w).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }; });
      $$('[data-day]', w).forEach((b) => { b.onclick = () => { st.date = b.dataset.day; st.hour = null; $$('[data-day]', w).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); slots(); }; });
      async function slots() {
        const s = await API.get('/api/slots?date=' + st.date);
        $('#slots').innerHTML = s.slots.length ? s.slots.map((x) => `<button class="slot" data-h="${x.hour}" aria-pressed="${st.hour === x.hour}"><b>${x.label}</b><small>${x.free} сул</small></button>`).join('') : '<p class="muted">Энэ өдөр сул цаг алга</p>';
        $$('[data-h]', w).forEach((b) => { b.onclick = () => { st.hour = Number(b.dataset.h); $$('[data-h]', w).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }; });
      }
      slots();
    } else if (st.step === 4) {
      w.innerHTML = `<div class="wiz-panel"><h2>Мэдээллээ шалгана уу</h2>
        <div class="summary"><div><span>Төхөөрөмж</span><b>${esc(st.device_type)} ${esc(st.brand)}</b></div><div><span>Ангилал</span><b>${esc(L.cat[st.issue_category])}</b></div>
        <div><span>Яаралтай байдал</span><b>${esc(L.urg[st.urgency])}</b></div><div><span>Хэлбэр</span><b>${esc(L.mode[st.service_mode])}</b></div>
        <div><span>Цаг</span><b>${st.hour != null ? `${st.date} · ${String(st.hour).padStart(2, '0')}:00` : 'Техникч товлоно'}</b></div><div><span>Холбоо барих</span><b>${esc(API.user.phone || API.user.email)}</b></div>
        <div class="full"><span>Тайлбар</span><b>${esc(st.description)}</b></div></div>${foot(true, true)}</div>`;
    }
    $('#back') && ($('#back').onclick = () => { st.step--; draw(); });
    $('#next').onclick = async () => {
      if (st.step < 4) { st.step++; draw(); return; }
      $('#next').disabled = true;
      try {
        const r = await API.post('/api/requests', { device_type: st.device_type, brand: st.brand, issue_category: st.issue_category, urgency: st.urgency, description: st.description, service_mode: st.service_mode, date: st.hour != null ? st.date : undefined, hour: st.hour != null ? st.hour : undefined });
        $('#wp').innerHTML = '';
        w.innerHTML = `<div class="success"><div class="check-anim"><svg class="i" viewBox="0 0 24 24">${IC.check}</svg></div><h2>Хүсэлт #${r.id} илгээгдлээ!</h2>
          <p class="muted">Техникч оношилгоо хийгээд үнийн санал илгээх бөгөөд энэ тухай "Миний хүсэлтүүд" хэсэгт мэдэгдэнэ.</p>
          <div class="chips center"><a class="btn primary" href="#/requests/${r.id}">Хүсэлтээ харах</a><a class="btn" href="#/requests">Бүх хүсэлт</a></div></div>`;
      } catch (x) { $('#err').innerHTML = ic('alert') + esc(x.message); $('#next').disabled = false; }
    };
    $('#wz').focus?.();
  }
  draw();
};

Views.requestDetail = async (main, id) => {
  main.innerHTML = skeleton(3);
  const r = await API.get('/api/requests/' + id);
  const staff = API.user.role !== 'customer';
  const back = staff ? '#/staff/requests' : '#/requests';
  main.innerHTML = `<div class="page-h"><div><div class="crumbs"><a href="${back}">${staff ? 'Хүсэлтүүд' : 'Миний хүсэлтүүд'}</a>${ic('chevR')}#${r.id}</div>
      <h1>${esc(r.device_type)} ${esc(r.brand || '')}</h1><p>#${r.id} · ${esc(L.cat[r.issue_category])} · ${ago(r.created_at)} илгээсэн</p></div>${badge(r.status)}</div>
    <section class="card">${timeline(r.status)}</section>
    <div class="grid g-side mt2">
      <section class="card"><div class="card-h"><h2>Дэлгэрэнгүй</h2>${staff ? `<span class="score ${r.priority_score >= 70 ? 'hi' : r.priority_score >= 40 ? 'mid' : ''}">Оноо ${r.priority_score}/100</span>` : ''}</div>
        <div class="kv"><div><span>Харилцагч</span><b>${esc(r.customer_name)}${r.org_name ? ' · ' + esc(r.org_name) : ''}</b></div><div><span>Утас</span><b>${esc(r.customer_phone || '—')}</b></div>
        <div><span>Хэлбэр</span><b>${esc(L.mode[r.service_mode])}</b></div><div><span>Яаралтай байдал</span><b>${urgTag(r.urgency)}</b></div>
        <div><span>Товлосон цаг</span><b>${localTime(r.appointment_at)}</b></div><div><span>Техникч</span><b>${esc(r.technician_name || 'Оноогоогүй')}</b></div></div>
        <h3 class="mt2">Асуудлын тайлбар</h3><p class="quote-box">${esc(r.description)}</p>
        ${r.parts.length ? `<h3 class="mt2">Ашигласан сэлбэг</h3>${r.parts.map((p) => `<div class="price"><span>${esc(p.name)} × ${p.qty}</span><b>${money(p.unit_price * p.qty)}</b></div>`).join('')}` : ''}</section>
      <aside class="card" id="quoteBox"><h2>${ic('coins')} Үнийн санал</h2>
        ${r.quote ? `<div class="price"><span>Ажлын хөлс</span><b>${money(r.quote.labour_cost)}</b></div><div class="price"><span>Сэлбэг</span><b>${money(r.quote.parts_cost)}</b></div>
          <div class="price total"><span>Нийт</span><span>${money(r.quote.total)}</span></div>${r.quote.note ? `<p class="muted small">${ic('file')} ${esc(r.quote.note)}</p>` : ''}
          <span class="badge plain ${r.quote.status === 'accepted' ? 's-completed' : r.quote.status === 'declined' ? 's-declined' : 's-quoted'}">${{ pending: 'Таны хариуг хүлээж байна', accepted: 'Зөвшөөрсөн', declined: 'Татгалзсан' }[r.quote.status]}</span>`
          : empty('clock', 'Үнийн санал хүлээгдэж байна', 'Техникч оношилсны дараа энд үнийн санал гарна.')}
        ${!staff && r.quote && r.quote.status === 'pending' ? `<div class="grid g2 mt2"><button class="btn primary" id="acc">${ic('check')} Зөвшөөрөх</button><button class="btn" id="dec">${ic('x')} Татгалзах</button></div>` : ''}
        ${!staff && ['new', 'quoted', 'accepted', 'scheduled'].includes(r.status) ? `<button class="btn ghost block mt" id="cancel">Хүсэлтээ цуцлах</button>` : ''}</aside>
    </div><div id="staffBox"></div>`;
  const reload = () => Views.requestDetail(main, id);
  if ($('#acc')) {
    $('#acc').onclick = async () => { if (await modal({ title: 'Үнийн саналыг зөвшөөрөх үү?', body: `<p>Нийт <b>${money(r.quote.total)}</b>-өөр засвар хийхийг зөвшөөрч байна.</p>`, ok: 'Зөвшөөрөх' })) { await API.post(`/api/requests/${r.id}/quote/respond`, { decision: 'accepted' }); toast('Үнийн саналыг зөвшөөрлөө'); reload(); } };
    $('#dec').onclick = async () => { if (await modal({ title: 'Татгалзах уу?', body: '<p>Үнийн саналаас татгалзвал хүсэлт хаагдана.</p>', ok: 'Татгалзах', danger: true })) { await API.post(`/api/requests/${r.id}/quote/respond`, { decision: 'declined' }); toast('Татгалзлаа'); reload(); } };
  }
  if ($('#cancel')) $('#cancel').onclick = async () => { if (await modal({ title: `Хүсэлт #${r.id}-ийг цуцлах уу?`, body: '<p>Цуцалсан хүсэлтийг сэргээх боломжгүй.</p>', ok: 'Цуцлах', danger: true })) { try { await API.post(`/api/requests/${r.id}/cancel`); toast('Хүсэлт цуцлагдлаа'); reload(); } catch (x) { toast(x.message, 'bad'); } } };
  if (staff) Staff.requestTools($('#staffBox'), r, reload);
};

Views.kb = async (main) => {
  const all = await API.get('/api/kb');
  const cnt = (c) => all.filter((a) => !c || a.category === c).length;
  main.innerHTML = `<div class="page-h"><div><h1>Мэдлэгийн сан</h1><p>${all.length} заавар · өөрөө засах алхам алхмаар тайлбар</p></div><a class="btn primary" href="#/diagnose">${ic('steth')} Алхам алхмаар оношлох</a></div>
    <div class="card"><div class="input-ico">${ic('search')}<label for="q" class="sr">Хайх</label><input id="q" placeholder="Хайх: Wi-Fi, удаан, асахгүй, принтер…" autocomplete="off"></div>
      <div class="chips mt" role="group" aria-label="Ангилал">${[['', 'Бүгд'], ['hardware', 'Тоног төхөөрөмж'], ['software', 'Програм хангамж'], ['network', 'Сүлжээ']].map(([k, v]) => `<button class="chip" data-c="${k}" aria-pressed="${k === ''}">${k ? ic(L.catIcon[k]) : ic('grid')} ${v} <span class="n">${cnt(k)}</span></button>`).join('')}</div></div>
    <p class="muted small mt2" id="rc" aria-live="polite"></p><div id="res" class="grid g3"></div>`;
  let cat = ''; const q = $('#q'); q.value = sessionStorage.getItem('kbq') || ''; sessionStorage.removeItem('kbq');
  const run = async () => {
    const list = await API.get(`/api/kb?q=${encodeURIComponent(q.value.trim())}&category=${cat}`);
    $('#rc').textContent = `${list.length} илэрц`;
    $('#res').innerHTML = list.length ? list.map(kbCard).join('') : `<div class="card full">${empty('search', 'Илэрц олдсонгүй', 'Өөр үгээр хайх эсвэл засварын хүсэлт илгээнэ үү.', '<a class="btn primary" href="#/requests/new">Засварын хүсэлт илгээх</a>')}</div>`;
  };
  q.oninput = debounce(run, 220);
  $$('[data-c]', main).forEach((b) => { b.onclick = () => { cat = b.dataset.c; $$('[data-c]', main).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run(); }; });
  run();
};

Views.article = async (main, id) => {
  const a = await API.get('/api/kb/' + id);
  const related = (await API.get('/api/kb?category=' + a.category)).filter((x) => x.id !== a.id).slice(0, 3);
  const steps = a.steps.split('\n');
  main.innerHTML = `<div class="crumbs"><a href="#/kb">Мэдлэгийн сан</a>${ic('chevR')}${esc(L.cat[a.category])}</div>
    <div class="grid g-side"><article class="card">
      <div class="flex-row gap"><div class="ico-box">${ic(L.catIcon[a.category])}</div><div><h1>${esc(a.title)}</h1><span class="diff ${a.difficulty}">${esc(L.diff[a.difficulty])}</span> <span class="muted small">${ic('eye')} ${a.views} үзэлт</span></div></div>
      <div class="alert info mt2">${ic('alert')}<div><b>Шинж тэмдэг:</b> ${esc(a.symptoms)}</div></div>
      <div class="card-h"><h2>Засах алхмууд</h2><span class="muted small" id="pc">0/${steps.length} хийсэн</span></div>
      <div class="mini-prog"><i id="pb" data-w="0%"></i></div>
      <ol class="checklist mt" aria-label="Алхмууд">${steps.map((s, i) => `<li tabindex="0" role="checkbox" aria-checked="false"><span class="n">${i + 1}</span><span class="tx">${esc(s)}</span></li>`).join('')}</ol>
      <div class="card soft mt2" id="fb"><b>Энэ заавар тус болсон уу?</b><div class="chips mt"><button class="chip" data-h="1">${ic('thumb')} Тийм, шийдэгдлээ</button><button class="chip" data-h="0">${ic('thumbD')} Үгүй</button></div></div>
    </article>
    <aside><div class="card"><h2>Шийдэгдэхгүй байна уу?</h2><p class="muted small">Манай техникч оношилж засна. Хүсэлт илгээхэд 2 минут.</p><a class="btn primary block" href="#/requests/new">${ic('wrench')} Засварын хүсэлт илгээх</a></div>
      ${related.length ? `<div class="card"><h2>Холбоотой заавар</h2>${related.map((x) => `<a class="rel" href="#/kb/${x.id}">${ic('book')} ${esc(x.title)}</a>`).join('')}</div>` : ''}</aside></div>`;
  const lis = $$('.checklist li', main);
  const upd = () => { const d = lis.filter((l) => l.classList.contains('done')).length; $('#pc').textContent = `${d}/${lis.length} хийсэн`; $('#pb').style.width = (d / lis.length * 100) + '%'; };
  lis.forEach((li) => { const t = () => { li.classList.toggle('done'); li.setAttribute('aria-checked', String(li.classList.contains('done'))); upd(); }; li.onclick = t; li.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); t(); } }; });
  $$('#fb [data-h]').forEach((b) => { b.onclick = async () => {
    await API.post(`/api/kb/${a.id}/feedback`, { helpful: b.dataset.h === '1' });
    $('#fb').innerHTML = b.dataset.h === '1' ? `<b class="up">${ic('check')} Баярлалаа! Таны үнэлгээ бүртгэгдлээ.</b>` : `<b>Баярлалаа.</b> <a href="#/requests/new">Мэргэжилтэнд хандах →</a>`;
  }; });
};

Views.diagnose = async (main) => {
  const path = []; const answers = [];
  main.innerHTML = `<div class="diag"><div class="page-h"><div><h1>${ic('steth')} Асуудлаа оношлох</h1><p>Хэдэн энгийн асуултад хариулаад тохирох зааврыг олоорой</p></div></div>
    <section class="card"><div class="mini-prog"><i id="dp" data-w="5%"></i></div><div id="d" aria-live="polite"></div></section></div>`;
  applyDyn(main);
  async function show(nodeId) {
    const n = await API.get('/api/diagnose/' + nodeId); const d = $('#d');
    if (n.question) {
      $('#dp').style.width = Math.min(90, 8 + path.length * 14) + '%';
      d.innerHTML = `<div class="wiz-panel"><p class="muted small mt">Асуулт ${path.length + 1}</p><p class="q">${esc(n.question)}</p>
        <div class="yn"><button class="yes" id="y">${ic('check')} Тийм</button><button class="no" id="n">${ic('x')} Үгүй</button></div>
        <div class="flex-row between mt2">${path.length ? `<button class="btn ghost sm" id="b">${ic('chevL')} Өмнөх асуулт</button>` : '<span></span>'}<span class="muted small">Хариулт: ${answers.length}</span></div>
        ${answers.length ? `<div class="trail">${answers.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}</div>`;
      $('#y').onclick = () => { path.push(nodeId); answers.push(n.question.replace('?', '') + ': Тийм'); show(n.yes_id); };
      $('#n').onclick = () => { path.push(nodeId); answers.push(n.question.replace('?', '') + ': Үгүй'); show(n.no_id); };
      if ($('#b')) $('#b').onclick = () => { answers.pop(); show(path.pop()); };
      $('#y').focus();
    } else {
      $('#dp').style.width = '100%';
      d.innerHTML = `<div class="success"><div class="check-anim"><svg class="i" viewBox="0 0 24 24">${IC.check}</svg></div><h2>Дүгнэлт</h2><p class="lead">${esc(n.advice)}</p>
        <div class="chips center">${n.article ? `<a class="btn primary" href="#/kb/${n.article.id}">${ic('book')} ${esc(n.article.title)}</a>` : ''}<a class="btn" href="#/requests/new">${ic('wrench')} Засварын хүсэлт</a><button class="btn ghost" id="r">${ic('refresh')} Дахин эхлэх</button></div>
        <div class="trail center">${answers.map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>`;
      $('#r').onclick = () => { path.length = 0; answers.length = 0; show(1); };
    }
  }
  show(1);
};
