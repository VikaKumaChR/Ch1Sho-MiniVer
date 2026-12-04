<p align="center">
  <img src="docs/screens/r7/01-n0-opening.png" width="160" alt="开场：约 5.9 万年前，就有人在治牙" />
  <img src="docs/screens/r7/09-n4r-good.png" width="160" alt="护牙习惯小测的结果：最值得先做的一件事" />
  <img src="docs/screens/r7/12-brush-reveal.png" width="160" alt="两分钟刷牙计时，下方逐字揭示“你知道吗”" />
  <img src="docs/screens/r7/13-home-morning.png" width="160" alt="今天：早上、午间、睡前三个刷牙时段" />
  <img src="docs/screens/r7/25-calendar-planet.png" width="160" alt="日历和牙齿星球" />
</p>
<h1 align="center">
  <span>齿守 ToothKeeper</span>
</h1>
<p align="center">
  <span>一款激励式的护牙习惯陪伴小程序：刷牙的时候，齿守在旁边陪着你，一起让牙齿用得久一点。</span>
</p>
<h3 align="center">
  <a href="#-立即体验">立即体验</a>
  <span> · </span>
  <a href="docs/06-phase01-wechat-miniprogram-spec.md">设计文档</a>
  <span> · </span>
  <a href="#-更新内容">更新内容</a>
  <span> · </span>
  <a href="#-路线图">路线图</a>
</h3>

> [!NOTE]
> **Phase 01 开发中**（第七轮，2026-12-05）：微信小程序尚未上线，名称暂定。齿守给的是习惯提示和口腔科普，**不是诊断**；健康相关内容还在等执业牙医审阅。

<p align="center"><strong>你可能是盘子，但牙齿不是……</strong></p>

