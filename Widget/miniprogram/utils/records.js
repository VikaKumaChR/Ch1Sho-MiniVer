// 打卡与每晚记录（只存本机）。
// 第二轮（docs/07）：每次刷牙记下阶段（早上／午间／睡前／熬夜后护理）；补记要标记 backfill；
// 睡前刷完 → 确认之后只喝白开水 → 问「今晚会熬夜吗？」→ 回答会熬夜、而且之后还在用齿守，才出现熬夜后护理。
const store = require('./store');
const T = require('./time');
const S = require('./stages');

const KEEP_DAYS = 400;
const SCHEMA = 2;

function profile() {
  return store.get('profile', {});
}

function saveProfile(patch) {
  const p = Object.assign(profile(), patch);
  store.set('profile', p);
  T.setWake(p.wake); // 一天的起点＝起床前两小时（第三轮）
  return p;
}

// 启动时把起床时间同步给 utils/time.js（一天的起点）
function applyProfile() {
  T.setWake(profile().wake);
}

function ensureStart(now) {
  const p = profile();
  // 第四轮（docs/09 Q12）：新开始的人用 deck 2——第 1 天从下一张卡开始，开场讲过的 H1 在开始时就收进卡册。
  // 已经开始的人没有 deck，照旧的轮换，卡册不会因为改版少卡。
  if (p.startKey) return p.startKey;
  const key = saveProfile({ startKey: T.dayKey(now), deck: 2 }).startKey;
  store.set('randomSince', key); // 第五轮：新开始的人从第一天就随机抽每日卡（utils/collection.js）
  store.set('h1Checked', true); // 第六轮：新开始的人，H1 和其他卡一样随机抽
  return key;
}

function reminderTimes() {
  const p = profile();
  return p.reminder || T.defaultReminderTimes(p);
}

function days() {
  return store.get('days', {});
}

function nights() {
  return store.get('nights', {});
}

function day(key) {
  return days()[key] || { v: SCHEMA, brushes: [] };
}

function prune(obj) {
  const keys = Object.keys(obj).sort();
  keys.slice(0, Math.max(0, keys.length - KEEP_DAYS)).forEach((k) => delete obj[k]);
  return obj;
}

function saveDay(key, d) {
  const all = days();
  all[key] = d;
  store.set('days', prune(all));
  return d;
}

// 新的一次刷牙属于哪个阶段：看时间窗口，已经完成的阶段不重复算
function assignStage(d, at, p) {
  const st = S.status(d, null);
  const w = S.stageAt(at, p);
  if (w === 'bedtime') {
    if (!st.bedtime) return 'bedtime';
    if (d.late && !st.lateDone) return 'late';
    return '';
  }
  return st[w] ? '' : w;
}

// 记录一次刷牙。计时满 120 秒，或补记／手动记录并勾了「刷满两分钟」，才算数。
// opts：{ manual, backfill, stage }
function addBrush(at, sec, opts) {
  const o = typeof opts === 'object' && opts ? opts : { manual: !!opts };
  const key = T.dayKey(at);
  const d = day(key);
  if (!S.isV2(d)) convertLegacyDay(d);
  const ok = o.manual ? true : sec >= S.MIN_SEC;
  const stage = ok ? (o.stage || assignStage(d, at, profile())) : '';
  d.brushes.push({ at, sec: Math.round(sec), ok, manual: !!o.manual, backfill: !!o.backfill, stage });
  saveDay(key, d);
  return { key, ok, stage };
}

// 今天还能补记哪些阶段：只限今天、窗口已经开始、还没完成（熬夜后护理要已经出现）
function backfillable(now) {
  const key = T.dayKey(now);
  const d = day(key);
  const st = S.status(d, null);
  const p = profile();
  const list = S.STAGES.filter((s) => !st[s] && S.windowStarted(s, now, p));
  if (st.late && !st.lateDone) list.push('late');
  return list;
}

function backfill(stage, now) {
  if (backfillable(now).indexOf(stage) < 0) return { key: T.dayKey(now), ok: false, stage: '' };
  return addBrush(now, S.MIN_SEC, { manual: true, backfill: true, stage });
}

