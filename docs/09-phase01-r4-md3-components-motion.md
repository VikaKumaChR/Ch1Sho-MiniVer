# 齒守 Phase 01 第四輪修正：MD3 元件、背景水波、計時器揭示「你知道吗」、動效（2026-12-03）

> 角度：Material Design 3 Expressive 介面稽查者兼微信小程式工程師。核心原則不變：**一個資訊只呈現一次**。你的意見和 MD3 衝突時照 MD3，並寫明理由。
> 依據：你的【任務】、`Widget/ProbScreenshots/Snipaste_2026-12-03_21-42-08.jpg`（計時器下方的「换区只是节奏提示…」）、`Snipaste_2026-12-03_21-55-17.jpg`（選「可能还会吃点东西」後的畫面）。
> MD3 規範一律讀官方來源，沒有憑記憶寫（2026-12-03 讀取）：m3.material.io 需要 JavaScript，用內建瀏覽器開啟後讀取全文；數值從 androidx-main 的 Compose Material 3 token 原始碼、material-web 原始碼、MDC-Android 文件核對。
> 本文件取代 [08](08-phase01-r3-one-info-once.md) 的：紋理底圖（降為備案）、首頁頂部週水波（改成背景）、首頁「你知道吗」卡與獎勵條（改到計時器下方）、首頁外框卡片＋圖示假勾選框（改成 MD3 清單＋勾選框）、導覽列點陣牙齒（改成 Material Symbols）、「初始化」與「删除全部数据」兩個入口（合併）。截圖：`docs/screens/r4/`。

**上一輪待確認的處理**：1 輪的主題色麥稈金（確定，不改）；薄荷綠＝三輪完成而且熬夜後護理已出現（確定，不改）；一週改成**週一到週日**（`utils/week.js`）；全滿後在「下一週的第一天開始時」回到一般（你選的字面是「下週日」，但一週改成週一開頭後，下一週的第一天是週一，見 Q10）；獎勵條 8 秒（獎勵條這一輪取消，不適用）；導覽列牙齒保留；字體換成**霞鶩文楷 GB v1.530**；日曆的「今天」加 MD3 的 1dp 外框；第 1 天改從下一張卡開始（開場那則直接收進卡冊）。

## 1. 核心診斷摘要

| 編號 | 任務 | 現況（修正前） | 程式碼位置 | 根因 |
|---|---|---|---|---|
| T1 | 紋理桌布改成水波背景，一週全滿佔滿背景（個資頁除外） | 每頁鋪水滴紋理；一週進度在首頁頂部 72px 的水波 | `styles/backdrop.wxss`、`app.wxss`、`pages/home/*` | 第三輪設計 |
| T2 | 計時器下方逐步揭示「你知道吗」，三輪完成才完整解鎖；首頁不顯示解鎖進度 | 計時器下方是「换区只是节奏提示，不是医学要求」；首頁有「你知道吗」卡（灰色佔位條）＋導覽列上方的獎勵條 | `pages/brush/*`、`pages/home/*` | 第三輪設計 |
| T3 | 「睡前吃東西」用中性圖示，不打勾 | 睡前刷了就打勾（`check_circle`），選了「可能还会吃点东西」也一樣 | `pages/home/home.js`（舊 `stageRows`） | 只看有沒有刷，沒看「只喝白開水」 |
| T4 | 首頁的勾選框不像 MD3；勾選框在左、按鈕在右 | 外框卡片＋`circle`／`check_circle` 圖示假裝勾選框；「开始刷」「补记」在卡片裡文字下方 | `pages/home/*` | 用圖示代替 MD3 元件 |
| T5 | 「初始化」和「刪除所有資料」合一；可調整牙齒衛生狀況 | 兩個入口：「初始化」（重走開場與小測，保留紀錄）、「删除全部数据」 | `pages/me/*`、`pages/oobe/oobe.js` | 第二輪設計 |
| T6 | 導覽列圖示風格統一，牙齒保留進度 | 日曆、我的是 Material Symbols Rounded；牙齒是自繪點陣 | `custom-tab-bar/*`、`tools/gen-symbols.py` | 第二輪留下的例外 |
| T7 | MD3 動效 | 切分頁沒有轉場；勾選、解鎖、出現都是瞬間切換 | 全部頁面 | 沒有實作 |
| — | 字形（上輪 Q8） | 你放在 `ProbScreenshots/LXGW_WenKai_TC/` 的是**霞鶩文楷 TC v1.330**（Google Fonts 版，Light／Regular／Bold），册→冊、没→沒、真→眞 的對應和現在一樣 | `tools/gen-fonts.py` | TC 依台灣標準字形 |

