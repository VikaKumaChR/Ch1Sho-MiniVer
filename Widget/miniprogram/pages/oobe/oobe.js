// 新用户引导（docs/06 §2.1、docs/07）。一个页面、用 node 切换画面（页面内的步骤转场，不受小程序页面转场限制）；
// 中途离开，下次从同一步继续。mode：oobe（第一次）／adjust（「我的 → 调整牙齿卫生状况」：只改小测，记录不动）。
// 第二轮：开场不放略过；问卷每题都有「不想回答」。
// 第五轮（docs/10）：开场主标题换成金句；小测改成多维度（data/assessment.js FLOW）；颜色从中性灰开始，每答完一题
// 依目前的评估过渡到黄绿／黄／茶棕（SchemeFidelity，.tk-oobe-*）；选「不想回答」时颜色不变；
// 提问时右下角有向左倾斜 15° 的类别图示（4-sided cookie 底图），结果页的图示跟着评估结果变。
const O = require('../../utils/oobe');
const R = require('../../utils/records');
const T = require('../../utils/time');
const RM = require('../../utils/reminder');
const store = require('../../utils/store');
const ui = require('../../utils/ui');
const A = require('../../data/assessment');
const OP = require('../../data/opening');

const PROGRESS = { N1: 8, N1K: 12, N2: 16, N3: 20, N4R: 64, N5: 76, N6: 84, N7: 90, N9: 96 };
const NO_ANSWER = -2; // 选了「不想回答」
// 开场里会跟着评估变色的步骤（结果之后回到首页的起点颜色，docs/10 Q）
const ASSESS_NODES = ['N0', 'N1', 'N1K', 'N2', 'N3', 'N4R'];
// 开场到同意（N0～N2）还没开始答题：一律是中性灰（第六轮：之前会照存着的旧答案上色，回到开场时颜色不一样）
const GRAY_NODES = ['N0', 'N1', 'N1K', 'N2'];