// 成功指标的每晚记录：intake = water_only / other / unknown
function setNight(key, intake, source, at) {
  const all = nights();
  all[key] = { intake, source, at };
  store.set('nights', prune(all));
  return all[key];
}

// 睡前（或熬夜后护理）刷完后的确认：yes＝之后只喝白开水
function answerWater(key, yes, at) {
  const d = day(key);
  d.waterAskAt = at;
  saveDay(key, d);
  if (yes) setNight(key, 'water_only', 'bedtime', at);
}

// 「今晚会熬夜吗？」的回答
function answerLate(key, late, at) {
  const d = day(key);
  d.lateAnswer = { late: !!late, at };
  saveDay(key, d);
}

// 回答会熬夜之后，等用户真的还醒着（睡前刷完牙后 ≥ 60 分钟还打开齿守），才出现熬夜后护理
function checkLate(now) {
  const key = T.dayKey(now);
  const d = day(key);
  if (!S.isV2(d) || d.late || !d.lateAnswer || !d.lateAnswer.late) return false;
  const bt = S.lastBrushAt(d, ['bedtime']);
  if (!bt || now - bt < S.LATE_GAP_MIN * 60000) return false;
  d.late = true;
  d.lateAt = now;
  saveDay(key, d);
  return true;
}

function statusOf(key) {
  return S.status(day(key), nights()[key]);
}

// 睡前／熬夜后护理刷完，还没回答「之后只喝白开水吗」
function needsWater(key) {
  const d = day(key);
  const n = nights()[key];
  if (!S.isV2(d)) {
    const st = S.status(d, null);
    if (!(st.s2 || st.s4)) return false;
    if (!n) return true;
    const last = S.lastBrushAt(d);
    return n.intake !== 'water_only' && !!last && last > n.at;
  }
  if (!S.status(d, null).bedtime) return false;
  const last = lastNightBrushAt(d);
  const asked = Math.max(n ? n.at : 0, d.waterAskAt || 0);
  return !!last && last > asked;
}

// 睡前窗口里最后一次算数的刷牙（包括吃完东西后多刷的那次）
function lastNightBrushAt(d) {
  const ok = S.okBrushes(d).filter((b) => b.stage === 'bedtime' || b.stage === 'late'
    || (!b.stage && S.stageAt(b.at, profile()) === 'bedtime'));
  return ok.length ? Math.max.apply(null, ok.map((b) => b.at)) : null;
}

// 确认只喝白开水之后，才问「今晚会熬夜吗？」（只问一次；熬夜后护理那次不再问）
function needsLateQuestion(key) {
  const d = day(key);
  if (!S.isV2(d) || d.lateAnswer || d.late) return false;
  const bt = S.lastBrushAt(d, ['bedtime']);
  const n = nights()[key];
  return !!bt && !!n && n.intake === 'water_only' && n.at >= bt;
}

// 昨晚刷了睡前牙，但没有每晚记录 → 早上补问一次
function needsRecall(todayKey) {
  const y = T.addDays(todayKey, -1);
  const p = profile();
  if (p.startKey && y < p.startKey) return false;
  if (nights()[y]) return false;
  return S.status(day(y), null).bedtime;
}

// 只能改今天和昨天的记录（暂定：24 小时内）
function canEditNight(key, todayKey) {
  return key === todayKey || key === T.addDays(todayKey, -1);
}

// ---------- 资料迁移（第一轮 → 第二轮） ----------
// 过去的日子保留原样（照第一轮规则算，颜色和第 1 周基准不变）；只把「今天」的旧记录换成新结构：
// 按时间顺序，用新规则重新归阶段（例如 13:00 那次改算午间）。
function convertLegacyDay(d) {
  const out = { v: SCHEMA, brushes: [] };
  if (d.late) {
    out.late = true;
    out.lateAt = d.lateAt;
  }
  const p = profile();
  (d.brushes || []).slice().sort((a, b) => a.at - b.at).forEach((b) => {
    let stage = b.ok ? assignStage(out, b.at, p) : '';
    if (stage === 'late' && b.at < out.lateAt) stage = '';
    out.brushes.push(Object.assign({}, b, { stage, backfill: !!b.backfill }));
  });
  Object.keys(d).forEach((k) => delete d[k]);
  return Object.assign(d, out);
}

