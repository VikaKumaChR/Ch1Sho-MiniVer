// 新用户引导（OOBE）的状态机（docs/06 §2.1、docs/07）。next() 是纯函数；load/save 存本机。
// 第二轮：开场（N0）没有略过；需要填个人资料的题目用题目里的「不想回答」，
// 只有 N2（问卷用途与同意）可以整组不答；提醒（N7、N9）可以选不用。
const store = require('./store');

const INITIAL = {
  node: 'N0',
  qIndex: 0,
  answers: {},
  consent: null,
  done: false,
  skipped: false,
  waitFirstBrush: false,
};

const BRUSH_PERIODS = ['morning', 'night', 'late'];

function load() {
  return Object.assign({}, INITIAL, store.get('oobe', {}));
}

function save(st) {
  store.set('oobe', st);
  return st;
}

function next(node, action, ctx) {
  const c = ctx || {};
  switch (node) {
    case 'N0': return 'N1';
    case 'N1': return action === 'unsure' ? 'N1K' : 'N2';
    case 'N1K': return 'N2';
    case 'N2': return action === 'agree' ? 'N3' : 'N5';
    // 第五轮（docs/10）：饮食、清洁、作息、年龄段都在 N3 一题一题问完（data/assessment.js FLOW）
    case 'N3': return c.hasScored ? 'N4R' : 'N5';
    case 'N4': return c.hasScored ? 'N4R' : 'N5'; // 旧版存下的步骤
    case 'N4R': return 'N5';
    case 'N5': return 'N6';
    case 'N6': return BRUSH_PERIODS.indexOf(c.period) >= 0 ? 'BRUSH' : 'N7';
    case 'N7': return 'EXIT_WAIT';
    case 'N9': return 'EXIT_DONE';
    default: return 'EXIT_DONE';
  }
}

module.exports = { INITIAL, load, save, next };
