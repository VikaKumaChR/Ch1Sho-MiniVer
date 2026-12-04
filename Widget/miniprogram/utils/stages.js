// 每日打卡的阶段判定（纯函数）。
// 第二轮（docs/07）：早上、午间、睡前三个阶段（「刷后只喝白开水」并入睡前），
// 加上有条件出现的「熬夜后护理」。每次刷牙记录自己属于哪个阶段（brush.stage）。
// 第一轮的旧记录（日子没有 v: 2）照第一轮的规则算，历史颜色和第 1 周基准都不变。

const T = require('./time');

const MIN_SEC = 120; // 每次至少两分钟（CN-NHC26-1）
const STAGES = ['morning', 'midday', 'bedtime']; // 「一天三次」
const LABELS = { morning: '早上刷牙', midday: '午间刷牙', bedtime: '睡前刷牙', late: '熬夜后护理' };

// 时间窗口用钟点（暂定值，docs/07 待确认），比较时换成「从一天的起点起算」的分钟（utils/time.js）
const MIDDAY_CLOCK = 11 * 60; // 11:00
const MORNING_END_MAX_CLOCK = 15 * 60; // 起床晚的人，早上最晚算到 15:00
const BEDTIME_CLOCK = 18 * 60; // 18:00 起算睡前，到下一个一天的起点
const LATE_GAP_MIN = 60; // 睡前刷完牙后，至少过 60 分钟还在用齿守，熬夜后护理才出现

// 第一轮的窗口（只给旧记录用，固定以 05:00 为一天的起点）
const LEGACY_START = 5 * 60;
const LEGACY_S1_WIN = [0, 600];
const LEGACY_S2_WIN = [780, 1440];

function logicalAt(ts) {
  return T.logical(T.clockMin(ts));
}

function inWin(ts, win) {
  const L = logicalAt(ts);
  return L >= win[0] && L < win[1];
}

function inLegacyWin(ts, win) {
  const L = T.logical(T.clockMin(ts), LEGACY_START);
  return L >= win[0] && L < win[1];
}

// 早上窗口的结束钟点：默认 11:00；填了起床时间的人，到起床后 3 小时（最晚 15:00）
function morningEndClock(profile) {
  const p = profile || {};
  if (!p.wake) return MIDDAY_CLOCK;
  return Math.max(MIDDAY_CLOCK, Math.min(MORNING_END_MAX_CLOCK, T.parseHM(p.wake) + 180));
}

function windows(profile) {
  const m = T.logical(morningEndClock(profile));
  const b = T.logical(BEDTIME_CLOCK);
  return { morning: [0, m], midday: [m, b], bedtime: [b, 1440] };
}

// 这个时间点落在哪个阶段的窗口
function stageAt(ts, profile) {
  const L = logicalAt(ts);
  const w = windows(profile);
  if (L < w.morning[1]) return 'morning';
  if (L < w.midday[1]) return 'midday';
  return 'bedtime';
}

// 这个阶段的窗口开始了没有（补记只能记已经开始的阶段）
function windowStarted(stage, ts, profile) {
  const w = windows(profile);
  const start = stage === 'late' ? w.bedtime[0] : w[stage][0];
  return logicalAt(ts) >= start;
}

function okBrushes(day) {
  return ((day && day.brushes) || []).filter((b) => b.ok);
}

function isV2(day) {
  return !!day && day.v === 2;
}

function statusV2(day, night) {
  const ok = okBrushes(day);
  const has = (s) => ok.some((b) => b.stage === s);
  const morning = has('morning');
  const midday = has('midday');
  const bedtime = has('bedtime');
  const late = !!(day && day.late);
  const lateDone = late && has('late');
  const count = (morning ? 1 : 0) + (midday ? 1 : 0) + (bedtime ? 1 : 0);
  const applicable = late ? 4 : 3;
  const done = count + (lateDone ? 1 : 0);
  return {
    legacy: false, morning, midday, bedtime, late, lateDone, count, applicable, done,
    water: !!night && night.intake === 'water_only',
    ratio: done / applicable,
  };
}

// 第一轮规则：S1 晨间、S2 睡前、S3 刷后只喝白开水、S4 熬夜后护理
function statusLegacy(day, night) {
  const ok = okBrushes(day);
  const nightOk = ok.filter((b) => inLegacyWin(b.at, LEGACY_S2_WIN));
  const late = !!(day && day.late);
  const s1 = ok.some((b) => inLegacyWin(b.at, LEGACY_S1_WIN));
  const s2 = nightOk.length > 0;
  const s4 = late && nightOk.length >= 2 && ok.some((b) => b.at >= day.lateAt);
  const s3 = (s2 || s4) && !!night && night.intake === 'water_only';
  const applicable = late ? 4 : 3;
  const done = (s1 ? 1 : 0) + (s2 ? 1 : 0) + (s3 ? 1 : 0) + (late && s4 ? 1 : 0);
  return {
    legacy: true, s1, s2, s3, s4,
    morning: s1, midday: false, bedtime: s2, late, lateDone: s4,
    count: (s1 ? 1 : 0) + (s2 ? 1 : 0),
    applicable, done,
    water: s3,
    ratio: done / applicable,
  };
}

function status(day, night) {
  return isV2(day) ? statusV2(day, night) : statusLegacy(day, night);
}

// 当天颜色等级：0 没打卡；1（≤1/3）；2（≤1/2）；3（<1）；4（全部完成）。颜色只当暗示，画面上不解释。
function level(ratio) {
  const e = 1e-9;
  if (!(ratio > 0)) return 0;
  if (ratio <= 1 / 3 + e) return 1;
  if (ratio <= 0.5 + e) return 2;
  if (ratio < 1 - e) return 3;
  return 4;
}

function lastBrushAt(day, stages) {
  const ok = okBrushes(day).filter((b) => !stages || stages.indexOf(b.stage) >= 0);
  return ok.length ? Math.max.apply(null, ok.map((b) => b.at)) : null;
}

module.exports = {
  MIN_SEC, STAGES, LABELS, MIDDAY_CLOCK, BEDTIME_CLOCK, LATE_GAP_MIN, LEGACY_S1_WIN, LEGACY_S2_WIN,
  inWin, inLegacyWin, morningEndClock, windows, stageAt, windowStarted, okBrushes, isV2, status, level, lastBrushAt,
};
