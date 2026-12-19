// Нэгжийн тест: ач холбогдлын алгоритм ба хуваарь
const { priorityScore, planDay, localToUtc, toLocalHour } = require('../src/priority');
const NOW = new Date('2026-12-19T04:00:00Z');

describe('priorityScore', () => {
  test('UTC-01 Яаралтай + байгууллага + газар дээр = 75 (шинэ хүсэлт)', () => {
    expect(priorityScore({ urgency: 'critical', account_type: 'organization', service_mode: 'onsite', created_at: '2026-12-19 04:00:00' }, NOW)).toBe(75);
  });
  test('UTC-02 Бага ач холбогдолтой хувь хэрэглэгч = 10', () => {
    expect(priorityScore({ urgency: 'low', account_type: 'individual', service_mode: 'dropoff', created_at: '2026-12-19 04:00:00' }, NOW)).toBe(10);
  });
  test('UTC-03 Хүлээсэн хугацааны оноо 25-аас хэтрэхгүй', () => {
    expect(priorityScore({ urgency: 'low', account_type: 'individual', service_mode: 'dropoff', created_at: '2026-12-01 00:00:00' }, NOW)).toBe(35);
  });
  test('UTC-04 Нийт оноо 100-аас хэтрэхгүй', () => {
    expect(priorityScore({ urgency: 'critical', account_type: 'organization', service_mode: 'onsite', created_at: '2026-11-01 00:00:00' }, NOW)).toBe(100);
  });
  test('UTC-05 Тодорхойгүй яаралтай байдал "дунд" гэж тооцогдоно', () => {
    expect(priorityScore({ urgency: 'xxx', account_type: 'individual', service_mode: 'dropoff', created_at: '2026-12-19 04:00:00' }, NOW)).toBe(25);
  });
});

describe('planDay', () => {
  const techs = [{ id: 1, name: 'A' }, { id: 2, name: 'B' }];
  test('UTC-06 Ажлууд оноогоор буурах дарааллаар эрэмбэлэгдэнэ', () => {
    const r = planDay([{ id: 1, priority_score: 20 }, { id: 2, priority_score: 90 }, { id: 3, priority_score: 50 }], techs);
    expect(r.map((j) => j.id)).toEqual([2, 3, 1]);
  });
  test('UTC-07 Оноогоогүй ажлыг хамгийн бага ачаалалтай техникчид санал болгоно', () => {
    const r = planDay([{ id: 1, priority_score: 90, technician_id: 1 }, { id: 2, priority_score: 50 }], techs);
    expect(r.find((j) => j.id === 2).suggested_technician_id).toBe(2);
  });
  test('UTC-08 Техникч байхгүй үед алдаа гаргахгүй', () => {
    expect(() => planDay([{ id: 1, priority_score: 10 }], [])).not.toThrow();
  });
});

describe('цагийн хувиргалт', () => {
  test('UTC-09 Улаанбаатарын 09:00 нь UTC 01:00', () => {
    expect(localToUtc('2026-12-20', 9)).toBe('2026-12-20 01:00:00');
    expect(toLocalHour('2026-12-20 01:00:00')).toBe(9);
  });
});
