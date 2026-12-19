// Жишээ өгөгдөл: туршилт болон үзүүлэнд зориулсан
const bcrypt = require('bcryptjs');
const { priorityScore } = require('./priority');

const KB = [
  ['Компьютер асахгүй байна', 'hardware', 'Тэжээлийн товч дарахад гэрэл асахгүй, сэнс эргэхгүй', 'Цахилгааны залгуур, сунгалтын утсыг шалгана.\nӨөр розеткэнд залгаж үзнэ.\nЗөөврийн компьютер бол цэнэглэгчийг 30 минут залгаад дахин оролдоно.\nТэжээлийн блокийн ар талын унтраалга (I/O) асаалттай эсэхийг шалгана.\nАсахгүй хэвээр бол тэжээлийн блок эсвэл эх хавтан гэмтсэн байж болзошгүй тул засварт хандана.', 'easy'],
  ['Компьютер хэт халж унтраад байна', 'hardware', 'Сэнс чанга дуугарах, их ачаалалтай үед гэнэт унтрах', 'Агааржуулалтын нүхийг тоосноос цэвэрлэнэ (шахсан агаар).\nЗөөврийн компьютерийг зөөлөн гадаргуу дээр биш, хатуу ширээн дээр тавина.\nTask Manager-ээр их ачаалал үүсгэж буй програмыг шалгана.\nДулаан дамжуулах пастыг 2–3 жил тутамд солих шаардлагатай (мэргэжилтэн).', 'medium'],
  ['Дэлгэц дээр дүрс гарахгүй', 'hardware', 'Компьютер асаж байгаа ч дэлгэц хар', 'Дэлгэцийн кабель (HDMI/DP) хоёр талдаа сайн залгагдсан эсэхийг шалгана.\nДэлгэцийн оролтын эх үүсвэр (Input/Source) зөв эсэхийг шалгана.\nӨөр кабель, өөр дэлгэцээр туршина.\nСалангид видео карттай бол кабелийг эх хавтангийн биш, видео картын порт руу залгана.', 'easy'],
  ['Гар эсвэл хулгана ажиллахгүй', 'hardware', 'Товч дарахад хариу өгөхгүй', 'USB-г өөр порт руу залгана.\nУтасгүй бол батерейг солих, хүлээн авагчийг дахин залгана.\nBluetooth бол тохиргооноос устгаад дахин холбоно.\nӨөр компьютерт туршиж гэмтэл төхөөрөмжид байгаа эсэхийг тогтооно.', 'easy'],
  ['Компьютер маш удаан ажиллаж байна', 'software', 'Програм нээхэд удаан, гацах', 'Task Manager → Startup хэсгээс шаардлагагүй програмыг идэвхгүй болгоно.\nДискний сул зай 15%-аас дээш байгаа эсэхийг шалгана.\nWindows Update болон драйверуудыг шинэчилнэ.\nВирусны шалгалт хийнэ.\nHDD-тэй бол SSD-ээр солих нь хурдыг эрс сайжруулна.', 'easy'],
  ['Windows ачаалахгүй, цэнхэр дэлгэц гарна', 'software', 'Асаахад алдааны код бүхий цэнхэр дэлгэц (BSOD)', 'Алдааны кодыг тэмдэглэж авна.\nСүүлд суулгасан програм, төхөөрөмжийг салгана.\nF8 эсвэл Shift+Restart-аар Safe Mode-д орж үзнэ.\nStartup Repair ажиллуулна.\nДавтагдвал санах ой (RAM) эсвэл дискний гэмтэл байж болох тул засварт хандана.', 'hard'],
  ['Вирус, хортой програмын шинж тэмдэг', 'software', 'Хүсээгүй зар, хөтчийн нүүр хуудас өөрчлөгдөх, файл шифрлэгдэх', 'Интернэтээс салгана.\nWindows Security-ээр бүрэн шалгалт (Full scan) хийнэ.\nХөтчийн танихгүй өргөтгөлүүдийг устгана.\nФайл шифрлэгдсэн бол төлбөр бүү төл, засварт нэн даруй хандана.\nНууц үгээ өөр төхөөрөмжөөс солино.', 'medium'],
  ['Принтер хэвлэхгүй байна', 'software', 'Хэвлэх дараалалд гацах, Offline гэж харагдах', 'Принтер асаалттай, цаас, хортой эсэхийг шалгана.\nSettings → Printers хэсгээс дарааллыг цэвэрлэнэ.\nPrint Spooler үйлчилгээг дахин эхлүүлнэ.\nДрайверыг үйлдвэрлэгчийн сайтаас дахин суулгана.', 'easy'],
  ['Wi-Fi холбогдохгүй байна', 'network', 'Сүлжээ харагдах ч холбогдохгүй эсвэл интернэтгүй', 'Роутерийг 30 секунд унтрааж асаана.\nКомпьютер дээр сүлжээг "Forget" хийгээд дахин нууц үгээ оруулна.\nБусад төхөөрөмж интернэттэй эсэхийг шалгана — байхгүй бол үйлчилгээ үзүүлэгчдээ хандана.\nNetwork troubleshooter ажиллуулна.', 'easy'],
  ['Интернэт маш удаан', 'network', 'Хуудас удаан ачаалагдах, видео гацах', 'Хурдны тест (speedtest) хийж гэрээний хурдтай харьцуулна.\nРоутерт ойртож эсвэл кабелиар холбогдож үзнэ.\nАрын татаж авалт, шинэчлэлтийг шалгана.\nРоутерийн программ хангамжийг шинэчилнэ.', 'easy'],
  ['Файл санамсаргүй устгасан', 'software', 'Чухал файл алга болсон', 'Recycle Bin-ийг шалгана.\nДискэнд шинэ зүйл бичихээ даруй зогсооно — дарж бичигдвэл сэргээх боломжгүй болно.\nOneDrive/Google Drive-ын хувилбарын түүхийг шалгана.\nЧухал өгөгдөл бол өөрөө сэргээх програм бүү туршиж, мэргэжилтэнд хандана.', 'medium'],
  ['Зөөврийн компьютерийн батерей хурдан дуусна', 'hardware', 'Цэнэг 1–2 цагт дуусах', 'Settings → Battery хэсгээс их цэнэг зарцуулж буй програмыг шалгана.\nДэлгэцийн гэрэлтүүлгийг бууруулна.\nBattery report (powercfg /batteryreport) гаргаж батерейн элэгдлийг шалгана.\nБагтаамж 60%-аас доош бол батерей солих шаардлагатай.', 'easy'],
];

