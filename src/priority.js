// Ажлын ач холбогдлын оноо (0–100) ба өдрийн хуваарийн алгоритм

const URGENCY_WEIGHT = { low: 10, medium: 25, high: 40, critical: 55 };

/**
 * Хүсэлтийн ач холбогдлын оноог тооцно.
 *  оноо = яаралтай байдал + байгууллага (+15) + газар дээр (+5) + хүлээсэн хугацаа (цаг*0.5, дээд тал 25)
 */
function priorityScore(req, now = new Date()) {
  const base = URGENCY_WEIGHT[req.urgency] ?? URGENCY_WEIGHT.medium;
  const org = req.account_type === 'organization' ? 15 : 0;
  const onsite = req.service_mode === 'onsite' ? 5 : 0;
  const created = new Date(String(req.created_at).replace(' ', 'T') + (String(req.created_at).endsWith('Z') ? '' : 'Z'));
  const hours = Math.max(0, (now - created) / 3600000);
  const waiting = Math.min(25, Math.floor(hours * 0.5));
  return Math.min(100, base + org + onsite + waiting);
}

/** Ажлын цаг: 09:00–17:00 (Улаанбаатарын цаг), нэг цаг тутам */
const WORK_HOURS = [9, 10, 11, 12, 13, 14, 15, 16];

/**
 * Тухайн өдрийн сул цагуудыг буцаана.
 * Нэг цагт хамгийн ихдээ techCount ажил товлогдоно.
 */
function availableSlots(db, dateStr, techCount) {
  const rows = db.prepare(`SELECT appointment_at a FROM service_requests
     WHERE appointment_at LIKE ? AND status NOT IN ('cancelled','declined')`).all(utcDayPrefixes(dateStr));
  const booked = {};
  rows.forEach((r) => { const h = toLocalHour(r.a); booked[h] = (booked[h] || 0) + 1; });
  return WORK_HOURS.map((h) => ({ hour: h, label: `${String(h).padStart(2, '0')}:00`, free: Math.max(0, techCount - (booked[h] || 0)) }))
    .filter((s) => s.free > 0);
}
// Улаанбаатарын 09:00–17:00 нь UTC-ээр мөн өдрийн 01:00–09:00
function utcDayPrefixes(dateStr) { return `${dateStr}%`; }
function toLocalHour(utc) { return (Number(String(utc).slice(11, 13)) + 8) % 24; }
function localToUtc(dateStr, hour) { return `${dateStr} ${String(hour - 8).padStart(2, '0')}:00:00`; }

/**
 * Өдрийн хуваарь: тухайн өдрийн ажлуудыг ач холбогдлоор эрэмбэлж,
 * хуваарилагдаагүй ажлыг хамгийн бага ачаалалтай техникчид оноох санал гаргана.
 */
function planDay(jobs, technicians) {
  const load = Object.fromEntries(technicians.map((t) => [t.id, 0]));
  jobs.forEach((j) => { if (j.technician_id && load[j.technician_id] !== undefined) load[j.technician_id]++; });
  const sorted = [...jobs].sort((a, b) => b.priority_score - a.priority_score || String(a.appointment_at).localeCompare(String(b.appointment_at)));
  return sorted.map((j) => {
    if (j.technician_id || technicians.length === 0) return { ...j, suggested_technician_id: j.technician_id };
    const best = technicians.reduce((m, t) => (load[t.id] < load[m.id] ? t : m), technicians[0]);
    load[best.id]++;
    return { ...j, suggested_technician_id: best.id };
  });
}

module.exports = { priorityScore, availableSlots, planDay, localToUtc, toLocalHour, WORK_HOURS, URGENCY_WEIGHT };
