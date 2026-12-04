// 日历下方的牙齿动画（第六轮 docs/11 起；第七轮 docs/12 改成「一颗牙齿」的素描，元件名沿用 tooth-planet）。
// 画法在 utils/planet.js（纯计算）；这里只管 canvas、动画循环和省电：
// - 每一帧都画（Canvas.requestAnimationFrame，跟着屏幕原生刷新率；基础库 2.7.0 起）；线条颤动在 planet.js 里每秒换 12 张预先画好的图。
// - 页面隐藏就停（pageLifetimes.hide）；日历的详情面板打开时，页面直接把这个元件拿掉（开发者工具会把 canvas 画在最上层）。
// - 系统开了「减少动态效果」：只画一张静止的画面。
const P = require('../../utils/planet');
const PF = require('../../vendor/perfect-freehand');
const W = require('../../utils/wave');

const STILL_AT = 2; // 减少动态时停在这一刻（牙齿摆正、浮在中间）

Component({
  options: { addGlobalClass: true },
  properties: {
    height: { type: Number, value: 0 },
    color: { type: String, value: '#87521b' },
  },
  observers: {
    height(h) {
      if (this.cv && h > 0) this.setup();
    },
    color() {
      if (this.reduced) this.drawStill();
    },
  },
  lifetimes: {
    ready() {
      this.elapsed = 0;
      this.detectReducedMotion(() => this.setup());
    },
    detached() {
      this.stop();
    },
  },
  pageLifetimes: {
    show() {
      this.start();
    },
    hide() {
      this.stop();
    },
  },
  methods: {
    // 换高度（例如月份从 5 行变 6 行）时重新量 canvas
    setup() {
      this.stop();
      W.initCanvas(this, '#planet').then((cv) => {
        if (!cv || !cv.width || !cv.height) return;
        this.cv = cv;
        if (!this.planet) this.planet = P.create(PF.getStroke);
        this.planet.resize(cv.width, cv.height);
        if (this.reduced) this.drawStill();
        else this.start();
      });
    },

    detectReducedMotion(done) {
      this.createSelectorQuery().select('.rm-probe').fields({ computedStyle: ['animationName'] }).exec((res) => {
        const name = res && res[0] && res[0].animationName;
        this.reduced = typeof name === 'string' && name.indexOf('tk-motion-reduce') >= 0;
        done();
      });
    },

    drawStill() {
      if (this.cv && this.planet) this.planet.draw(this.cv.ctx, STILL_AT, this.data.color);
    },

    start() {
      if (!this.cv || !this.planet || this.running || this.reduced) return;
      const canvas = this.cv.canvas;
      if (!canvas.requestAnimationFrame) {
        this.drawStill();
        return;
      }
      this.running = true;
      const t0 = Date.now() - (this.elapsed || 0); // 从上次停下的地方接着动
      const tick = () => {
        if (!this.running) return;
        this.elapsed = Date.now() - t0;
        this.planet.draw(this.cv.ctx, this.elapsed / 1000, this.data.color);
        this.raf = canvas.requestAnimationFrame(tick);
      };
      this.raf = canvas.requestAnimationFrame(tick);
    },

    stop() {
      this.running = false;
      if (this.raf && this.cv && this.cv.canvas.cancelAnimationFrame) this.cv.canvas.cancelAnimationFrame(this.raf);
      this.raf = 0;
    },
  },
});
