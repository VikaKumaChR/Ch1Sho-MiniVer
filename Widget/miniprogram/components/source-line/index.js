// 出处：内文只显示「来源：国家卫生健康委 · 2026」；点一下打开底部面板，看完整标题、章节、地区和链接。
// 小程序不能直接打开外部网页，所以链接用「复制链接」。
const SRC = require('../../data/sources');

Component({
  options: { addGlobalClass: true },
  properties: {
    ids: { type: Array, value: [] },
    note: { type: String, value: '' }, // 面板里的补充说明，例如「再刷一次」是齿守的建议
  },
  data: { text: '', open: false, groups: [] },
  observers: {
    ids(v) {
      this.setData({ text: SRC.short(v) });
    },
  },
  methods: {
    onOpen() {
      this.setData({ open: true, groups: SRC.details(this.data.ids) });
    },
    onClose() {
      this.setData({ open: false });
    },
    onCopy(e) {
      wx.setClipboardData({ data: e.currentTarget.dataset.url });
    },
    noop() {},
  },
});