// Оношлогооны шийдвэрийн мод: id, асуулт, тийм, үгүй, нийтлэл, зөвлөгөө
const TREE = [
  [1, 'Компьютер асаж байна уу (гэрэл, сэнсний чимээ)?', 2, 10, null, null],
  [2, 'Дэлгэц дээр дүрс гарч байна уу?', 3, 11, null, null],
  [3, 'Windows хэвийн ачаалж байна уу?', 4, 12, null, null],
  [4, 'Интернэт/сүлжээтэй холбоотой асуудал уу?', 13, 5, null, null],
  [5, 'Компьютер удааширсан эсвэл гацаж байна уу?', 14, 6, null, null],
  [6, 'Хүсээгүй зар, танихгүй програм гарч ирж байна уу?', 15, 7, null, null],
  [7, 'Принтер, гар, хулгана зэрэг гадаад төхөөрөмжийн асуудал уу?', 16, 17, null, null],
  [10, null, null, null, 1, 'Тэжээлийн асуудал байх магадлалтай.'],
  [11, null, null, null, 3, 'Дэлгэц эсвэл кабелийн асуудал байх магадлалтай.'],
  [12, null, null, null, 6, 'Үйлдлийн системийн ачаалалтын алдаа байх магадлалтай.'],
  [13, null, null, null, 9, 'Сүлжээний холболтын асуудал.'],
  [14, null, null, null, 5, 'Гүйцэтгэлийн асуудал.'],
  [15, null, null, null, 7, 'Хортой програм байх магадлалтай.'],
  [16, null, null, null, 4, 'Гадаад төхөөрөмжийн асуудал.'],
  [17, null, null, null, null, 'Асуудлыг тодорхойлж чадсангүй. Засварын хүсэлт илгээвэл мэргэжилтэн оношилно.'],
];

