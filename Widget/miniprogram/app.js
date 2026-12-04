const config = require('./config');
const font = require('./utils/font');
const R = require('./utils/records');

App({
  onLaunch() {
    // 第二轮改了每日阶段的结构：今天的旧记录换成新结构，过去的记录照旧计算（utils/records.js）
    R.migrate(Date.now());
    // 思源柔黑子集（utils/font.js）。要在 app.js 调用，global 才会对全部页面生效；
    // 放到下一轮事件再载入，不拖慢启动（载入前先显示备用字体）。
    this.fontState = font.state; // 给自动化测试检查字体有没有载入
    setTimeout(() => font.load(), 0);
    // 云开发只用来发提醒（docs/06 §2.5.1）；没配置环境 ID 时整个提醒功能关闭，其余功能照常。
    if (config.cloudEnv && wx.cloud) {
      wx.cloud.init({ env: config.cloudEnv, traceUser: false });
    }
  },

  // 只给开发版的自动化测试用（tools/e2e.js）：把「现在」改成今天（再加 dayOffset 天）的 hh:mm，
  // 模拟早上、午间、睡前、熬夜和一周的其他天。正式版（release）不会生效。不传参数＝恢复真实时间。
  setClockForTest(hh, mm, dayOffset) {
    let env = 'release';
    try {
      env = wx.getAccountInfoSync().miniProgram.envVersion;
    } catch (e) { /* 拿不到就当正式版 */ }
    if (env === 'release') return false;
    if (!Date.realNow) Date.realNow = Date.now;
    if (hh === undefined || hh === null) {
      Date.now = Date.realNow;
      return true;
    }
    const T = require('./utils/time');
    const start = T.getDayStart();
    const d = new Date(Date.realNow());
    if (d.getHours() * 60 + d.getMinutes() < start) d.setDate(d.getDate() - 1);
    d.setDate(d.getDate() + (dayOffset || 0));
    d.setHours(hh, mm || 0, 0, 0);
    if (hh * 60 + (mm || 0) < start) d.setDate(d.getDate() + 1);
    const target = d.getTime();
    const base = Date.realNow();
    Date.now = () => target + (Date.realNow() - base);
    return true;
  },
});