**盤點**：程式碼都找得到，沒有缺漏。MD3 規範都讀得到（見 §2.1 出處欄）；唯一找不到官方數值的是「Top level」「Forward and backward」轉場的具體時長，標成建議值。

## 2. 具體執行步驟 / 對照表

### 2.1 MD3 對照表

| 我的意見 | MD3 規範 | 是否一致 | 最終做法 | 出處 |
|---|---|---|---|---|
| 首頁卡片裡的勾選框可疑，改用 MD3 元件 | Checkbox：容器 18dp、圓角 2dp；未選 2dp on-surface-variant 外框；選中 primary 底、on-primary 勾；狀態層 40dp；勾由兩段 2px 的線組成，背景與勾從 60% 放大到 100% | 一致 | 照官方實作重做（WXML 不能內嵌 SVG，用 view 畫同樣的幾何），首頁、補記面板、開場年齡確認三處都換 | m3.material.io/components/checkbox/guidelines；Compose `CheckboxTokens.kt`；material-web `checkbox/internal/_checkbox.scss`、`tokens/versions/v0_192/_md-comp-checkbox.scss` |
| 勾選框放最左側，按鈕放右側 | 有勾選框的列表項屬於多選列表：「Multi-select list items … Can't have secondary nested actions」；尾端操作只能是圖示按鈕，而且只屬於多操作列表；規格的 Configurations 只有「leading checkbox」與「leading checkbox and trailing text」 | **不一致** | 勾選框留在最左側，**列表項裡不放按鈕**：「补记」＝點列表項（就是勾選，仍走 5 秒確認面板）；「开始刷」移到**延伸型 FAB**（「help people take primary actions」，一頁一個，放在導覽列上方靠右） | lists/guidelines「Behavior」；lists/specs「Configurations」「Flexibility & slots」；extended-fab/guidelines；navigation-bar/guidelines「Placement」 |
| 卡片還是清單 | Cards：「Don't force content into cards when spacing, headlines, or dividers would create a simpler visual hierarchy」「On smaller screens … consider swapping cards for lists」；Lists：建議用 Expressive 分段列表（外角 16、內角 4，間隔 2） | 一致（你要清單） | 三張外框卡片 → 一組 Expressive 分段列表；容器色照官方多選分段列表範例用 surface-container | cards/guidelines；lists/specs「Variants」「Shape morphing」；Compose `ListTokens.kt`、`ListItemDefaults.kt`、`ListSamples.kt`（MultiSelectionSegmentedListItemSample） |
| （延伸）勾選後整行的樣子 | 「The selected state applies to the entire list item … both the list item and the checkbox show a selected state」；選中圓角 16、容器 secondary-container | 和「一件事只強調一次」看起來衝突 | 照 MD3：這是**同一個元件的同一個選中狀態**，不是另加一種強調；列入 Q4 | lists/guidelines「List selection modes」；lists/specs「Shape morphing」；`ListTokens.ItemSelectedContainerColor` |
| 「睡前吃東西」用中性的 Material Symbols 圖示 | Checkbox 只有勾選、未勾選、不確定三種狀態；不確定＝「some, but not all, child checkboxes are checked」；同一列表「Don't vary the position of elements」「use only one selection interaction per list item」 | 部分不一致 | 用勾選框的**不確定狀態**（一條橫線，沒有勾、叉或警告）：睡前這一項＝刷牙＋只喝白開水，刷了但沒只喝白開水＝部分完成；不在勾選框的位置換成另一個圖示 | checkbox/guidelines「Behavior」；lists/guidelines「Usage」；lists/specs「Selection lists」 |
| 導覽列圖示風格統一 | 「Use a filled icon for the active destination and outlined icons for inactive destinations. If an icon doesn't have a filled version, apply semibold weight」 | 一致 | 三個都用 Material Symbols Rounded（opsz 24、wght 400）：`dentistry`、`calendar_month`、`person` | navigation-bar/guidelines「Icons」 |
| 牙齒保留進度設計 | 選中＝填色，和「用填色表示進度」衝突 | **衝突** | 牙齒的填色只表示進度（由下往上填 0、⅓、⅔、全部）；選中照 MD3 的替代做法改用 semibold（wght 600），再加上指示條；列入 Q5 | 同上 |
| 切換頁面要有 MD3 動效 | 導覽列：Top level（離開的畫面淡出、進來的淡入，不用左右滑）；一般的前進返回：「should use platform defaults」；容器轉換留給英雄時刻、需要自訂實作；系統減少動態時只用淡入淡出 | 一致 | 分頁：進來的頁面淡入（離開的頁面小程式無法控制）；進入計時：沿用平台預設（就是 MD3 的建議）；FAB 容器轉換成計時頁要 Skyline，列入 Q8 | styles/motion/transitions/transition-patterns、applying-transitions；微信「自定义路由」文件 |
| 和元素互動要有動效 | M3 Expressive 元件用動態物理（彈簧）；Web 用官方對照曲線；指示條「expands from the center of the icon … only on one axis」 | 一致 | 勾選、列表選中（圓角變形）、指示條、FAB 出現、水位、逐字浮現、開場步驟（§2.6） | styles/motion/overview/specs「Web: Convert springs to curves」；navigation-bar/guidelines「Selection」 |

