// 时间工具（纯函数）。
// 第三轮（docs/08）：「一天」从起床前两小时开始（默认起床 07:30 → 05:30），主题色、待办清单和「你知道吗」都在这时重置；
// 不用午夜 0 点，熬夜后护理才不会被算到隔天。起床时间在 utils/records.js 的 saveProfile 里同步过来（setWake）。
// 时间窗口都是暂定值。

const DEFAULT_WAKE = '07:30';
const DEFAULT_BED = '23:30';
const DAY_START_MIN = 3 * 60; // 最早 03:00
const DAY_START_MAX = 12 * 60; // 最晚 12:00
let dayStart = 5 * 60 + 30; // 起床 07:30 前两小时

function pad(n) {
  return (n < 10 ? '0' : '') + n;
}

function ymd(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function clockMin(ts) {
  const d = new Date(ts);
  return d.getHours() * 60 + d.getMinutes();
}

// 把钟点分钟换成「从一天的起点起算」的分钟，避免跨午夜比较出错。start 不给就用目前的起点
function logical(clock, start) {
  const s = typeof start === 'number' ? start : dayStart;
  return (clock - s + 1440) % 1440;
}

function dayKey(ts) {
  const d = new Date(ts);
  if (d.getHours() * 60 + d.getMinutes() < dayStart) d.setDate(d.getDate() - 1);
  return ymd(d);
}

function parseHM(s) {
  const p = String(s).split(':');
  return Number(p[0]) * 60 + Number(p[1]);
}

// 起床时间 → 一天的起点（起床前两小时，限制在 03:00～12:00）
function setWake(wake) {
  const w = parseHM(wake || DEFAULT_WAKE);
  dayStart = Math.max(DAY_START_MIN, Math.min(DAY_START_MAX, w - 120));
  return dayStart;
}

function getDayStart() {
  return dayStart;
}

function fmtHM(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return pad(Math.floor(m / 60)) + ':' + pad(m % 60);
}

function keyToDate(key) {
  const p = key.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}

function addDays(key, n) {
  const d = keyToDate(key);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

// b − a 的天数
function diffDays(a, b) {
  const x = a.split('-').map(Number);
  const y = b.split('-').map(Number);
  return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 86400000);
}

// 现在是 morning（早上刷牙时间）/ night（晚上刷牙时间）/ late（熬夜）/ other
function period(ts, profile) {
  const p = profile || {};
  const L = logical(clockMin(ts));
  const bed = logical(parseHM(p.bed || DEFAULT_BED));
  if (L >= bed + 60) return 'late';
  if (L >= bed - 120) return 'night';
  if (p.wake) {
    const w = logical(parseHM(p.wake));
    if (L >= w - 30 && L < w + 180) return 'morning';
  } else {
    const c = clockMin(ts);
    if (c >= 5 * 60 && c < 11 * 60) return 'morning'; // 没填起床时间：05:00–10:59
  }
  return 'other';
}

// 默认提醒时间：起床后 15 分钟、入睡前 30 分钟
function defaultReminderTimes(profile) {
  const p = profile || {};
  return {
    morning: fmtHM(parseHM(p.wake || DEFAULT_WAKE) + 15),
    night: fmtHM(parseHM(p.bed || DEFAULT_BED) - 30),
  };
}

function weekdayCN(key) {
  return '日一二三四五六'.charAt(keyToDate(key).getDay());
}

function monthDayCN(key) {
  const d = keyToDate(key);
  return (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

module.exports = {
  DEFAULT_WAKE, DEFAULT_BED, setWake, getDayStart,
  pad, ymd, clockMin, logical, dayKey, parseHM, fmtHM, keyToDate, addDays, diffDays,
  period, defaultReminderTimes, weekdayCN, monthDayCN,
};
