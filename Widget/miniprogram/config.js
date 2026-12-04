// 发布前要填的设置。留空＝提醒功能关闭（其余功能照常可用）。
module.exports = {
  // 微信云开发环境 ID（开发者工具「云开发」控制台里看）
  cloudEnv: '',
  // 订阅消息模板 ID（公众平台「订阅消息」里申请）。早晚可以是同一个模板。
  tmplIds: {
    morning: '',
    night: '',
  },
  // 字体自行托管的 https 目录（放 fonts/dist 里的 tk-rounded-400/500/700.woff）。
  // 要开 CORS 给 servicewechat.com、Content-Type 用 font/woff。留空＝用程序包里的子集。
  fontBaseUrl: '',
};