### 2.2 元件替換表

| 位置 | 原元件 | MD3 元件 | 狀態樣式 |
|---|---|---|---|
| 首頁每日清單 | 外框卡片＋`circle`／`check_circle` 圖示＋卡片內按鈕 | Expressive 分段列表（多選）＋Checkbox | 未完成：未勾；完成：勾＋整行 secondary-container、四角 16；睡前刷了但沒只喝白開水：不確定（橫線）；時段還沒到：停用（38%）；可補記的列表項按下有狀態層 |
| 首頁「开始刷」 | 卡片內 filled button | 延伸型 FAB（small：高 56、圓角 16；primary-container／on-primary-container；elevation 3）＋`play_arrow` | 有要刷的時段才出現；出現時沿 x 軸展開 |
| 首頁「补记」「确认」 | 卡片內 text／filled button | 點列表項（勾選） | 補記仍是 5 秒確認面板；不確定的睡前項點了再問一次「只喝白开水？」 |
| 補記面板、開場年齡確認 | 自繪 `.cb`（Material Symbols `check` 疊在方框上） | Checkbox（同一個實作） | 勾選時長段由 0 長出 |
| 導覽列 | 點陣牙齒＋Material Symbols | Material Symbols Rounded（`dentistry`、`calendar_month`、`person`） | 選中：填色（日曆、我的）／semibold（牙齒）＋指示條由中心展開 |
| 計時器下方 | 「换区只是节奏提示，不是医学要求」 | 文字（你知道吗的題目＋這一輪的段落） | 逐字浮現 |
| 日曆的「今天」 | primary 字 | Date picker「today」：1dp primary 外框＋primary 字 | 已有實心標記時照「選中日期」，不加框 |
| 首頁「你知道吗」卡、獎勵條（線性波浪倒數） | — | 移除 | — |
| 首頁頂部週水波 | — | 移到背景（元件 `water-bg`） | — |

### 2.3 水波背景規格

水的顏色選主題色票裡最低調的兩層：前層水 **surface-container-high**、後層波 **surface-container-highest**；空氣是 surface。水位＝這一週（週一到週日）完成的輪數 ÷（3 × 這一週從開始用齒守那天起的天數）。水面：振幅 3、波長 40、前層每秒一個波長、後層 0.6 倍（建議值，沿用 M3 線性波浪進度的 token）。

