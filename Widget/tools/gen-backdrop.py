"""产生 miniprogram/styles/backdrop.wxss：每一页的底图（第三轮 docs/08）。

用法（在 Widget/ 里）：python -I tools/gen-backdrop.py   或   npm run gen:backdrop

底图来源：pokapoka.love 波点生成器（纯前端、离线）导出的 tools/backgrounds/pattern-480x480.png。
工具参数：内置样式「水滴」、画布 480×480 px、72 DPI、背景「透明」、图案颜色 #000000、不透明度 8%、
图案大小 24 px、X／Y 间距 96 px、角度 0°（交错排列，可无缝拼接）。
透明背景＋黑色 8%：同一张图配合五种主题色都只是轻微的纹理，不改变文字对比。
小程序的 WXSS 背景不能用本地图片路径，所以转成 Data URL；用 160px 显示（3 倍屏清晰）。
"""
import base64
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "backgrounds" / "pattern-480x480.png"
OUT = ROOT / "miniprogram" / "styles" / "backdrop.wxss"


def main():
    data = SRC.read_bytes()
    url = "data:image/png;base64," + base64.b64encode(data).decode("ascii")
    OUT.write_text(
        "/* 自动生成（tools/gen-backdrop.py），不要手改。\n"
        "   底图：pokapoka.love 导出的水滴图案（透明背景、8% 不透明度、480×480 无缝），每一页都铺在主题的 surface 色上。 */\n"
        f".tk-root {{ background-image: url(\"{url}\"); background-size: 160px 160px; background-repeat: repeat; }}\n",
        encoding="utf-8",
    )
    print(f"{OUT.relative_to(ROOT)}: {len(data)} bytes PNG -> {OUT.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
