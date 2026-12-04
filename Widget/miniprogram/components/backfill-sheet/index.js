// 补记：刷过牙但忘了记。确定按钮要倒数 5 秒才能按，并勾「这次刷满两分钟了」（docs/07）。
// 补记只限今天、而且只能记已经开始的阶段（utils/records.js backfillable）；记下来会标记为补记。
const WAIT = 5;

Component({
  options: { addGlobalClass: true },
  properties: {
    show: { type: Boolean, value: false },
    label: { type: String, value: '' }, // 例如「早上刷牙」
  },
  data: { left: WAIT, ok: false },
  observers: {
    show(v) {
      if (v) this.start();
      else this.stop();
    },
  },
  lifetimes: {
    detached() { this.stop(); },
  },
  methods: {
    start() {
      this.stop();
      this.setData({ left: WAIT, ok: false });
      this.timer = setInterval(() => {
        const left = this.data.left - 1;
        this.setData({ left: Math.max(0, left) });
        if (left <= 0) this.stop();
      }, 1000);
    },
    stop() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    },
    toggle() {
      this.setData({ ok: !this.data.ok });
    },
    onConfirm() {
      if (this.data.left > 0 || !this.data.ok) return;
      this.triggerEvent('confirm');
    },
    onCancel() {
      this.triggerEvent('cancel');
    },
    noop() {},
  },
});