| 頁面 | 是否顯示 | 一週進度對應的水位 | 全滿時的樣子 | 文字對比（五個主題的最低值） |
|---|---|---|---|---|
| 今天（首頁） | 顯示，**會動** | 從導覽列上緣算起：水高＝導覽列高度＋水位 ×（可視高度 − 導覽列 − 6px 的波峰） | 整個背景都是水，水面在頂部欄後面；清單浮在水上 | 文字在水上：on-surface 13.89、on-surface-variant 7.62、primary 5.25；在後層波上 primary 4.97（≥ 4.5:1） |
| 日曆 | 顯示，靜止 | 同上 | 同上 | 同上 |
| 計時 | 顯示，靜止（不和計時環的波浪搶） | 從畫面底部算起 | 同上 | 同上 |
| 卡冊、4 週回顧 | 顯示，靜止 | 從畫面底部算起 | 同上 | 同上 |
| 我的（個資頁） | 不顯示 | — | — | — |
| 開場、調整牙齒衛生狀況（填個人資料） | 不顯示（Q1） | — | — | — |

### 2.4 「你知道吗」解鎖表

| 完成輪次 | 計時中怎麼揭示 | 計時後的狀態 |
|---|---|---|
| 第 1 輪（早上） | 按「开始两分钟」後，計時器下方出現「你知道吗」、題目，第 1 段逐字浮現，到 0:00 剛好全部出現（還沒浮現的字先佔位，版面不跳） | 滿兩分鐘：這段解鎖；提前結束：這段收起來，不算解鎖 |
| 第 2 輪（午間） | 題目＋第 2 段逐字浮現 | 同上 |
| 第 3 輪（睡前） | 題目＋第 3 段（只有兩段的卡就沒有這段）＋「今天可以试试」逐字浮現 | 完整解鎖，收進卡冊（完整內容和出處只在卡冊） |
| 熬夜後護理 | 不揭示（不算輪數） | — |
| 補記（沒用計時） | 不揭示 | 那一段直接算解鎖，三輪完成後一樣收進卡冊 |
| 首頁 | 不顯示「你知道吗」，也不顯示解鎖進度 | — |

### 2.5 導覽列圖示表

| 分頁 | Material Symbols 名稱 | 未選中 | 選中 | 牙齒的進度狀態 |
|---|---|---|---|---|
| 今天 | `dentistry`（Rounded） | 描邊 wght 400＋填色層 | 描邊 wght 600（semibold）＋填色層＋指示條 | 今天完成 0 輪：只有描邊；1 輪：由下往上填到牙齒圖形的 ⅓（9.9px）；2 輪：⅔（15.9px）；3 輪：填滿 |
| 日历 | `calendar_month` | 描邊 | 填色＋指示條 | — |
| 我的 | `person` | 描邊 | 填色＋指示條 | — |

### 2.6 動效對照表

| 互動 | MD3 轉場模式 | 時長與曲線（或彈簧參數） | 實作方式 | 出處 |
|---|---|---|---|---|
| 切換底部分頁 | Top level | 進來的頁面淡入 300ms、emphasized-decelerate `cubic-bezier(0.05, 0.7, 0.1, 1)`（**建議值**；離開的頁面小程式無法控制） | WebView（CSS animation，`.tk-in-0／1`） | transition-patterns「Top level」；easing-and-duration/tokens-specs |
| 導覽列指示條 | 元件狀態：從圖示中心沿一個軸展開 | expressive fast spatial：`cubic-bezier(0.42, 1.67, 0.21, 0.90)`、350ms | WebView | navigation-bar/guidelines「Selection」；motion/overview/specs |
| 從首頁（FAB）進入計時 | Forward and backward：用平台預設 | 微信預設的頁面轉場 | WebView（容器轉換要 Skyline，Q8） | applying-transitions「Forward and backward」；微信「自定义路由」 |
| 開場各步驟、問卷換題 | Forward and backward（Android：邊滑邊淡；先淡出再淡入） | 出：150ms emphasized-accelerate `cubic-bezier(0.3, 0, 0.8, 0.15)`，左移 30px；進：300ms emphasized-decelerate，從右 30px 滑入（時長與位移是**建議值**） | WebView | transition-patterns；applying-transitions「Clean fades」 |
| 勾選、不確定 | 元件狀態 | 背景與勾 60%→100%：進 350ms emphasized-decelerate、出 150ms emphasized-accelerate；從未勾到勾選時長段由 0 長出 | WebView | material-web `_checkbox.scss` |
| 列表項變成選中 | 元件狀態（Shape morphing） | 圓角 4→16：expressive fast spatial 350ms；顏色：expressive fast effects `cubic-bezier(0.31, 0.94, 0.34, 1)` 150ms | WebView | lists/specs；motion/overview/specs |
| FAB 出現 | Enter and exit（沿 x 軸從尾端展開） | 300ms emphasized-decelerate（**建議值**） | WebView（clip-path） | transition-patterns「Enter and exit」；extended-fab/guidelines「Appearing」 |
| 解鎖（逐字浮現） | 內容淡入 | 每個字 expressive default effects `cubic-bezier(0.34, 0.80, 0.34, 1)` 200ms | WebView | motion/overview/specs |
| 背景水位變化 | — | expressive slow spatial `cubic-bezier(0.39, 1.29, 0.35, 0.98)` 650ms | WebView | 同上 |
| 牙齒進度變化 | — | expressive default spatial `cubic-bezier(0.38, 1.21, 0.22, 1)` 500ms | WebView | 同上 |
| 底部面板 | Enter and exit（beyond screen bounds） | 400ms emphasized-decelerate（第二輪已有） | WebView | transition-patterns |
| 系統開了減少動態 | 只留淡入淡出 | `prefers-reduced-motion: reduce` 時關掉滑動、彈簧與形狀變形 | WebView | applying-transitions「Follows accessibility settings」 |

