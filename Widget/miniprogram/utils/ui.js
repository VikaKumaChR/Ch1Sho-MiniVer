// 和画面有关的共用函数：主题色、自订导航栏、snackbar。
// 第三轮：主题色跟着「今天完成几轮」走（utils/theme.js stateOf），颜色只当暗示，不显示颜色名称。
const R = require('./records');
const TH = require('./theme');
const T = require('./time');
const THEMES = require('../data/themes');

// 今天的主题状态：0～3 轮，3 轮而且在熬夜是 4
function themeState(now) {
  return TH.stateOf(R.statusOf(T.dayKey(now)));
}

function paint(state) {
  const c = THEMES['s' + state] || THEMES.s0;
  // 自订导航栏时，这里只影响状态栏文字颜色
  wx.setNavigationBarColor({ frontColor: '#000000', backgroundColor: c.surface });
  if (wx.setBackgroundColor) {
    wx.setBackgroundColor({ backgroundColor: c.surface, backgroundColorTop: c.surface, backgroundColorBottom: c.surface });
  }
  return { themeClass: 'tk-theme-s' + state, themeState: state };
}

// 页面 onShow 时调用：算主题、上色，回传给 setData 的栏位
// 主题色＋背景水波的水位（第四轮：一周的进度只在背景水波，utils/week.js）
function applyTheme() {
  const now = Date.now();
  const w = require('./week').current(now);
  return Object.assign(paint(themeState(now)), { weekLevel: w.level, weekFull: w.full });
}

// 更新自订导航栏的选中项、主题色和「今天」的牙齿状态（今天刷了几次）。
// enter＝刚切到这一页（tab 页的 onShow）：只有这时才换 bump，让指示条的展开动画重播一次。
// 第六轮（docs/11）修正：之前每次刷新都换 bump，首页记一笔甜饮、关掉面板时指示条也跟着一直重播。
function syncTabBar(page, index, enter) {
  if (typeof page.getTabBar !== 'function') return;
  const tb = page.getTabBar();
  if (!tb) return;
  const patch = {
    selected: index,
    themeClass: page.data.themeClass || 'tk-theme-s0',
    tooth: Math.min(3, R.statusOf(T.dayKey(Date.now())).count),
  };
  if (enter) patch.bump = tb.data.bump ? 0 : 1;
  tb.setData(patch);
}

// 页面里要放 <tk-snackbar id="snack" />
function snack(page, text, duration, action) {
  const s = page.selectComponent && page.selectComponent('#snack');
  if (s) s.show(text, duration, action);
}

module.exports = { applyTheme, paint, themeState, syncTabBar, snack };
