// 小程序端在用户同意订阅后调用：写入提醒时间，该时段次数 +1。
// 云端只存：openid、早晚提醒时间、各时段剩余次数、最后发送日期（docs/06 §2.5.1）。
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const SLOTS = ['morning', 'night'];
const DEFAULTS = { morning: '07:45', night: '23:00' };
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, error: 'no-openid' };
  const slot = event.slot;
  const time = event.time;
  const add = event.add === 1 ? 1 : 0;
  if (SLOTS.indexOf(slot) < 0) return { ok: false, error: 'bad-slot' };
  if (time !== undefined && !HM.test(time)) return { ok: false, error: 'bad-time' };

  const col = db.collection('reminders');
  const found = await col.where({ _openid: OPENID }).limit(1).get();
  if (!found.data.length) {
    const doc = { _openid: OPENID, updatedAt: Date.now() };
    SLOTS.forEach((s) => { doc[s] = { time: DEFAULTS[s], quota: 0, lastSentDate: '' }; });
    if (time) doc[slot].time = time;
    doc[slot].quota = add;
    await col.add({ data: doc });
    return { ok: true, created: true };
  }
  const part = {};
  if (time) part.time = time;
  if (add) part.quota = _.inc(1);
  const patch = { updatedAt: Date.now() };
  if (Object.keys(part).length) patch[slot] = part;
  await col.doc(found.data[0]._id).update({ data: patch });
  return { ok: true };
};
