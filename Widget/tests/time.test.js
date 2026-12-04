const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../miniprogram/utils/time');
const { at } = require('./helpers');

test('一天从起床前两小时开始（默认起床 07:30 → 05:30）', () => {
  T.setWake();
  assert.equal(T.getDayStart(), 330);
  assert.equal(T.dayKey(at(2026, 12, 3, 5, 29)), '2026-12-02');
  assert.equal(T.dayKey(at(2026, 12, 3, 5, 30)), '2026-12-03');
  assert.equal(T.dayKey(at(2026, 1, 1, 0, 30)), '2025-12-31');
});

test('起床晚的人，一天的起点跟着往后；熬夜到凌晨还算前一天', () => {
  T.setWake('10:00');
  assert.equal(T.getDayStart(), 480);
  assert.equal(T.dayKey(at(2026, 12, 3, 7, 59)), '2026-12-02');
  assert.equal(T.dayKey(at(2026, 12, 3, 8, 0)), '2026-12-03');
  T.setWake('01:00');
  assert.equal(T.getDayStart(), 180, '最早 03:00');
  T.setWake();
});

test('addDays / diffDays 跨月跨年', () => {
  assert.equal(T.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(T.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(T.diffDays('2026-12-02', '2026-12-30'), 28);
});

test('period：没填作息时用预设（入睡 23:30）', () => {
  assert.equal(T.period(at(2026, 12, 2, 7, 0)), 'morning');
  assert.equal(T.period(at(2026, 12, 2, 11, 0)), 'other');
  assert.equal(T.period(at(2026, 12, 2, 21, 29)), 'other');
  assert.equal(T.period(at(2026, 12, 2, 21, 30)), 'night');
  assert.equal(T.period(at(2026, 12, 3, 0, 29)), 'night');
  assert.equal(T.period(at(2026, 12, 3, 0, 30)), 'late');
  assert.equal(T.period(at(2026, 12, 3, 4, 59)), 'late');
});

test('period：晚睡型作息', () => {
  const p = { wake: '09:00', bed: '01:30' };
  assert.equal(T.period(at(2026, 12, 2, 8, 30), p), 'morning');
  assert.equal(T.period(at(2026, 12, 2, 11, 59), p), 'morning');
  assert.equal(T.period(at(2026, 12, 2, 12, 0), p), 'other');
  assert.equal(T.period(at(2026, 12, 2, 22, 0), p), 'other');
  assert.equal(T.period(at(2026, 12, 2, 23, 30), p), 'night');
  assert.equal(T.period(at(2026, 12, 3, 2, 30), p), 'late');
});

test('预设提醒时间＝起床后 15 分、入睡前 30 分', () => {
  assert.deepEqual(T.defaultReminderTimes({}), { morning: '07:45', night: '23:00' });
  assert.deepEqual(T.defaultReminderTimes({ wake: '06:50', bed: '00:10' }), { morning: '07:05', night: '23:40' });
});