### 2.7 實作紀錄

依實作順序。開發者工具＝`npm run e2e`（miniprogram-automator 驅動 DevTools 2.02.2609250、基礎庫 3.18.2）＋`npm test`；截圖在 `docs/screens/r4/`。真機要先產生預覽 QR（會把程式包上傳到微信的預覽服務），等你同意。

| 檔案 | 改動 | 開發者工具結果 | 真機結果 |
|---|---|---|---|
| `app.wxss`（`.md-cb`、`.seg-*`、`.efab`） | MD3 Checkbox（照 material-web 的幾何與時長）、Expressive 分段列表、延伸型 FAB | e2e「首页：MD3 分段列表＋复选框」：早上[x]、午间[ ]（停用）、睡前[ ]（停用）；`06-home-morning.png` | 待測 |
| `pages/home/home.*` | 外框卡片＋按鈕 → 分段列表＋勾選框；點列表項＝補記或再問一次；「开始刷」→ FAB；移除「你知道吗」卡、獎勵條、頂部水波 | e2e「午间：点清单项补记」：打開時剩 5 秒，打勾後主題新芽黃綠；FAB 只在有要刷的時段出現（`14-home-next-day.png`） | 待測 |
| `components/backfill-sheet/index.wxml`、`pages/oobe/oobe.wxml` | 舊的自繪勾選框 → MD3 Checkbox | `03-n2-checkbox.png` | 待測 |
| `pages/home/home.js`（`stageItems`） | 睡前刷了但沒只喝白開水 → 不確定（橫線） | e2e：選「可能还会吃点东西」後是 睡前[-]；再點一次 → 只喝白开水 → 睡前[x]；`10-bedtime-eat.png`、`11-home-eat-mixed.png`、`12-home-three.png` | 待測 |
| `pages/brush/brush.*` | 拿掉「换区只是节奏提示…」；`unlockFor`／`revealTo` 逐字浮現；提前結束收起；補記不揭示 | e2e：計時中浮現 19/42 字，結束 42/42；睡前（第三輪）連「今天可以试试」浮現；提前結束「收起来了」；`04-brush-reveal.png`、`05-brush-done.png`、`08-brush-bedtime-reveal.png`、`26-brush-early-stop.png` | 待測 |
| `utils/wave.js` | 拿掉線性波浪（獎勵條取消） | 單元測試 | — |
| `components/water-bg/*`（新）、`utils/week.js`（新）、`utils/ui.js`、各頁 `.tk-layer` | CSS 背景水波；週一到週日；只有首頁會動；我的與開場不放 | e2e 水位 8% → 17% → 25%；週全滿 100%：首頁與日曆整片是水（`15-home-week-full.png`、`17-calendar-week-full.png`），面板遮罩正確蓋過（`16-week-full-operable.png`），我的頁沒有水波（`18-me-no-water.png`） | 待測（含耗電） |
| `app.wxss` | 不再引用 `styles/backdrop.wxss`（紋理降為備案） | 單元測試 | — |
| `custom-tab-bar/*`、`tools/gen-symbols.py` → `styles/symbols.wxss`、`tools/symbols/`（官方 `dentistry`、`play_arrow` SVG） | 三個圖示都是 Material Symbols Rounded；牙齒由下往上的進度填色；選中 semibold；指示條由中心展開 | e2e 牙齒 1/3 → 2/3 → 3/3 → 隔天 0/3；每張有導覽列的截圖 | 待測 |
| `pages/me/*`、`pages/oobe/oobe.js`（`mode=adjust`） | 「初始化并删除所有数据」一個入口＋MD3 對話框；「调整牙齿卫生状况」直接到小測、答案帶入 | e2e：合併入口 true、單獨的「初始化」false；調整 → N3、打卡紀錄不變；刪除 → 回到開場 N0；`21-me.png`、`25-adjust-n3.png`、`27-delete-dialog.png` | 待測（刪除流程要真機確認） |
| `styles/tokens.wxss`、`app.wxss`、`pages/oobe/oobe.*`、`custom-tab-bar/index.wxss`、`components/water-bg/index.wxss`、`pages/brush/brush.wxss` | MD3 動效 token；分頁淡入、開場步驟前進轉場、指示條、勾選、圓角變形、FAB 展開、水位、逐字浮現；減少動態 | e2e 全程沒有錯誤；動效是否順暢要看真機 | 待測（掉幀） |
| `tools/gen-fonts.py`、`fonts/src/`（GB v1.530）、`assets/fonts/*` | 霞鶩文楷 GB 子集：704 字、0 缺字、每個字重約 189 KB | 截圖裡「卡册」「没关系」「大概」都是大陸字形（`21-me.png`、`10-bedtime-eat.png`、`25-adjust-n3.png`） | 待測 |
| `data/cards.js`、`utils/collection.js`、`utils/records.js` | 新開始的人（deck 2）第 1 天從 K1 開始，H1 開始時就收進卡冊；已開始的人照舊 | 單元測試；e2e 卡冊 3/17（H1、K1、熬夜卡 N1） | — |
| `pages/calendar/calendar.wxss` | 今天：1dp primary 外框 | `19-calendar.png` | 待測 |
| `tests/content.test.js`、`tests/wave.test.js`、`tests/round4.test.js`、`tools/e2e.js` | 單元測試 79 項；e2e 25 步 | 單元測試 79 項通過；e2e 25 步全數通過；主控台只剩一則開場頁 `onLoad` 65ms 的效能提醒（第一次跑時有 3 則水波元件收到 undefined 水位的警告，已在日曆、卡冊、回顧頁補上預設值） | — |
| `README.md`、記憶檔、`docs/08` 標頭 | 設計原則加入「照 MD3 走」；清除這一輪作廢的 5 條舊規則 | — | — |

