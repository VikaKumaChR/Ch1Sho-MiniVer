// 本机存储。全部 key 加前缀 tk.v1.；单个 key ≤ 1MB、总量 ≤ 10MB（微信官方限制）。
// 测试时可用 useBackend(memoryBackend()) 换成内存版。

const PREFIX = 'tk.v1.';
let backend = null;

function wxBackend() {
  return {
    get: (k) => wx.getStorageSync(k),
    set: (k, v) => wx.setStorageSync(k, v),
    remove: (k) => wx.removeStorageSync(k),
    keys: () => wx.getStorageInfoSync().keys,
  };
}

function memoryBackend() {
  const m = new Map();
  const clone = (v) => JSON.parse(JSON.stringify(v));
  return {
    get: (k) => (m.has(k) ? clone(m.get(k)) : ''),
    set: (k, v) => m.set(k, clone(v)),
    remove: (k) => m.delete(k),
    keys: () => Array.from(m.keys()),
  };
}

function current() {
  if (!backend) backend = wxBackend();
  return backend;
}

function useBackend(b) {
  backend = b;
}

function get(name, def) {
  const v = current().get(PREFIX + name);
  return v === '' || v === undefined || v === null ? def : v;
}

function set(name, value) {
  current().set(PREFIX + name, value);
}

function clearAll() {
  const b = current();
  b.keys().filter((k) => k.indexOf(PREFIX) === 0).forEach((k) => b.remove(k));
}

module.exports = { PREFIX, get, set, clearAll, useBackend, memoryBackend };