function migrate(now) {
  applyProfile();
  // 第五轮（docs/10）：已经开始的人，从下一天起随机抽每日卡；今天照原来的轮换，看到一半的卡不会突然换掉
  const p0 = profile();
  if (p0.startKey && !store.get('randomSince', '')) store.set('randomSince', T.addDays(T.dayKey(now), 1));
  // 第六轮（docs/11 Q12）：H1 改成随机抽；第六轮以前就开始的 deck 2，开始那天已经拿到 H1，照旧保留
  if (p0.startKey && p0.deck === 2 && !store.get('h1Checked', false)) {
    store.set('h1Kept', true);
  }
  if (!store.get('h1Checked', false)) store.set('h1Checked', true);
  if (store.get('schema', 1) >= SCHEMA) return false;
  const key = T.dayKey(now);
  const all = days();
  if (all[key] && !S.isV2(all[key])) {
    all[key] = convertLegacyDay(all[key]);
    store.set('days', all);
  }
  store.set('schema', SCHEMA);
  // 卡册：这天以前照第一轮规则（过去的日子都算已打开），见 utils/collection.js
  store.set('v2Since', key);
  return true;
}

// ---------- 饮食记录（第五轮 docs/10）：甜饮、甜食各点一下就记一笔，只存本机 ----------
// 一天的起点和刷牙清单一样（起床前两小时）。不改变主题色和背景水波。
// 睡前刷完牙之后才记的甜饮／甜食，就是「刷完牙又吃了」：自动把这一晚记成 other，不用在「只喝白开水？」再记一次。
function sugarAll() {
  return store.get('sugar', {});
}

function sugarCounts(key) {
  const list = sugarAll()[key] || [];
  return { drink: list.filter((e) => e.t === 'drink').length, sweet: list.filter((e) => e.t === 'sweet').length };
}

// 第一次记甜的之前，说明一次「为什么要记」（第六轮 docs/11）。同意已经在开场 N2 一起取得（N2 的说明写了甜饮、甜食的记录），
// 这里不再问第二次。第五轮单独同意过的人（sugarConsent）也算看过。
function sugarIntroSeen() {
  return !!(store.get('sugarIntro', 0) || store.get('sugarConsent', 0));
}

function markSugarIntro(at) {
  store.set('sugarIntro', at);
}

function addSugar(type, at) {
  const key = T.dayKey(at);
  const all = sugarAll();
  const entry = { t: type === 'sweet' ? 'sweet' : 'drink', at };
  const d = day(key);
  const last = lastNightBrushAt(d);
  if (S.isV2(d) && S.status(d, null).bedtime && last && at > last) {
    entry.prevNight = nights()[key] || null; // 撤销时还原
    setNight(key, 'other', 'sugar', at);
  }
  all[key] = (all[key] || []).concat([entry]);
  store.set('sugar', prune(all));
  return Object.assign({ key }, entry);
}

// 撤销刚记的一笔（snackbar 的「撤销」）
function removeSugar(entry) {
  const all = sugarAll();
  const list = all[entry.key] || [];
  const i = list.map((e) => e.at + e.t).lastIndexOf(entry.at + entry.t);
  if (i < 0) return false;
  list.splice(i, 1);
  all[entry.key] = list;
  store.set('sugar', all);
  if (entry.prevNight !== undefined) {
    const ns = nights();
    if (entry.prevNight) ns[entry.key] = entry.prevNight;
    else delete ns[entry.key];
    store.set('nights', ns);
  }
  return true;
}

module.exports = {
  SCHEMA,
  profile, saveProfile, applyProfile, ensureStart, reminderTimes,
  days, nights, day, addBrush, backfillable, backfill, setNight, answerWater, answerLate, checkLate,
  statusOf, needsWater, needsLateQuestion, needsRecall, canEditNight,
  convertLegacyDay, migrate,
  sugarCounts, sugarIntroSeen, markSugarIntro, addSugar, removeSugar,
};