## 3. 潛在風險與避坑指南

| 風險 | 情境 | 影響 | 規避方式 | 替代方案 |
|---|---|---|---|---|
| 水波背景的可讀性 | 水位高、文字直接疊在水上 | 字看不清 | 水用最低調的 surface 層級；五個主題下文字在水上最低 5.25:1、在後層波上 4.97:1（MD3／WCAG 要 4.5:1）；清單與卡片有自己的底色 | 實測後仍影響閱讀才換成線條圖案的備案 |
| 水波耗電 | 長時間開著首頁 | 耗電 | 只有首頁會動，動畫只用 transform（合成器處理、不佔 JS）；其他頁靜止；水位 0 不畫 | 首頁也改成靜止 |
| 牙齒進度和選中狀態互相干擾 | 今天三輪都完成、而且沒在「今天」分頁 | 填滿的牙齒看起來像「選中」 | 選中一律由指示條＋semibold 表示；填色只表示進度 | Q5 B／C |
| 刪除所有資料不可逆（含雲端） | 誤按「初始化并删除所有数据」 | 紀錄全部消失 | 一個入口＋MD3 對話框寫明會刪哪些資料、刪了不能恢復，按鈕是「删除」／「先不删」；開通提醒的話先刪雲端的提醒時間（雲函數 `reminderDelete`，目前雲端尚未部署，只刪本機） | 刪除前先匯出（需要新功能） |
| Skyline 遷移的相容性與工作量 | 要做 FAB → 計時頁的容器轉換 | 自訂路由只在「連續的 Skyline 頁面」之間有效；需要基礎庫 3.0.2 以上；真機預設走「We 分析」的 AB 實驗，不設定仍是 WebView；WXSS 不支援 `sticky`、`overflow: scroll`（要改 scroll-view），fixed 的 z-index 只對兄弟節點有效 | 先不遷移，只做頁面內動效 | Q8：只把首頁和計時頁遷移（頂部欄、捲動、底部面板、canvas 都要重做與重測） |
| 動效在低階手機掉幀 | 低階安卓 | 卡頓 | 動畫以 transform／opacity 為主（圓角變形只在幾個列表項、FAB 用 clip-path）；逐字浮現最多約 60 個字；減少動態時關掉 | 逐字改成逐句 |
| 勾選框的語義 | 點未勾選的項目 | MD3 說開關類動作要立即執行，但補記需要 5 秒確認 | 確認面板關掉前不會打勾；寫進 Q3 | — |
| 停用的未來時段 | 早上看午間、睡前 | 字變淡（38%） | MD3 的停用狀態本來就不受對比要求；時段到了就恢復 | 不用停用樣式（偏離 MD3） |
| 開發者工具的 canvas | 面板遮罩疊到計時環 | 開發者工具裡 canvas 浮在最上層 | 背景水波已改 CSS；canvas 只留在計時環 | — |

