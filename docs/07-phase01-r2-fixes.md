# 齒守 Phase 01 第二輪修正：Proto 實測問題清單（2026-12-03）

> **第三輪已取代本文件的部分內容**（[docs/08](08-phase01-r3-one-info-once.md)）：字體改成霞鶩文楷 TC、出處只放卡冊（不再每處放短格式）、主題色改成今天完成幾輪、一天從起床前兩小時開始、日期標記改成實心色。

> 角度：MD3 設計系統稽查者兼微信小程式工程師。原則：照修正清單做、對齊 MD3、改動最小。
> 依據：你的【任務】清單、`Widget/ProbScreenshots/Prob00.jpg`（MD3 日曆參考）、material-web `tokens/versions/v0_192`（元件 token 原值）、m3.material.io 規範頁、2026 年全國愛牙日核心信息（國家衛生健康委）。
> 程式在 `Widget/`；第一輪規格見 [06](06-phase01-wechat-miniprogram-spec.md)。本文件取代 06 裡「每個節點都能略過」「刷後只喝白開水單獨一個階段」「今日知識卡」三處。
> 截圖：`docs/screens/r2/`（開發者工具自動化）。

## 1. 核心診斷摘要

| 編號 | 任務 | 現況（修正前） | 程式碼位置 | 根因 |
|---|---|---|---|---|
| T1 | 字體改成思源柔黑 | 系統字體（PingFang 等）；導覽列、tabBar、提示框是原生，換不了字體 | `app.wxss`、`styles/tokens.wxss`、`app.json`（原生 navigationBar／tabBar）、`wx.showToast／showModal` | 第一輪沒指定字體；原生元件不能套自訂字體 |
| T2 | 開場「開始」下面不要略過 | N0 有「之后再说」；N1、N1K、N4R、N5 的「跳过」和主按鈕同一個去處；問卷每題「跳过此题」＋右上「之后再说」 | `pages/oobe/oobe.wxml`、`utils/oobe.js` | 第一輪要求「每個節點都能略過」 |
| T3 | 顏色只當暗示，不要解說 | 首頁右上 chip 顯示「温暖绿」；日曆「颜色怎么看」圖例；N5 第 4 點「从土壤棕到薄荷绿」＋色票；升級時 toast「齿守换上了…」；日曆詳情顯示顏色名稱 | `pages/home`、`pages/calendar`、`pages/oobe` N5、`utils/ui.js` | 第一輪把顏色規則寫成說明 |
| T4 | 忘記記錄要能補記，確定鍵等 5 秒 | 只有計時頁「我已经刷过了」，勾選後直接記 | `pages/brush/brush.*`、`utils/records.js addBrush` | 沒有補記的概念與冷卻 |
| T5 | 加午間刷牙 | 只有早、晚兩個刷牙階段 | `utils/stages.js` | 第一輪照國家衛健委「每天兩次」 |
| T6 | 「刷後只喝白開水」併入睡前 | 單獨一個階段（S3） | `utils/stages.js`、`pages/home` | 第一輪把成功指標行為獨立成階段 |
| T7 | 熬夜後護理：睡前刷完→確認不吃→「今晚会熬夜吗？」→依活躍時間出現 | 比入睡時間晚 1 小時還在用、或按「今晚要熬夜」就出現；文案以「吃了東西」為條件 | `utils/records.js markLate`、`pages/home`、`pages/brush` | 觸發條件不同 |
| T8 | 首頁拿掉日曆，頂部「X月X日」＋一週七日進度條 | 首頁底部「这一周」7 格日期方塊＋「看日历」 | `pages/home/home.*` | 第一輪設計 |
| T9 | 「你知道吗」：刷一次揭示一部分，三次才完整，沒完成不提示 | 「今日知识卡」完成第 1 個階段就揭曉答案；未完成時顯示「完成今天第 1 个阶段，揭晓答案」等提示；過去的日子全部自動打開 | `pages/home`、`pages/cards`、`data/cards.js` | 第一輪揭曉規則 |
| T10 | 卡冊移到「我的」 | 卡冊是底部導覽一個分頁 | `app.json tabBar`、`pages/cards` | 第一輪資訊架構 |
| T11 | 「重做护牙小测」＋「再看一次开场」→ 初始化 | 兩個入口 | `pages/me/me.*`、`pages/oobe/oobe.js`（quiz／replay 模式） | 功能重複 |
| T12 | 出處表示更合理 | 每處都寫「出处：国家卫生健康委 · 2026 · 中国大陆」，不能點開 | `data/sources.js label()`、各頁 `.src` | 只有一種格式 |
| T13 | 「今天」按鈕圖示依當天紀錄變化（牙齒，ASCII 感） | 固定 PNG 牙齒，只隨主題換色 | `tools/gen-icons.py`、`utils/ui.js paint()` | 第一輪設計 |
| T14 | 日曆選中框對齊 MD3（Prob00.jpg） | 48px 圓角 12 方塊、今天用 2px 陰影外框、沒有選中狀態 | `pages/calendar/*`、`app.wxss .day` | 自製樣式 |
| T15 | 稽查偏離 MD3 的元素；圖示換成 Material Symbols | 見 §2 稽查表；tabBar PNG、✓ › ‹ 文字符號 | 全部頁面 | 第一輪只對齊 token，沒逐元件稽查 |

