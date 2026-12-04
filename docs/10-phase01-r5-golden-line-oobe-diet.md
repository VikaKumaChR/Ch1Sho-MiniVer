# 齒守 Phase 01 第五輪：金句開場、多維度小測、開場變色、甜飲甜食紀錄

> 讀取日期 2026-12-04。健康內容只用【資料來源】和前幾輪已核實的出處；查不到的標【待查】，沒有寫進介面。
> MD3 規範讀官方頁面（m3.material.io，用內建瀏覽器讀全文）和 androidx Compose Material 3 的 token 原始碼；數值都有出處，沒有憑記憶寫。
> 截圖：`docs/screens/r5/`（開發者工具 e2e，`npm run e2e`）。依據只寫在這份文件，介面上的出處仍然只在卡冊。

---

## 1. 核心診斷摘要

### 1.1 任務對照表

| 編號 | 任務 | 現況（改前 → 改後） | 程式碼位置 | 根因 |
|---|---|---|---|---|
| T1 | 定位：情緒價值、牙齒很脆弱、讓它用得更久；金句當開場主標題 | 改前：大標題「约 5.9 万年前」＋考古故事；N5 口號「牙齿虽坚固…」「少花看牙钱」。改後：金句一字不改，是 N0 唯一的標題；正文用白名單句（ELD23、NHC26-1）；N5 改成「齿守会这样陪你」草稿（`01-n0-golden.png`、`11-n5.png`） | `pages/oobe/oobe.wxml` N0、N5 | 第一輪規格（docs/06 §2.1 N0 Hook）把考古故事當開場鉤子，定位是「打卡＋知識」 |
| T2 | 開場文案進階；為什麼是「约5.9万年前」 | 見 §1.2；三個文案版本見 §2.3 | 同上；`data/cards.js` H1；`data/sources.js` ZUBOVA26 | 同上 |
| T3 | OOBE 底部按鈕是否符合 MD3 | 改前：每一步都是 filled；40dp 高、左右 24dp 是 M3 Expressive 之前的基準版按鈕（Expressive 的小號已改成左右 16dp）；按鈕區底部只有固定留白（頁面底部 40px），沒有用 `env(safe-area-inset-bottom)`。改後：MD3 中號（56dp、左右 24dp、Title Medium、全圓角）；推進用 tonal、完成一個決定用 filled、替代選項用 text；按鈕區加 `env(safe-area-inset-bottom)` | `app.wxss` `button.btn.btn-m`；`pages/oobe/oobe.wxml`；`pages/oobe/oobe.wxss` `.actions` | 第一輪照「主要動作＝filled」做，沒有區分 onboarding 的「下一步」；沒有對 M3 Expressive 的尺寸 token |
| T4 | OOBE 從灰色開始，依填答變黃綠／黃／茶棕 | 改前：開場用首頁主題色（依今天完成輪數）。改後：N0～N4R 用 `.tk-oobe-gray/good/watch/risk`（SchemeFidelity）；按「下一步」才依目前的評估過渡；選「不想回答」不變色；N5 起回到首頁的顏色（`03`～`06-n3-*.png`） | `tools/gen-themes.mjs` → `styles/themes.wxss`；`data/assessment.js` `stateOf`；`pages/oobe/oobe.js` `colorFor`、`onNextQuestion` | 開場沒有「狀態色」 |
| T5 | 右下角類別圖示：逆時針 15°、有底圖（Sample00.jpg）；評估圖示跟著結果 | 改前：題目上方是文字類別標籤，沒有圖示。改後：88px Cookie4Sided 底圖＋Material Symbols 填色圖示，`rotate(-15deg)`，放在按鈕上方靠右（在文件流裡，不疊在題目或選項上）；結果頁換成植物三階段（`09-n4r-good.png`、`29-adjust-n4r-risk.png`） | `tools/gen-symbols.py` → `styles/symbols.wxss`；`data/assessment.js` `CATEGORIES`、`RESULT_ICONS`；`pages/oobe/oobe.wxss` `.cat` | 新需求 |
| T6 | 多維度問卷、用題目帶出覺察 | 改前：N3 飲食 3 題＋N4 生活 6 題，chip 選項，偏向刷牙次數與打卡。改後：10 題（糖分 3、睡前 1、清潔 3、熬夜 1、作息時間 1、年齡段 1），MD3 單選清單，「不想回答」是最後一個選項；題目後面不加說明 | `data/assessment.js`（題目、選項、規則集中在這裡）；`pages/oobe/oobe.wxml` N3 | 第一輪的問卷是為了設提醒和打卡而設計 |
| T7 | 首頁加入甜飲、甜食 | 改後：飲食卡＋「记一杯甜饮」「记一次甜食」、snackbar 撤銷、第一次記之前單獨同意；睡前刷完牙後才記的，自動算進那一晚（`18`～`21-*.png`） | `pages/home/*`；`utils/records.js` sugar API；`components/snackbar/*`（動作按鈕） | 新需求 |
| T8 | 「調整牙齒衛生狀況」改用新問卷，不清紀錄 | 改後：直接進新小測第一題（舊答案帶入、顏色從目前的評估開始），看完結果回「我的」；打卡紀錄不變（`28-adjust-n3.png`、`29-adjust-n4r-risk.png`） | `pages/oobe/oobe.js`（mode=adjust）；`pages/me/*` | 問卷換了 |
| T9 | 牙線／牙間刷追蹤 | 目前只在 N1K 第 3 點和 C2 題目出現，沒有追蹤。照規則只寫提案（§4 Q11），沒有實作 | — | — |
| T10 | 新增欄位：用途、敏感與否、單獨同意、存放、刪除範圍 | 見 §2.8；全部在本機 `tk.v1.*`，「初始化并删除所有数据」一次刪掉（e2e 已驗證） | `utils/store.js`；`pages/me/*` | — |
| T11 | OOBE 架構：單一頁面、頁面內步驟切換 | 第四輪起就是單一頁面（`pages/oobe`），N0～N9 用 `node` 切換，轉場自己做（不受小程式預設頁面轉場限制）。評估：維持，這一輪的變色和圖示也都靠這個架構（同一頁的 CSS 變數過渡） | `pages/oobe/oobe.{js,wxml,wxss}` | — |
| A1 | 上一輪 Q2 B：「开始刷」改回卡片 | 每個階段一張 outlined card：左邊 MD3 複選框（48dp 觸控區），右邊 filled「开始刷」，只出現在現在這個時段、還沒做的那張；FAB 拿掉（`14-home-midday-start.png`） | `pages/home/*`；`app.wxss`（刪 `.efab`） | 你選 B |
| A2 | Q6 B：提前結束時浮現一半的那段留著、不算解鎖；下一天隨機 | 提前結束保留已浮現的字（還沒浮現的占位拿掉，版面不留空白）；每日卡改成從還沒收進卡冊的卡裡隨機抽，同一天固定（`16-brush-early-keep.png`） | `pages/brush/brush.js` `keepRevealed`；`utils/collection.js` `plan`／`cardFor`；`utils/records.js` `randomSince` | 你選 B |
| A3 | Q7 B：計時器下方也顯示前幾輪的段落 | 前幾輪已解鎖的段落直接顯示，這一輪的接在同一段後面逐字浮現（`15-brush-prev-parts.png`） | `pages/brush/brush.{js,wxml}` | 你選 B |
| A4 | Q9 B：日曆週一開頭 | 一二三四五六日；1 號前空 `(getDay()+6)%7` 格（`24-calendar-monday.png`） | `pages/calendar/calendar.js` | 你選 B |
| A5 | Q1：個資頁不放水波 | 開場（含問卷、調整牙齒衛生狀況）和「我的」本來就沒有水波，沒有改動（`25-me.png`） | `pages/oobe/oobe.wxml`、`pages/me/me.wxml` | — |

