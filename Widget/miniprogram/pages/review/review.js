// 4 周回顾（docs/06 §2.7）：第 1 周与第 4 周「刷完最后一次牙后只喝白开水」的晚数。不加评语。
const M = require('../../utils/metric');
const R = require('../../utils/records');
const T = require('../../utils/time');
const ui = require('../../utils/ui');

Page({
  data: { themeClass: 'tk-theme-s0', s: null, weekLevel: 0, weekFull: false },

  onShow() {
    const today = T.dayKey(Date.now());
    const start = R.profile().startKey || today;
    const s = M.summary(R.nights(), start, today);
    this.setData(Object.assign(ui.applyTheme(false), {
      s,
      startText: T.monthDayCN(start),
      w4Start: T.monthDayCN(T.addDays(start, 21)),
    }));
  },
});
