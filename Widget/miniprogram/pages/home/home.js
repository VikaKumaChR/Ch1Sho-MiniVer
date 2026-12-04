// 首页：
// - 背景水波＝这一周的进度（components/water-bg，唯一的一周进度；只有这一页让水面动）（第四轮）。
// - 每日进度只在刷牙的卡片（第五轮照你的 Q2 B 改回卡片：MD3 卡片可以同时放复选框和按钮）：左边复选框，
//   点没勾的＝补记（确认面板倒数 5 秒）；睡前刷了但没确认只喝白开水（或刷完又吃了）＝不确定（部分完成），点它再问一次；
//   右边「开始刷」只出现在现在这个时段那张卡上。第四轮的 FAB 拿掉。
// - 饮食（第五轮 docs/10）：甜饮、甜食各点一下就记一笔；睡前刷完牙后才记的，自动算进「刷完牙又吃了」。不改主题色和水波。
//   第六轮（docs/11）：第一次记之前不再另外要同意（开场 N2 已经同意过），改成说明一次「为什么要记甜的」。
// - 复选框不能提前确认（第六轮）：还没到时段的不能勾；睡前那张例外——要提前睡的人点它就直接去计时（算睡前刷牙）。
// - 「你知道吗」在计时器下方随计时揭示（pages/brush），首页不显示解锁进度。
const R = require('../../utils/records');
const T = require('../../utils/time');
const S = require('../../utils/stages');
const O = require('../../utils/oobe');
const RM = require('../../utils/reminder');
const W = require('../../utils/week');
const ui = require('../../utils/ui');

// 睡前的时段开始前多久，可以从睡前那张卡提早去计时（第六轮，暂定 3 小时：默认 15:00 起；docs/11 Q5）
const EARLY_BEDTIME_MIN = 180;

const SUBS = {
  morning: '满两分钟，用含氟牙膏',
  midday: '午饭后，满两分钟',
  bedtime: '刷完只喝白开水，直到睡着',
  late: '真正睡前再刷一次',
};

// 每张卡：state＝on（已完成）／mixed（睡前刷了，但没确认只喝白开水）／off（还没做）
// act＝backfill（补记）／water（再问一次只喝白开水）／early（睡前提早：直接去计时）；
// 没有动作而且还没做的（时段还没到）复选框是停用状态——不能提前确认（第六轮）
// start＝这张卡显示「开始刷」（现在这个时段、还没做；还没完成第一次刷牙时由提示卡负责）
function stageItems(st, now, prev, cur, waitFirst, p) {
  const can = R.backfillable(now);
  const ids = S.STAGES.concat(st.late ? ['late'] : []);
  return ids.map((id) => {
    let state;
    if (id === 'late') state = st.lateDone ? 'on' : 'off';
    else if (id === 'bedtime') state = st.bedtime ? (st.water ? 'on' : 'mixed') : 'off';
    else state = st[id] ? 'on' : 'off';
    let act = '';
    if (state === 'off' && can.indexOf(id) >= 0) act = 'backfill';
    if (state === 'mixed') act = 'water';
    // 要提前睡（睡前的时段还没到、但 3 小时内就开始）：点睡前那张卡的复选框，直接去计时，刷满两分钟算睡前刷牙（第六轮 docs/11）。
    // 更早的时候照旧停用，中午不会看起来像可以先勾
    if (id === 'bedtime' && state === 'off' && !act && !waitFirst && S.windowStarted('bedtime', now + EARLY_BEDTIME_MIN * 60000, p)) act = 'early';
    const was = prev[id];
    return {
      id,
      title: S.LABELS[id],
      sub: SUBS[id],
      state,
      act,
      disabled: state === 'off' && !act,
      start: id === cur && state === 'off' && !waitFirst,
      // 只有刚从别的状态变过来才播勾选动画（MD3：从未选到勾选时长段长出来）
      anim: !!was && was !== state && state !== 'off',
      aria: state === 'on' ? 'true' : (state === 'mixed' ? 'mixed' : 'false'),
    };
  });
}

// 现在这个时段要刷的（和计时页 pages/brush 的判断一样）
function currentStage(st, now, p) {
  const w = S.stageAt(now, p);
  if (w === 'bedtime' && st.bedtime && st.late && !st.lateDone) return 'late';
  return w;
}

