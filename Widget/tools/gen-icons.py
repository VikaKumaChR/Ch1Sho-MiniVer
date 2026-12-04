"""生成开场 B 版的线稿 miniprogram/assets/hook.png（第一轮开场用的那张：一颗牙、咬合面上的小洞、一块石器）。
用法：npm run gen:icons

第七轮（docs/12）：你要开场 B 版（尼安德特人的历史案例）用「最早期的那个图示」，所以把第一轮的线稿找回来。
几何和第一轮完全一样；颜色改用开场的中性灰（styles/themes.wxss .tk-oobe-gray：线条 on-surface-variant、
小洞和石器 outline），和 A 版一样从灰色开始。不用写实图片（docs/06 §2.8）。
"""
import pathlib
import re

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
THEMES = (ROOT / "miniprogram" / "styles" / "themes.wxss").read_text(encoding="utf-8")


def oobe_gray(role):
    block = re.search(r"\.tk-oobe-gray \{(.*?)\}", THEMES, re.S).group(1)
    return re.search(r"--md-sys-color-" + re.escape(role) + r": (#[0-9a-f]{6});", block).group(1)


def hex_rgba(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def hook_art():
    """开场 B 版的线稿：一颗牙＋一块石器（第一轮的几何，一笔不改）。"""
    w, h, k = 600, 360, 2
    im = Image.new("RGBA", (w * k, h * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    line = hex_rgba(oobe_gray("on-surface-variant"))
    accent = hex_rgba(oobe_gray("outline"))
    lw = 7 * k
    # 牙（放大的臼齿轮廓）
    tooth_pts = [(18, 26), (24, 16), (34, 14), (40.5, 18), (47, 14), (57, 16), (63, 26), (61, 40), (56, 52),
                 (53, 66), (48, 67), (44, 54), (40.5, 51), (37, 54), (33, 67), (28, 66), (25, 52), (20, 40)]
    sx, ox, oy = 4.2, 90, 20
    pts = [((ox + x * sx) * k, (oy + y * sx) * k) for x, y in tooth_pts]
    d.line(pts + [pts[0]], fill=line, width=lw, joint="curve")
    # 咬合面上的小洞
    d.ellipse(((ox + 36 * sx) * k, (oy + 21 * sx) * k, (ox + 45 * sx) * k, (oy + 27 * sx) * k), outline=accent, width=lw)
    # 石器：一块有刻面的尖石
    stone = [(430, 300), (470, 120), (520, 90), (545, 150), (505, 310)]
    stone = [(x * k, y * k) for x, y in stone]
    d.polygon(stone, outline=accent, width=lw)
    d.line([(470 * k, 120 * k), (488 * k, 205 * k), (505 * k, 310 * k)], fill=accent, width=lw // 2)
    d.line([(520 * k, 90 * k), (488 * k, 205 * k)], fill=accent, width=lw // 2)
    # 两道表示动作的弧线
    d.arc((360 * k, 60 * k, 470 * k, 170 * k), 200, 260, fill=accent, width=lw // 2)
    d.arc((340 * k, 40 * k, 490 * k, 190 * k), 205, 255, fill=accent, width=lw // 2)
    out = ROOT / "miniprogram" / "assets" / "hook.png"
    im.resize((w, h), Image.LANCZOS).save(out)
    return out


print("hook art:", hook_art().relative_to(ROOT))