## 4. 待查與待確認

| # | 問題 | 建議選項 |
|---|---|---|
| Q1 | 「個資頁」的範圍 | **A. 「我的」＋填個人資料的頁面（開場問卷、調整牙齒衛生狀況）都不放水波**（目前）；B. 只有「我的」 |
| Q2 | 「开始刷」的位置（MD3 的多選列表項不能放按鈕） | **A. 延伸型 FAB**（目前，MD3）；B. 改回卡片（MD3 卡片允許勾選框＋按鈕，但首頁就不是清單） |
| Q3 | 已勾選的項目能不能取消 | **A. 不能**（目前；紀錄不會被誤刪）；B. 可以，取消＝刪掉那一筆紀錄，再加確認 |
| Q4 | 勾選後整行變色＋變圓角（MD3 的選中狀態）算不算重複強調 | **A. 照 MD3**（目前）；B. 只勾、不變色（偏離 MD3） |
| Q5 | 牙齒圖示 | **A. 填色＝進度，選中用 semibold＋指示條**（目前）；B. 選中時照 MD3 填滿（看不到進度）；C. 進度改用徽章數字 |
| Q6 | 提前結束時浮現到一半的那段 | **A. 收起來**（目前）；B. 留著但不算解鎖 |
| Q7 | 計時器下方要不要也顯示前幾輪已解鎖的段落 | **A. 只顯示題目＋這一輪的段落**（目前，一個資訊只呈現一次）；B. 也顯示前幾輪的 |
| Q8 | Skyline 遷移（做 FAB → 計時頁的容器轉換） | **A. 先不遷移**（目前，只做頁面內動效）；B. 首頁＋計時頁遷移（見 §3） |
| Q9 | 日曆的一週是否也改成週一開頭（配合一週範圍） | **A. 維持週日開頭**（目前）；B. 改成週一開頭 |
| Q10 | 全滿後回到一般的時間點 | **A. 下一週的第一天（週一）開始時**（目前）；B. 照字面「下週日」 |
| Q11 | 新加的文案：「调整牙齿卫生状况／修改护牙小测的答案，打卡记录不变」、對話框「初始化并删除所有数据？／会删除这台手机上的打卡记录、每晚记录、护牙小测答案、作息与提醒设置和卡册；开通了提醒的话，也会删除云端的提醒时间。删除后不能恢复，之后从开场重新开始。」 | **A. 照現在**；B. 你改寫 |
| Q12 | 字體：`ProbScreenshots/LXGW_WenKai_TC/` 是 TC v1.330，不是 GB | 我照你在上一輪 Q8 選的方案，從官方 GitHub 下載了 GB v1.530（Regular、Medium 各約 25 MB，OFL 1.1）；**A. 用 GB**（目前）；B. 改用你放的 TC 檔（字形問題會回來） |
| Q13 | 真機測試 | 產生預覽 QR 會把程式包上傳到微信的預覽服務，等你同意 |

