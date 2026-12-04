// 提醒：一次性订阅消息＋每次刷完一键续订，发送由云函数处理（docs/06 §2.5.1）。
// config.js 没填云环境或模板 ID 时，enabled() 为 false，按钮会说明「还没开通」，其余功能照常。
const config = require('../config');
const T = require('./time');

const ACCEPT = ['accept', 'acceptWithAudio', 'acceptWithAlert'];
const SLOTS = ['morning', 'night'];

function enabled() {
  return !!(config.cloudEnv && config.tmplIds && (config.tmplIds.night || config.tmplIds.morning));
}

function tmplFor(slot) {
  return config.tmplIds[slot] || config.tmplIds.night || config.tmplIds.morning;
}

// 下一个会到的提醒时段（纯函数）
function nextSlot(ts, times) {
  const now = T.clockMin(ts);
  const wait = (hm) => (T.parseHM(hm) - now + 1440) % 1440;
  return wait(times.morning) <= wait(times.night) ? 'morning' : 'night';
}

// 时段对应的刷牙时间（刷完后续订「明天这个时间」）
function slotOfPeriod(p) {
  return p === 'morning' ? 'morning' : 'night';
}

// 必须在点击事件里直接调用（wx.requestSubscribeMessage 只能由点击触发）
function subscribe(slots, times) {
  return new Promise((resolve) => {
    if (!enabled()) {
      resolve({ status: 'disabled' });
      return;
    }
    const ids = [];
    const slotOf = {};
    slots.forEach((s) => {
      const id = tmplFor(s);
      if (id && ids.indexOf(id) < 0) {
        ids.push(id);
        slotOf[id] = s;
      }
    });
    wx.requestSubscribeMessage({
      tmplIds: ids,
      success(res) {
        const accepted = ids.filter((id) => ACCEPT.indexOf(res[id]) >= 0).map((id) => slotOf[id]);
        if (!accepted.length) {
          resolve({ status: 'reject' });
          return;
        }
        Promise.all(accepted.map((slot) => wx.cloud.callFunction({
          name: 'reminderSubscribe',
          data: { slot, time: times[slot], add: 1 },
        })))
          .then(() => resolve({ status: 'accept', slots: accepted }))
          .catch(() => resolve({ status: 'error' }));
      },
      fail() {
        resolve({ status: 'error' });
      },
    });
  });
}

function updateTimes(times) {
  if (!enabled()) return Promise.resolve(null);
  return Promise.all(SLOTS.map((slot) => wx.cloud.callFunction({
    name: 'reminderSubscribe',
    data: { slot, time: times[slot], add: 0 },
  }))).catch(() => null);
}

// 读自己的提醒资料（集合权限：仅创建者可读写）
function status() {
  if (!enabled()) return Promise.resolve(null);
  return wx.cloud.database().collection('reminders').limit(1).get()
    .then((r) => r.data[0] || null)
    .catch(() => null);
}

function removeAll() {
  if (!enabled()) return Promise.resolve(null);
  return wx.cloud.callFunction({ name: 'reminderDelete' }).catch(() => null);
}

function toastFor(result) {
  switch (result.status) {
    case 'accept': return '好，到点微信提醒你';
    case 'reject': return '没关系，你也可以每天自己打开齿守';
    case 'disabled': return '提醒功能还没开通（开发版）';
    default: return '提醒没设置成功，稍后可以在「我的」里再试';
  }
}

module.exports = { SLOTS, enabled, nextSlot, slotOfPeriod, subscribe, updateTimes, status, removeAll, toastFor };
