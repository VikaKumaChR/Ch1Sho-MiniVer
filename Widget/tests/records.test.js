const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../miniprogram/utils/store');
const { at } = require('./helpers');

store.useBackend(store.memoryBackend());
const R = require('../miniprogram/utils/records');

test('刷牙自动归到阶段；同一阶段的第二次不重复算', () => {
  store.clearAll();
  assert.equal(R.addBrush(at(2026, 12, 3, 7, 30), 125).stage, 'morning');
  assert.equal(R.addBrush(at(2026, 12, 3, 9, 0), 125).stage, '');
  assert.equal(R.addBrush(at(2026, 12, 3, 12, 30), 125).stage, 'midday');
  assert.equal(R.addBrush(at(2026, 12, 3, 23, 0), 125).stage, 'bedtime');
  assert.equal(R.addBrush(at(2026, 12, 3, 23, 30), 125).stage, '', '熬夜后护理还没出现，多刷的一次不算阶段');
  const st = R.statusOf('2026-12-03');
  assert.equal(st.count, 3);
  assert.equal(R.day('2026-12-03').v, 2);
});

test('未满两分钟的刷牙会存下来，但不算数', () => {
  store.clearAll();
  const r = R.addBrush(at(2026, 12, 3, 7, 30), 80);
  assert.equal(r.ok, false);
  assert.equal(r.stage, '');
  assert.equal(R.day('2026-12-03').brushes.length, 1);
  assert.equal(R.statusOf('2026-12-03').morning, false);
});

test('补记：只限今天、窗口已开始、还没完成；会标记为补记', () => {
  store.clearAll();
  const now = at(2026, 12, 3, 9, 30);
  assert.deepEqual(R.backfillable(now), ['morning']);
  assert.equal(R.backfill('midday', now).ok, false, '午间还没开始，不能补记');
  const r = R.backfill('morning', now);
  assert.equal(r.ok, true);
  const b = R.day('2026-12-03').brushes[0];
  assert.equal(b.backfill, true);
  assert.equal(b.manual, true);
  assert.equal(b.stage, 'morning');
  assert.equal(R.backfill('morning', now).ok, false, '已经完成的阶段不能再补记');
  assert.deepEqual(R.backfillable(at(2026, 12, 3, 19, 0)), ['midday', 'bedtime']);
});

test('睡前流程：刷完 → 只喝白开水 → 问熬夜 → 晚点还醒着才出现熬夜后护理', () => {
  store.clearAll();
  R.ensureStart(at(2026, 12, 3, 8, 0));
  const key = '2026-12-03';
  R.addBrush(at(2026, 12, 3, 23, 0), 125);
  assert.equal(R.needsWater(key), true);
  assert.equal(R.needsLateQuestion(key), false, '还没确认只喝白开水，先不问熬夜');
  R.answerWater(key, true, at(2026, 12, 3, 23, 3));
  assert.equal(R.needsWater(key), false);
  assert.equal(R.nights()[key].intake, 'water_only');
  assert.equal(R.needsLateQuestion(key), true);
  R.answerLate(key, true, at(2026, 12, 3, 23, 4));
  assert.equal(R.needsLateQuestion(key), false);
  assert.equal(R.checkLate(at(2026, 12, 3, 23, 30)), false, '才过 30 分钟');
  assert.equal(R.statusOf(key).late, false);
  assert.equal(R.checkLate(at(2026, 12, 4, 0, 10)), true, '过了 70 分钟还在用齿守');
  assert.equal(R.statusOf(key).applicable, 4);
  assert.equal(R.addBrush(at(2026, 12, 4, 1, 0), 125).stage, 'late');
  assert.equal(R.statusOf(key).lateDone, true);
  assert.equal(R.needsWater(key), true, '熬夜后护理刷完，再确认一次只喝白开水');
  R.answerWater(key, true, at(2026, 12, 4, 1, 3));
  assert.equal(R.needsWater(key), false);
  assert.equal(R.needsLateQuestion(key), false, '熬夜后护理那次不再问熬夜');
});

test('回答不会熬夜：熬夜后护理不出现', () => {
  store.clearAll();
  const key = '2026-12-03';
  R.addBrush(at(2026, 12, 3, 22, 0), 125);
  R.answerWater(key, true, at(2026, 12, 3, 22, 2));
  R.answerLate(key, false, at(2026, 12, 3, 22, 3));
  assert.equal(R.checkLate(at(2026, 12, 4, 1, 0)), false);
  assert.equal(R.statusOf(key).late, false);
});

test('说「可能还会吃」：不追问熬夜，明早补问昨晚', () => {
  store.clearAll();
  R.ensureStart(at(2026, 12, 3, 8, 0));
  const key = '2026-12-03';
  R.addBrush(at(2026, 12, 3, 22, 0), 125);
  R.answerWater(key, false, at(2026, 12, 3, 22, 2));
  assert.equal(R.needsWater(key), false, '已经问过，不重复弹');
  assert.equal(R.needsLateQuestion(key), false);
  assert.equal(R.nights()[key], undefined);
  assert.equal(R.needsRecall('2026-12-04'), true);
  R.setNight(key, 'water_only', 'morning', at(2026, 12, 4, 7, 0));
  assert.equal(R.needsRecall('2026-12-04'), false);
});

test('吃了东西后再刷一次：要重新确认', () => {
  store.clearAll();
  const key = '2026-12-03';
  R.addBrush(at(2026, 12, 3, 22, 0), 125);
  R.answerWater(key, false, at(2026, 12, 3, 22, 1));
  R.addBrush(at(2026, 12, 3, 23, 30), 125);
  assert.equal(R.needsWater(key), true);
});

test('资料迁移：今天的旧记录换成新结构，过去的保留原样，只做一次', () => {
  store.clearAll();
  store.set('days', {
    '2026-12-02': { brushes: [{ at: at(2026, 12, 2, 7, 30), sec: 130, ok: true }, { at: at(2026, 12, 2, 23, 0), sec: 130, ok: true }] },
    '2026-12-03': { brushes: [{ at: at(2026, 12, 3, 7, 30), sec: 130, ok: true }, { at: at(2026, 12, 3, 13, 0), sec: 130, ok: true }] },
  });
  store.set('nights', { '2026-12-02': { intake: 'water_only', source: 'bedtime', at: at(2026, 12, 2, 23, 5) } });
  assert.equal(R.migrate(at(2026, 12, 3, 14, 0)), true);
  assert.equal(R.migrate(at(2026, 12, 3, 14, 0)), false);
  const past = R.statusOf('2026-12-02');
  assert.equal(past.legacy, true);
  assert.equal(past.done, 3, '旧规则：早、晚、只喝白开水');
  const today = R.day('2026-12-03');
  assert.equal(today.v, 2);
  assert.deepEqual(today.brushes.map((b) => b.stage), ['morning', 'midday'], '今天的旧记录用新规则重新归阶段');
  assert.equal(R.nights()['2026-12-02'].intake, 'water_only', '每晚记录（成功指标）不动');
});

test('只能改今天和昨天的每晚记录', () => {
  assert.equal(R.canEditNight('2026-12-02', '2026-12-02'), true);
  assert.equal(R.canEditNight('2026-12-01', '2026-12-02'), true);
  assert.equal(R.canEditNight('2026-11-30', '2026-12-02'), false);
});

test('开始日之前不补问', () => {
  store.clearAll();
  R.ensureStart(at(2026, 12, 3, 9, 0));
  assert.equal(R.needsRecall('2026-12-03'), false);
});
