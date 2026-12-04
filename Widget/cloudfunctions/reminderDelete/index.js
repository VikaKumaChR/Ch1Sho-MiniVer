// 「我的 → 删除全部资料」时调用：删除这位用户在云端的提醒资料。
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, error: 'no-openid' };
  const r = await db.collection('reminders').where({ _openid: OPENID }).remove();
  return { ok: true, removed: r.stats ? r.stats.removed : 0 };
};
