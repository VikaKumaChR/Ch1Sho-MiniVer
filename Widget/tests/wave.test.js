// 波浪（docs/08）：M3 Expressive 振幅规则（计时器、奖励条）；首页一周的水波改用 CSS，规格在 content.test.js 检查
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../miniprogram/utils/wave');

function fakeCtx() {
  const calls = [];
  const rec = (name) => (...args) => calls.push({ name, args });
  return {
    calls,
    clearRect: rec('clearRect'), fillRect: rec('fillRect'), beginPath: rec('beginPath'), moveTo: rec('moveTo'),
    lineTo: rec('lineTo'), closePath: rec('closePath'), fill: rec('fill'), stroke: rec('stroke'), arc: rec('arc'),
    set fillStyle(v) { calls.push({ name: 'fillStyle', args: [v] }); },
    set strokeStyle(v) { calls.push({ name: 'strokeStyle', args: [v] }); },
    set lineWidth(v) { calls.push({ name: 'lineWidth', args: [v] }); },
    set lineCap(v) { calls.push({ name: 'lineCap', args: [v] }); },
  };
}

test('振幅：进度 ≤10% 或 ≥95% 时为 0（Compose indicatorAmplitude），过渡 500ms', () => {
  assert.equal(W.amplitudeFor(0.05), 0);
  assert.equal(W.amplitudeFor(0.5), 1);
  assert.equal(W.amplitudeFor(0.97), 0);
  assert.equal(W.easeAmp(0, 1, 250), 0.5);
  assert.equal(W.easeAmp(0.9, 1, 250), 1);
});

test('圆形波浪：进度 0 只画轨道；进度 1 只画进度（没有轨道）', () => {
  const draw = (progress) => {
    const ctx = fakeCtx();
    W.drawWavyRing(ctx, { size: 248, progress, amp: 0, t: 0, active: '#a', track: '#t' });
    return ctx.calls.filter((c) => c.name === 'strokeStyle').map((c) => c.args[0]);
  };
  assert.deepEqual(draw(0), ['#t']);
  assert.deepEqual(draw(1), ['#a']);
  assert.deepEqual(draw(0.5), ['#t', '#a']);
});
