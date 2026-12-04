const test = require('node:test');
const assert = require('node:assert/strict');
const TH = require('../miniprogram/utils/theme');
const S = require('../miniprogram/utils/stages');
const M = require('../miniprogram/utils/metric');
const T = require('../miniprogram/utils/time');
const { at, fullDay } = require('./helpers');

const START = '2026-12-02';
const v2 = (h, m, stage) => ({ at: at(2026, 12, 3, h, m), sec: 130, ok: true, stage });

// ---------- 主题色：跟着今天完成几轮走（第三轮） ----------

test('主题：0 轮土壤棕、1 轮麦秆金、2 轮新芽黄绿、3 轮温暖绿', () => {
  const day = { v: 2, brushes: [] };
  assert.equal(TH.stateOf(S.status(day, null)), 0);
  day.brushes.push(v2(7, 30, 'morning'));
  assert.equal(TH.stateOf(S.status(day, null)), 1);
  day.brushes.push(v2(12, 40, 'midday'));
  assert.equal(TH.stateOf(S.status(day, null)), 2, '早上、中午刷了两轮＝黄绿');
  day.brushes.push(v2(22, 0, 'bedtime'));
  assert.equal(TH.stateOf(S.status(day, null)), 3, '三轮＝绿');
});

test('主题：三轮而且在熬夜＝薄荷绿；没满三轮时熬夜不改颜色', () => {
  const day = { v: 2, brushes: [v2(7, 30, 'morning'), v2(22, 0, 'bedtime')], late: true, lateAt: at(2026, 12, 3, 23, 30) };
  assert.equal(TH.stateOf(S.status(day, null)), 2);
  day.brushes.push(v2(12, 40, 'midday'));
  assert.equal(TH.stateOf(S.status(day, null)), 4);
});

test('第一轮的旧日子：全部完成算温暖绿，其余按早晚次数', () => {
  const full = fullDay('2026-12-02');
  assert.equal(TH.stateOf(S.status(full, { intake: 'water_only' })), 3);
  assert.equal(TH.stateOf(S.status(full, null)), 2);
});

// ---------- 成功指标（不变） ----------

test('成功指标：第 4 周 ≥5 晚且比第 1 周多 ≥2 晚', () => {
  const nights = {};
  [0, 3].forEach((i) => { nights[T.addDays(START, i)] = { intake: 'water_only' }; });
  [21, 22, 23, 25, 27].forEach((i) => { nights[T.addDays(START, i)] = { intake: 'water_only' }; });
  nights[T.addDays(START, 24)] = { intake: 'other' };
  const s = M.summary(nights, START, T.addDays(START, 28));
  assert.equal(s.w1.yes, 2);
  assert.equal(s.w4.yes, 5);
  assert.equal(s.w4.unrecorded, 1);
  assert.equal(s.finished, true);
  assert.equal(s.success, true);
});

test('第 4 周还没过完，不下结论', () => {
  const s = M.summary({}, START, T.addDays(START, 25));
  assert.equal(s.finished, false);
  assert.equal(s.success, false);
  assert.equal(s.w4.nightsPassed, 4);
});

test('第 1 周已经 ≥6 晚：另判「维持」', () => {
  const nights = {};
  for (let i = 0; i < 28; i++) nights[T.addDays(START, i)] = { intake: 'water_only' };
  const s = M.summary(nights, START, T.addDays(START, 28));
  assert.equal(s.success, false);
  assert.equal(s.maintain, true);
});
