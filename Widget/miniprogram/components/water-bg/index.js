// 背景水波（第四轮 docs/09）：一周的进度只在这里呈现（一个资讯只呈现一次）。
// 放在页面 .tk-root 的第一个子节点，页面内容包在 .tk-layer（z-index 1）里；底部面板、对话框不要包进去。
// level：0～1（utils/week.js）；animated：只有「今天」页让水面动（其他页静止，省电）；
// 有导航栏的页面在 .tk-root 设 --tk-water-base（导航栏高度），水位从导航栏上缘算起，低水位才看得到。
Component({
  options: { addGlobalClass: true },
  properties: {
    level: { type: Number, value: 0 },
    full: { type: Boolean, value: false },
    animated: { type: Boolean, value: false },
  },
});
