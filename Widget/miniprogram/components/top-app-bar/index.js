// MD3 small top app bar（高 64、标题 title-large、surface 色）。导航栏改成自订后，
// 标题才能用 App 字体（霞鹜文楷）；右边留出微信胶囊按钮的位置。
Component({
  options: { addGlobalClass: true, multipleSlots: true },
  properties: {
    title: { type: String, value: '' },
    back: { type: Boolean, value: false },
  },
  data: { statusH: 20, padRight: 96 },
  lifetimes: {
    attached() {
      let statusH = 20;
      let width = 375;
      try {
        const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
        statusH = win.statusBarHeight || 20;
        width = win.windowWidth || 375;
      } catch (e) { /* 用默认值 */ }
      let padRight = 96;
      try {
        const menu = wx.getMenuButtonBoundingClientRect();
        if (menu && menu.left) padRight = width - menu.left + 8;
      } catch (e) { /* 用默认值 */ }
      this.setData({ statusH, padRight });
    },
  },
  methods: {
    onBack() {
      if (getCurrentPages().length > 1) wx.navigateBack();
      else wx.switchTab({ url: '/pages/home/home' });
    },
  },
});
