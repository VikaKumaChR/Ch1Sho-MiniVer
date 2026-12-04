const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const O = require('../miniprogram/utils/oobe');
const RM = require('../miniprogram/utils/reminder');
const { at } = require('./helpers');

const OOBE_WXML = fs.readFileSync(path.join(__dirname, '..', 'miniprogram', 'pages', 'oobe', 'oobe.wxml'), 'utf8');

function screen(node) {
  const m = OOBE_WXML.match(new RegExp("<view wx:if=\"\\{\\{node === '" + node + "'[\\s\\S]*?(?=\\n  <!-- )"));
  assert.ok(m, '找不到 ' + node);
  return m[0];
}

test('开场（金句）没有略过，只有「开始」', () => {
  const n0 = screen('N0');
  ['略过', '跳过', '之后再说', '以后再说'].forEach((w) => assert.ok(n0.indexOf(w) < 0, 'N0 出现「' + w + '」'));
  assert.equal(O.next('N0', 'start'), 'N1');
  assert.equal(O.next('N0', 'later'), 'N1', '没有离开引导的出口');
});

test('引导里没有「跳过」：问卷用「不想回答」，只有 N2 可以整组不答', () => {
  assert.ok(OOBE_WXML.indexOf('跳过') < 0, 'oobe.wxml 还有「跳过」');
  assert.ok(OOBE_WXML.indexOf('不想回答') >= 0);
  assert.equal(O.next('N2', 'decline'), 'N5');
});

test('完整流程：刷牙时间直接去计时', () => {
  const route = [];
  let node = 'N0';
  const actions = { N0: 'start', N1: 'unsure', N1K: 'ok', N2: 'agree', N3: 'next', N4R: 'ok', N5: 'next', N6: 'auto' };
  while (actions[node]) {
    route.push(node);
    node = O.next(node, actions[node], { hasScored: true, period: 'night' });
  }
  assert.deepEqual(route, ['N0', 'N1', 'N1K', 'N2', 'N3', 'N4R', 'N5', 'N6'], '第五轮：作息题并进 N3，没有 N4');
  assert.equal(node, 'BRUSH');
});

test('每个节点都有明确的下一步，最后离开引导', () => {
  const act = { N0: 'start', N1: 'know', N1K: 'ok', N2: 'decline', N3: 'next', N4R: 'ok', N5: 'next', N6: 'auto', N7: 'save', N9: 'no' };
  Object.keys(act).forEach((n) => {
    let node = n;
    for (let i = 0; i < 20 && node.indexOf('EXIT') !== 0 && node !== 'BRUSH'; i++) {
      const next = O.next(node, act[node], { period: 'other' });
      assert.notEqual(next, node, node + ' 卡住了');
      node = next;
    }
    assert.ok(node.indexOf('EXIT') === 0 || node === 'BRUSH', n + ' 没有走出引导');
  });
});

test('不是刷牙时间 → 设提醒 → 等第一次刷牙', () => {
  assert.equal(O.next('N6', 'auto', { period: 'other' }), 'N7');
  assert.equal(O.next('N7', 'save'), 'EXIT_WAIT');
});

test('问卷全部选「不想回答」时不显示结果页', () => {
  assert.equal(O.next('N3', 'next', { hasScored: false }), 'N5');
  assert.equal(O.next('N4', 'next', { hasScored: true }), 'N4R', '旧版停在 N4 的人也走得出去');
});

test('下一个提醒时段', () => {
  const times = { morning: '07:45', night: '23:00' };
  assert.equal(RM.nextSlot(at(2026, 12, 2, 6, 0), times), 'morning');
  assert.equal(RM.nextSlot(at(2026, 12, 2, 12, 0), times), 'night');
  assert.equal(RM.nextSlot(at(2026, 12, 2, 23, 30), times), 'morning');
});

test('没设定云环境时，提醒功能关闭', () => {
  assert.equal(RM.enabled(), false);
});
