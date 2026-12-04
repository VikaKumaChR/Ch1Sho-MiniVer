// 日历页的牙齿星球（第六轮 docs/11 起）。只有计算和画图，不碰 wx：小程序的 canvas 2d、浏览器的 canvas、单元测试都能用。
//
// 画面：大牙齿是星球，外面一圈环，一颗小牙齿卫星沿着环绕（第七轮你说「一颗牙齿足以」＝卫星只留一颗）。
// 素描的画法（第七轮：第六轮的线条抖得像果冻）：
// - 果冻感的原因：第六轮的颤动是低频的连续杂讯，整条轮廓一起缓缓扭动，再加上整颗牙随呼吸缩放。
// - 现在：星球的轮廓分三笔（牙冠到右侧、右根经牙根中间到左根、左侧回到起点），每笔两头稍微画过头、交接处交叉，
//   再叠一层更淡、更细、错开 2px 的「第二遍」，像铅笔素描；环和卫星各一笔，同样两头画过头。
// - 手画的不平只在小尺度：每 4 个点一个随机起伏、幅度约 0.6px，不会整条一起波动。
// - 颤动（line boil）：预先画好 3 张，每秒 12 张轮流换——传统手绘动画「一秒 12 张、同一张图重画几遍」的做法。
// - 运动只做刚体：星球和环一起上下浮动 3px，不缩放；卫星沿着环绕、自己轻轻摆动，绕到后面时连续地远一点、小一点、淡一点（透视）。
// - 笔压：先按「笔速」重新取点（转弯慢、点密；直线快、点疏），再交给 perfect-freehand（vendor/，MIT）依点的疏密模拟笔压：
//   快的地方细、转弯处粗。最细的线不小于 1.5px（Elements.md）。
// - 动态：主循环 8 秒（6～10 秒，对应呼吸）。浮动用 sine ease-in-out；卫星 8 秒一圈，每半圈一段 back 缓动——
//   慢起、加速、慢停、微微冲过头（AnimateThought 原型的「一点人味」）；不用线性。运动每一帧都算（原生刷新率）。
// - 星球挡住环的后半圈和绕到后面的卫星（destination-out 把星球里面挖空，背景的水波照样透出来）。

const TAU = Math.PI * 2;
const CYCLE = 8; // 秒
const BOIL_FPS = 12; // 每秒换几张
const TAKES = 3; // 预先画好的张数
const ROUGH = 0.6; // px：主线手画的小起伏
const FLOAT = 3; // px：星球和环一起上下浮动
const GHOST_SHIFT = 2; // px：第二遍和主线错开的距离
const SAT_SIZE = 0.19; // 卫星大小（星球半高的比例；第七轮你说再小一点：0.26 → 0.19）

// 臼齿轮廓的控制点（单位坐标：中心 0,0，高约 2；从左上牙尖开始，顺时针），闭合 Catmull-Rom 连成平滑曲线
const TOOTH = [
  [-0.5, -0.95], [-0.22, -0.9], [0, -0.74], [0.22, -0.9], [0.5, -0.95],
  [0.8, -0.75], [0.9, -0.4], [0.78, 0],
  [0.68, 0.4], [0.58, 0.85], [0.42, 0.95], [0.28, 0.7], [0.14, 0.32],
  [0, 0.22],
  [-0.14, 0.32], [-0.28, 0.7], [-0.42, 0.95], [-0.58, 0.85], [-0.68, 0.4],
  [-0.78, 0], [-0.9, -0.4], [-0.8, -0.75],
];
// 星球轮廓的三笔在闭合曲线上的范围（比例）：前后互相重叠一点，交接处会交叉
const STROKES = [[-0.04, 0.4], [0.36, 0.72], [0.68, 0.985]];
// 牙冠左上角的一笔反光
const SHINE = [[-0.56, -0.5], [-0.5, -0.66], [-0.36, -0.74]];

