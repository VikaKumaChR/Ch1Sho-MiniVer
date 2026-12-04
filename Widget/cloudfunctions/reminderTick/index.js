// 定时触发器每分钟执行：把到点、还有次数、今天还没发的提醒发出去（docs/06 §2.5.1）。
const cloud = require('wx-server-sdk');
const lib = require('./lib');
const cfg = require('./config');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;
const SLOTS = ['morning', 'night'];

exports.main = async () => {
  const { hm, date } = lib.nowCN(Date.now());
  const col = db.collection('reminders');
  let sent = 0;
  let skipped = 0;
  for (const slot of SLOTS) {
    const res = await col.where({ [slot]: { time: hm, quota: _.gt(0), lastSentDate: _.neq(date) } }).limit(100).get();
    for (const doc of res.data) {
      if (!lib.isDue(doc[slot], hm, date)) continue;
      // 先占用「今天已发」，触发器重复执行时不会发两次
      const claim = await col.where({ _id: doc._id, [slot]: { lastSentDate: _.neq(date) } })
        .update({ data: { [slot]: { lastSentDate: date } } });
      if (!claim.stats || claim.stats.updated !== 1) {
        skipped += 1;
        continue;
      }
      try {
        await cloud.openapi.subscribeMessage.send(Object.assign({ touser: doc._openid }, lib.message(slot, doc[slot], cfg)));
        await col.doc(doc._id).update({ data: { [slot]: { quota: _.inc(-1) }, updatedAt: Date.now() } });
        sent += 1;
      } catch (err) {
        // 43101：用户没有订阅，或一次性订阅的次数用完 → 归零，等下次续订
        const code = err && (err.errCode || err.errcode);
        if (code === 43101) await col.doc(doc._id).update({ data: { [slot]: { quota: 0 } } });
        skipped += 1;
      }
    }
  }
  return { hm, date, sent, skipped };
};
