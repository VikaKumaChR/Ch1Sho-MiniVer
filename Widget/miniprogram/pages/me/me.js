// 我的（docs/07、docs/08）：卡册入口、提醒、作息、4 周回顾、初始化、数据说明与删除。出处只放在卡册，这里不再列。
// 初始化＝重新走一遍开场和护牙小测（原本的「重新做护牙小测」＋「再看一次开场」）；打卡记录和卡册保留。
const R = require('../../utils/records');
const T = require('../../utils/time');
const RM = require('../../utils/reminder');
const store = require('../../utils/store');
const ui = require('../../utils/ui');
const CL = require('../../utils/collection');

Page({
  data: {
    themeClass: 'tk-theme-s0',
    times: { morning: '07:45', night: '23:00' },
    wake: T.DEFAULT_WAKE,
    bed: T.DEFAULT_BED,
    remindStatus: '',
    collected: 0,
    total: CL.total(),
    dialog: '',
    enterKey: 0,
  },

  onShow() {
    const p = R.profile();
    this.setData(Object.assign(ui.applyTheme(), {
      enterKey: this.data.enterKey ? 0 : 1, // 切换底部分页的淡入（app.wxss .tk-in-0／1）
      times: R.reminderTimes(),
      wake: p.wake || T.DEFAULT_WAKE,
      bed: p.bed || T.DEFAULT_BED,
      collected: Object.keys(CL.collected(Date.now())).length,
    }));
    ui.syncTabBar(this, 2, true);
    this.loadStatus();
  },

  loadStatus() {
    if (!RM.enabled()) {
      this.setData({ remindStatus: '提醒功能还没开通：需要正式 AppID 和云开发环境。' });
      return;
    }
    RM.status().then((doc) => {
      const q = (slot) => (doc && doc[slot] ? doc[slot].quota : 0);
      this.setData({ remindStatus: '早上还会提醒 ' + q('morning') + ' 次，晚上还会提醒 ' + q('night') + ' 次。每次刷完点“明天这个时间提醒我”就会续上。' });
    });
  },

  onReminderTime(e) {
    const times = Object.assign({}, this.data.times, { [e.currentTarget.dataset.k]: e.detail.value });
    this.setData({ times });
    R.saveProfile({ reminder: times });
    RM.updateTimes(times);
  },

  onSleepTime(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ [k]: e.detail.value });
    R.saveProfile({ [k]: e.detail.value });
  },

  onSubscribe(e) {
    RM.subscribe([e.currentTarget.dataset.slot], this.data.times).then((res) => {
      ui.snack(this, RM.toastFor(res));
      this.loadStatus();
    });
  },

  goCards() { wx.navigateTo({ url: '/pages/cards/cards' }); },
  goReview() { wx.navigateTo({ url: '/pages/review/review' }); },

  // 调整牙齿卫生状况：只改护牙小测的答案（pages/oobe?mode=adjust），打卡记录不动
  onAdjust() { wx.navigateTo({ url: '/pages/oobe/oobe?mode=adjust' }); },

  onDeleteAll() { this.setData({ dialog: 'delete' }); },
  // 初始化并删除所有数据（第四轮把「初始化」和「删除全部数据」合成一个动作）：先删云端的提醒，再清本机，从开场重新开始
  confirmDelete() {
    this.setData({ dialog: '' });
    RM.removeAll().then(() => {
      store.clearAll();
      wx.reLaunch({ url: '/pages/oobe/oobe' });
    });
  },

  closeDialog() { this.setData({ dialog: '' }); },
});