const PARTS = [
  ['RAM-DDR4-8', 'DDR4 8GB санах ой', 'Санах ой', 12, 4, 65000, 'A1'],
  ['RAM-DDR4-16', 'DDR4 16GB санах ой', 'Санах ой', 6, 3, 120000, 'A1'],
  ['SSD-256', 'SSD 256GB SATA', 'Диск', 9, 3, 85000, 'A2'],
  ['SSD-512', 'SSD 512GB NVMe', 'Диск', 5, 3, 150000, 'A2'],
  ['HDD-1T', 'HDD 1TB 3.5"', 'Диск', 4, 2, 130000, 'A2'],
  ['PSU-500', 'Тэжээлийн блок 500W', 'Тэжээл', 3, 2, 140000, 'B1'],
  ['PSU-650', 'Тэжээлийн блок 650W', 'Тэжээл', 2, 2, 190000, 'B1'],
  ['CHG-USBC-65', 'USB-C цэнэглэгч 65W', 'Тэжээл', 7, 3, 75000, 'B2'],
  ['BAT-LEN-T480', 'Lenovo T480 батерей', 'Батерей', 2, 2, 160000, 'B2'],
  ['BAT-DELL-5590', 'Dell Latitude 5590 батерей', 'Батерей', 1, 2, 170000, 'B2'],
  ['FAN-CPU-STD', 'CPU хөргүүр (стандарт)', 'Хөргөлт', 8, 3, 35000, 'C1'],
  ['PASTE-TH', 'Дулаан дамжуулах паст', 'Хөргөлт', 20, 5, 12000, 'C1'],
  ['KB-USB', 'USB гар', 'Гадаад төхөөрөмж', 10, 4, 25000, 'C2'],
  ['MS-USB', 'USB хулгана', 'Гадаад төхөөрөмж', 14, 4, 18000, 'C2'],
  ['CBL-HDMI', 'HDMI кабель 1.5м', 'Кабель', 18, 5, 9000, 'C3'],
  ['CBL-PWR', 'Тэжээлийн кабель', 'Кабель', 15, 5, 7000, 'C3'],
  ['SCR-156-FHD', '15.6" FHD дэлгэц (зөөврийн)', 'Дэлгэц', 3, 2, 260000, 'D1'],
  ['SCR-140-FHD', '14" FHD дэлгэц (зөөврийн)', 'Дэлгэц', 2, 2, 240000, 'D1'],
  ['KB-LAP-HP', 'HP зөөврийн компьютерийн гар', 'Гар', 3, 2, 70000, 'D2'],
  ['WIFI-AX', 'Wi-Fi 6 карт', 'Сүлжээ', 6, 2, 55000, 'D3'],
  ['RTR-AX1500', 'Wi-Fi роутер AX1500', 'Сүлжээ', 4, 2, 145000, 'D3'],
  ['CMOS-2032', 'CMOS батерей CR2032', 'Батерей', 25, 10, 3000, 'C1'],
  ['GPU-GT1030', 'Видео карт GT 1030', 'Видео карт', 1, 1, 320000, 'E1'],
  ['WIN-11-PRO', 'Windows 11 Pro лиценз', 'Програм хангамж', 10, 3, 290000, 'Офис'],
  ['AV-1Y', 'Антивирус 1 жилийн лиценз', 'Програм хангамж', 30, 10, 45000, 'Офис'],
];

// Тогтмол санамсаргүй тоо (үр дүн давтагдах)
function rng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

