// 卡册（docs/07）：只列出已经完整解锁的「你知道吗」。还没解锁的不显示、也不提示怎么解锁。
// 从「我的」进入（第二轮把卡册从底部导航移到「我的」）。收集数量只在「我的」的卡册入口显示，分页标签不再重复（docs/08）。
const C = require('../../data/cards');
const CL = require('../../utils/collection');
const ui = require('../../utils/ui');

const TABS = ['teeth', 'history', 'dentist', 'tools'];

Page({
  data: {
    themeClass: 'tk-theme-s0',
    weekLevel: 0, // 背景水波（onShow 时由 ui.applyTheme 给）
    weekFull: false,
    tabs: TABS.map((key) => ({ key, label: C.CATS[key] })),
    active: 'teeth',
    list: [],
    detail: null,
  },

  onShow() {
    this.setData(ui.applyTheme());
    this.build();
  },

  build() {
    const got = CL.collected(Date.now());
    const ids = Object.keys(C.CARDS);
    this.all = ids.filter((id) => got[id]).map((id) => Object.assign({ id, answer: C.answerOf(C.CARDS[id]), catLabel: C.CATS[C.CARDS[id].cat] }, C.CARDS[id]));
    this.filter();
  },

  filter() {
    this.setData({ list: this.all.filter((c) => c.cat === this.data.active) });
  },

  onTab(e) {
    this.setData({ active: e.currentTarget.dataset.key });
    this.filter();
  },

  open(e) {
    const c = this.all.filter((x) => x.id === e.currentTarget.dataset.id)[0];
    if (c) this.setData({ detail: c });
  },

  close() {
    this.setData({ detail: null });
  },
});
