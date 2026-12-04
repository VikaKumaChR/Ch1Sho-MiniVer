const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../miniprogram/utils/stages');
const { at } = require('./helpers');

const b = (d, h, m, sec) => ({ at: at(2026, 12, d, h, m), sec: sec || 130, ok: (sec || 130) >= 120 });
const v2 = (d, h, m, stage, extra) => Object.assign({ at: at(2026, 12, d, h, m), sec: 130, ok: true, stage }, extra);

// ---------- 第二轮（v2）：早上、午间、睡前＋有条件的熬夜后护理 ----------

test('v2：早上、午间、睡前都刷了＝3/3，最高颜色', () => {
  const day = { v: 2, brushes: [v2(3, 7, 30, 'morning'), v2(3, 12, 40, 'midday'), v2(3, 23, 0, 'bedtime')] };
  const st = S.status(day, null);
  assert.equal(st.count, 3);
  assert.equal(st.done, 3);
  assert.equal(st.applicable, 3);
  assert.equal(S.level(st.ratio), 4);
});

test('v2：「只喝白开水」并入睡前，不单独算一个阶段', () => {
  const day = { v: 2, brushes: [v2(3, 7, 30, 'morning'), v2(3, 23, 0, 'bedtime')] };
  const a = S.status(day, null);
  const b2 = S.status(day, { intake: 'water_only' });
  assert.equal(a.done, 2);
  assert.equal(b2.done, 2);
  assert.equal(b2.water, true);
  assert.equal(a.applicable, 3);
});

test('v2：熬夜后护理出现才算进分母；完成要另外再刷一次', () => {
  const day = { v: 2, brushes: [v2(3, 7, 30, 'morning'), v2(3, 12, 40, 'midday'), v2(3, 23, 0, 'bedtime')], late: true, lateAt: at(2026, 12, 4, 0, 30) };
  let st = S.status(day, null);
  assert.equal(st.applicable, 4);
  assert.equal(st.count, 3);
  assert.equal(S.level(st.ratio), 3);
  day.brushes.push(v2(4, 1, 0, 'late'));
  st = S.status(day, null);
  assert.equal(st.lateDone, true);
  assert.equal(st.count, 3, '熬夜后护理不算在「一天三次」里');
  assert.equal(S.level(st.ratio), 4);
});

test('v2：时间窗口（默认 11:00、18:00 分界；起床晚的人早上延长）', () => {
  assert.equal(S.stageAt(at(2026, 12, 3, 7, 0), {}), 'morning');
  assert.equal(S.stageAt(at(2026, 12, 3, 10, 59), {}), 'morning');
  assert.equal(S.stageAt(at(2026, 12, 3, 11, 0), {}), 'midday');
  assert.equal(S.stageAt(at(2026, 12, 3, 17, 59), {}), 'midday');
  assert.equal(S.stageAt(at(2026, 12, 3, 18, 0), {}), 'bedtime');
  assert.equal(S.stageAt(at(2026, 12, 4, 2, 0), {}), 'bedtime');
  // 10:30 起床：早上算到 13:30
  assert.equal(S.stageAt(at(2026, 12, 3, 12, 0), { wake: '10:30' }), 'morning');
  assert.equal(S.stageAt(at(2026, 12, 3, 13, 30), { wake: '10:30' }), 'midday');
  // 再晚也只到 15:00
  assert.equal(S.stageAt(at(2026, 12, 3, 15, 0), { wake: '13:30' }), 'midday');
});

test('v2：补记只能记已经开始的窗口', () => {
  assert.equal(S.windowStarted('midday', at(2026, 12, 3, 9, 0), {}), false);
  assert.equal(S.windowStarted('midday', at(2026, 12, 3, 11, 5), {}), true);
  assert.equal(S.windowStarted('bedtime', at(2026, 12, 3, 17, 0), {}), false);
  assert.equal(S.windowStarted('bedtime', at(2026, 12, 4, 0, 30), {}), true);
});

// ---------- 第一轮的旧记录：照旧规则算（历史颜色不变） ----------

test('旧记录：早晚刷牙＋只喝白开水＝全部完成', () => {
  const day = { brushes: [b(2, 7, 30), b(2, 23, 0)] };
  let st = S.status(day, null);
  assert.equal(st.legacy, true);
  assert.equal(st.done, 2);
  assert.equal(st.applicable, 3);
  assert.equal(S.level(st.ratio), 3);
  st = S.status(day, { intake: 'water_only' });
  assert.equal(st.done, 3);
  assert.equal(S.level(st.ratio), 4);
});

test('旧记录：没刷睡前牙，S3 不成立', () => {
  const st = S.status({ brushes: [b(2, 7, 30)] }, { intake: 'water_only' });
  assert.equal(st.s3, false);
  assert.equal(S.level(st.ratio), 1);
});

test('未满两分钟不算阶段', () => {
  const day = { brushes: [{ at: at(2026, 12, 2, 7, 30), sec: 70, ok: false }] };
  assert.equal(S.status(day, null).done, 0);
  const d2 = { v: 2, brushes: [{ at: at(2026, 12, 2, 7, 30), sec: 70, ok: false, stage: '' }] };
  assert.equal(S.status(d2, null).done, 0);
});

test('旧记录：熬夜日要 4/4 才是最高颜色', () => {
  const day = { brushes: [b(2, 7, 30), b(2, 23, 0)], late: true, lateAt: at(2026, 12, 3, 0, 40) };
  let st = S.status(day, { intake: 'water_only' });
  assert.equal(st.applicable, 4);
  assert.equal(st.done, 3);
  day.brushes.push(b(3, 0, 50));
  st = S.status(day, { intake: 'water_only' });
  assert.equal(st.s4, true);
  assert.equal(S.level(st.ratio), 4);
});

test('颜色等级对照表', () => {
  [[0, 0], [1 / 4, 1], [1 / 3, 1], [2 / 4, 2], [2 / 3, 3], [3 / 4, 3], [1, 4]].forEach(([r, l]) => {
    assert.equal(S.level(r), l, 'ratio ' + r);
  });
});