ProbScreenshots 只有 `Prob00.jpg`（MD3 日曆參考，對應 T14）；其他任務沒有截圖。

## 2. 具體執行步驟 / 對照表

### 2.1 MD3 稽查表

數值來自 material-web `tokens/versions/v0_192/_md-comp-*.scss`（下稱 token），規範頁是 m3.material.io。

| 畫面 | 元素 | 現況 | MD3 規範 | 偏離點 | 修正 | 依據 |
|---|---|---|---|---|---|---|
| 全部 | 字體 | 系統字體 | 字體 token 可換成品牌字體，字級不變 | 不是指定的思源柔黑 | 「TK Rounded」（思源柔黑子集）＋備用字體 | [typography](https://m3.material.io/styles/typography/fonts)；`utils/font.js` |
| 全部 | 頂部欄 | 微信原生導覽列（系統字、高 44） | Small top app bar：高 64、標題 title-large、surface | 高度、字級、字體 | 自訂 `top-app-bar` 元件（`navigationStyle: custom`），右邊讓出膠囊按鈕 | [top app bar specs](https://m3.material.io/components/top-app-bar/specs)；token `top-app-bar-small` |
| tab 頁 | 底部導覽 | 原生 tabBar：自畫 PNG、無 active indicator、系統字 | Navigation bar：高 80、surface-container；指示器 64×32 全圓角 secondary-container；圖示 24；標籤 label-medium，目前頁 700 | 沒有指示器、圖示不是 Material Symbols、字體 | 自訂 tabBar（`custom-tab-bar/`） | [navigation bar specs](https://m3.material.io/components/navigation-bar/specs)；token `navigation-bar` |
| 全部 | 提示 | `wx.showToast`（系統樣式） | Snackbar：inverse-surface、圓角 4、單行高 48、body-medium | 不是 MD3 元件、換不了字體 | `tk-snackbar` 元件 | [snackbar specs](https://m3.material.io/components/snackbar/specs)；token `snackbar` |
| 我的 | 刪除確認 | `wx.showModal` | Basic dialog：surface-container-high、圓角 28、標題 headline-small、內文 body-medium、text button 靠右 | 同上 | `tk-dialog` 元件（刪除、初始化共用） | [dialogs specs](https://m3.material.io/components/dialogs/specs)；token `dialog` |
| 全部 | 大按鈕 `.lg` | 高 56、字 16 | Common button 高 40、label-large 14 | v0_192 沒有 56 的按鈕 | 拿掉 `.lg`，一律 40 | [buttons specs](https://m3.material.io/components/buttons/specs)；token `filled-button` |
| 全部 | 停用按鈕 | 整顆透明度 38% | 容器 on-surface 12%、文字 38% | 做法不同 | `.btn-off` 改成 12% 疊層＋文字 38% | 同上 |
| 全部 | `card-tonal` | surface-container | Filled card：surface-container-highest | 色彩角色 | 改 surface-container-highest | [cards specs](https://m3.material.io/components/cards/specs)；token `filled-card` |
| 首頁、卡冊 | 分類 chip | 高 24、字 12 | Chip 高 32、label-large | 尺寸 | 首頁改成 label 文字（不可點的資訊不該做成 chip）；卡冊拿掉 | [chips specs](https://m3.material.io/components/chips/specs) |
| 全部 | assist chip 外框 | outline-variant | flat outline＝outline | 色彩 | 改 outline | token `assist-chip` |
| 問卷 | 選中的選項 | 只換底色 | Filter chip 選中：secondary-container＋前置勾 18 | 少了勾 | 加 `check` 圖示 | token `filter-chip` |
| 全部 | 線性進度 | track secondary-container、圓角 2 | track surface-container-highest、高 4、active indicator 無圓角 | 色彩、形狀 | 改 | [progress indicators specs](https://m3.material.io/components/progress-indicators/specs)；token `linear-progress-indicator` |
| 計時 | 圓形進度 | 12px 粗環 | active indicator 4px（primary） | 粗細 | 改 4px | token `circular-progress-indicator` |
| 計時 | 倒數數字 | 自訂 `.big`（57/64） | display-large 57/64 | 數值相同、沒用 token | 改用 `.t-display-large` | [type scale](https://m3.material.io/styles/typography/type-scale-tokens) |
| 底部面板 | 拖曳把手 | on-surface-variant 40% 透明 | on-surface-variant，32×4 | 多了透明度 | 改實色 | [bottom sheets specs](https://m3.material.io/components/bottom-sheets/specs)；token `sheet-bottom` |
| 底部面板 | 陰影 | 無 | modal：elevation level 1 | 少陰影 | 加 level 1 | 同上 |
| 引導、補記 | 複選框 | 20px、✓ 文字 | 18×18、圓角 2、外框 2dp on-surface-variant；選中 primary＋勾；狀態層 40 | 尺寸、圖示 | `.cb` | [checkbox specs](https://m3.material.io/components/checkbox/specs)；token `checkbox` |
| 首頁、日曆 | 階段完成圈 | 24px 圓框＋✓ 文字 | 圖示用 Material Symbols | 文字符號當圖示 | `check_circle`（填色）／`circle` | [icons](https://m3.material.io/styles/icons/overview) |
| 日曆 | 日期格 | 48px 圓角 12 方塊；今天 2px 陰影外框；沒有選中態 | Date：40×40 全圓角；今天 1dp primary 外框＋primary 字；選中 primary 底＋on-primary 字 | 形狀、尺寸、外框、缺選中態 | 照 token 改；點開某天＝選中 | [date pickers specs](https://m3.material.io/components/date-pickers/specs)；token `date-picker-modal`；`Prob00.jpg` |
| 日曆 | 星期標題 | label-medium、on-surface-variant | weekdays：body-large、on-surface | 字級、色彩 | 改 | 同上 |
| 日曆 | 換月 | text button 放 ‹ › | Icon button：圖示 24、狀態層 40 | 不是圖示按鈕 | `icon-btn`＋`chevron_left/right` | [icon buttons specs](https://m3.material.io/components/icon-buttons/specs)；token `icon-button` |
| 日曆 | 顏色圖例 | 「颜色怎么看」卡片 | — | 違反 T3 | 刪除 | T3 |
| 首頁 | 右上顏色 chip | 顯示主題色名稱 | — | 違反 T3 | 刪除 | T3 |
| 卡冊 | 分頁 | 自製；指示條寬 60% | Primary tabs：高 48、title-small、指示條 3dp 上方圓角 3 | 尺寸 | 改 | [tabs specs](https://m3.material.io/components/tabs/specs)；token `primary-navigation-tab` |
| 我的 | 列表項 | 高 52、尾端 › 字元 | List item 一行 56／兩行 72；尾端圖示 24 | 高度、圖示 | `list-item`＋`chevron_right` | [lists specs](https://m3.material.io/components/lists/specs)；token `list` |
| 全部 | 文字符號圖示 | ✓ › ‹ | Material Symbols | 不是 Material Symbols | 換掉（§2.2） | icons |

**平台限制（不算偏離、無法改）**：時間選擇器（`picker mode="time"`）、訂閱消息授權彈窗、右上膠囊按鈕、複製連結後的系統提示、狀態列，都是微信原生介面，字體和樣式改不了。

### 2.2 圖示替換表

全部用 Material Symbols **Rounded**（wght 400、opsz 24、GRAD 0；選中時 FILL 1），SVG 下載自 [google/material-design-icons](https://github.com/google/material-design-icons)（Apache 2.0），做成 CSS mask 放在程式包裡，執行時不連 Google 的伺服器（`tools/gen-symbols.py` → `styles/symbols.wxss`）。

| 位置 | 原圖示 | Material Symbols 名稱 |
|---|---|---|
| 底部導覽「今天」 | 自畫 PNG 牙齒 | **例外**：牙齒點陣 `tooth-0`～`tooth-3`（§2.5） |
| 底部導覽「日历」 | 自畫 PNG 月曆 | `calendar_month`（選中 FILL 1） |
| 底部導覽「卡册」 | 自畫 PNG 卡片 | 移除（卡冊移到「我的」） |
| 底部導覽「我的」 | 自畫 PNG 人像 | `person`（選中 FILL 1） |
| 首頁、日曆詳情：完成 | ✓ 字元圓圈 | `check_circle`（FILL 1） |
| 首頁、日曆詳情：未完成 | CSS 空心圓 | `circle` |
| 「已收进卡册」、計時結果 chip、filter chip、複選框 | ✓ 字元 | `check` |
| 計時完成 | ✓ 字元（57px） | `check`（48px） |
| 日曆換月 | ‹ › | `chevron_left`、`chevron_right` |
| 「我的」列表、出處「點開」 | › | `chevron_right` |
| 頂部欄返回 | 原生返回 | `arrow_back` |
| 出處面板「复制链接」 | — | `content_copy` |

### 2.3 每日階段表

| 階段 | 出現條件 | 記錄方式 | 補記規則 | 是否計入三次 |
|---|---|---|---|---|
| 早上刷牙 | 每天 | 計時滿 2 分鐘；05:00～11:00（填了起床時間：到起床後 3 小時，最晚 15:00） | 今天、窗口已開始、還沒完成；確定鍵倒數 5 秒＋勾「这次刷满两分钟了」；記為補記 | 是 |
| 午間刷牙 | 每天 | 計時滿 2 分鐘；早上窗口結束～18:00 | 同上 | 是 |
| 睡前刷牙（含只喝白開水） | 每天 | 計時滿 2 分鐘（18:00～次日 04:59）→ 問「到睡着前，只喝白开水？」→ 回答「好」才問「今晚会熬夜吗？」；「只喝白開水」記在每晚紀錄（成功指標） | 同上；補記後一樣問兩題 | 是 |
| 熬夜後護理 | 睡前刷完＋確認只喝白開水＋回答「会」，**而且睡前刷牙後 ≥ 60 分鐘還在用齒守** | 睡前窗口裡的下一次計時；刷完再確認一次只喝白開水 | 出現後才能補記 | 否（出現後算進當天的分母和顏色，不算「三次」） |

### 2.4 「你知道吗」揭示規則

答案拆成 2～3 段，每段都是能單獨成立的完整句子；後面的段落不以「但、不过、其实、不是、别」等轉折或否定開頭（`tests/content.test.js` 檢查）。所以只揭示前幾段時，不會因為遮住否定詞變成錯誤資訊。

| 完成次數 | 揭示內容 | 範例（第 1 天 H1） |
|---|---|---|
| 0 | 整張卡不出現、沒有任何提示 | — |
| 1 | 問題＋第 1 段＋出處；其餘段落是沒有文字的色塊 | 「人类从什么时候开始“治牙”？」＋「考古学家在俄罗斯阿尔泰山区的一个洞穴里，找到一颗约 5.9 万年前的尼安德特人臼齿。」 |
| 2 | 第 1～2 段 | ＋「蛀洞里留着反复刮削的痕迹，研究者用同类石器在现代牙齿上做实验，痕迹对得上。」 |
| 3 | 全部段落＋「今天可以试试」＋補充＋「已收进卡册」 | ＋「他们认为，这是目前已知最早的牙科治疗证据。」＋「我们不用再靠石器了：今天刷满两分钟就好。」 |

卡冊只收「那天三次都完成」的卡（第二輪之前的日子照第一輪規則：過去的日子都算打開，遷移不會讓人失去已經有的卡）。

### 2.5 「今天」按鈕狀態表

24×24、單色（跟著導覽列的 token 顏色），由 13×12 的 ASCII 點陣畫成；實心格由上往下增加，其餘格子只剩小點。

| 完成次數 | 圖示樣式 |
|---|---|
| 0 | `tooth-0`：整顆只有小點，若隱若現 |
| 1 | `tooth-1`：上 1/3 實心，其餘小點 |
| 2 | `tooth-2`：上 2/3 實心（大約一半），其餘小點 |
| 3 | `tooth-3`：整顆實心 |

### 2.6 字體方案

| 項目 | 內容 |
|---|---|
| 來源 | 「思源柔黑」＝源柔ゴシックL（Gen Jyuu GothicL）1.002.20150607，作者自家製フォント工房；官方頁 http://jikasei.me/font/genjyuu/ ，下載官方 OSDN 鏡像 `genjyuugothic-l-20150607.7z`（48.4 MB）。中文名稱對應見 Free Font 的「思源柔黑-Regular」頁（alternateName「Gen Jyuu GothicL Regular」） |
| 授權 | SIL Open Font License 1.1（可商用）。思源黑體部分有保留字名「Source」，子集屬於修改版，所以字體內部名稱改成「TK Rounded」；版權與授權說明留在字體 name 表，授權全文在 `Widget/fonts/dist/OFL.txt` |
| 簡體字是否完整 | **不完整**。它是從思源黑體的**日文版**改的：GB2312 的 6,763 個漢字缺 2,238 個；小程式目前用到的字缺 179 個（例如们、这、说、时、齿、护、记），而且有字的部分是日式字形 |
| 每個字重的原檔大小 | ExtraLight 10.0 MB、Light 10.3 MB、Normal 10.4 MB、Regular 10.7 MB、Medium 11.1 MB、Bold 11.2 MB、Heavy 11.2 MB |
| 子集範圍 | 掃描 `miniprogram/` 裡全部文字＋ASCII＋常用標點：868 字，其中思源柔黑有 689 字、缺 179 字；700（粗體）只放導覽列標籤「今天日历我的」（「历」缺字） |
| 子集大小 | WOFF：400＝158 KB、500＝159 KB、700＝4 KB；程式包裡的 base64：210 KB＋212 KB＋5 KB（整個程式包約 0.65 MB，上限 2 MB） |
| 載入方式 | `wx.loadFontFace`（`global: true`，在 `app.js` 呼叫）。有 `config.fontBaseUrl`（自行託管 https，CORS 開給 servicewechat.com、Content-Type font/woff）就從網址載；沒有就用程式包裡的 Data URL（基礎庫 3.7.9 起支援） |
| 備用字體 | "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif：載入失敗、基礎庫太舊、或思源柔黑缺字時接手，不會空白 |
| 改文字後 | `npm run gen:fonts` 重做子集；`npm test` 會檢查有沒有漏字 |

### 2.7 實作紀錄

開發者工具：Stable v2.02.2609250、基礎庫 3.18.2；`npm run e2e` 30 步全過，console 沒有錯誤、警告或例外（2026-12-03，截圖 `docs/screens/r2/`，紀錄 `e2e-all.json`）。時間用 `app.js setClockForTest`（只在開發版生效）模擬早上 07:40、午間 12:30、睡前 22:00、熬夜 23:20。單元測試 `npm test` 59 項全過。
**真機：還沒測**。產生預覽 QR code 要把程式碼包傳到微信的預覽服務，這一步等你同意（§5）。

| 檔案 | 改動 | 開發者工具結果 | 真機結果 |
|---|---|---|---|
| `tools/gen-fonts.py`、`utils/font.js`、`app.js`、`app.wxss`、`styles/tokens.wxss`、`config.js`（`fontBaseUrl`） | 思源柔黑子集（400／500／700）；`loadFontFace` 全局載入；備用字體 | ✔ 三個字重都回報載入成功（`fontState` 全是 ok）；缺字的 179 個字顯示備用字體 | 待測（字體一定要真機確認） |
| `utils/stages.js`、`utils/records.js`、`utils/collection.js` | 資料結構 v2：每次刷牙記階段；補記標記；睡前兩題；熬夜後護理出現條件；遷移（過去照舊、今天轉換）；卡冊解鎖規則 | ✔ 單元測試涵蓋階段歸類、補記限制、睡前流程、遷移 | — |
| `components/backfill-sheet`、`pages/home`、`pages/brush` | 補記：確定鍵倒數 5 秒＋勾選；午間補記後 2/3 | ✔ 打開時剩 3 秒、倒數中按確定沒反應；倒數完勾選後記為「补记（午间刷牙）」（截圖 16–18） | 待測 |
| `components/bedtime-sheet`、`pages/brush`、`pages/home` | 睡前刷完 → 只喝白開水？→ 今晚會熬夜嗎？；80 分鐘後出現熬夜後護理 | ✔ 第二題在確認只喝白開水後才出現；回答「会」、80 分鐘後出現熬夜後護理，完成後 4/4（截圖 20–26） | 待測 |
| `pages/home/*`、`components/top-app-bar` | 頂部日期＋一週七日進度條；拿掉月曆條和顏色 chip | ✔（截圖 14、23、24） | 待測 |
| `data/cards.js`、`pages/home` | 「你知道吗」：1 次揭示 1 段、2 次 2 段、3 次完整並收進卡冊；0 次不出現 | ✔ 1 段 → 2 段 → 完整（截圖 14、18、23） | 待測 |
| `pages/me/*`、`pages/cards/*`、`components/dialog`、`pages/oobe/oobe.js`（init 模式） | 卡冊移進「我的」；初始化（保留記錄）；刪除改 MD3 對話框 | ✔ 卡冊 2/17；初始化後回到開場 N0、打卡記錄不變；刪除後回到開場（截圖 32–38、42–43） | 待測 |
| `data/sources.js`、`components/source-line` | 出處短格式＋點開看完整、複製連結 | ✔（截圖 27） | 待測 |
| `custom-tab-bar/*`、`tools/gen-symbols.py`、`styles/symbols.wxss` | MD3 導覽列；Material Symbols；「今天」牙齒 0～3 | ✔ 牙齒隨次數 tooth-1 → tooth-2 → tooth-3 | 待測（mask 圖示） |
| `pages/calendar/*` | MD3 日期（40 圓、今天外框、選中實心）；拿掉圖例 | ✔（截圖 30–31） | 待測 |
| `pages/oobe/*`、`utils/oobe.js` | 開場無略過；問卷「不想回答」；其餘意義重複的跳過拿掉 | ✔ N0 只有「开始」一個按鈕；第 1 題選「不想回答」不計分（截圖 01、05） | 待測 |
| `app.wxss`、各元件 | 其餘 MD3 修正（按鈕、卡片、chip、進度、面板、複選框、列表、分頁、snackbar） | ✔ 底部面板和對話框遮罩蓋過導覽列 | 待測 |

## 3. 潛在風險與避坑指南

| 風險 | 情境 | 影響 | 規避方式 | 替代方案 |
|---|---|---|---|---|
| 字體缺字與日式字形 | 思源柔黑缺 179 個目前用到的簡體字 | 同一行混兩種字體；部分字形不是大陸規範寫法 | 缺字自動改用備用字體，不會空白；子集工具列出缺字 | 改用「資源圓體 CN」（Resource Han Rounded，SIL OFL，同樣是思源黑體圓角化，簡體完整）→ 待確認 Q1 |
| 字體授權 | 子集＝修改版 | 用保留字名會違反 OFL | 內部名稱改 TK Rounded；保留版權與授權 | — |
| 字體大小 | 程式包多約 0.43 MB（base64） | 首次下載變慢（目前程式包約 0.65 MB，上限 2 MB） | 只放用到的字；備用字體兜底 | 自行託管 https 或雲開發存儲（Q2） |
| 字體載入失敗 | 基礎庫 < 3.7.9 不支援 Data URL；託管網址掛掉 | 顯示備用字體 | 版本判斷；備用字體 | 換成 https 託管 |
| 部分揭示變成錯誤資訊 | 遮住「不」「别」 | 誤導 | 以完整句子為單位；測試檢查轉折、否定開頭 | 只揭示問題、第三次才給答案 |
| 補記被濫用 | 沒刷也補記 | 顏色、卡冊失真 | 只限今天、窗口已開始、未完成；倒數 5 秒＋勾選；標記補記；日曆顯示「补记」 | 補記不算進卡冊（Q4） |
| 補記影響成功指標 | 成功指標看每晚「只喝白開水」 | — | 補記睡前牙一樣要回答只喝白開水；每晚紀錄記來源 | 回顧頁另列補記天數（提案） |
| 初始化造成資料遺失 | 誤以為會清空 | 失去紀錄 | 預設不清打卡與卡冊；對話框寫明保留；只換問卷答案 | 要清的話用「删除全部数据」 |
| 牙齒圖示與 MD3 不一致 | 唯一不是 Material Symbols 的圖示 | 風格跳脫 | 24×24、單色 currentColor、圓角點、顏色走導覽列 token | — |
| 新功能的健康理由沒出處 | 午間刷牙；熬夜後護理「平衡口腔菌群」 | 寫出無出處的健康主張 | 文案不寫理由；熬夜後護理只引用「晚上睡前刷牙更重要」（CN-NHC26-1）；測試擋「菌群」「发达国家」等字 | 你提供大陸出處後再加（Q12） |
| 時間窗口誤判 | 晚起的人中午才刷早上的牙 | 被算成午間 | 用起床時間延長早上窗口 | 改成「當天第一次」算早上（Q5） |
| 自訂導覽列 | 不同機型狀態列、膠囊位置 | 重疊 | 用 `statusBarHeight` 和膠囊座標計算 | — |
| 圖示 mask 支援度 | 很舊的系統 WebView | 圖示不顯示 | `-webkit-mask`（iOS WKWebView、安卓 XWeb 都支援）；真機確認 | 改成 Material Symbols 子集字體 |
| 舊資料遷移 | 第一輪的紀錄 | 歷史顏色、第 1 週基準變動 | 過去的日子照舊規則；只轉換今天；每晚紀錄不動；有測試 | — |
| 開發者工具看不出字體 | 官方說明工具裡的字體載入提示可忽略 | 誤判 | 一定要真機測 | — |

## 4. 待查與待確認

| # | 問題 | 建議選項 |
|---|---|---|
| Q1 | 思源柔黑缺 179 個目前用到的簡體字（GB2312 缺 2,238 字），字形是日式。要換嗎？ | **A. 換資源圓體 CN**（同樣是思源黑體圓角化、SIL OFL、簡體完整、大陸字形）；B. 維持思源柔黑＋備用字體（目前）；C. 思源柔黑為主、缺字用資源圓體補 |
| Q2 | 字體放哪裡？ | **A. 先放程式包**（目前；真機馬上能測）；正式版前改 B. 自行託管 https（要網域、CORS、備案）或 C. 雲開發存儲（要正式 AppID） |
| Q3 | 補記的時間範圍 | **A. 只限今天**（目前）；B. 今天＋昨晚睡前 |
| Q4 | 補記算不算進卡冊和顏色 | **A. 算，但標記補記**（目前）；B. 不算進卡冊 |
| Q5 | 時間窗口：早上 05:00～11:00（或起床後 3 小時，最晚 15:00）、午間到 18:00、睡前 18:00～04:59 | **A. 照現況**；B. 你給時間；C. 當天第一次算早上 |
| Q6 | 熬夜後護理什麼時候出現 | **A. 睡前刷牙後 60 分鐘還在用齒守**（目前）；B. 入睡時間 +1 小時；C. 回答「会」就出現 |
| Q7 | 睡前刷牙要不要確認「只喝白開水」才算完成 | **A. 刷完就算，只喝白開水記在每晚紀錄**（目前，回答「可能还会吃」也不扣）；B. 要確認才算 |
| Q8 | 一週從星期幾開始 | **A. 週日**（同 Prob00.jpg 與日曆，目前）；B. 週一（大陸習慣） |
| Q9 | 完整日曆放哪 | **A. 保留「日历」分頁**（目前）；B. 移到「我的」 |
| Q10 | 「你知道吗」揭示單位 | **A. 以完整句子為單位**（目前，避免遮住否定詞）；B. 以字詞為單位（要逐張人工檢查） |
| Q11 | 初始化要不要清除打卡紀錄和卡冊 | **A. 不清**（目前）；B. 清 |
| Q12 | 午間刷牙、熬夜後護理的健康理由 | 2026 年國家衛健委核心信息只寫「每天刷牙两次」「饭后漱口」「晚上睡前刷牙更重要」，沒有午間刷牙，也沒有「平衡口腔菌群」。**目前文案不寫理由**；你有大陸官方出處再加 |
| Q13 | 中国疾控中心「全生命周期口腔保健核心信息」docx | 待查：2026-12-03 仍回 404 |
| Q14 | 大按鈕 | M3 Expressive 的按鈕尺寸（56dp）沒能從官方頁確認；目前一律用 v0_192 的 40dp |
| Q15 | 真機結果 | 待你掃碼（§5） |

## 5. 最終回報

- **做了什麼**：照清單完成 T1–T15。三個刷牙階段（早上、午間、睡前含只喝白開水）加有條件的熬夜後護理；補記（倒數 5 秒）；首頁改成日期＋一週進度條；「你知道吗」逐段揭示；卡冊進「我的」；初始化；出處短格式；導覽列、頂部欄、提示條、對話框都改成 MD3 自訂元件；圖示全換成 Material Symbols（「今天」的牙齒例外）；字體換成思源柔黑子集。舊資料可遷移，第 1 週基準與成功指標不變。
- **在哪裡**：程式在 `Widget/miniprogram/`；工具 `Widget/tools/gen-fonts.py`、`gen-symbols.py`、`e2e.js`；字體原檔與子集在 `Widget/fonts/`；截圖 `docs/screens/r2/`。
- **驗證**：單元測試 59 項、開發者工具自動化 30 步全過，沒有 console 錯誤。**真機還沒測**。
- **最重要的待決定**：Q1 字體。思源柔黑是日文版改的，畫面上 179 個簡體字它沒有（會改用備用字體），建議換「資源圓體 CN」。
- **接下來**：你同意後產生真機預覽 QR code，你掃碼看字體、圖示和流程；再依 §4 的回答調整。

### 交付前自檢（Step 6）

| 項目 | 結果 |
|---|---|
| 開場沒有略過；其他地方沒有意義不明的略過；問卷用「不想回答」 | ✔（`tests/oobe-reminder.test.js`；留下的「不想回答这些问题」「不用提醒，我自己来」「暂时不用」「稍后再刷，先继续」都說明了去處） |
| 不解釋顏色、沒有圖例 | ✔（測試擋顏色名稱與「图例」） |
| 不從 Google 伺服器載入字體或圖示；不放完整字體檔 | ✔（子集、圖示都在程式包裡） |
| 圖示只有 Material Symbols（牙齒例外）；不用 Material Web | ✔（測試擋文字符號圖示與圖片圖示） |
| 「你知道吗」沒解鎖時不提示；部分揭示不會變成錯誤資訊 | ✔（測試） |
| 健康理由沒出處不寫進文案 | ✔（午間、熬夜後護理沒寫理由；測試擋「菌群」等） |
| 沒經你確認就清資料、上傳或提交審核 | ✔（初始化不清資料；預覽 QR code 等你同意） |
| 補記倒數 5 秒 | ✔ |
| 日曆依 MD3 與 Prob00.jpg | ✔ |
| 所有文字用思源柔黑、有備用字體 | **部分**：開發者工具載入成功；179 個缺字用備用字體；時間選擇器、訂閱彈窗等微信原生介面換不了字體 → Q1、真機待測 |
| 簡體中文、大陸用語 | ✔（測試擋繁體字） |
| 第 1 週基準完整、第 4 週可算成功指標 | ✔（每晚紀錄不動；遷移測試） |
