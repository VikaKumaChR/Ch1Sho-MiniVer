// 第四轮（docs/09）：一周是周一到周日（Q5、Q4）、新开始的人第 1 天从下一张卡开始（Q12）
const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../miniprogram/utils/store');
const { at } = require('./helpers');

store.useBackend(store.memoryBackend());
const R = require('../miniprogram/utils/records');
const WK = require('../miniprogram/utils/week');
const C = require('../miniprogram/data/cards');
const CL = require('../miniprogram/utils/collection');

function threeRounds(y, m, d) {
  R.addBrush(at(y, m, d, 7, 40), 125);
  R.addBrush(at(y, m, d, 12, 40), 125);
  R.addBrush(at(y, m, d, 22, 0), 125);
}

test('一周从周一开始', () => {
  assert.equal(WK.weekStart('2026-12-03'), '2026-11-30'); // 周四 → 周一
  assert.equal(WK.weekStart('2026-12-06'), '2026-11-30'); // 周日还是同一周
  assert.equal(WK.weekStart('2026-12-07'), '2026-12-07'); // 周一
});

test('水位＝这一周完成的轮数 ÷（3 × 这一周从开始那天起的天数）；下周一回到零', () => {
  store.clearAll();
  R.saveProfile({ startKey: '2026-11-30', wake: '07:30' });
  for (let d = 30; d <= 30; d++) threeRounds(2026, 11, d);
  for (let d = 1; d <= 6; d++) threeRounds(2026, 12, d);
  assert.equal(WK.level('2026-12-06', '2026-11-30'), 1, '周一到周日每天三轮＝全满');
  assert.equal(WK.level('2026-12-07', '2026-11-30'), 0, '下周一重新开始');
  assert.ok(Math.abs(WK.level('2026-12-03', '2026-12-03') - 3 / 12) < 1e-9, '从周四才开始：分母只算周四到周日');
});

test('第四轮的固定轮换（deck 2 从 K1 开始）还留给随机以前的日子；第六轮起新开始的人不再直接拿到 H1，以前开始的人保留', () => {
  assert.equal(C.forDay(0).id, 'H1', '已经开始的人照旧');
  assert.equal(C.forDay(0, 2).id, 'K1');
  assert.equal(C.DAILY_V2.indexOf('H1'), -1);
  store.clearAll();
  R.ensureStart(at(2026, 12, 3, 8, 0));
  assert.equal(R.profile().deck, 2);
  assert.equal(CL.collected(at(2026, 12, 3, 9, 0)).H1, undefined, '第六轮：H1 和其他卡一样要抽到、完成三轮');
  store.clearAll();
  R.saveProfile({ startKey: '2026-12-01', deck: 2 });
  R.migrate(at(2026, 12, 3, 8, 0)); // 第六轮以前就开始的人
  assert.equal(CL.collected(at(2026, 12, 3, 9, 0)).H1, '2026-12-01', '开始那天拿到的 H1 保留');
});