function seed(db, opts = {}) {
  const count = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (count > 0) return false;
  const rand = rng(42);
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const hash = bcrypt.hashSync('Demo1234!', 8);

  const insUser = db.prepare(`INSERT INTO users (name,email,password_hash,phone,role,account_type,org_name,address,created_at)
    VALUES (?,?,?,?,?,?,?,?,?)`);
  const tx = db.transaction(() => {
    insUser.run('Админ Болд', 'admin@dern.mn', hash, '99110001', 'admin', 'individual', null, 'Дархан', '2026-09-01 09:00:00');
    const techs = [
      ['Техникч Ганбат', 'ganbat@dern.mn'], ['Техникч Сарнай', 'sarnai@dern.mn'], ['Техникч Тэмүүлэн', 'temuulen@dern.mn'],
    ].map(([n, e], i) => insUser.run(n, e, hash, '9911010' + i, 'technician', 'individual', null, 'Дархан', '2026-09-01 09:00:00').lastInsertRowid);

    const customers = [];
    const indiv = ['Бат-Эрдэнэ', 'Оюунчимэг', 'Тэмүүжин', 'Номин', 'Ганзориг', 'Сэлэнгэ', 'Энхжин', 'Мөнхбат', 'Анужин', 'Дөлгөөн', 'Хулан', 'Билгүүн'];
    indiv.forEach((n, i) => customers.push({ id: insUser.run(n, `user${i + 1}@mail.mn`, hash, '8800' + String(1000 + i), 'customer', 'individual', null, 'Дархан', '2026-09-10 10:00:00').lastInsertRowid, org: false }));
    const orgs = ['Дархан Эмнэлэг', 'Сэлэнгэ Логистик', 'Номт Сургууль', 'Хангай Банк салбар', 'Эрдэм Хэвлэл', 'Тэнгэр Зочид буудал'];
    orgs.forEach((n, i) => customers.push({ id: insUser.run('IT менежер', `it@org${i + 1}.mn`, hash, '7000' + String(1000 + i), 'customer', 'organization', n, 'Дархан', '2026-09-10 10:00:00').lastInsertRowid, org: true }));
    // Үзүүлэнд зориулсан тогтмол хэрэглэгчид
    customers.push({ id: insUser.run('Жишээ Хэрэглэгч', 'demo@dern.mn', hash, '88001234', 'customer', 'individual', null, 'Дархан, 12-р баг', '2026-10-01 10:00:00').lastInsertRowid, org: false });

    const insPart = db.prepare('INSERT INTO parts (sku,name,category,quantity,min_quantity,unit_price,location) VALUES (?,?,?,?,?,?,?)');
    const partIds = PARTS.map((p) => insPart.run(...p).lastInsertRowid);

    const insKb = db.prepare('INSERT INTO kb_articles (title,category,symptoms,steps,difficulty,views) VALUES (?,?,?,?,?,?)');
    KB.forEach((k) => insKb.run(...k, Math.floor(rand() * 300)));
    const insNode = db.prepare('INSERT INTO diagnostic_nodes (id,question,yes_id,no_id,article_id,advice) VALUES (?,?,?,?,?,?)');
    // Навчны зангилааг эхэлж оруулна (гадаад түлхүүрийн шалгалтыг хангахын тулд)
    [...TREE].sort((a, b) => b[0] - a[0]).forEach((n) => insNode.run(...n));

    // Түүхэн хүсэлтүүд: сүүлийн 10 долоо хоног
    const devices = [['Зөөврийн компьютер', ['Lenovo', 'HP', 'Dell', 'Asus', 'Apple']], ['Суурин компьютер', ['Dell', 'HP', 'Угсарсан']], ['Принтер', ['Canon', 'HP', 'Epson']], ['Роутер', ['TP-Link', 'Huawei']]];
    const cats = ['hardware', 'hardware', 'hardware', 'software', 'software', 'network', 'virus', 'data', 'other'];
    const descr = { hardware: 'Асахгүй байна / дэлгэц гэмтсэн', software: 'Windows удаан, алдаа гарна', network: 'Интернэт холбогдохгүй', virus: 'Зар гарч ирээд байна', data: 'Файл устсан, сэргээх', other: 'Ерөнхий үзлэг' };
    const insReq = db.prepare(`INSERT INTO service_requests (customer_id,device_type,brand,issue_category,description,service_mode,urgency,status,technician_id,appointment_at,priority_score,created_at,completed_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const insQuote = db.prepare('INSERT INTO quotes (request_id,labour_cost,parts_cost,total,note,status,created_at) VALUES (?,?,?,?,?,?,?)');
    const insRP = db.prepare('INSERT OR IGNORE INTO request_parts (request_id,part_id,qty) VALUES (?,?,?)');
    const now = opts.now ? new Date(opts.now) : new Date();
    const fmt = (d) => d.toISOString().slice(0, 19).replace('T', ' ');
    for (let i = 0; i < 140; i++) {
      const c = pick(customers);
      const [dev, brands] = pick(devices);
      const cat = dev === 'Роутер' ? 'network' : pick(cats);
      const daysAgo = Math.floor(Math.pow(rand(), 0.8) * 70);
      const created = new Date(now.getTime() - daysAgo * 86400000 - Math.floor(rand() * 8) * 3600000);
      const urg = pick(['low', 'medium', 'medium', 'high', 'critical']);
      const mode = c.org ? 'onsite' : pick(['dropoff', 'dropoff', 'courier']);
      let status; let tech = null; let appt = null; let done = null;
      if (daysAgo > 7) status = rand() < 0.88 ? 'completed' : pick(['declined', 'cancelled']);
      else status = pick(['new', 'quoted', 'accepted', 'scheduled', 'in_progress', 'completed']);
      if (['scheduled', 'in_progress', 'completed', 'accepted'].includes(status)) {
        tech = pick(techs);
        const a = new Date(created.getTime() + (1 + Math.floor(rand() * 3)) * 86400000);
        a.setUTCHours(1 + Math.floor(rand() * 8), 0, 0, 0); // 09:00–17:00 (UTC+8)
        appt = fmt(a);
        if (status === 'completed') done = fmt(new Date(a.getTime() + (2 + Math.floor(rand() * 30)) * 3600000));
      }
      const score = priorityScore({ urgency: urg, account_type: c.org ? 'organization' : 'individual', service_mode: mode, created_at: fmt(created) }, now);
      const rid = insReq.run(c.id, dev, pick(brands), cat, descr[cat], mode, urg, status, tech, appt, score, fmt(created), done).lastInsertRowid;
      if (status !== 'new') {
        const labour = 20000 + Math.floor(rand() * 8) * 10000;
        let parts = 0;
        if (cat === 'hardware' && rand() < 0.8) {
          const pi = Math.floor(rand() * PARTS.length); parts = PARTS[pi][5]; insRP.run(rid, partIds[pi], 1);
        }
        const qs = status === 'quoted' ? 'pending' : status === 'declined' ? 'declined' : 'accepted';
        insQuote.run(rid, labour, parts, labour + parts, 'Оношилгооны дүнд үндэслэсэн үнэ', qs, fmt(new Date(created.getTime() + 3600000)));
      }
    }
    // Ойрын хугацааны идэвхтэй ажлууд (өнөөдөр болон дараагийн 2 өдөр)
    for (let i = 0; i < 22; i++) {
      const c = pick(customers);
      const [dev, brands] = pick(devices);
      const cat = pick(cats);
      const created = new Date(now.getTime() - Math.floor(rand() * 72) * 3600000);
      const urg = pick(['low', 'medium', 'high', 'critical']);
      const mode = c.org ? 'onsite' : pick(['dropoff', 'courier']);
      const status = pick(['new', 'new', 'quoted', 'accepted', 'scheduled', 'scheduled', 'in_progress']);
      let tech = null; let appt = null;
      if (status !== 'new' || rand() < 0.5) {
        const a = new Date(now.getTime() + Math.floor(rand() * 3) * 86400000);
        a.setUTCHours(1 + Math.floor(rand() * 8), 0, 0, 0); appt = fmt(a);
      }
      if (['scheduled', 'in_progress'].includes(status) && rand() < 0.7) tech = pick(techs);
      const score = priorityScore({ urgency: urg, account_type: c.org ? 'organization' : 'individual', service_mode: mode, created_at: fmt(created) }, now);
      const rid = insReq.run(c.id, dev, pick(brands), cat, descr[cat], mode, urg, status, tech, appt, score, fmt(created), null).lastInsertRowid;
      if (status !== 'new') {
        const labour = 20000 + Math.floor(rand() * 8) * 10000;
        insQuote.run(rid, labour, 0, labour, 'Урьдчилсан үнэ', status === 'quoted' ? 'pending' : 'accepted', fmt(created));
      }
    }
  });
  tx();
  return true;
}

module.exports = { seed, KB, PARTS };
