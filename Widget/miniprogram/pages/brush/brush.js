// 刷牙计时（docs/06 §2.1 N8、docs/07）。两分钟是国家卫健委的建议（CN-NHC26-1）；四段换区只是节奏提示。
// from：home（首页）／oobe（引导中的第一次）／reminder（点服务通知进来，3 秒后自动开始）
// 第二轮：刷完睡前牙 → 只喝白开水？→ 今晚会熬夜吗？；「我已经刷过了」改成补记（确定要倒数 5 秒）。
// 第三轮（docs/08）：计时器改成 M3 Expressive 圆形波浪（utils/wave.js）；结束后只留勾，不再重复「刷满了」。
// 第四轮（docs/09）：计时器下方随计时逐字揭示「你知道吗」这一轮要解锁的那一段（满两分钟才算解锁；
// 第三轮连「今天可以试试」一起出现＝完整解锁）。首页不再显示解锁进度。背景是静止的水波（一周进度）。
// 第五轮（docs/10）：前几轮已经解锁的段落直接显示，这一轮的接在后面浮现（你的 Q7 B）；提前结束时，已经浮现的字留着、
// 但不算解锁（Q6 B）；每天的卡从还没收进卡册的卡里随机抽（utils/collection.js cardFor）。
// 第六轮（docs/11）：stage=bedtime＝要提前睡的人从首页睡前那张卡进来，这一次刷满两分钟就算睡前刷牙（还没到 18:00 也算）。
const R = require('../../utils/records');
const T = require('../../utils/time');
const S = require('../../utils/stages');
const RM = require('../../utils/reminder');
const W = require('../../utils/wave');
const ui = require('../../utils/ui');
const WK = require('../../utils/week');
const THEMES = require('../../data/themes');
const C = require('../../data/cards');
const CL = require('../../utils/collection');

const TOTAL = 120;
const ZONES = ['右上', '右下', '左下', '左上'];
// 提醒只有早晚两个时段（docs/06 §2.5）；午间刷完不显示「明天这个时间提醒我」
const SLOT_OF_STAGE = { morning: 'morning', bedtime: 'night', late: 'night' };

function mmss(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + T.pad(s % 60);
}

