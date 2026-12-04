// 成功指标（docs/06 §2.7）：第 4 周 ≥ 5 晚做到「刷完最后一次牙后只喝白开水」，且比第 1 周多 ≥ 2 晚。
const T = require('./time');

function countWeek(nights, startKey, fromDay, todayKey) {
  let yes = 0;
  let unrecorded = 0;
  let nightsPassed = 0;
  for (let i = fromDay; i < fromDay + 7; i++) {
    const key = T.addDays(startKey, i);
    if (todayKey && key >= todayKey) break; // 今晚还没过完，不算
    nightsPassed++;
    const n = nights[key];
    if (n && n.intake === 'water_only') yes++;
    else if (!n || n.intake === 'unknown') unrecorded++;
  }
  return { yes, unrecorded, nightsPassed };
}

function summary(nights, startKey, todayKey) {
  const dayNo = T.diffDays(startKey, todayKey) + 1;
  const w1 = countWeek(nights, startKey, 0, todayKey);
  const w4 = countWeek(nights, startKey, 21, todayKey);
  const finished = w4.nightsPassed === 7;
  return {
    dayNo,
    w1,
    w4,
    diff: w4.yes - w1.yes,
    finished,
    success: finished && w4.yes >= 5 && w4.yes - w1.yes >= 2,
    // 第 1 周已经 ≥ 6 晚的人不可能再 +2 晚：另判「维持」（docs/06 §4 Q14）
    maintain: finished && w1.yes >= 6 && w4.yes >= 6,
  };
}

module.exports = { countWeek, summary };
