// 波浪（第三轮 docs/08）：M3 Expressive 的圆形波浪进度指示器（计时器），画在 canvas 2d 上。
// 第四轮（docs/09）：奖励条取消，线性波浪不再用到；SPEC.linear 留着当背景水波的数值依据（components/water-bg）。
// 一周的水波不在这里：改用 CSS 画（components/water-bg），开发者工具里 canvas 会浮在最上层、位置也会错。
// 规格：androidx compose material3 WavyProgressIndicator.kt 与 Linear/CircularProgressIndicatorTokens.kt（androidx-main）
//   圆形：线宽 4、振幅 1.6、波长 15、轨道间隙 4（Space50）；线性：线宽 4、振幅 3、波长 40、轨道间隙 4、终点圆点 4、容器高 10；
//   波速＝每秒一个波长（waveSpeed = wavelength）；进度 ≤10% 或 ≥95% 时振幅为 0，变化用 500ms 过渡；
//   颜色：进度 primary、轨道 secondary-container（实心色）。

const SPEC = {
  circular: { stroke: 4, amplitude: 1.6, wavelength: 15, gap: 4 },
  linear: { stroke: 4, amplitude: 3, wavelength: 40, gap: 4, stop: 4, height: 10 },
  ampTransitionMs: 500,
};

// Compose WavyProgressIndicatorDefaults.indicatorAmplitude
function amplitudeFor(progress) {
  return progress <= 0.1 || progress >= 0.95 ? 0 : 1;
}

// 振幅过渡：每次画的时候往目标靠近（500ms 走完）
function easeAmp(cur, target, dtMs) {
  const step = dtMs / SPEC.ampTransitionMs;
  if (Math.abs(target - cur) <= step) return target;
  return cur + (target > cur ? step : -step);
}

function pixelRatio() {
  try {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    return info.pixelRatio || 2;
  } catch (e) {
    return 2;
  }
}

// 取得 canvas 2d 节点并按像素比放大，回传 { canvas, ctx, width, height }（宽高是 CSS px）
function initCanvas(scope, selector) {
  return new Promise((resolve) => {
    const q = scope && scope.createSelectorQuery ? scope.createSelectorQuery() : wx.createSelectorQuery();
    q.select(selector).fields({ node: true, size: true }).exec((res) => {
      const r = res && res[0];
      if (!r || !r.node) {
        resolve(null);
        return;
      }
      const canvas = r.node;
      const dpr = pixelRatio();
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      resolve({ canvas, ctx, width: r.width, height: r.height });
    });
  });
}

// 动画循环：约 30fps（隔一帧画一次，省电）；draw(秒数, 距上次的毫秒数)。回传 { stop }
function loop(canvas, draw) {
  let running = true;
  let frame = 0;
  const start = Date.now();
  let last = start;
  const raf = canvas && canvas.requestAnimationFrame ? canvas.requestAnimationFrame.bind(canvas) : (fn) => setTimeout(fn, 16);
  const tick = () => {
    if (!running) return;
    frame += 1;
    if (frame % 2 === 0) {
      const now = Date.now();
      draw((now - start) / 1000, now - last);
      last = now;
    }
    raf(tick);
  };
  raf(tick);
  return { stop() { running = false; } };
}

// 圆形波浪进度（计时器）。o: { size, progress 0–1, amp 0–1, t 秒, active, track }
function drawWavyRing(ctx, o) {
  const s = SPEC.circular;
  const cx = o.size / 2;
  const cy = o.size / 2;
  const R = o.size / 2 - s.stroke / 2 - s.amplitude;
  const C = 2 * Math.PI * R;
  const n = Math.max(1, Math.round(C / s.wavelength)); // 整数个波，首尾接得上
  const k = (2 * Math.PI * n) / C;
  const A = s.amplitude * (o.amp || 0);
  const start = -Math.PI / 2;
  const p = Math.max(0, Math.min(1, o.progress));
  const sweep = 2 * Math.PI * p;
  const gapAngle = (s.gap + s.stroke) / R; // 圆头也算进间隙
  ctx.clearRect(0, 0, o.size, o.size);
  ctx.lineWidth = s.stroke;
  ctx.lineCap = 'round';
  // 轨道：平直、在进度之后，留 4px 间隙
  const t0 = start + sweep + (p > 0 ? gapAngle : 0);
  const t1 = start + 2 * Math.PI - (p > 0 ? gapAngle : 0);
  if (p < 1 && t1 > t0) {
    ctx.strokeStyle = o.track;
    ctx.beginPath();
    ctx.arc(cx, cy, R, t0, t1);
    ctx.stroke();
  }
  // 进度：波浪，沿着圆周每秒移动一个波长
  if (p > 0) {
    ctx.strokeStyle = o.active;
    ctx.beginPath();
    const steps = Math.max(12, Math.ceil((sweep * R) / 2));
    for (let i = 0; i <= steps; i++) {
      const a = start + (sweep * i) / steps;
      const r = R + A * Math.sin(k * (a - start) * R - 2 * Math.PI * (o.t || 0));
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}



module.exports = { SPEC, amplitudeFor, easeAmp, initCanvas, loop, drawWavyRing };