人和蛀牙打交道的历史，比想象中长得多：约 5.9 万年前，就有尼安德特人用石器处理过一颗蛀牙（[Zubova 等，*PLOS One*，2026](https://doi.org/10.1371/journal.pone.0347662)）。今天我们有了更好的工具——一把牙刷，两分钟——难的是把它变成每天的习惯。

齿守的灵感来自我们两个人自己的牙齿：牙齿其实不太耐用，需要每天花力气维护。它目前面向中国大陆 16～40 岁的用户，先从微信小程序起步。

## 🦷 功能

|   |   |   |
| --- | --- | --- |
| ⏱️ **两分钟刷牙计时**<br/>波浪形的进度环，到点提示换区；计时下方随着时间逐字揭示一段“你知道吗” | ☀️ **三个刷牙时段**<br/>早上、午间、睡前各一张卡片，熬夜时多一次；忘了点也可以补记 | 🍬 **甜饮和甜食**<br/>点一下记一笔，可以撤销；睡前刷完牙后再吃的，自动记在当晚 |
| 📝 **护牙习惯小测**<br/>10 道生活化的题目（甜的、睡前、清洁、作息），找出最值得先做的一件事；不打分、不贴标签 | 🌊 **一周的水波**<br/>首页背景的水位就是这一周的进度；主题色跟着今天刷了几轮变化 | 🪐 **日历和牙齿星球**<br/>颜色暗示每天的情况，点开能看那天的记录；日历下方有一颗手绘的牙齿星球 |
| 🃏 **卡册**<br/>一天三次都刷满，就收下当天的知识卡：牙齿知识、牙科历史、牙医在想什么、护理工具，共 17 张 | 🔔 **刷牙提醒**（待开通）<br/>微信订阅消息，点开直接进入刷牙计时，不用多点一步 | 🔒 **数据留在手机里**<br/>记录和答案只存在本机；“初始化并删除所有数据”一键清空 |

## 📦 立即体验

小程序还没上线，最快的方式是浏览器预览版。

<details open>
<summary><strong>在浏览器里打开预览版（最快）</strong></summary>
<br/>

1. 打开 [`WebPreview/dist/齿守预览.html`](WebPreview/dist/%E9%BD%BF%E5%AE%88%E9%A2%84%E8%A7%88.html)，点右上角的下载按钮（Download raw file）。
2. 用电脑或手机的浏览器（Chrome、Edge、Safari）打开下载的文件。不用联网，也不用安装任何东西。

预览版直接运行小程序的源代码，流程、文案、配色和动画都和微信开发者工具里一致。旁边的展示面板可以从开场重新开始、指定开场 A／B、载入示范数据、模拟一天里的不同时间、让刷牙计时快进 30 秒。

刷牙提醒和云开发在浏览器里不能用；数据只存在这个浏览器里。详见 [WebPreview/README.md](WebPreview/README.md)。

</details>

<details>
<summary><strong>在微信开发者工具里运行</strong></summary>
<br/>

1. 安装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)（稳定版）。
2. 克隆本仓库，在开发者工具里“导入” `Widget` 文件夹。`Widget/project.config.json` 里是作者的测试号 AppID，请换成你自己的 AppID 或[测试号](https://developers.weixin.qq.com/miniprogram/dev/devtools/sandbox.html)。
3. 编译后会从开场开始。刷牙提醒需要正式 AppID 和云开发，没开通时“我的”页会显示“提醒功能还没开通”，其他功能照常。

</details>

<details>
<summary><strong>微信小程序（正式版）</strong></summary>
<br/>

还没上线。上线前还要注册正式 AppID、开通云开发提醒、完成真机测试，并请执业牙医审阅健康内容。进度见[路线图](#-路线图)。

</details>

## ✨ 更新内容

**Phase 01 第七轮（2026-12-05）**：[docs/12](docs/12-phase01-r7-opening-ab-sketch.md)

- 开场有两个版本随机出现：A 是金句“你可能是盘子，但牙齿不是……”，B 是尼安德特人约 5.9 万年前治牙的考古案例，配第一轮的线稿插图。
- 护牙习惯小测不再预先选好答案，选了答案“下一步”才出现。
- 日历下方的牙齿星球改成手绘素描的线条，只留一颗卫星。
- 睡前刷完牙后再记甜的，提示改成“记下了。吃完先漱口，睡前再刷一次牙”。

<details>
<summary><strong>往期更新</strong></summary>
<br/>

| 轮次 | 日期 | 重点 | 文档 |
| --- | --- | --- | --- |
| 第六轮 | 2026-12-04 | 开场两版、诚实而温和的文案、首页修正、日历的牙齿星球 | [docs/11](docs/11-phase01-r6-honest-gentle-planet.md) |
| 第五轮 | 2026-12-04 | 金句开场、多维度小测、开场变色、类别图标、甜饮甜食记录 | [docs/10](docs/10-phase01-r5-golden-line-oobe-diet.md) |
| 第四轮 | 2026-12-03 | MD3 复选框与清单、背景水波、计时器下方揭示“你知道吗”、导航栏图标、动效、霞鹜文楷 GB | [docs/09](docs/09-phase01-r4-md3-components-motion.md) |
| 第三轮 | 2026-12-03 | 一个信息只呈现一次、每日主题色、波浪计时器 | [docs/08](docs/08-phase01-r3-one-info-once.md) |
| 第二轮 | 2026-12-03 | 三个刷牙时段、补记、“你知道吗”、MD3 自查 | [docs/07](docs/07-phase01-r2-fixes.md) |
| 第一轮 | 2026-12-02 | 规格与第一版：开场、刷牙计时、每日打卡、日历、卡册、提醒云函数 | [docs/06](docs/06-phase01-wechat-miniprogram-spec.md) |

</details>

## 🧭 路线图

**Phase 01：微信小程序（进行中）**

- [x] 开场与护牙习惯小测、两分钟刷牙计时、三个刷牙时段、甜饮甜食记录、日历、卡册
- [x] 浏览器预览版（展示用）
- [ ] 正式 AppID 与云开发，开通刷牙提醒（云函数已写好，还没部署）
- [ ] 真机测试
- [ ] 请执业牙医审阅健康相关内容
- [ ] 第一批用户试用与反馈

**之后（展望，尚未排期）**

- 饮食习惯与作息时段的分析
- 根据自己的记录给出建议，陪你坚持下去
- 独立 App，沿用同一套小测题目与评估规则（`Widget/miniprogram/data/assessment.js`）

## 💡 设计理念

- **提供情绪价值，而不只是催人打卡**：让人意识到牙齿很脆弱，想让它用得久一点。
- **诚实而温和**：不吓人、不羞辱、不打分；需要注意的事照原文平和地直说，不用“没关系”带过。
- **健康内容有出处**：界面上和健康有关的句子只来自白名单（国家卫生健康委 2026 年全国爱牙日核心信息等），措辞不比原文更强；出处统一放在卡册。
- **一个信息只呈现一次**：同一件事只放在一个地方，只用一种方式强调。
- **遵循 Material Design 3**：组件、版面、图标、动效都以 MD3／M3 Expressive 的官方规范为准。
- **数据先留在手机里**：新的敏感数据先征得同意、只存本机，并且能一键删除。

每一条规则的来龙去脉都记在每一轮的文档里（[docs/06](docs/06-phase01-wechat-miniprogram-spec.md)～[docs/12](docs/12-phase01-r7-opening-ab-sketch.md)）。

## 🧑‍💻 开发

| 路径 | 内容 |
| --- | --- |
| [Widget/](Widget/) | 微信小程序（Phase 01）：`miniprogram/` 源代码、`cloudfunctions/` 提醒云函数、`tests/` 单元测试、`tools/` 生成与自动化脚本 |
| [WebPreview/](WebPreview/) | 浏览器预览版：在手机框里运行小程序源代码；`dist/齿守预览.html` 是可以直接分享的单文件版 |
| [docs/](docs/) | 规格和每一轮的修改记录（06～12）、自动化截图（`screens/`）；01～05 是早期的概念验证资料（当时以台湾为预设市场，Phase 01 起以 06 为准） |
| [prototype/](prototype/) | 早期的网页原型（台湾版概念验证）：界面、规则引擎和测试 |

<details>
<summary><strong>常用命令</strong></summary>
<br/>

以下命令在 `Widget` 文件夹里运行（需要 Node.js；生成脚本需要 Python 3、Pillow 和 fontTools）：

```bash
npm install
npm test        # 单元测试（114 项）
npm run e2e     # 在微信开发者工具里自动走一遍并截图
```

`npm run e2e` 需要先登录开发者工具，并在“设置 → 安全设置”里开启服务端口。只跑部分流程：`npm run e2e -- main,home`（main 开场、home 首页、week 一周、tabs 卡册与调整、extras 删除）；截图和结果在 `docs/screens/r7/`。

| 想做的事 | 做法 |
| --- | --- |
| 更新浏览器预览版 | 小程序改了之后，在 `WebPreview` 里运行 `node build.js` |
| 开通刷牙提醒 | 照 [Widget/cloudfunctions/README.md](Widget/cloudfunctions/README.md) 的步骤（需要正式 AppID） |
| 改小测题目、选项、评估规则或白名单 | 只改 `Widget/miniprogram/data/assessment.js`，再运行 `npm run gen:fonts` 和 `npm test` |
| 改了界面文字 | 运行 `npm run gen:fonts` 重做霞鹜文楷 GB 子集（`npm test` 会检查有没有漏字）。字体原文件不在仓库里：从 [LxgwWenkaiGB v1.530](https://github.com/lxgw/LxgwWenkaiGB/releases/tag/v1.530) 下载 Regular、Medium，放到 `Widget/fonts/src/` |
| 改主题种子色 | 改 `Widget/tools/gen-themes.mjs`，再运行 `npm run gen:themes` 和 `npm run gen:icons` |
| 加图标 | 在 `Widget/tools/gen-symbols.py` 加 Material Symbols 名称，SVG 放进 `Widget/tools/symbols/`，再运行 `npm run gen:symbols` |
| 换底图 | 在 pokapoka.love 导出 PNG，放到 `Widget/tools/backgrounds/pattern-480x480.png`，再运行 `npm run gen:backdrop` |
| 运行早期原型 | `python -m http.server 8765 --directory prototype`，打开 <http://localhost:8765>；测试：`node --test prototype/engine.test.js` |

</details>

## ❤️ 参与

齿守还在很早的阶段，欢迎各种形式的参与：

- **试用和反馈**：打开预览版走一遍，在 [Issues](https://github.com/VikaKumaChR/Ch1Sho-MiniVer/issues) 里告诉我们哪里看不懂、哪里用着不舒服。
- **口腔专业人士**：如果你是牙医或口腔卫生士，欢迎帮忙审阅健康相关内容：白名单在 `Widget/miniprogram/data/assessment.js` 的 `BASIS`，出处在 [`data/sources.js`](Widget/miniprogram/data/sources.js)。
- **问题和建议**：Bug、文案、无障碍方面的问题都可以提 Issue。想改代码的话，请先开 Issue 说说想做什么，我们一起商量方向。

## 🔒 隐私声明

- 刷牙记录、小测答案、甜饮甜食记录只存在手机本机，不上传。
- 开通刷牙提醒后，云端只保存发送提醒需要的字段：用户标识（openid）、提醒时间、剩余可发送次数、上次发送日期和更新时间。
- 开场时一次征得同意（依据《个人信息保护法》）；未满 14 岁的用户在开场时停下。
- “我的”页的“初始化并删除所有数据”会先删除云端的提醒，再清空本机的全部数据。

## 🙏 致谢

- 字体：[霞鹜文楷 GB](https://github.com/lxgw/LxgwWenkaiGB)（SIL Open Font License 1.1）
- 图标：[Material Symbols](https://github.com/google/material-design-icons)（Apache License 2.0）
- 配色：[Material Color Utilities](https://github.com/material-foundation/material-color-utilities)（Apache License 2.0）
- 手绘线条：[perfect-freehand](https://github.com/steveruizok/perfect-freehand)（MIT）
- 健康内容的出处：见 [`Widget/miniprogram/data/sources.js`](Widget/miniprogram/data/sources.js)