Page({
  data: {
    phase: 'ready', // ready / countdown / running / paused / done
    countdown: 3,
    remainText: '2:00',
    zone: ZONES[0],
    from: 'home',
    title: '刷牙',
    slot: '',
    canBackfill: false,
    showBackfill: false,
    backfillLabel: '',
    showRecall: false,
    showBedtime: false,
    bedStep: 'water',
    result: null,
    themeClass: 'tk-theme-s0',
    dyk: null, // 这一轮要解锁的「你知道吗」：{ question, prevText（前几轮已解锁）, chars, tipChars }
    revealN: 0, // 已经浮现的字数
    weekLevel: 0,
    weekFull: false,
  },

  onLoad(query) {
    this.from = query.from || 'home';
    this.forcedStage = query.stage === 'bedtime' ? 'bedtime' : '';
    this.accum = 0;
    this.runningSince = 0;
    const now = Date.now();
    // 第一次刷牙可能在开场里（还没走到首页）：先定下开始那天和卡组，每日卡才不会从旧卡组抽（第五轮）
    R.ensureStart(now);
    R.checkLate(now);
    const stage = this.currentStage(now);
    this.fixedSlot = query.slot === 'morning' || query.slot === 'night' ? query.slot : '';
    const recall = R.needsRecall(T.dayKey(now));
    const week = WK.current(now);
    this.setData(Object.assign({
      from: this.from,
      title: S.LABELS[stage] || '刷牙',
      showRecall: recall,
      canBackfill: R.backfillable(now).indexOf(stage) >= 0,
      dyk: this.unlockFor(now, stage),
      revealN: 0,
      weekLevel: week.level,
      weekFull: week.full,
    }, ui.paint(ui.themeState(now))));
    if (!recall && this.from === 'reminder') this.startCountdown();
  },

  onReady() {
    W.initCanvas(this, '#timer').then((cv) => {
      this.cv = cv;
      this.amp = 0;
      this.drawTimer(0, 0);
    });
  },

  onUnload() {
    this.clear();
    this.stopLoop();
    wx.setKeepScreenOn({ keepScreenOn: false });
  },

  // ---------- 波浪计时环 ----------
  drawTimer(t, dt) {
    if (!this.cv) return;
    const c = THEMES['s' + this.data.themeState] || THEMES.s0;
    const p = this.progress || 0;
    if (this.data.phase === 'running') this.amp = W.easeAmp(this.amp || 0, W.amplitudeFor(p), dt || 0);
    if (p >= 1) this.amp = 0;
    W.drawWavyRing(this.cv.ctx, { size: this.cv.width, progress: p, amp: this.amp, t, active: c.primary, track: c.secondaryContainer });
  },

  startLoop() {
    this.stopLoop();
    if (this.cv) this.loopHandle = W.loop(this.cv.canvas, (t, dt) => this.drawTimer(t, dt));
  },

  stopLoop() {
    if (this.loopHandle) this.loopHandle.stop();
    this.loopHandle = null;
  },

  // 这一轮刷满会解锁的那一段：今天的卡在「完成轮数＋1」时比现在多出来的段落（第三轮还有「今天可以试试」）。
  // 熬夜后护理不算轮数、这个阶段已经完成的，都没有新的一段。前几轮已经解锁的段落放在 prevText，直接显示。
  unlockFor(now, stage) {
    const today = T.dayKey(now);
    const st = R.statusOf(today);
    if (stage === 'late' || st[stage]) return null;
    const card = CL.cardFor(now);
    const before = C.reveal(card, st.count);
    const next = C.reveal(card, st.count + 1);
    const text = next.parts.slice(before.shown).join('');
    const tip = next.full && !before.full ? card.tip : '';
    if (!text && !tip) return null;
    return { question: card.question, prevText: before.parts.join(''), chars: text.split(''), tipChars: tip.split('') };
  },

  // 提前结束：已经浮现的字留着（不算解锁），还没浮现的去掉，版面不留空白
  keepRevealed(d, n) {
    if (!d) return null;
    const chars = d.chars.slice(0, n);
    const tipChars = n > d.chars.length ? d.tipChars.slice(0, n - d.chars.length) : [];
    if (!d.prevText && !chars.length) return null;
    return Object.assign({}, d, { chars, tipChars });
  },

  // 依计时进度逐字浮现（字先占位、只改透明度，版面不跳）
  revealTo(progress) {
    const d = this.data.dyk;
    if (!d) return;
    const n = Math.floor((d.chars.length + d.tipChars.length) * Math.min(1, progress));
    if (n !== this.data.revealN) this.setData({ revealN: n });
  },

  // 现在刷，会算进哪个阶段（熬夜后护理出现之后，睡前窗口里的下一次就是它）
  currentStage(now) {
    const st = R.statusOf(T.dayKey(now));
    if (this.forcedStage && !st[this.forcedStage]) return this.forcedStage;
    const w = S.stageAt(now, R.profile());
    if (w === 'bedtime' && st.bedtime && st.late && !st.lateDone) return 'late';
    return w;
  },

  // ---------- 早上补问昨晚（成功指标需要） ----------
  onRecall(e) {
    const today = T.dayKey(Date.now());
    R.setNight(T.addDays(today, -1), e.currentTarget.dataset.v, 'morning', Date.now());
    this.setData({ showRecall: false });
    if (this.from === 'reminder') this.startCountdown();
  },

  // ---------- 计时 ----------
  startCountdown() {
    this.setData({ phase: 'countdown', countdown: 3 });
    this.cd = setInterval(() => {
      const n = this.data.countdown - 1;
      if (n <= 0) {
        clearInterval(this.cd);
        this.cd = null;
        this.start();
      } else {
        this.setData({ countdown: n });
      }
    }, 1000);
  },

  onStart() {
    if (this.data.phase === 'ready') this.start();
  },

  start() {
    this.runningSince = Date.now();
    this.setData({ phase: 'running' });
    wx.setKeepScreenOn({ keepScreenOn: true });
    this.timer = setInterval(() => this.tick(), 250);
    this.tick();
    this.startLoop();
  },

  // 用实际经过的时间计算，切到后台再回来也准
  elapsed() {
    return this.accum + (this.runningSince ? (Date.now() - this.runningSince) / 1000 : 0);
  },

  tick() {
    const e = Math.min(TOTAL, this.elapsed());
    this.progress = e / TOTAL;
    this.setData({
      remainText: mmss(TOTAL - e),
      zone: ZONES[Math.min(3, Math.floor(e / 30))],
    });
    this.revealTo(this.progress);
    if (e >= TOTAL) this.finish(TOTAL);
  },

  onPause() {
    this.accum = this.elapsed();
    this.runningSince = 0;
    this.clear();
    this.stopLoop(); // 暂停时波浪停住
    this.setData({ phase: 'paused' });
  },

  onResume() {
    this.runningSince = Date.now();
    this.setData({ phase: 'running' });
    this.timer = setInterval(() => this.tick(), 250);
    this.startLoop();
  },

  onStopEarly() {
    const sec = this.elapsed();
    this.runningSince = 0;
    this.finish(sec);
  },

  clear() {
    if (this.timer) clearInterval(this.timer);
    if (this.cd) clearInterval(this.cd);
    this.timer = null;
    this.cd = null;
  },

  finish(sec) {
    if (this.data.phase === 'done') return;
    this.clear();
    this.stopLoop();
    this.runningSince = 0;
    wx.setKeepScreenOn({ keepScreenOn: false });
    this.showResult(R.addBrush(Date.now(), sec, this.forcedStage ? { stage: this.forcedStage } : undefined), sec);
  },

  // 睡前（或熬夜后护理、吃完后多刷的那次）刷完，马上问「只喝白开水？」
  showResult(r, sec) {
    const night = r.ok && R.needsWater(r.key);
    this.today = r.key;
    if (r.ok) this.progress = 1;
    const d = this.data.dyk;
    const kept = r.ok ? d : this.keepRevealed(d, this.data.revealN);
    this.setData({
      // 满两分钟：整段出现；没满：已经浮现的留着，但这一段不算解锁（第五轮 Q6 B）
      dyk: kept,
      revealN: kept ? kept.chars.length + kept.tipChars.length : 0,
      phase: 'done',
      slot: this.fixedSlot || SLOT_OF_STAGE[r.stage] || '',
      result: { ok: r.ok, sec: Math.round(sec) },
      showBedtime: night,
      bedStep: 'water',
    }, () => this.drawTimer(0, 0));
  },

  // ---------- 补记（没用计时） ----------
  openBackfill() {
    const stage = this.currentStage(Date.now());
    this.backfillStage = stage;
    this.setData({ showBackfill: true, backfillLabel: S.LABELS[stage] });
  },
  closeBackfill() { this.setData({ showBackfill: false }); },
  onBackfillConfirm() {
    const r = R.backfill(this.backfillStage, Date.now());
    this.setData({ showBackfill: false, dyk: null });
    if (r.ok) this.showResult(r, TOTAL);
  },

  // ---------- 睡前：只喝白开水？→ 今晚会熬夜吗？ ----------
  onWater(e) {
    const yes = e.detail.yes;
    R.answerWater(this.today, yes, Date.now());
    if (!yes) this.setData({ bedStep: 'eat' });
    else if (R.needsLateQuestion(this.today)) this.setData({ bedStep: 'late' });
    else {
      this.setData({ showBedtime: false });
      ui.snack(this, '晚安，牙齿也下班了');
    }
  },
  onLate(e) {
    R.answerLate(this.today, e.detail.late, Date.now());
    this.setData({ showBedtime: false });
    ui.snack(this, e.detail.late ? '好，晚点见' : '晚安，牙齿也下班了');
  },
  closeBedtime() { this.setData({ showBedtime: false }); },

  // ---------- 结束后 ----------
  onRemindTomorrow() {
    RM.subscribe([this.data.slot], R.reminderTimes()).then((res) => {
      ui.snack(this, RM.toastFor(res), 1800);
      setTimeout(() => this.leave(), 900);
    });
  },

  onContinueOobe() {
    wx.redirectTo({ url: '/pages/oobe/oobe?node=N9' });
  },

  leave() {
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.switchTab({ url: '/pages/home/home' });
  },
});
