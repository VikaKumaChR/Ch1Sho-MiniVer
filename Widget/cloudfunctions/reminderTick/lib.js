// 提醒发送的纯逻辑（方便在本机测试）。触发器时区是 UTC+8。
const TEXT = {
  morning: '早上刷牙两分钟，用含氟牙膏',
  night: '睡前刷牙两分钟，刷完只喝白开水',
};

function pad(n) {
  return (n < 10 ? '0' : '') + n;
}

// 时间戳 → 北京时间的 HH:MM 与 YYYY-MM-DD
function nowCN(ts) {
  const d = new Date(ts + 8 * 3600 * 1000);
  return {
    hm: pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()),
    date: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()),
  };
}

// 这个时段现在该不该发：时间到了、还有次数、今天还没发
function isDue(slotDoc, hm, date) {
  return !!slotDoc && slotDoc.time === hm && slotDoc.quota > 0 && slotDoc.lastSentDate !== date;
}

// 订阅消息内容；点开直接进计时页（docs/06 §2.5.1）
function message(slot, slotDoc, cfg) {
  return {
    templateId: cfg.tmplIds[slot] || cfg.tmplIds.night,
    page: 'pages/brush/brush?from=reminder&slot=' + slot,
    data: cfg.buildData(TEXT[slot], slotDoc.time),
    miniprogramState: cfg.state,
    lang: 'zh_CN',
  };
}

module.exports = { TEXT, nowCN, isDue, message };