Page({
  data: {
    themeClass: 'tk-theme-s0',
    themeState: 0,
    dateText: '',
    weekLevel: 0,
    weekFull: false,
    items: [],
    sugarText: '',
    showSugarIntro: false,
    introConsent: false, // 开场没同意过问卷的人（略过或选了不想回答），说明里多一句「只存在这台手机」
    enterKey: 0,
    showRecall: false,
    showBedtime: false,
    bedStep: 'water',
    showBackfill: false,
    backfillLabel: '',
    showRenew: false,
  },

  onShow() {
    // 切到这一页：Top level 转场的淡入（app.wxss .tk-in-0／1 交替重播）
    this.setData({ enterKey: this.data.enterKey ? 0 : 1 });
    this.refresh(true);
  },

  // enter＝刚切到这一页：导航栏的指示条才重播（utils/ui.js syncTabBar）
  refresh(enter) {
    const now = Date.now();
    const today = T.dayKey(now);
    R.ensureStart(now);
    R.checkLate(now);
    const theme = ui.applyTheme();
    const p = R.profile();
    const st = S.status(R.day(today), R.nights()[today]);
    const oobe = O.load();
    const times = R.reminderTimes();
    const slot = RM.nextSlot(now, times);
    const clock = T.clockMin(now);
    const firstLabel = slot === 'morning'
      ? (clock < T.parseHM(times.morning) && clock >= T.getDayStart() ? '今早 ' : '明早 ')
      : '今晚 ';
    const prev = {};
    (this.data.items || []).forEach((it) => { prev[it.id] = it.state; });
    const week = W.current(now);
    const waitFirst = !!oobe.waitFirstBrush && !oobe.done;
    const cur = currentStage(st, now, p);
    const sc = R.sugarCounts(today);
    this.slot = slot;
    this.today = today;
    this.setData(Object.assign({}, theme, {
      dateText: T.monthDayCN(today) + ' 周' + T.weekdayCN(today),
      weekLevel: week.level,
      weekFull: week.full,
      st,
      items: stageItems(st, now, prev, cur, waitFirst, p),
      sugarText: sc.drink || sc.sweet ? '今天：甜饮 ' + sc.drink + ' 杯，甜食 ' + sc.sweet + ' 次' : '今天还没有记录',
      oobeSkipped: !!oobe.skipped && !oobe.done,
      waitFirst,
      firstText: firstLabel + times[slot],
      showRecall: R.needsRecall(today) && !this.data.showBedtime && !this.data.showBackfill,
    }));
    ui.syncTabBar(this, 0, enter === true);
    this.checkRenew();
  },

  // 云端提醒次数用完时，提示一键补开（没开通云开发就不显示）
  checkRenew() {
    if (!RM.enabled() || this.data.waitFirst) return;
    RM.status().then((doc) => {
      const q = doc && doc[this.slot] ? doc[this.slot].quota : 0;
      this.setData({ showRenew: q <= 0, renewText: this.slot === 'morning' ? '明早的提醒还没开，要开吗？' : '明晚的提醒还没开，要开吗？' });
    });
  },

  onRenew() {
    RM.subscribe([this.slot], R.reminderTimes()).then((res) => {
      ui.snack(this, RM.toastFor(res));
      this.setData({ showRenew: res.status !== 'accept' });
    });
  },

  // ---------- 清单 ----------
  onItem(e) {
    const { id, act } = e.currentTarget.dataset;
    if (act === 'backfill') {
      this.backfillStage = id;
      this.setData({ showBackfill: true, backfillLabel: S.LABELS[id] });
    } else if (act === 'water') {
      this.setData({ showBedtime: true, bedStep: 'water' });
    } else if (act === 'early') {
      wx.navigateTo({ url: '/pages/brush/brush?from=home&stage=bedtime' });
    }
  },

  onStart() {
    wx.navigateTo({ url: '/pages/brush/brush?from=home' });
  },

  // ---------- 饮食：点一下记一笔，snackbar 可以撤销 ----------
  onLog(e) {
    const t = e.currentTarget.dataset.t;
    if (!R.sugarIntroSeen()) {
      const c = R.profile().consent;
      this.pendingSugar = t;
      this.setData({ showSugarIntro: true, introConsent: !(c && c.questionnaire) });
      return;
    }
    this.logSugar(t);
  },

  logSugar(t) {
    const e = R.addSugar(t, Date.now());
    this.lastSugar = e;
    this.refresh();
    // 第七轮（你选了做）：睡前刷完牙后才记的（那一晚算「刷完又吃了」），照白名单说清楚接下来怎么做（NHC26-3、NHC26-1）
    const text = e.prevNight !== undefined ? '记下了。吃完先漱口，睡前再刷一次牙' : (t === 'sweet' ? '记下了一次甜食' : '记下了一杯甜饮');
    ui.snack(this, text, 0, '撤销');
  },

  onSnackAction() {
    if (this.lastSugar) R.removeSugar(this.lastSugar);
    this.lastSugar = null;
    this.refresh();
  },

  onSugarIntroOk() {
    R.markSugarIntro(Date.now());
    this.setData({ showSugarIntro: false });
    if (this.pendingSugar) this.logSugar(this.pendingSugar);
    this.pendingSugar = '';
  },

  closeSugarIntro() {
    this.pendingSugar = '';
    this.setData({ showSugarIntro: false });
  },

  onBackfillConfirm() {
    const stage = this.backfillStage;
    const r = R.backfill(stage, Date.now());
    this.setData({ showBackfill: false });
    if (r.ok && (stage === 'bedtime' || stage === 'late')) this.setData({ showBedtime: true, bedStep: 'water' });
    this.refresh();
  },

  closeBackfill() {
    this.setData({ showBackfill: false });
  },

  // ---------- 睡前：只喝白开水？→ 今晚会熬夜吗？ ----------
  onWater(e) {
    const yes = e.detail.yes;
    R.answerWater(this.today, yes, Date.now());
    if (!yes) {
      this.setData({ bedStep: 'eat' });
    } else if (R.needsLateQuestion(this.today)) {
      this.setData({ bedStep: 'late' });
    } else {
      this.setData({ showBedtime: false });
      ui.snack(this, '晚安，牙齿也下班了');
    }
    this.refresh();
  },

  onLate(e) {
    const late = e.detail.late;
    R.answerLate(this.today, late, Date.now());
    this.setData({ showBedtime: false });
    ui.snack(this, late ? '好，晚点见' : '晚安，牙齿也下班了');
    this.refresh();
  },

  closeBedtime() {
    this.setData({ showBedtime: false });
    this.refresh();
  },

  // ---------- 其他 ----------
  onFirstBrush() {
    wx.navigateTo({ url: '/pages/brush/brush?from=oobe' });
  },

  onResumeSetup() {
    wx.navigateTo({ url: '/pages/oobe/oobe?node=N1' });
  },

  // 早上补问昨晚
  onRecall(e) {
    R.setNight(T.addDays(this.today, -1), e.currentTarget.dataset.v, 'morning', Date.now());
    this.setData({ showRecall: false });
    this.refresh();
  },
});