## 5. 最終回報

**結論**：第四輪的七項任務和上一輪的答覆都在開發者工具裡做完並驗證通過（單元測試 79 項、e2e 25 步）。真機還沒測：產生預覽 QR 會把程式包上傳到微信的預覽服務，要等你同意；水波背景的耗電、動效是否掉幀、刪除流程，都要在真機上確認。

**做了什麼、在哪裡**
- 首頁：MD3 Expressive 分段列表＋真正的 MD3 勾選框（`pages/home/*`、`app.wxss`）。你提的「勾選框在左、按鈕在右」MD3 不允許（多選列表項不能放其他操作），所以「补记」＝點列表項、「开始刷」＝延伸型 FAB。
- 睡前吃東西：勾選框的不確定狀態（一條橫線），沒有勾、叉或警告。
- 計時頁：「你知道吗」這一輪的段落隨計時逐字浮現，第三輪連「今天可以试试」一起出現＝完整解鎖；首頁的卡片和獎勵條拿掉了（`pages/brush/*`）。
- 背景水波：`components/water-bg`（CSS），週一到週日、只有首頁會動、我的與開場不放；紋理底圖不再引用。
- 導覽列：三個都是 Material Symbols Rounded；牙齒 `dentistry` 由下往上填今天的進度，選中用 semibold＋指示條。
- 我的：「初始化并删除所有数据」一個入口＋MD3 對話框；「调整牙齿卫生状况」只改小測答案。
- 動效：分頁淡入、指示條、勾選、列表選中的圓角變形、FAB 展開、開場步驟前進轉場、水位、逐字浮現，全部照 MD3 的轉場模式與官方「彈簧→曲線」對照；減少動態時只留淡入淡出。
- 上一輪的答覆：字體換成霞鶩文楷 GB v1.530（你放的資料夾是 TC v1.330，所以照 Q8 的方案下載 GB）、一週改週一到週日、日曆今天加 1dp 外框、第 1 天從下一張卡開始。
- 設計原則（`README.md`）與記憶檔：新增「照 MD3 走」，清除這一輪作廢的 5 條舊規則。

**成功標準（開發者工具）**

| 成功標準 | 結果 | 依據 |
|---|---|---|
| 水波背景只表達一週進度，全滿佔滿背景（個資頁除外），文字讀得清楚 | 達成；最低對比 4.97:1 | `15`、`17`、`18`；§2.3 |
| 計時器下方逐步揭示「你知道吗」，三輪才完整解鎖；首頁沒有解鎖進度條 | 達成 | `04`、`05`、`08`；e2e |
| 睡前吃東西用中性圖示，不出現勾號 | 達成（勾選框的不確定狀態） | `11` |
| 首頁清單用 MD3 元件，勾選框與按鈕的位置符合 MD3 | 達成（按鈕移出列表項） | `06`、`14`；§2.1 |
| 我的頁只有一個「初始化并删除所有数据」入口，有確認對話框；可單獨調整牙齒衛生狀況 | 達成 | `21`、`25`、`27` |
| 導覽列圖示風格一致，牙齒保留進度 | 達成 | 每張有導覽列的截圖 |
| 切換分頁、進入計時、勾選時有 MD3 動效，真機不掉幀 | 開發者工具達成（進入計時用平台預設，是 MD3 的建議）；**真機待測** | §2.6 |
| 設計原則更新、作廢舊規則清除 | 達成 | `README.md`、記憶檔、`docs/08` 標頭 |

**沒有做的**：真機測試（等你同意）；Skyline 遷移（Q8）；任何上傳或提交審核。e2e 只清開發者工具模擬器裡的測試資料，沒有動任何真實資料。

**接下來**：你同意後產生預覽 QR，在真機上看水波背景（耗電、可讀性）、動效（掉幀）和「初始化并删除所有数据」的流程；並回覆 §4 的 Q1～Q12。
