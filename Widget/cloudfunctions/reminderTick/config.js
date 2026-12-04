// 申请到订阅消息模板后填写（和 miniprogram/config.js 的 tmplIds 一样）。
module.exports = {
  tmplIds: {
    morning: '',
    night: '',
  },
  // 开发版测试用 'developer'，体验版 'trial'，正式版 'formal'
  state: 'developer',
  // 依申请到的模板字段改名：例如「提醒内容 thing1」「提醒时间 time2」。thing 最多 20 个字。
  buildData: (text, time) => ({
    thing1: { value: text },
    time2: { value: time },
  }),
};
