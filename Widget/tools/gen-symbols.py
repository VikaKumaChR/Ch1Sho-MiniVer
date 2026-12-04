"""产生 miniprogram/styles/symbols.wxss：Material Symbols 图示（含「今天」的牙齿进度）。

用法（在 Widget/ 里）：python -I tools/gen-symbols.py   或   npm run gen:symbols

- 图示：Material Symbols Rounded（opsz 24、GRAD 0；一般 wght 400），SVG 来自
  github.com/google/material-design-icons 的 symbols/web/*/materialsymbolsrounded/，
  已经下载在 tools/symbols/（Apache License 2.0，见 tools/symbols/LICENSE）。
  运行时不连 Google 的服务器：图示做成 CSS mask 的 Data URL，颜色跟着 color 走（currentColor）。
- 牙齿（第四轮 docs/09）：改用同一套的 dentistry，和导航栏其他图示风格一致。描边层＋填色层；
  填色层从牙齿图形的底部往上，按今天完成的轮数（0～3）裁到 0、1/3、2/3、全部（.tooth-fill-0～3）。
  MD3 导航栏用「填色」表示选中；牙齿的填色留给进度，所以选中时照 MD3 的替代做法改用 semibold（wght 600）。
"""
import pathlib
import re
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "symbols"
OUT = ROOT / "miniprogram" / "styles" / "symbols.wxss"

# class 名 → SVG 文件
ICONS = {
    "calendar_month": "calendar_month_24px.svg",
    "calendar_month-fill": "calendar_month_fill1_24px.svg",
    "person": "person_24px.svg",
    "person-fill": "person_fill1_24px.svg",
    "chevron_left": "chevron_left_24px.svg",
    "chevron_right": "chevron_right_24px.svg",
    "arrow_back": "arrow_back_24px.svg",
    "check": "check_24px.svg",
    "check_circle-fill": "check_circle_fill1_24px.svg",
    "circle": "circle_24px.svg",
    "content_copy": "content_copy_24px.svg",
    "play_arrow": "play_arrow_24px.svg",
    # 牙齿进度（custom-tab-bar）：描边／填色，一般与选中（semibold）
    "dentistry": "dentistry_24px.svg",
    "dentistry-fill": "dentistry_fill1_24px.svg",
    "dentistry-strong": "dentistry_wght600_24px.svg",
    "dentistry-strong-fill": "dentistry_wght600fill1_24px.svg",
    # 第五轮（docs/10）：开场的类别图示（全部用填色版，粗细 400）与首页的饮食记录
    "cake": "cake_24px.svg",
    "cake-fill": "cake_fill1_24px.svg",
    "local_cafe": "local_cafe_24px.svg",
    "bedtime-fill": "bedtime_fill1_24px.svg",
    "schedule-fill": "schedule_fill1_24px.svg",
    "accessibility_new": "accessibility_new_24px.svg",
    "dentistry-fill1": "dentistry_fill1_24px.svg",
    # 习惯评估：植物的三个阶段（不用勾、叉或警告类图示）
    "psychiatry-fill": "psychiatry_fill1_24px.svg",
    "potted_plant-fill": "potted_plant_fill1_24px.svg",
    # 第六轮（docs/11）：良好的结果图示 nature（树）放大后容易被误读，换成 local_florist（开花的植物）；
    # 第七轮：开场 B 版用第一轮的线稿（assets/hook.png），ramen_dining、hourglass_top 都收进 tools/archive
    "local_florist-fill": "local_florist_fill1_24px.svg",
}

# M3 Expressive 形状库（androidx compose material3 MaterialShapes.kt）：顶点＋每个顶点的圆角（smoothing 0＝圆弧），
# 再照 RoundedPolygon.normalized() 缩放到 0～1 的正方形。第五轮开场图示的底图用 4-sided cookie（参考 Sample00.jpg）。
SHAPES = {
    # cookie4()：customPolygon([PointNRound((1.237, 1.236), 0.258), PointNRound((0.500, 0.918), 0.233)], reps = 4)
    "cookie4": ([((1.237, 1.236), 0.258), ((0.500, 0.918), 0.233)], 4),
}



def data_url(svg):
    svg = " ".join(svg.split())
    return "data:image/svg+xml," + urllib.parse.quote(svg, safe=" =:/;,-.()'")


def mask(url):
    # 只用 -webkit- 前缀：微信 iOS（WKWebView）与安卓（XWeb）都支持，也让文件小一半
    return f'-webkit-mask-image: url("{url}");'


def ink_box(svg):
    """填色牙齿在 24px 方格里的上下边界（px）。"""
    from fontTools.pens.boundsPen import BoundsPen
    from fontTools.svgLib.path import parse_path
    d = re.search(r' d="([^"]+)"', svg).group(1)
    pen = BoundsPen(None)
    parse_path(d, pen)
    _, y0, _, y1 = pen.bounds  # viewBox 0 -960 960 960：y 由 -960（上）到 0（下）
    top = (y0 + 960) / 960 * 24
    bottom = (y1 + 960) / 960 * 24
    return top, bottom