### 1.2 直接回答你的兩個問題

**開場為什麼是「约5.9万年前」？**
來自第一輪規格 docs/06 §2.1 的「N0 Hook 開場」（docs/06 第 93、309 行）：大字「约 5.9 万年前」＋尼安德特人臼齒的故事。素材是 Zubova 等 2026（PLOS One 21(5): e0347662，西伯利亞 Chagyrskaya 洞穴），靈感是專案說明檔 CLAUDE.md 的第一句。當時的想法是用「人類很早就在照顧牙齒」當鉤子。這一輪的定位改成情緒價值和「讓牙齒用得更久」，所以主標題換成金句；考古的事實只留在卡冊的 H1，附出處 ZUBOVA26（`27-cards-h1.png`），開場不再出現。

**OOBE 的按鈕符合 MD3 嗎？**
改前不符合，三個地方：

1. 強調層級：每一步都用 filled。MD3 的 filled 是給「important, final actions that complete a flow」，onboarding 裡的「Next」建議用 tonal（m3.material.io/components/buttons/guidelines）。
2. 尺寸：40dp 高、左右 24dp 是 M3 Expressive 之前的基準版按鈕（material-web `filled-tonal-button` 的 container-height 40px）；Expressive 的小號已改成 40dp／左右 16dp（`ButtonSmallTokens.kt`），中號是 56dp 高、左右 24dp、標籤 Title Medium、全圓角（`ButtonMediumTokens.kt`）。
3. 位置：按鈕區底部只有固定留白（頁面底部 40px），沒有依 iPhone 的底部安全區調整。

改後：全部改成 MD3 中號。推進下一步用 tonal（N0「开始」、N1、N1K「记住了」、N3「下一步」、N4R「好，就从这件事开始」、N5「继续」）；完成一個決定用 filled（N2「好的，开始」、N6「现在一起刷」、N7「到点用微信提醒我」、N9「好，每天提醒我」）；替代選項用 text。按鈕區 `padding-bottom: calc(16px + env(safe-area-inset-bottom))`；頂部的 top-app-bar 依 `wx.getMenuButtonBoundingClientRect` 讓出膠囊按鈕的高度，按鈕都在畫面底部，不會碰到膠囊。觸控區 56dp 高、整列寬，大於 MD3 的 48×48dp。開發者工具量到按鈕 56px 高（e2e「N0 开场」）。

---

## 2. 具體執行步驟 / 對照表

### 2.1 健康事實白名單

程式裡的白名單在 `data/assessment.js` 的 `BASIS`（代號＝下表第一欄），測試會檢查每一題的依據都在白名單裡、每個代號都寫在這份文件。

