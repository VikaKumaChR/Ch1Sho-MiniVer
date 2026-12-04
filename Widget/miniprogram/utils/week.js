// 一周的进度（第四轮 docs/09）：只用在背景的水波（一个资讯只呈现一次）。
// 一周＝周一到周日（Q5）；「今天」是逻辑上的一天（起床前两小时才换日，utils/time.js），所以一周全满之后，
// 到下周一的一天起点才回到一般状态（Q4）。
// 水位＝这一周完成的轮数 ÷（3 × 这一周里从开始用齿守那天起的天数）。
const T = require('./time');
const R = require('./records');

function weekStart(today) {
  const dow = T.keyToDate(today).getDay(); // 0＝周日
  return T.addDays(today, -((dow + 6) % 7));
}

function level(today, start) {
  const first = weekStart(today);
  let done = 0;
  let days = 0;
  for (let i = 0; i < 7; i++) {
    const key = T.addDays(first, i);
    if (start && key < start) continue;
    days += 1;
    if (key <= today) done += Math.min(3, R.statusOf(key).count);
  }
  return days ? Math.min(1, done / (3 * days)) : 0;
}

// 目前这一周的水位（页面用）
function current(now) {
  const today = T.dayKey(now);
  const start = R.profile().startKey || today;
  const lv = level(today, start);
  return { level: lv, full: lv >= 1 - 1e-9 };
}

module.exports = { weekStart, level, current };
