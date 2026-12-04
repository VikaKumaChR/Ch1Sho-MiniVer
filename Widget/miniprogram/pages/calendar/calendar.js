// 打卡日历（docs/08）：每天用那天结束时的状态色实心填满日期（MD3 date picker 的 40dp 圆形），不加点、不放图例；
// 点开某天看各阶段，刷牙时间直接写在该阶段那一行（不再另列一份刷牙记录）。
// 第五轮（docs/10，你的 Q9 B）：一周从周一开始，和背景水波的一周（周一～周日，utils/week.js）一致。
// 第六轮（docs/11）：日历下面的空白放牙齿星球动画（components/tooth-planet）；点开某天，也看得到那天的甜饮和甜食，
// 和一句照护牙小测同一套规则的建议（data/assessment.js dayDietNote）。
const R = require('../../utils/records');
const T = require('../../utils/time');
const S = require('../../utils/stages');
const TH = require('../../utils/theme');
const ui = require('../../utils/ui');
const A = require('../../data/assessment');
const THEMES = require('../../data/themes');

const NIGHT_TEXT = { water_only: '做到了', other: '这晚没做到', unknown: '记不清' };

// 某个阶段那一行的备注：几点刷的、或「补记」
function noteFor(brushes, stage) {
  const b = brushes.filter((x) => x.ok && x.stage === stage)[0];
  if (!b) return '';
  return b.backfill ? '补记' : T.fmtHM(T.clockMin(b.at));
}

Page({
  data: {
    themeClass: 'tk-theme-s0',
    weekLevel: 0, // 背景水波（onShow 时由 ui.applyTheme 给）
    weekFull: false,
    enterKey: 0,
    title: '',
    cells: [],
    weekdays: ['一', '二', '三', '四', '五', '六', '日'],
    nightOptions: [{ v: 'water_only', t: '做到了' }, { v: 'other', t: '没做到' }, { v: 'unknown', t: '记不清' }],
    sheet: null,
    planetH: 0, // 牙齿星球的高度：日历下面剩下的空间（不够 120px 就不放）
    planetColor: '#87521b',
  },

  onShow() {
    if (!this.y) {
      const d = T.keyToDate(T.dayKey(Date.now()));
      this.y = d.getFullYear();
      this.m = d.getMonth();
    }
    // 切换底部分页的淡入（app.wxss .tk-in-0／1）
    const theme = ui.applyTheme();
    this.setData(Object.assign(theme, {
      enterKey: this.data.enterKey ? 0 : 1,
      planetColor: (THEMES['s' + theme.themeState] || THEMES.s0).primary,
    }));
    ui.syncTabBar(this, 1, true);
    this.build();
  },

  // 日历下面还剩多少空间：从日期格子的底部，到底部导航栏（80px＋底部安全区）上方
  measurePlanet() {
    wx.createSelectorQuery().select('.grid').boundingClientRect((r) => {
      if (!r) return;
      let win = { windowHeight: 667, screenHeight: 667, safeArea: null };
      try {
        win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      } catch (e) { /* 用默认值 */ }
      const safeBottom = win.safeArea ? Math.max(0, win.screenHeight - win.safeArea.bottom) : 0;
      const h = Math.floor(win.windowHeight - 80 - safeBottom - r.bottom - 16);
      const planetH = h >= 120 ? Math.min(h, 320) : 0;
      if (planetH !== this.data.planetH) this.setData({ planetH });
    }).exec();
  },

  build() {
    const today = T.dayKey(Date.now());
    const start = R.profile().startKey || today;
    const lead = (new Date(this.y, this.m, 1).getDay() + 6) % 7; // 周一＝0
    const daysIn = new Date(this.y, this.m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push({ key: 'blank' + i, blank: true });
    for (let d = 1; d <= daysIn; d++) {
      const key = T.ymd(new Date(this.y, this.m, d));
      const inRange = key >= start && key <= today;
      cells.push({
        key,
        d,
        state: inRange ? TH.stateOf(R.statusOf(key)) : 0,
        today: key === today,
        off: key > today,
      });
    }
    this.setData({ title: this.y + '年' + (this.m + 1) + '月', cells }, () => this.measurePlanet());
  },

  prev() {
    if (this.m === 0) { this.m = 11; this.y -= 1; } else { this.m -= 1; }
    this.build();
  },

  next() {
    if (this.m === 11) { this.m = 0; this.y += 1; } else { this.m += 1; }
    this.build();
  },

  openDay(e) {
    const key = e.currentTarget.dataset.key;
    const today = T.dayKey(Date.now());
    const start = R.profile().startKey || today;
    if (!key || key.indexOf('blank') === 0 || key > today || key < start) return;
    this.showDay(key, today);
  },

  showDay(key, today) {
    const st = R.statusOf(key);
    const n = R.nights()[key];
    const brushes = R.day(key).brushes || [];
    let rows;
    if (st.legacy) {
      // 第一轮的日子照当时的阶段显示
      rows = [
        { t: '早上刷牙', done: st.s1 },
        { t: '睡前刷牙', done: st.s2 },
        { t: '刷后只喝白开水', done: st.s3 },
      ];
      if (st.late) rows.push({ t: '熬夜后护理', done: st.s4 });
    } else {
      rows = S.STAGES.map((s) => ({ t: S.LABELS[s], done: st[s], note: noteFor(brushes, s) }));
      if (st.late) rows.push({ t: S.LABELS.late, done: st.lateDone, note: noteFor(brushes, 'late') });
    }
    const sc = R.sugarCounts(key);
    this.setData({
      sheet: {
        key,
        title: T.monthDayCN(key) + ' 周' + T.weekdayCN(key),
        rows,
        night: n ? NIGHT_TEXT[n.intake] : '未记录',
        intake: n ? n.intake : '',
        canEdit: R.canEditNight(key, today) && st.bedtime,
        sugar: sc.drink || sc.sweet ? '甜饮 ' + sc.drink + ' 杯，甜食 ' + sc.sweet + ' 次' : '没有记录',
        sugarNote: A.dayDietNote(sc, !!n && n.intake === 'other' && n.source === 'sugar'),
      },
    });
  },

  setNight(e) {
    const key = this.data.sheet.key;
    R.setNight(key, e.currentTarget.dataset.v, 'calendar', Date.now());
    this.setData(ui.applyTheme());
    ui.syncTabBar(this, 1); // 只更新颜色和牙齿，不重播指示条
    this.build();
    this.showDay(key, T.dayKey(Date.now()));
  },

  closeSheet() {
    this.setData({ sheet: null });
  },
});
