"""霞鹜文楷 GB（LXGW WenKai GB）子集化：只留下小程序画面上用到的字，输出 WOFF。

用法（在 Widget/ 里）：python -I tools/gen-fonts.py   或   npm run gen:fonts
改了任何画面文字之后都要重跑；tests/content.test.js 会检查子集有没有漏字。
程序注释里的字不算画面文字，不放进子集（子集小一点）。

来源：https://github.com/lxgw/LxgwWenkaiGB/releases/tag/v1.530（Regular、Medium），放在 fonts/src/。
第三轮（docs/08）换掉了思源柔黑（缺 179 个简体字）；第四轮（docs/09）把 TC 换成 GB：TC 依台湾标准字形，
会把「册没别黄真清青值录」画成「冊沒別黃眞淸靑値彔」，GB 依《通用规范汉字表》。

输出：
- fonts/dist/tk-wenkai-400.woff、-500.woff：自行托管（https）时上传这两个文件
- miniprogram/assets/fonts/tk-wenkai-400.js、-500.js：同一个 WOFF 的 base64，
  没设托管网址时用 Data URL 载入（基础库 3.7.9 起支持）
- fonts/dist/manifest.json：子集包含的字、来源字体缺的字

授权：SIL Open Font License 1.1（fonts/src/OFL.txt）。保留字体名是「霞鹜」「霞鶩」「霞鹜文楷」「霞鶩文楷」和「LXGW」；
子集属于修改版，字体内部名称改成 TK WenKai（不用保留字体名）；版权与授权说明保留在 name 表。
"""
import base64
import json
import os
import pathlib
import re
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
MP = ROOT / "miniprogram"
SRC = ROOT / "fonts" / "src"
DIST = ROOT / "fonts" / "dist"
OUT_JS = MP / "assets" / "fonts"

FAMILY = "TK WenKai"
PS_FAMILY = "TKWenKai"
WEIGHTS = {
    "400": ("LXGWWenKaiGB-Regular.ttf", "Regular"),
    "500": ("LXGWWenKaiGB-Medium.ttf", "Medium"),
}
# 动态内容（数字、日期、时间）和常用标点，就算现在的文字没用到也先放进去
EXTRA = "".join(chr(c) for c in range(0x20, 0x7F)) + "、。，：；！？「」『』（）《》【】…—–·“”‘’～％＋－×÷°・"


def visible_text(path):
    """去掉注释后的文字（和 tests/content.test.js 的规则一样）。"""
    t = path.read_text(encoding="utf-8")
    if path.suffix == ".wxml":
        return re.sub(r"<!--.*?-->", "", t, flags=re.S)
    if path.suffix == ".js":
        t = re.sub(r"/\*.*?\*/", "", t, flags=re.S)
        return re.sub(r"(^|[^:])//[^\n]*", r"\1", t)
    return t


def app_chars():
    chars = set(EXTRA)
    skip = OUT_JS.resolve()
    for dp, _dn, fn in os.walk(MP):
        if pathlib.Path(dp).resolve() == skip:
            continue
        for f in fn:
            if f.endswith((".js", ".wxml", ".json")):
                chars |= set(visible_text(pathlib.Path(dp) / f))
    return {c for c in chars if c >= " " and c != "\x7f"}


def rename(font, style):
    name = font["name"]
    for rec in list(name.names):
        if rec.nameID in (1, 16):
            name.setName(FAMILY, rec.nameID, rec.platformID, rec.platEncID, rec.langID)
        elif rec.nameID in (2, 17):
            name.setName(style, rec.nameID, rec.platformID, rec.platEncID, rec.langID)
        elif rec.nameID == 4:
            name.setName(FAMILY + " " + style, 4, rec.platformID, rec.platEncID, rec.langID)
        elif rec.nameID == 6:
            name.setName(PS_FAMILY + "-" + style, 6, rec.platformID, rec.platEncID, rec.langID)
        elif rec.nameID == 3:
            name.setName("ToothKeeper:" + PS_FAMILY + "-" + style, 3, rec.platformID, rec.platEncID, rec.langID)
    name.setName("Subset of LXGW WenKai GB 1.530 (SIL OFL 1.1) for ToothKeeper mini program", 10, 3, 1, 0x409)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    chars = app_chars()
    DIST.mkdir(parents=True, exist_ok=True)
    OUT_JS.mkdir(parents=True, exist_ok=True)
    manifest = {"source": "LXGW WenKai GB 1.530（霞鹜文楷 GB）", "license": "SIL OFL 1.1", "family": FAMILY, "weights": {}}
    missing_all = set()
    for weight, (file, style) in WEIGHTS.items():
        font = TTFont(SRC / file)
        cmap = font.getBestCmap()
        have = sorted(c for c in chars if ord(c) in cmap)
        missing_all |= {c for c in chars if ord(c) not in cmap}
        opts = subset.Options()
        opts.flavor = "woff"
        opts.name_IDs = ["*"]
        opts.name_languages = ["*"]
        opts.name_legacy = True
        opts.notdef_outline = True
        opts.hinting = False
        opts.layout_features = ["*"]
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=[ord(c) for c in have])
        sub.subset(font)
        rename(font, style)
        font["OS/2"].usWeightClass = int(weight)
        out = DIST / ("tk-wenkai-" + weight + ".woff")
        font.flavor = "woff"
        font.save(out)
        data = out.read_bytes()
        js = OUT_JS / ("tk-wenkai-" + weight + ".js")
        js.write_text(
            "// 自动生成（tools/gen-fonts.py），不要手改。霞鹜文楷 GB " + style + " 子集的 WOFF（base64）。\n"
            "// 授权：SIL Open Font License 1.1；版权与授权说明在字体的 name 表里。\n"
            "module.exports = '" + base64.b64encode(data).decode("ascii") + "';\n",
            encoding="utf-8",
        )
        manifest["weights"][weight] = {"file": out.name, "bytes": len(data), "glyphs": font["maxp"].numGlyphs, "jsBytes": js.stat().st_size}
        print(f"{weight}: {len(have)} chars -> {out.name} {len(data) / 1024:.0f} KB (js {js.stat().st_size / 1024:.0f} KB)")
    manifest["chars"] = "".join(sorted(chars - missing_all))
    manifest["missing"] = "".join(sorted(missing_all))
    (DIST / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (DIST / "OFL.txt").write_bytes((SRC / "OFL.txt").read_bytes())
    # 旧的思源柔黑子集（第二轮）不再使用
    for old in list(OUT_JS.glob("tk-rounded-*.js")) + list(DIST.glob("tk-rounded-*.woff")):
        old.unlink()
    cjk_missing = [c for c in missing_all if ord(c) > 0x2E7F]
    print(f"app chars: {len(chars)}; not in the font: {len(cjk_missing)} {''.join(sorted(cjk_missing))}")


if __name__ == "__main__":
    main()