| 代號 | 句子（原文） | 出處 | 用在哪裡（介面上的說法） | 狀態 |
|---|---|---|---|---|
| `NHC26-1` | 每天使用含氟牙膏刷牙两次，每次至少两分钟，晚上睡前刷牙更重要。 | 国家卫健委《2026年全国爱牙日重点人群口腔健康核心信息》一（[PDF](https://www.nhc.gov.cn/ylyjs/gzdt/202609/a5d831441714460fb70d96791abd0553/files/3.2026%E5%B9%B4%E5%85%A8%E5%9B%BD%E7%88%B1%E7%89%99%E6%97%A5%E9%87%8D%E7%82%B9%E4%BA%BA%E7%BE%A4%E5%8F%A3%E8%85%94%E5%81%A5%E5%BA%B7%E6%A0%B8%E5%BF%83%E4%BF%A1%E6%81%AF.pdf)） | N0「每天刷好两次牙」；N1K 第 1、2 點；N5「每天陪你刷满两分钟」；C1 選項「早晚各一次，每次刷满两分钟」；C1、R1 建議；計時兩分鐘 | 已核實 |
| `NHC26-2` | 除了刷牙以外，还需每天使用牙线或牙间隙刷清洁牙齿缝隙，预防邻面龋。 | 同上 二 | N1K 第 3 點「每天用牙线或牙间隙刷清洁牙缝」；C2 題目、選項、建議 | 已核實 |
| `NHC26-3` | 应减少甜食和碳酸饮料的摄入量和频率，进食后及时漱口，晚上刷牙后不再进食。 | 同上 三 | N1K「刷完就不再吃东西」；N5 第 2 點；S1、S3、N1、R1 建議；首頁睡前卡「刷完只喝白开水，直到睡着」（前幾輪） | 已核實 |
| `NHC26-4` | 使用含氟牙膏刷牙是安全、有效的防龋措施。 | 同上 四 | C3 題目、建議 | 已核實 |
| `NHC26-8` | 口腔疾病早期大多无明显症状，不易察觉，建议每年至少进行 1～2 次口腔检查。 | 同上 八 | N4R 末句「口腔疾病早期大多没有明显症状，建议每年至少做 1～2 次口腔检查」 | 已核實 |
| `ELD23` | 人老掉牙不是必然规律。 | 《老年人口腔健康核心信息》（2023）二（[PDF](https://www.cndent.com/wp-content/uploads/2023/08/3.老年人口腔健康核心信息.pdf)） | N0 正文第一句 | 已核實（原文一字不改） |
| `MOY16` | Both the amount of sugars and the frequency with which they are consumed is a risk factor for development of dental caries. | Moynihan P. Adv Nutr 2016;7(1):149–156（[PMC4717883](https://pmc.ncbi.nlm.nih.gov/articles/PMC4717883)） | 只用於題目設計：S2（喝的時長＝次數）、S3（問「几次」）。介面沒有這句話 | 已核實 |
| `CDC25` | 游离糖包括加工时加进食物的糖，以及纯果汁、浓缩果汁和蜂蜜里的糖；新鲜水果、奶类和谷薯里天然存在的糖不算。 | 中国疾控中心《2025年“全国爱牙日”核心信息》（[PDF](https://www.chinacdc.cn/jkts/202509/P020250919549951659456.pdf)） | 只用於題目設計：S1 把「果汁」列進甜飲；介面不出現「游离糖」 | 你已核實；本輪下載得到 404（https、http、帶 Referer 都一樣），我沒讀到原文，所以不引用原句 |
| `NHC17` | 35～44 岁人群牙龈出血检出率 87.4%，牙石检出率 96.7%。 | 第四次全国口腔健康流行病学调查（国家卫健委 2017 年發布，[英文頁](https://en.nhc.gov.cn/2017-09/20/c_72547.htm)：“87.4 percent and 96.7 percent respectively”） | 只決定內容順序：年齡段 35 歲以上，先抽牙縫（T3）和定期檢查（D1）的卡。介面不顯示 | 已核實 |

卡冊和「你知道吗」裡既有的 17 張卡沿用前幾輪的出處（`data/sources.js`），這一輪沒有改內容；H1（考古）的出處是 ZUBOVA26。

**你的調查結論核實結果**

| 你的結論 | 核實結果 | 介面怎麼用 |
|---|---|---|
| 精製糖是頭號齲齒病因 | PMC4717883：“Dietary free sugars are the most important risk factor for dental caries.” 出處說的是「游離糖」，範圍比精製糖大（純果汁、蜂蜜也算） | 不寫「头号病因」；題目用日常說法（奶茶、果汁、甜饮、甜点），範圍照游離糖 |
| 刷牙為主，其次牙線／牙間刷 | 官方原文是「除了刷牙以外，还需每天使用牙线或牙间隙刷」（NHC26-2），沒有排順位 | N1K 三件事照這個先後；不寫「其次」 |
| 用牙線主要是防牙周炎 | 官方寫的是「预防邻面龋」（NHC26-2）。Cochrane CD012018：牙線「may reduce gingivitis」，證據確定性低到很低，評估牙周炎的研究很少 | 介面只寫「清洁牙缝」，不寫「防牙周炎」 |
| 年輕人多齲齒、中年人多牙周病 | 中年那一半有數據（NHC17）；年輕人那一半本輪沒讀到原文數據 → 【待查】 | 只用 NHC17 決定 35 歲以上的卡片順序；介面不寫年齡結論 |
| 老了掉牙不是必然；牙周病是牙齒缺失的主要原因 | 兩句都在 2023 老年人核心信息（二、五）原文裡 | 只用第一句（N0）。第二句目前沒用 |
| 全生命週期口腔保健（牙周炎不可逆、洗牙、檢查） | docx 下載 404，本輪沒讀到 → 【待查】 | 沒用；只有選配題要加時才需要（§4 Q10） |
| 膳食指南 2022（添加糖 ≤50 克、最好 <25 克）、WHO 2015（游離糖 <10%、<5%） | WHO 的數字在 PMC4717883 摘要裡讀得到；膳食指南本輪沒有網址可讀 | 都不用：不讓使用者估算克數 |

### 2.2 MD3 對照表

| 我的意見（任務） | MD3 規範 | 是否一致 | 最終做法 | 出處 |
|---|---|---|---|---|
| OOBE 底部按鈕要跟規範 | filled：“should be used for important, final actions that complete a flow, like Save, Join now, or Confirm”；tonal：“useful in contexts where a lower-priority button requires slightly more emphasis than an outline would give, such as Next in an onboarding flow”；text：“should be used for the lowest priority actions, especially when presenting multiple options” | 原本不一致（全部 filled） | 推進用 tonal、完成決定用 filled、替代選項用 text | m3.material.io/components/buttons/guidelines（2026-12-04 讀取） |
| （同上）尺寸、形狀 | M3 Expressive 中號：ContainerHeight 56dp、Leading／TrailingSpace 24dp（Space300）、LabelText TitleMedium、ContainerShapeRound＝CornerFull；小號 40dp／16dp | 原本是 Expressive 之前的基準版（40dp／24dp） | `.btn-m`：56px、左右 24px、16/24 字級 500、全圓角 | Compose `ButtonMediumTokens.kt`、`ButtonSmallTokens.kt`、`MeasurementTokens.kt` |
| （同上）觸控區域 | “Target size must be at least 48x48dp” | 一致 | 56dp 高、整列寬 | m3.material.io/components/lists/specs |
| （同上）避開膠囊和底部安全區 | MD3 沒有微信膠囊的規定；微信提供 `wx.getMenuButtonBoundingClientRect`（膠囊按鈕的位置）；底部用 `env(safe-area-inset-bottom)` | — | 頂部 top-app-bar 讓出膠囊高度（前幾輪）；按鈕區底部 16px＋安全區 | 微信開發文件 `wx.getMenuButtonBoundingClientRect`；前幾輪自訂導覽列 |
| 答案選項用什麼元件；「不想回答」 | Lists：“Lists can feature a single-selection component such as a radio button”；Radio：“Use radio buttons to allow a single selection in a list”。Radio 圖示 20dp、狀態層 40dp | 一致 | 一題一頁的單選清單（Expressive 分段清單樣式＋radio）；「不想回答」是最後一個選項，不是導覽按鈕；chip（篩選用）和 segmented button（選項短、最多 5 個）都不適合句子長度的答案 | m3.material.io/components/lists/guidelines；Compose `RadioButtonTokens.kt`；material-web `radio` |
| 四種狀態色要保留種子色的辨識度 | MCU：SchemeFidelity “A scheme that places the source color in Scheme.primaryContainer.” | 一致 | OOBE 用 SchemeFidelity（contrast 0、淺色）；SchemeContent 在這四個種子色上結果相同。首頁維持前幾輪的 SchemeTonalSpot | material-color-utilities 0.4.0 `scheme/scheme_fidelity` 原始碼註解 |
| 右下角底圖照 Sample00.jpg | Sample00.jpg 是 M3 Expressive 形狀庫的 **Cookie4Sided**（四邊內凹、四角圓） | 一致 | 依 `MaterialShapes.kt` 的 `cookie4()` 幾何重建成 CSS mask（`.shape-cookie4`），和官方總覽圖比對過 | developer.android.com …/material3/MaterialShapes；shapes.png；`MaterialShapes.kt` |
| 「向左旋轉傾斜 15 度」 | MD3 沒有裝飾圖示旋轉的規定；Sample00.jpg 的形狀和圖示都沒有傾斜（只示範底圖和配色） | — | 照文字：`rotate(-15deg)`（逆時針） | Sample00.jpg |
| 評估圖示跟著結果；形狀變形 | M3 Expressive 的形狀變形要用 Compose `Morph`（路徑插值）；動效無障礙：“Disable decorative effects like parallax or shape morphing” | 部分（小程式做不到路徑變形） | 換圖示＋底圖換色；新圖示淡入（medium2 300ms、emphasized-decelerate）；減少動態效果時關掉 | m3.material.io/styles/motion/transitions/applying-transitions；`MaterialShapes.kt` |
| 換題、變色、換圖示的動效 | Forward and backward（同一流程裡前進）；“Container transform transitions require custom implementations and the motion may feel excessive when used frequently” | 一致 | 換題沿用第四輪的前進轉場（舊題淡出、新題從右滑入）；顏色 500ms（long2）emphasized，和換題同時；不用 container transform | m3.material.io/styles/motion/transitions/applying-transitions；`StandardMotionTokens.kt` |
| 首頁「开始刷」放回卡片（上一輪 Q2 B） | “Cards can contain a headline, subhead, supporting text, media, and actions” | 一致 | outlined card：複選框＋文字＋filled「开始刷」 | m3.material.io/components/cards/guidelines |
| 記錯了可以撤銷 | Snackbar 可以帶一個動作 | 一致 | snackbar「记下了一杯甜饮」＋「撤销」，有動作時顯示 4 秒 | material-web `snackbar` token（`md3/snackbar.scss`） |

### 2.3 開場文案方案

三個版本的主標題都是金句，一字不改：**你可能是盘子，但你牙齿不是啊**。

| 版本 | 文案（正文） | 理由 | 是否推薦 |
|---|---|---|---|
| V1（已實作） | 人老掉牙不是必然规律。从今天起，每天刷好两次牙，让牙齿陪你久一点。 | 第一句是白名單原文（ELD23），直接接上「讓牙齒用得更久」；第二句是官方建議的行動（NHC26-1）；短、溫和、不說教 | **推薦** |
| V2 | 牙齿陪你吃过的每一顿好饭，也值得被好好照顾。每天两次，每次两分钟，齿守陪你一起。 | 情緒價值最強，健康句只有 NHC26-1；但「脆弱、用得更久」沒有直接說出來 | 備選 |
| V3 | 被生活“盘”了没关系，牙齿可得护住。人老掉牙不是必然规律，就从今晚睡前那次刷牙开始。 | 借金句的「盘」字接梗，最幽默；但梗的理解因人而異，可能被讀成在調侃使用者 | 不推薦 |

### 2.4 問卷設計表

共 10 題（S1 選「几乎不喝」時跳過 S2，最少 9 題），一題一頁，預估 1.5～2 分鐘。每題最後一個選項都是「不想回答」（不計分、不變色）。計分題 0／1／2 分。

| 類別 | 題目 | 選項（分數） | 要促進的覺察 | 評估規則 | 白名單依據 |
|---|---|---|---|---|---|
| 糖分（量） | 一天里，你大概会喝几杯奶茶、果汁或其他甜饮？ | 几乎不喝（0）／1 杯（1）／2 杯及以上（2） | 甜飲也是糖的來源（果汁也算），一天喝幾杯是數得出來的 | 計分 | NHC26-3、CDC25 |
| 糖分（時長） | 一杯奶茶或甜饮，你通常怎么喝完？ | 半小时内喝完（0）／边做事边喝，一两个小时（1）／断断续续喝一整天（2） | 同一杯拖得越久，喝的次數越多：次數和量一樣重要 | 計分；S1 選「几乎不喝」時不問 | NHC26-3、MOY16 |
| 糖分（次數） | 甜点、糖果、饼干这类甜食，你一天大概吃几次？ | 几乎不吃（0）／1 次（1）／2 次及以上（2） | 算的是「幾次」，不只是「多少」 | 計分 | NHC26-3、MOY16 |
| 睡前 | 晚上刷完牙以后，你还会再吃东西或喝饮料（白开水除外）吗？ | 几乎不会（0）／每周 1～3 晚（1）／每周 4 晚以上（2） | 睡前刷牙是一天的終點；「白开水除外」本身就點出界線 | 計分；建議第一優先 | NHC26-3、NHC26-1 |
| 清潔（刷牙） | 你平时怎么刷牙？ | 早晚各一次，每次刷满两分钟（0）／早晚各一次，但没注意时间（1）／一天一次，或者不一定（2） | 第一個選項就是建議的做法 | 計分 | NHC26-1 |
| 清潔（牙縫） | 牙缝里的东西，你一般怎么清理？ | 每天用牙线或牙间隙刷（0）／有时用牙线或牙间隙刷（1）／几乎不用（2） | 選項本身介紹了牙線和牙間隙刷 | 計分 | NHC26-2 |
| 清潔（含氟） | 你用的牙膏含氟吗？ | 含氟（0）／不确定（1）／不含氟（2） | 讓人想去看一眼牙膏的成分 | 計分 | NHC26-4 |
| 作息（熬夜） | 一周大概有几晚过了零点才睡？ | 0 晚／1～2 晚／3～4 晚／5 晚以上 | 熬夜的晚上「睡前」更晚，真正睡前那次刷牙更重要 | 不計分（熬夜和蛀牙之間沒有白名單依據）；選「1～2 晚」以上時，建議最後多一條 | NHC26-1、NHC26-3 |
| 作息（時間） | 你通常几点起床、几点睡？ | 時間選擇器（起床、入睡）／不想回答 | — | 不計分；決定一天的起點（起床前兩小時）和提醒時間預設 | — |
| 關於你 | 你的年龄段是？ | 14～17 岁／18～24 岁／25～34 岁／35～44 岁／45 岁及以上 | — | 不計分；只決定「你知道吗」的順序（35 歲以上先抽 T3、D1）；介面不貼年齡標籤 | NHC17 |

**評估規則（暫定，§4 Q4）**：已回答的計分題平均分 ÷ 2＝比例；比例 < 0.25 → 良好（黃綠）；0.25～0.5 → 值得警惕（黃）；> 0.5 → 有威脅（茶棕）；沒有任何計分答案 → 灰色、不顯示結果頁。
**結果頁**：「你已经做得不错的」（最多 2 條，0 分的題）→「最值得先做的一件事」（照 N1 → S2 → S1 → S3 → C1 → C2 → C3 的順序，第一個有分的題的建議；全部 0 分時是「继续保持…」）→「看看其他建议」（其餘的建議，不重複第一條）→ 末句「这是根据习惯的提示，不是诊断。…」（全流程只說這一次）。等級只用顏色和圖示表達，不寫等級、分數。

### 2.5 OOBE 顏色規格

色票由 `tools/gen-themes.mjs` 產生（Material Color Utilities 0.4.0，SchemeFidelity，contrast 0，淺色），輸出 `styles/themes.wxss` 的 `.tk-oobe-*`。對比是 WCAG 相對亮度算的，測試 `tests/round5.test.js` 會檢查。

| 狀態 | 種子色 | 色票方案 | 主要色彩角色 | 文字對比 | 觸發條件 | 過渡動效 |
|---|---|---|---|---|---|---|
| 灰（中性） | #8C8C8C | SchemeFidelity | primary #5b5c5c；primary-container #747475／on #fefcfc；secondary-container #e4e2e1／on #656464；surface #fcf8f8 | 正文 16.3:1；圖示對底圖 4.6:1；選中的選項 4.6:1；filled 6.7:1；進度條、radio 對背景 6.4:1 | 還沒有任何計分答案（含全部「不想回答」） | 開場的起點 |
| 黃綠（良好） | #807A35（＝首頁 s2 的種子色） | SchemeFidelity | primary #635e1b；primary-container #7c7632／on #fffbff；secondary-container #e9e4bd／on #696546；surface #fef9ef | 16.3／4.6／4.6／6.7／6.4 | 比例 < 0.25 | 按「下一步」時，進度條、按鈕、選項、卡片、圖示底圖的顏色 500ms（long2）emphasized，和換題轉場同時；減少動態效果時直接換 |
| 黃（值得警惕） | #E5B635（新的種子色） | SchemeFidelity | primary #775a00；primary-container #e5b635／on #604800；secondary-container #f8dda0／on #74602f；surface #fff8f1 | 16.3／4.6／4.6／6.5／6.1 | 0.25 ≤ 比例 ≤ 0.5 | 同上 |
| 茶棕（有威脅） | #8B5A2B（＝首頁 s0 的種子色） | SchemeFidelity | primary #6f4315；primary-container #8b5a2b／on #ffddc2；secondary-container #fdd9bd／on #785d47；surface #fff8f5 | 16.3／4.6／4.6／8.4／8.0 | 比例 > 0.5 | 同上 |
| 回到首頁 | 首頁 s0～s4 | SchemeTonalSpot（前幾輪） | 首頁主題（依今天完成輪數） | 前幾輪已驗證 | 進入 N5「齿守会这样陪你」 | 同上（§4 Q2 待確認） |

三種評估色看得出差別：圖示底圖（primary-container）之間的色差 ΔE76：黃綠－黃 42、黃－茶棕 48、黃綠－茶棕 24、灰－黃綠 39；三種結果的圖示也不同（§2.6），不只靠顏色。

### 2.6 類別圖示表

全部是 Material Symbols **Rounded**（opsz 24、GRAD 0、wght 400），SVG 從 google/material-design-icons 下載後自行託管（`tools/symbols/`，做成 CSS mask，不連 Google 伺服器）。底圖都是 88px 的 Cookie4Sided，整個圖示逆時針 15°，圖示 44px；底圖＝目前狀態色的 primary-container，圖示＝on-primary-container（Sample00.jpg 的配色關係）。圖示對讀屏隱藏（`aria-hidden`），在按鈕上方靠右、在文件流裡，不擋題目、選項和按鈕。

| 類別 | Material Symbols 名稱 | 底圖形狀 | 隨評估結果的變化 |
|---|---|---|---|
| 糖分（S1～S3） | `cake`（FILL 1） | Cookie4Sided | 底圖和圖示的顏色跟著目前的評估色過渡（500ms） |
| 睡前（N1） | `bedtime`（FILL 1） | Cookie4Sided | 同上 |
| 清潔（C1～C3） | `dentistry`（FILL 1） | Cookie4Sided | 同上 |
| 作息（R1、R2） | `schedule`（FILL 1） | Cookie4Sided | 同上 |
| 關於你（Y1） | `accessibility_new`（Sample00.jpg 用的圖示；官方的 FILL 1 和 FILL 0 SVG 逐位元組相同，已比對，所以風格和其他填色圖示一致） | Cookie4Sided | 同上 |
| 習慣評估（N4R） | 有威脅 `psychiatry`（幼苗）／值得警惕 `potted_plant`（盆栽）／良好 `nature`（樹），都是 FILL 1 | Cookie4Sided | 換圖示＋換色；出現時淡入（300ms）。不用勾、叉、警告類圖示 |
| 開場 N0（裝飾） | `dentistry`（FILL 1），168px | Cookie4Sided | 灰色 |

### 2.7 首頁飲食區規格

| 記錄方式 | 呈現位置 | 和「睡前吃東西」的關係 | 每日重置時間 |
|---|---|---|---|
| 兩個 tonal 按鈕「记一杯甜饮」（`local_cafe`）「记一次甜食」（`cake`），點一下記一筆。snackbar「记下了一杯甜饮」＋「撤销」（4 秒）。第一次記之前跳出同意面板（「同意并记下」／「先不记」），之後不再問。不問克數、不設目標、不提醒 | 首頁刷牙卡下方一張 outlined card「甜饮和甜食」，一行中性的計數：「今天：甜饮 X 杯，甜食 Y 次」或「今天还没有记录」。不用勾、叉、警告色；不改主題色和水波（主題、水波只看刷牙輪數，e2e 驗證過）；不出現在日曆、提醒 | 睡前刷完牙**之後**才記的甜飲／甜食，自動把那一晚記成「刷完又吃了」（`nights.source = 'sugar'`），睡前卡變成不確定狀態，不再問一次「只喝白开水？」；撤銷會還原那一晚。睡前刷牙**之前**記的不影響那一晚。反過來，睡前面板選「可能还会吃点东西」不會增加甜食計數（吃的不一定是甜的）。同一件事只記一次 | 和刷牙清單一樣：起床時間前兩小時（預設 05:30） |

### 2.8 資料欄位表

全部存在本機的微信儲存（`tk.v1.*`），不上傳；「初始化并删除所有数据」用 `store.clearAll()` 刪掉所有 `tk.v1.*`（e2e：刪除前 9 個 key，刪除後只剩回到開場時重新建立的 `tk.v1.oobe`）。

| 欄位 | 用途 | 是否敏感 | 同意方式 | 存放位置 | 是否在刪除範圍內 |
|---|---|---|---|---|---|
| `assessment.answers` S1～C3（甜飲、喝法、甜食、睡前、刷牙、牙縫、含氟） | 結果頁的肯定和建議、開場顏色 | 是（和健康有關的習慣，照敏感個人資訊處理） | N2 單獨同意：說明用途、只存本機、可刪除、每題可「不想回答」，按「好的，开始」才開始；也可以「不想回答这些问题」整組略過 | 本機 | 是 |
| `assessment.answers` R1（熬夜） | 建議最後一條 | 是（同上） | 同上 | 本機 | 是 |
| `assessment.answers` R2 → `profile.wake／bed` | 一天的起點、提醒時間預設 | 一般（前幾輪已有） | 同上 | 本機（開了提醒時，提醒時間存雲端，前幾輪） | 是 |
| `assessment.answers` Y1（年齡段） | 只決定「你知道吗」的順序 | 和健康習慣放在一起，照敏感處理；未滿 14 歲擋在 N2（「我已年满 14 岁」） | N2 文案已說明「还会问你的年龄段」 | 本機 | 是 |
| `assessment.at` | 最後修改時間 | 否 | — | 本機 | 是 |
| `oobe.answers`、`oobe.node`、`oobe.qIndex` | 開場中斷後接著答 | 同 assessment | N2 | 本機 | 是 |
| `sugar`（`{日期: [{t: drink｜sweet, at, prevNight?}]}`） | 首頁今天的甜飲、甜食計數；睡前刷完後才記的算進那一晚 | 是（飲食習慣） | 第一次記之前的同意面板（只存本機、用途、可在「我的」刪除） | 本機 | 是 |
| `sugarConsent`（同意時間） | 記錄同意過 | 否 | — | 本機 | 是 |
| `nights[日期].source = 'sugar'`（既有欄位的新值） | 那一晚是記甜食時自動判定的 | 是（前幾輪的每晚紀錄） | 前幾輪 | 本機 | 是 |
| `cardPlan`（`{日期: 卡片 ID}`） | 每天抽到哪張卡，抽過就固定 | 否 | 不需要 | 本機 | 是 |
| `randomSince`（日期） | 從哪天開始隨機抽卡（已開始的人從第五輪第一次打開的下一天） | 否 | 不需要 | 本機 | 是 |

法規依據（國家網信辦全文頁 [cac.gov.cn](https://www.cac.gov.cn/2021-08/20/c_1631050028355286.htm)，2026-12-04 讀取）：第二十八條把醫療健康資訊和不滿十四周歲未成年人的個人資訊列為敏感個人資訊，「只有在具有特定的目的和充分的必要性，并采取严格保护措施的情形下，个人信息处理者方可处理敏感个人信息」；第二十九條「处理敏感个人信息应当取得个人的单独同意」；第三十條要告知必要性和對個人權益的影響；第三十一條處理不滿十四周歲未成年人的個人資訊「应当取得未成年人的父母或者其他监护人的同意」，並要制定專門的處理規則。

### 2.9 實作紀錄

開發者工具：單元測試 `npm test` 101 項全過；e2e `node tools/e2e.js` 的結果在 `docs/screens/r5/e2e-*.json`，截圖檔名寫在下表。真機：**還沒測**。產生預覽 QR code 會把程式上傳到微信的預覽伺服器；你 2026-12-04 回答「先不要」（§4 Q17），所以真機測試延後，下面的真機欄先保留「未測」。

| 檔案 | 改動 | 開發者工具結果 | 真機結果 |
|---|---|---|---|
| `data/assessment.js` | 白名單 `BASIS`、10 題、評分、建議順序、熬夜建議、年齡段 | 單元測試（多維度、單位、等級、熬夜、結果頁、白名單）通過 | 未測 |
| `tools/gen-themes.mjs` → `styles/themes.wxss` | OOBE 四種 SchemeFidelity 色 | 對比、色差測試通過；e2e：灰 → 茶棕 → 黃 → 黃綠，選「不想回答」不變色（`03`～`06-n3-*.png`） | 未測 |
| `tools/gen-symbols.py` → `styles/symbols.wxss` | 新圖示 10 個＋Cookie4Sided 遮罩 | e2e：cake → bedtime → dentistry → schedule → 結果 nature／psychiatry | 未測 |
| `pages/oobe/*` | 金句、MD3 按鈕、單選清單、變色、類別圖示、結果頁、N5 草稿、調整模式 | e2e main、tabs 全部通過（`01`～`11`、`28`、`29`） | 未測 |
| `app.wxss` | `.btn-m`、`.md-radio`、`.seg-item.one-line`；刪 `.efab` | 按鈕量到 56px | 未測 |
| `components/snackbar/*`、`utils/ui.js` | snackbar 動作按鈕（撤銷） | e2e：撤銷後計數和那一晚都還原（`19-diet-snack.png`） | 未測 |
| `utils/records.js` | 甜飲甜食 API、`randomSince` | 單元測試＋e2e | 未測 |
| `pages/home/*` | 刷牙卡（複選框＋开始刷）、飲食卡、同意面板 | e2e home（`13`、`14`、`17`～`22`） | 未測 |
| `utils/collection.js`、`pages/brush/*` | 隨機每日卡；前幾輪段落；提前結束保留；計時頁一打開就定下開始那天（修正：開場裡的第一次刷牙原本會從舊卡組抽到 H1）；提前結束的提示移到計時器正下方、留下的半段後面加「……」（截圖發現半句和提示會讀成同一句） | 單元測試＋e2e（`15`、`16`） | 未測 |
| `pages/calendar/calendar.js` | 週一開頭 | e2e（`24-calendar-monday.png`） | 未測 |
| `pages/me/me.wxml` | 資料說明、刪除對話框加「甜饮甜食记录」（§4 Q9） | e2e（`25-me.png`、`30-delete-dialog.png`） | 未測 |
| `assets/fonts/*` | 重新產生霞鹜文楷 GB 子集（729 字，缺字 0） | 字型測試通過 | 未測 |
| `tests/round5.test.js`、`tests/*.test.js`、`tools/e2e.js` | 第五輪的測試與 e2e 流程 | — | — |

---

## 3. 潛在風險與避坑指南

| 風險 | 情境 | 影響 | 規避方式 | 替代方案 |
|---|---|---|---|---|
| 健康說法沒有出處或比出處誇張 | 例如寫「牙线预防牙周炎」「糖是头号病因」 | 失去信任；審核風險 | 介面上的健康句只能來自 `BASIS`；測試檢查每題的依據；Cochrane 的結論不放大 | 介面只說行動（刷牙、清潔牙縫），不說疾病 |
| 結果讓人覺得被批評、被嚇到，或像診斷 | 寫出「有威胁」、紅色、分數 | 焦慮、流失 | 不寫等級和分數；先肯定再一件事；植物三階段圖示；「不是诊断」只說一次；茶棕是首頁的起始色，不是警告色 | 結果頁完全不變色，只換圖示 |
| 和服務類目或審核要求衝突 | 評估結果被認為是醫療服務 | 審核被拒 | 用「习惯」「建议」，不出現疾病判斷；免責句 | 【待查】你目前的服務類目（§4 Q18） |
| 黃綠和黃分不出來；淺色背景上的文字 | 色票轉換後顏色接近 | 狀態感消失 | Fidelity 保留種子色；色差 42；文字對比全部 ≥ 4.5:1；圖示也不同 | 換黃色的種子色，拉大差距 |
| 黃綠和茶棕的色差較小（24） | 色覺差異的使用者 | 分不清 | 三種結果的圖示不同；顏色只當暗示 | 良好改用首頁 s3 的綠 |
| 顏色每題來回跳 | 答案高低交錯 | 分心 | 只在按「下一步」時換，和換題轉場同時；「不想回答」不換；500ms 慢慢過渡 | 每個類別答完才換一次 |
| 黃綠在開場＝習慣良好、在首頁＝完成兩輪 | 使用者以為兩者有關 | 誤解顏色的意思 | 兩者都是「越來越好」的同一個方向；顏色只當暗示、不解釋；N5 起就換成首頁色 | 開場的「良好」改用別的種子色 |
| 灰色階段的 tonal 按鈕看起來像停用 | N0～N2 還是灰色時，tonal 的灰底和停用按鈕很像（`01-n0-golden.png`） | 以為按不了 | 只有標籤深淺不同（啟用 4.6:1，停用 38% 不透明度）；N3 的「下一步」在選答案前是停用 | 灰色階段的主要按鈕改用 filled（§4 Q19） |
| 年齡題可能收到未滿 14 歲的資料 | 國中生使用 | 違反個保法第 28、31 條 | N2 要勾「我已年满 14 岁」才能開始問卷；年齡選項從 14 歲開始；資料只在本機 | 14 歲以下走監護人同意（Phase 01 不做） |
| 傾斜圖示擋住內容 | 小螢幕、長選項 | 點不到 | 圖示在文件流裡（不是絕對定位），在按鈕上方，對讀屏隱藏；e2e 截圖確認 | 螢幕高度不夠時縮小或隱藏圖示 |
| 形狀變形在低階手機掉幀 | — | 卡頓 | 不做路徑變形，只做顏色過渡和淡入；減少動態效果時關掉 | — |
| 題目變多，開場更枯燥 | 10 題 | 中途放棄 | 一題一頁、一點就選、不相關的題跳過（S2）、顏色和圖示有回饋、進度條；每題都能「不想回答」 | 8 題版本（拿掉 R1、C3，§4 Q3） |
| 甜飲紀錄和「睡前吃東西」重複 | 同一顆糖記兩次 | 違反「一個資訊只呈現一次」 | 睡前刷完後記的自動算進那一晚，不再問；睡前面板不增加甜食計數 | — |
| 計數變成壓力 | 每天看到「甜饮 3 杯」 | 罪惡感 | 中性的計數、沒有目標、沒有顏色、不提醒 | 只顯示「记下了」，不顯示數字 |
| 隨機卡改變了已開始的人當天的卡 | 第五輪更新時 | 看到一半的卡被換掉 | 已開始的人從下一天才隨機；抽過的日子存起來不會再變 | — |
| 開場和首頁同種子色、不同方案 | 茶棕在開場（Fidelity）比首頁（TonalSpot）深 | N5 換色時看得出差別 | 種子色相同；換色有 500ms 過渡 | 首頁也改 Fidelity（會改前幾輪的主題色規則，§4 Q14） |
| 既有：每日紀錄只留 400 天 | 用超過 400 天 | 卡冊由每日紀錄推算，最早收進的卡可能消失 | 這一輪沒改（不在任務內） | 提案：另存已收集的卡 ID |
| 真機還沒測 | OOBE 變色、圖示、動效、飲食區 | 真機上的轉場、字型、CSS 變數過渡可能和開發者工具不同 | 開發者工具 e2e 已過 | 你要真機測時再產生預覽 QR（§4 Q17：目前先不要） |

---

## 4. 待查與待確認

**【待查】**

1. 「年輕人多齲齒」的原文數據：本輪沒讀到，介面沒用。建議：要用時再找第四次流調的 12 歲／青少年數據。
2. 中国疾控中心 2025、2024 兩份原文：下載都是 404。建議：你那邊能開的話，存一份 PDF／docx 到專案裡給我核對；之後才加選配題（Q10）。
3. 你的小程式目前的服務類目（Q18）。

**待確認（第一個是我的建議）**

| 編號 | 問題 | 選項 |
|---|---|---|
| Q1 | 開場顏色反映哪些題 | **A. 全部計分題（目前）**；B. 只看糖分三題（S1～S3），其他題不變色 |
| Q2 | 開場結束時怎麼回到首頁的茶棕 | **A. 進入 N5 就換成首頁的顏色，500ms 過渡（目前）**；B. 評估色保留到開場最後一步；C. 結果頁之後先回灰色，再到首頁色 |
| Q3 | 題數與時間 | **A. 10 題、約 1.5～2 分鐘（目前）**；B. 拿掉熬夜、含氟 → 8 題；C. 加選配題（洗牙或檢查）→ 11 題 |
| Q4 | 評估門檻（暫定） | **A. 比例 < 0.25 良好、≤ 0.5 值得警惕、其餘有威脅（目前）**；B. 任一題 2 分就至少「值得警惕」 |
| Q5 | 開場正文 | **A. V1（目前）**；B. V2；C. V3；D. 你另寫 |
| Q6 | N5 文案「齿守会这样陪你」4 點（草稿，取代舊口號） | **A. 照草稿**；B. 你另寫 |
| Q7 | N0 插圖：考古線稿換成 Cookie4Sided＋牙齒圖示 | **A. 照現在（和類別圖示同一套）**；B. 回到考古插圖 |
| Q8 | 題目上方的文字類別標籤拿掉，只留右下角圖示 | **A. 照現在（題目本身已經說明類別）**；B. 圖示旁加文字 |
| Q9 | 刪除對話框和資料說明加了「甜饮甜食记录」（改了你上一輪定稿的文案） | **A. 照現在（新資料在刪除範圍內，文案要說清楚）**；B. 你改措辭 |
| Q10 | 選配題（洗牙、定期檢查） | **A. 先不加（目前）**；B. 加一題「上一次口腔检查是什么时候？」（依據 NHC26-8） |
| Q11 | 牙線／牙間刷追蹤（提案，未實作） | **A. 先不做**；B. 睡前卡加一個「清洁了牙缝」的小勾（不算輪數、不改主題色）；C. 飲食卡旁加一個按鈕 |
| Q12 | H1 考古卡：開場不講了，仍在開始那天收進卡冊 | **A. 照現在（考古事實只在卡冊、附出處）**；B. 改成和其他卡一樣隨機抽 |
| Q13 | 35 歲以上先抽 T3、D1 | **A. 照現在**；B. 只提高機率，不保證先抽 |
| Q14 | 開場和首頁同種子色、不同方案 | **A. 首頁維持前幾輪的 TonalSpot**；B. 首頁也改 Fidelity |
| Q15 | 未滿 14 歲 | **A. 維持 N2 的年滿 14 歲確認**；B. 14 歲以下另做監護人同意流程 |
| Q16 | 熬夜題不計分，只在建議最後加一條 | **A. 照現在**；B. 拿掉這題 |
| Q17 | 產生真機預覽 QR code（會上傳到微信預覽伺服器） | **已回答（2026-12-04）：B. 先不要**。真機測試延後，等你說要測時再產生 |
| Q18 | 小程式目前的服務類目 | 請告訴我類目名稱，我再對照審核要求 |
| Q19 | 灰色階段（N0～N2）的主要按鈕 | **A. 維持 tonal（照 MD3 的 onboarding 建議）**；B. 改 filled（深灰底白字，比較不像停用） |

---

## 5. 最終回報

**做了什麼**：開場主標題換成金句（一字不改），正文用白名單句；開場按鈕改成 MD3 中號（tonal 推進、filled 完成、text 替代），加上底部安全區；問卷改成 10 題多維度小測（題目、選項、評分、白名單集中在 `data/assessment.js`），答案用 MD3 單選清單；開場從灰色開始，按「下一步」依評估過渡到黃綠／黃／茶棕（SchemeFidelity，文字對比都 ≥ 4.5:1）；右下角有逆時針 15° 的 Cookie4Sided 類別圖示，結果頁換成植物三階段圖示；首頁刷牙改回卡片（複選框＋开始刷），加上甜飲甜食卡（單獨同意、撤銷、睡前刷完後才記的自動算進那一晚、不改主題和水波）；「調整牙齒衛生狀況」用新小測、不清紀錄；上一輪的回答（週一開頭、前幾輪段落、提前結束保留、每日隨機卡）都做了；新資料都在「初始化并删除所有数据」的範圍內。

**在哪裡**：程式在 `Widget/miniprogram/`（主要是 `data/assessment.js`、`pages/oobe/`、`pages/home/`、`utils/records.js`、`utils/collection.js`、`pages/brush/`、`styles/`）；測試 `Widget/tests/round5.test.js`；截圖 `docs/screens/r5/`；設計原則更新在 `Widget/README.md`。

**驗證**：單元測試 101 項全過；開發者工具 e2e 全部流程通過。真機還沒測（需要你確認後產生預覽 QR）。

**接下來**：你定稿 §4 的待確認（特別是 Q1～Q6、Q19）；真機測試延後（Q17 你選先不要），等你要測時再產生預覽 QR，測開場變色、圖示、動效和飲食區；【待查】的兩份疾控原文補到後再考慮選配題。