// ---------- 缓动 ----------
function sine(x) {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function back(x) {
  const c = 0.9 * 1.525;
  return x < 0.5
    ? (Math.pow(2 * x, 2) * ((c + 1) * 2 * x - c)) / 2
    : (Math.pow(2 * x - 2, 2) * ((c + 1) * (x * 2 - 2) + c) + 2) / 2;
}

function frac(x) {
  return x - Math.floor(x);
}

function hash(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return (h - Math.floor(h)) * 2 - 1;
}

// ---------- 曲线 ----------
// 闭合（closed）或开放的 Catmull-Rom → 密集的点
function catmull(points, perSeg, closed) {
  const out = [];
  const n = points.length;
  const segs = closed ? n : n - 1;
  const at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(points[n - 1].slice());
  return out;
}

// 闭合曲线取一段（from、to 是 0～1 的比例，可以小于 0 或大于 1＝绕过起点）
function openPart(loop, from, to) {
  const n = loop.length;
  const a = Math.round(from * n);
  const b = Math.round(to * n);
  const out = [];
  for (let i = a; i <= b; i++) out.push(loop[((i % n) + n) % n].slice());
  return out;
}

// 两头顺着切线方向多画一点（画过头）
function overshoot(poly, px) {
  const n = poly.length;
  if (n < 2) return poly.slice();
  const ext = (p, q) => {
    const dx = p[0] - q[0];
    const dy = p[1] - q[1];
    const l = Math.hypot(dx, dy) || 1;
    return [p[0] + (dx / l) * px, p[1] + (dy / l) * px];
  };
  return [ext(poly[0], poly[1])].concat(poly, [ext(poly[n - 1], poly[n - 2])]);
}

// 依「笔速」重新取点：转弯处（曲率大）慢、点密；直的地方快、点疏。回传 count 个点
function penPath(poly, count, slow) {
  const n = poly.length;
  if (n < 3) return poly.slice();
  const len = [];
  for (let i = 0; i < n - 1; i++) len.push(Math.hypot(poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]) || 1e-6);
  const k = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const a1 = Math.atan2(poly[i][1] - poly[i - 1][1], poly[i][0] - poly[i - 1][0]);
    const a2 = Math.atan2(poly[i + 1][1] - poly[i][1], poly[i + 1][0] - poly[i][0]);
    let d = Math.abs(a2 - a1);
    if (d > Math.PI) d = TAU - d;
    k[i] = d / ((len[i - 1] + len[i]) / 2);
  }
  const kmax = Math.max.apply(null, k) || 1;
  const v = k.map((x) => Math.max(0.25, 1 - slow * Math.pow(x / kmax, 0.7)));
  const time = [0];
  for (let i = 0; i < n - 1; i++) time.push(time[i] + len[i] / ((v[i] + v[i + 1]) / 2));
  const total = time[n - 1];
  const out = [];
  let j = 0;
  for (let s = 0; s < count; s++) {
    const t = (total * s) / (count - 1);
    while (j < n - 2 && time[j + 1] < t) j += 1;
    const u = (t - time[j]) / ((time[j + 1] - time[j]) || 1);
    out.push([poly[j][0] + (poly[j + 1][0] - poly[j][0]) * u, poly[j][1] + (poly[j + 1][1] - poly[j][1]) * u]);
  }
  return out;
}

// 手画的小起伏：每 step 个点一个随机值，中间线性接起来，沿法线推开；shift＝整条往旁边错开多少（第二遍用）
function rough(points, seed, amp, shift) {
  const n = points.length;
  const step = 4;
  const keys = [];
  for (let k = 0; k <= Math.ceil(n / step) + 1; k++) keys.push(hash(k * 1.7 + seed, seed * 3.1) * amp);
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(n - 1, i + 1)];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    const k = i / step;
    const k0 = Math.floor(k);
    const o = keys[k0] + (keys[k0 + 1] - keys[k0]) * (k - k0) + (shift || 0);
    return [p[0] - (ty / l) * o, p[1] + (tx / l) * o];
  });
}

function scale(points, s) {
  return points.map((p) => [p[0] * s, p[1] * s]);
}

function ellipseArc(rx, ry, from, to, count) {
  const out = [];
  for (let i = 0; i <= count; i++) {
    const a = from + ((to - from) * i) / count;
    out.push([rx * Math.cos(a), ry * Math.sin(a)]);
  }
  return out;
}

