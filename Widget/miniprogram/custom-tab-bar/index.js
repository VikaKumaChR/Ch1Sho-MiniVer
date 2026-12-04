// MD3 navigation bar（自订 tabBar）。原生 tabBar 不能用 App 字体、没有 MD3 的 active indicator，所以改成自订。
// 第四轮（docs/09）：三个图示都是 Material Symbols Rounded。「今天」是 dentistry：今天完成几轮（0～3），
// 就由下往上填几分（styles/symbols.wxss .tooth-fill-0～3）；选中时改用 semibold，不用填色表示选中。
// 每个 tab 页在 onShow 里用 getTabBar().setData 更新 selected、themeClass、tooth、bump（utils/ui.js syncTabBar）。
Component({
  options: { addGlobalClass: true },
  data: {
    selected: 0,
    themeClass: 'tk-theme-s0',
    tooth: 0,
    bump: 0, // 每次切到这一页就换一次，让指示条的展开动画重播
    items: [
      { key: 'home', text: '今天', path: '/pages/home/home' },
      { key: 'calendar', text: '日历', path: '/pages/calendar/calendar' },
      { key: 'me', text: '我的', path: '/pages/me/me' },
    ],
  },
  methods: {
    go(e) {
      const i = Number(e.currentTarget.dataset.i);
      if (i === this.data.selected) return;
      wx.switchTab({ url: this.data.items[i].path });
    },
  },
});
