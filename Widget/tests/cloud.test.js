const test = require('node:test');
const assert = require('node:assert/strict');
const lib = require('../cloudfunctions/reminderTick/lib');
const cfg = require('../cloudfunctions/reminderTick/config');

test('北京时间换算（触发器时区 UTC+8）', () => {
  const ts = Date.UTC(2026, 11, 2, 15, 0); // UTC 15:00 → 北京 23:00
  assert.deepEqual(lib.nowCN(ts), { hm: '23:00', date: '2026-12-02' });
  assert.deepEqual(lib.nowCN(Date.UTC(2026, 11, 2, 16, 30)), { hm: '00:30', date: '2026-12-03' });
});

test('到点、有次数、今天没发过才发', () => {
  const slot = { time: '23:00', quota: 1, lastSentDate: '2026-12-01' };
  assert.equal(lib.isDue(slot, '23:00', '2026-12-02'), true);
  assert.equal(lib.isDue(Object.assign({}, slot, { quota: 0 }), '23:00', '2026-12-02'), false);
  assert.equal(lib.isDue(Object.assign({}, slot, { lastSentDate: '2026-12-02' }), '23:00', '2026-12-02'), false);
  assert.equal(lib.isDue(slot, '23:01', '2026-12-02'), false);
});

test('提醒点开直接进计时页；文字不超过 20 个字', () => {
  const m = lib.message('night', { time: '23:00' }, cfg);
  assert.equal(m.page, 'pages/brush/brush?from=reminder&slot=night');
  Object.keys(lib.TEXT).forEach((k) => assert.ok(lib.TEXT[k].length <= 20, k));
  assert.equal(m.data.thing1.value, lib.TEXT.night);
});