Page({
  data: {
    ready: false,
    node: 'N0',
    mode: 'oobe',
    progress: 0,
    age14: false,
    question: null,
    catIcon: '', // 右下角的类别图示（Material Symbols 的 class 名）
    catKey: 0, // 图示换了就换一次，让淡入重播
    selected: -1,
    isTimes: false,
    wake: T.DEFAULT_WAKE,
    bed: T.DEFAULT_BED,
    result: null,
    showAll: false,
    allTips: [],
    period: 'other',
    times: T.defaultReminderTimes({}),
    themeClass: 'tk-theme-s0',
    stepKey: 0, // 换一步就换一次，让进场动画重播（oobe.wxss .step-in-0／1）
    leaving: false,
  },

  onUnload() {
    clearTimeout(this.leavingTimer);
  },

  onLoad(query) {
    // adjust（第四轮 docs/09）：从「我的 → 调整牙齿卫生状况」进来，只改小测的答案（N3 → N4 → N4R），打卡记录不动
    const mode = query.mode === 'adjust' ? 'adjust' : 'oobe';
    const st = O.load();
    if (mode === 'oobe' && !query.node && (st.done || st.skipped || st.waitFirstBrush)) {
      wx.switchTab({ url: '/pages/home/home' });
      return;
    }
    this.mode = mode;
    this.st = st;
    const p = R.profile();
    this.answers = (mode === 'adjust' ? (store.get('assessment', {}).answers || st.answers) : st.answers) || {};
    // 开场的两个版本随机抽一个（第六轮 Q5）；存在开场进度里，中途离开再回来还是同一个
    let opening = OP.byId(st.opening);
    if (!opening) {
      opening = OP.pick();
      if (mode === 'oobe') this.st = O.save(Object.assign(st, { opening: opening.id }));
    }
    // 标题在逗号后面换行（第七轮：不然「牙齿」会被拆在两行）
    opening = Object.assign({ lines: opening.title.replace('，', '，\n').split('\n') }, opening);
    this.setData(Object.assign({
      ready: true,
      mode,
      opening,
      wake: p.wake || T.DEFAULT_WAKE,
      bed: p.bed || T.DEFAULT_BED,
      times: R.reminderTimes(),
    }, ui.paint(ui.themeState(Date.now()))));
    let node = query.node || (mode === 'adjust' ? 'N3' : st.node || 'N0');
    if (node === 'N4') node = 'N3'; // 第五轮把作息题并进 N3
    if (mode === 'oobe' && st.skipped && !query.node) node = 'N1';
    if (node === 'DONE') node = 'N0';
    this.go(node, mode === 'adjust' ? 0 : st.qIndex || 0);
  },

  // ---------- 状态切换 ----------
  // 第四轮（docs/09）：步骤之间用 MD3 的 Forward and backward 转场——旧的一步先往左淡出，新的一步再从右边滑进来
  // （m3.material.io/styles/motion/transitions/transition-patterns；「Clean fades」：先完全淡出再淡入）。
  go(node, qIndex) {
    const changed = node !== this.data.node || (qIndex || 0) !== (this.qIndex || 0);
    if (this.started && changed && !this.leavingTimer) {
      this.setData({ leaving: true });
      this.leavingTimer = setTimeout(() => {
        this.leavingTimer = null;
        this.goNow(node, qIndex);
      }, 150);
      return;
    }
    this.goNow(node, qIndex);
  },

  goNow(node, qIndex) {
    this.started = true;
    const data = { node, progress: PROGRESS[node] || 0, selected: -1, isTimes: false, showAll: false, leaving: false, stepKey: this.data.stepKey ? 0 : 1, catIcon: '' };
    if (node === 'N3') {
      const i = this.nextIndex(qIndex || 0);
      if (i >= A.FLOW.length) { this.advance('next'); return; }
      qIndex = i;
      Object.assign(data, this.questionData(i));
      data.progress = PROGRESS.N3 + Math.round((44 * i) / A.FLOW.length);
    }
    if (node === 'N4R') {
      const r = A.evaluate(this.answers);
      data.result = r;
      data.allTips = r ? r.tips.slice(1) : []; // 第一条已经在「最值得先做的一件事」，不再重复
      data.catIcon = r ? A.RESULT_ICONS[r.level] : '';
    }
    Object.assign(data, this.colorFor(node));
    if (data.catIcon !== this.data.catIcon) data.catKey = this.data.catKey ? 0 : 1; // 图示换了才重播淡入
    if (node === 'N6') {
      const per = T.period(Date.now(), R.profile());
      if (per === 'other') {
        this.setData({ period: 'other' });
        this.goNow('N7');
        return;
      }
      data.period = per;
    }
    this.qIndex = qIndex || 0;
    this.setData(data);
    if (this.mode === 'oobe') {
      this.st = O.save(Object.assign(this.st, { node, qIndex: this.qIndex, answers: this.answers }));
    }
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },

  // 跳过不用问的题（例如几乎不喝甜饮，就不问怎么喝）
  nextIndex(i) {
    let k = i;
    while (k < A.FLOW.length && A.skipped(this.answers, A.byId(A.FLOW[k]))) k += 1;
    return k;
  },

  // 第七轮（你的做法）：题目出来时不预先选好任何选项（调整牙齿卫生状况也一样）；选了答案，「下一步」才出现，
  // 所以右下角的类别图示在选之前不会被按钮盖住。作息时间那题本来就有默认时间，「下一步」一直在。
  questionData(i) {
    const q = A.byId(A.FLOW[i]);
    const catIcon = A.CATEGORIES[q.cat].icon;
    if (q.type === 'times') return { question: q, isTimes: true, selected: -1, catIcon };
    return { question: q, selected: -1, catIcon };
  },

  // 颜色：开场到结果页跟着评估（中性灰起步）；结果之后换回首页的起点颜色，进首页时不跳色
  colorFor(node) {
    if (GRAY_NODES.indexOf(node) >= 0) return { themeClass: 'tk-oobe-gray' };
    if (ASSESS_NODES.indexOf(node) >= 0) return { themeClass: 'tk-oobe-' + A.stateOf(this.answers) };
    return ui.paint(ui.themeState(Date.now()));
  },

  advance(action) {
    const node = this.data.node;
    const hasScored = A.QUESTIONS.some((q) => A.answered(this.answers, q));
    const next = O.next(node, action, { hasScored, period: this.data.period });
    if (node === 'N3') this.saveAssessment();
    // 调整牙齿卫生状况：看完结果就回到「我的」；开场、提醒设定都不动
    if (this.mode === 'adjust' && (next === 'N5' || next === 'N6' || next.indexOf('EXIT') === 0)) {
      this.finishAdjust();
      return;
    }
    if (next === 'EXIT_SKIP') {
      this.finish({ skipped: true });
      return;
    }
    this.go(next, 0);
  },

  saveAssessment() {
    store.set('assessment', { answers: this.answers, at: Date.now() });
  },

  finish(patch) {
    R.ensureStart(Date.now());
    if (this.mode === 'oobe') this.st = O.save(Object.assign(this.st, patch));
    wx.switchTab({ url: '/pages/home/home' });
  },

  finishAdjust() {
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.switchTab({ url: '/pages/home/home' });
  },

  // ---------- N0 ----------
  onStart() { this.advance('start'); },

  // ---------- N1 ----------
  onKnow() {
    ui.snack(this, '太好了，我们把它变成每天的习惯', 1500);
    this.advance('know');
  },
  onUnsure() { this.advance('unsure'); },
  onKeyOk() { this.advance('ok'); },

  // ---------- N2 ----------
  toggleAge() { this.setData({ age14: !this.data.age14 }); },
  onAgree() {
    if (!this.data.age14) {
      ui.snack(this, '请先确认已满 14 岁');
      return;
    }
    R.saveProfile({ consent: { questionnaire: true, age14: true, at: Date.now() } });
    if (this.mode === 'oobe') this.st.consent = { questionnaire: true, age14: true, at: Date.now() };
    this.advance('agree');
  },
  onDecline() { this.advance('decline'); },

  // ---------- N3：护牙小测 ----------
  onPick(e) { this.setData({ selected: Number(e.currentTarget.dataset.i) }); },
  onTime(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ [k]: e.detail.value });
  },
  saveCurrent() {
    if (this.data.isTimes) {
      if (this.data.selected === NO_ANSWER) this.answers[A.TIMES.id] = 'none';
      else {
        delete this.answers[A.TIMES.id];
        R.saveProfile({ wake: this.data.wake, bed: this.data.bed });
      }
      return;
    }
    const q = this.data.question;
    if (!q) return;
    if (this.data.selected === NO_ANSWER) this.answers[q.id] = 'none';
    else if (this.data.selected >= 0) this.answers[q.id] = this.data.selected;
  },
  onNextQuestion() {
    if (!this.data.isTimes && this.data.selected === -1) {
      ui.snack(this, '选一个答案，或选“不想回答”');
      return;
    }
    this.saveCurrent();
    // 答完一题：颜色过渡到目前的评估（不想回答不会改变评估，所以颜色不变）
    this.setData(this.colorFor('N3'));
    if (this.qIndex + 1 < A.FLOW.length) this.go('N3', this.qIndex + 1);
    else this.advance('next');
  },

  // ---------- N4R ----------
  toggleAll() { this.setData({ showAll: !this.data.showAll }); },
  onResultOk() { this.advance('ok'); },

  // ---------- N5 ----------
  onValueNext() { this.advance('next'); },

  // ---------- N6 ----------
  onBrushNow() {
    this.st = O.save(Object.assign(this.st, { node: 'N6' }));
    wx.navigateTo({ url: '/pages/brush/brush?from=oobe' });
  },
  onSetReminderInstead() { this.go('N7'); },

  // ---------- N7 ----------
  onReminderTime(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ ['times.' + k]: e.detail.value });
  },
  saveTimes() {
    R.saveProfile({ reminder: this.data.times });
  },
  onRemindOnce() {
    this.saveTimes();
    const slot = RM.nextSlot(Date.now(), this.data.times);
    RM.subscribe([slot], this.data.times).then((res) => {
      ui.snack(this, RM.toastFor(res), 1800);
      setTimeout(() => this.finish({ waitFirstBrush: true, node: 'N7' }), 900);
    });
  },
  onNoReminder() {
    this.saveTimes();
    this.finish({ waitFirstBrush: true, node: 'N7' });
  },

  // ---------- N9 ----------
  onDailyYes() {
    const times = R.reminderTimes();
    const cfg = require('../../config');
    const both = cfg.tmplIds.morning && cfg.tmplIds.night && cfg.tmplIds.morning !== cfg.tmplIds.night;
    const slots = both ? ['morning', 'night'] : [RM.nextSlot(Date.now(), times)];
    RM.subscribe(slots, times).then((res) => {
      ui.snack(this, RM.toastFor(res), 1800);
      setTimeout(() => this.finish({ done: true, waitFirstBrush: false, node: 'DONE' }), 900);
    });
  },
  onDailyNo() {
    this.finish({ done: true, waitFirstBrush: false, node: 'DONE' });
  },
});