def shape_svg(points, reps, center=(0.5, 0.5)):
    """把 MaterialShapes 的 customPolygon 画成 SVG（圆角是和两条边相切的圆弧，和 CornerRounding(r, smoothing = 0) 一样）。"""
    import math
    verts, radii = [], []
    for k in range(len(points) * reps):
        (x, y), r = points[k % len(points)]
        a = math.radians((k // len(points)) * 360.0 / reps)  # rotateDegrees：x cos − y sin、x sin + y cos
        ox, oy = x - center[0], y - center[1]
        verts.append((ox * math.cos(a) - oy * math.sin(a) + center[0], ox * math.sin(a) + oy * math.cos(a) + center[1]))
        radii.append(r)
    n = len(verts)
    unit = lambda vx, vy: (vx / math.hypot(vx, vy), vy / math.hypot(vx, vy))
    cut = []
    for i in range(n):
        px, py = verts[i]
        d1 = unit(verts[i - 1][0] - px, verts[i - 1][1] - py)
        d2 = unit(verts[(i + 1) % n][0] - px, verts[(i + 1) % n][1] - py)
        theta = math.acos(max(-1.0, min(1.0, d1[0] * d2[0] + d1[1] * d2[1])))
        cut.append((d1, d2, theta, radii[i] / math.tan(theta / 2)))
    # 两个角的圆角加起来超过边长时，照比例缩小（RoundedPolygon 的 cutAdjusts）
    ratio = []
    for i in range(n):
        side = math.hypot(verts[(i + 1) % n][0] - verts[i][0], verts[(i + 1) % n][1] - verts[i][1])
        need = cut[i][3] + cut[(i + 1) % n][3]
        ratio.append(min(1.0, side / need) if need else 1.0)
    arcs = []
    for i in range(n):
        (d1, d2, theta, e) = cut[i]
        e = e * min(ratio[i - 1], ratio[i])
        rr = e * math.tan(theta / 2)
        px, py = verts[i]
        t1 = (px + d1[0] * e, py + d1[1] * e)
        t2 = (px + d2[0] * e, py + d2[1] * e)
        bx, by = unit(d1[0] + d2[0], d1[1] + d2[1])
        c = (px + bx * rr / math.sin(theta / 2), py + by * rr / math.sin(theta / 2))
        a1 = math.atan2(t1[1] - c[1], t1[0] - c[0])
        a2 = math.atan2(t2[1] - c[1], t2[0] - c[0])
        delta = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
        arcs.append((t1, t2, c, rr, a1, delta))
    # 边界（含圆弧）→ normalized()
    xs, ys = [], []
    for (t1, t2, c, rr, a1, delta) in arcs:
        for j in range(17):
            a = a1 + delta * j / 16
            xs.append(c[0] + rr * math.cos(a))
            ys.append(c[1] + rr * math.sin(a))
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    side = max(maxx - minx, maxy - miny)
    offx, offy = (side - (maxx - minx)) / 2 - minx, (side - (maxy - miny)) / 2 - miny
    f = lambda pt: "%.2f %.2f" % ((pt[0] + offx) / side * 100, (pt[1] + offy) / side * 100)
    d = ["M" + f(arcs[0][1])]
    for i in list(range(1, n)) + [0]:
        (t1, t2, c, rr, a1, delta) = arcs[i]
        d.append("L" + f(t1))
        d.append("A%.2f %.2f 0 0 %d %s" % (rr / side * 100, rr / side * 100, 1 if delta > 0 else 0, f(t2)))
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="' + "".join(d) + 'Z"/></svg>'


def main():
    lines = [
        "/* 自动生成（tools/gen-symbols.py），不要手改。",
        "   Material Symbols Rounded（Apache License 2.0）。用法：<view class=\"ms ms-check\"></view> */",
        ".ms {",
        "  display: inline-block;",
        "  flex: none;",
        "  width: 24px;",
        "  height: 24px;",
        "  background-color: currentColor;",
        "  -webkit-mask-repeat: no-repeat;",
        "  -webkit-mask-position: center;",
        "  -webkit-mask-size: 100% 100%;",
        "}",
        ".ms-18 { width: 18px; height: 18px; }",
        ".ms-20 { width: 20px; height: 20px; }",
        ".ms-48 { width: 48px; height: 48px; }",
    ]
    for cls, file in ICONS.items():
        svg = (SRC / file).read_text(encoding="utf-8")
        lines.append(f".ms-{cls} {{ {mask(data_url(svg))} }}")
    for name, (points, reps) in SHAPES.items():
        lines.append(f".shape-{name} {{ {mask(data_url(shape_svg(points, reps)))} }}")
    # 牙齿进度：填色层的高度（由下往上），0～3 轮
    top, bottom = ink_box((SRC / ICONS["dentistry-fill"]).read_text(encoding="utf-8"))
    for n in range(4):
        h = 0 if n == 0 else (24 if n == 3 else (24 - bottom) + (bottom - top) * n / 3)
        lines.append(f".tooth-fill-{n} {{ height: {h:.1f}px; }}")
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"{OUT.relative_to(ROOT)}: {len(ICONS)} icons, tooth ink {top:.1f}-{bottom:.1f}px, {OUT.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