// perfect-freehand 的轮廓 → 填满（用二次曲线连中点，边缘比较圆滑）
function fillOutline(ctx, o) {
  if (!o || o.length < 3) return;
  ctx.beginPath();
  ctx.moveTo((o[0][0] + o[1][0]) / 2, (o[0][1] + o[1][1]) / 2);
  for (let i = 1; i <= o.length; i++) {
    const a = o[i % o.length];
    const b = o[(i + 1) % o.length];
    ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  ctx.closePath();
  ctx.fill();
}

function strokeOpts(size) {
  return {
    size,
    thinning: 0.7, // 笔压变化（原型 pressure 0.6～0.85）
    smoothing: 0.55,
    streamline: 0.35,
    simulatePressure: true,
    start: { taper: size * 5 },
    end: { taper: size * 6 },
    last: true,
  };
}

// ---------- 场景 ----------
function layout(w, h) {
  const R = Math.max(18, Math.min(h * 0.3, w * 0.16)); // 星球（大牙齿）半高
  const loop = catmull(TOOTH, 10, true);
  const r = R * SAT_SIZE;
  return {
    w,
    h,
    R,
    cx: w / 2,
    cy: h / 2,
    rx: R * 1.9,
    ry: R * 0.48,
    tilt: -0.2,
    body: scale(loop, R), // 星球里面（挖空用）
    strokes: STROKES.map((s) => penPath(overshoot(scale(openPart(loop, s[0], s[1]), R), R * 0.1), 90, 0.75)),
    shine: penPath(scale(catmull(SHINE, 8, false), R), 24, 0.4),
    ringBack: penPath(overshoot(ellipseArc(R * 1.9, R * 0.48, Math.PI + 0.16, TAU - 0.16, 48), R * 0.06), 70, 0.5),
    ringFront: penPath(overshoot(ellipseArc(R * 1.9, R * 0.48, 0.16, Math.PI - 0.16, 48), R * 0.06), 70, 0.5),
    sat: penPath(overshoot(scale(openPart(loop, 0.03, 1.01), r), r * 0.12), 70, 0.6),
  };
}

// 预先画好的几张；每张都在各自的局部坐标里，之后每一帧只做平移、旋转
function takes(sc, getStroke) {
  const out = [];
  for (let t = 0; t < TAKES; t++) {
    out.push({
      main: sc.strokes.map((p, i) => getStroke(rough(p, 11 + t * 7 + i, ROUGH, 0), strokeOpts(2.8))),
      ghost: sc.strokes.map((p, i) => getStroke(rough(p, 101 + t * 7 + i, ROUGH * 1.8, GHOST_SHIFT), strokeOpts(1.6))),
      shine: getStroke(rough(sc.shine, 201 + t, ROUGH * 0.6, 0), strokeOpts(2)),
      ringBack: getStroke(rough(sc.ringBack, 301 + t, ROUGH, 0), strokeOpts(1.8)),
      ringFront: getStroke(rough(sc.ringFront, 401 + t, ROUGH, 0), strokeOpts(2)),
      sat: getStroke(rough(sc.sat, 501 + t, ROUGH * 0.6, 0), strokeOpts(1.7)), // 卫星小了，线也跟着细一点（不小于 1.5px）
    });
  }
  return out;
}

// 卫星在环上的角度：每半圈（4 秒）一段 back 缓动，所以在左右两端慢下来、微微冲过头再回来
function satAngle(t) {
  const x = t / (CYCLE / 2);
  const half = Math.floor(x);
  return Math.PI * (half + back(x - half)) + 0.6;
}

// 这一刻的姿势
function pose(t) {
  const u = frac(t / CYCLE);
  const bob = -FLOAT * (0.5 - 0.5 * Math.cos(TAU * u)); // 星球和环一起浮动
  const a = satAngle(t);
  return { bob, a, front: Math.sin(a) >= 0, depth: (Math.sin(a) + 1) / 2, spin: -0.3 + 0.35 * Math.sin(TAU * u) };
}

function create(getStroke) {
  let sc = null;
  let shots = null;
  return {
    resize(w, h) {
      sc = layout(w, h);
      shots = takes(sc, getStroke);
    },
    // t＝秒；color＝线条颜色（主题的 primary）
    draw(ctx, t, color) {
      if (!sc) return;
      const take = shots[Math.floor(t * BOIL_FPS) % TAKES];
      const p = pose(t);
      const cy = sc.cy + p.bob;
      const ex = sc.rx * Math.cos(p.a);
      const ey = sc.ry * Math.sin(p.a);
      const sx = sc.cx + ex * Math.cos(sc.tilt) - ey * Math.sin(sc.tilt);
      const sy = cy + ex * Math.sin(sc.tilt) + ey * Math.cos(sc.tilt);
      const drawSat = () => {
        // 透视：绕到后面远一点、淡一点、小一点（连续变化，前后交换的时候不会跳）；这是整颗卫星的远近，不是线条变形
        const k = 0.85 + 0.15 * p.depth;
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.65 * p.depth;
        ctx.translate(sx, sy);
        ctx.rotate(p.spin);
        ctx.scale(k, k);
        fillOutline(ctx, take.sat);
        ctx.restore();
      };
      ctx.clearRect(0, 0, sc.w, sc.h);
      ctx.fillStyle = color;
      // 环的后半圈 → 后面的卫星 → 挖空星球里面 → 星球 → 环的前半圈 → 前面的卫星
      ctx.save();
      ctx.translate(sc.cx, cy);
      ctx.rotate(sc.tilt);
      ctx.globalAlpha = 0.45;
      fillOutline(ctx, take.ringBack);
      ctx.restore();
      if (!p.front) drawSat();
      ctx.save();
      ctx.translate(sc.cx, cy);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.beginPath();
      sc.body.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.35;
      take.ghost.forEach((o) => fillOutline(ctx, o));
      ctx.globalAlpha = 1;
      take.main.forEach((o) => fillOutline(ctx, o));
      ctx.globalAlpha = 0.7;
      fillOutline(ctx, take.shine);
      ctx.restore();
      ctx.save();
      ctx.translate(sc.cx, cy);
      ctx.rotate(sc.tilt);
      ctx.globalAlpha = 0.75;
      fillOutline(ctx, take.ringFront);
      ctx.restore();
      if (p.front) drawSat();
      ctx.globalAlpha = 1;
    },
    scene() {
      return sc;
    },
  };
}

module.exports = { create, CYCLE, BOIL_FPS, TAKES, ROUGH, FLOAT, SAT_SIZE, TOOTH, STROKES, sine, back, pose, satAngle, catmull, penPath, rough, overshoot };
