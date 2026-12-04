# 03 評估引擎與技術架構 v0.1

> 對象：開發者。臨床內容本身見 [`02-clinical-guidelines.md`](02-clinical-guidelines.md)；程式碼見 [`prototype/engine.js`](../prototype/engine.js)。

---

## 1. 設計原則

- **可解釋**：每個風險等級都列出「因為…」，每條建議都附依據。
- **保守**：出現疾病指標（自覺蛀洞、兒童白斑、近 3 年多次蛀牙、成人牙齒鬆動、黏膜警訊）就直接判為「高」，不靠加總。
- **規則即資料**：規則 ID 與臨床文件一致，可以逐條審閱、版本化。
- **可測試**：人物情境＋2000 組隨機答案的安全不變條件。
- **純函式**：引擎不碰畫面、不連網、不存資料，所以 App、網頁、後端都能共用同一份。

## 2. 引擎流程

```
答案
 └─ normalize()   丟掉不合年齡的答案（例：4 歲不會「懷孕」、10 歲以下不問菸酒）
     └─ context    年齡層、地區、是否睡前刷、作息錨點…
         ├─ triage()   警訊分流（立即就醫／24–48 小時／2 週內）
         ├─ risks      蛀牙、牙周、酸蝕與磨耗、口腔黏膜
         ├─ RULES      約 90 條規則，條件成立就產生建議
         ├─ priorities 前三優先
         ├─ checklist  每日打卡項目
         └─ coach      刷牙教練分區（恆牙 14 區／乳牙 6 區，都是 120 秒）
```

`assess(answers)` 回傳：`profile`、`triage`、`risks`、`visit`（回診間隔）、`priorities`、`items`、`sections`、`checklist`、`coach`、`sources`、`engineVersion`、`contentVersion`。

## 3. 輸入（問卷 6 步）

允許值的唯一來源是 `engine.js` 的 `ENUMS` 與 `MULTI`。

| 步驟 | 欄位 | 備註 |
|---|---|---|
| 1 對象與年齡 | `subject`、`age`、`naturalTeeth`、`conditions` | 14 種狀況：懷孕、固定矯正、透明牙套、植牙、活動假牙、糖尿病、口乾、逆流嘔吐、磨牙、頭頸放療、抗骨吸收藥、抗凝血、心臟瓣膜／心內膜炎、手部不便 |
| 2 環境 | `region`、`water`、`settings`、`household` | 地區決定自來水氟與公共資源；情境：上班、輪班、旅行、戶外、照護、運動 |
| 3 時間與作息 | `wake`、`sleep`、`brushTimes`、`brushDuration`、`afterNightBrush`、`brushAfterAcid`、`lastVisit` | 起床、睡前是提醒錨點 |
| 4 工具與材料 | `brush`、`brushAge`、`paste`、`pasteType`、`rinse`、`interdental`、`interdentalFreq`、`mouthwash`、`extras` | 內建牙膏標示換算器 |
| 5 飲食與習慣 | `snacks`、`sweetDrinks`、`sipping`、`acidic`、`bottleSleep`、`caregiverCaries`、`tobacco`、`betel`、`alcohol` | 依年齡顯示 |
| 6 自我檢查 | `symptoms`、`cavities3y`、`redFlags` | 11 種警訊 |

## 4. 風險傾向計分（起始權重，待牙醫調整）

權重的「方向」參考 ADA 齲齒風險評估表、CAMBRA、AAPD 風險評估工具，以及 CDC／AAP 的牙周自評題組；**數值尚未經驗證**。第 0 階段由牙醫調整，第 2 階段用試用資料（例如與牙醫檢查結果比對）校準。

### 蛀牙（中 ≥ 2、高 ≥ 5）

| 因子 | 分數 |
|---|---|
| 自覺蛀洞／黑點；兒童白斑；近 3 年蛀牙 ≥ 2 次；幼兒近 3 年有蛀牙 | 直接判高 |
| 近 3 年蛀牙 1 次（6 歲以上） | +2 |
| 兩餐間含糖 ≥ 3 次／天（2 次 +1） | +3 |
| 含糖飲料每天 2 杯以上（每天 1 杯 +1） | +2 |
| 含糖飲料小口慢喝 | +1 |
| 無氟或低氟牙膏（不確定 +1） | +2 |
| 每天刷牙少於 2 次 | +2 |
| 睡前沒刷；睡前刷完常再吃 | 各 +1 |
| 口乾 | +2 |
| 頭頸部放射治療 | +3 |
| 固定矯正器；成人牙根暴露（或 ≥ 65 歲）；需協助刷牙；2 年以上沒看牙 | 各 +1 |
| 幼兒含奶瓶睡 | +3 |
| 幼兒的主要照顧者近期有蛀牙 | +2 |
| 保護因子：含氟漱口水（≥ 6 歲）、飲用加氟自來水 | 各 −1 |

### 牙周（中 ≥ 3、高 ≥ 6；13 歲以下顯示為「牙齦」）

| 因子 | 分數 |
|---|---|
| 成人牙齒鬆動或移位 | 直接判高 |
| 刷牙或用牙線流血 | +2 |
| 牙齦紅腫；成人牙齦萎縮；很少清牙縫（成人）；矯正或植牙；2 年以上沒洗牙；持續口臭；懷孕 | 各 +1 |
| 目前吸菸（已戒 +1） | +3 |
| 嚼檳榔；糖尿病 | 各 +2 |
| 65 歲以上（45–64 歲 +1） | +2 |

### 酸蝕與磨耗（中 ≥ 2、高 ≥ 5）

| 因子 | 分數 |
|---|---|
| 酸性飲料每天多次（每天 +2） | +3 |
| 胃酸逆流或常嘔吐 | +3 |
| 中毛或硬毛牙刷；竹炭牙膏；磨牙或緊咬 | 各 +2 |
| 小口慢喝；吃酸後馬上刷；美白牙膏；牙齒敏感；牙齦萎縮；口乾 | 各 +1 |

### 口腔黏膜（中 ≥ 2、高 ≥ 4）

| 因子 | 分數 |
|---|---|
| 黏膜警訊（破皮 > 2 週、白斑紅斑、硬塊、麻木） | 直接判高 |
| 目前嚼檳榔（已戒 +2） | +4 |
| 目前吸菸（已戒 +1） | +3 |
| 經常飲酒 | +2 |
| 以上兩項以上並存（風險相乘） | +2 |
| 40 歲以上（且已有其他因子） | +1 |

## 5. 建議規則

- **結構**：`{ id, section, kind, level, priority, when(ctx), text, detail, src }`，`text`、`detail`、`src`、`priority` 可以是依情境計算的函式。
- **區段**：早上、白天、睡前、刷牙方法、牙縫清潔、工具與材料（保留／更換／新增／提示）、飲食、特殊狀況與習慣、定期、公共資源、生活情境、需要注意的風險。
- **前三優先**：先比 `priority`（1 最重要），再比 `WEIGHTS` 表，最後比規則順序；同一區段最多 1 條，讓三件事涵蓋不同面向，不足再補。`WEIGHTS` 集中在一張表，方便牙醫直接調整排序。
- **回診間隔**：6 歲以下、任一風險為高，或有特殊狀況（糖尿病、懷孕、矯正、植牙、口乾、放療、吸菸、檳榔）→ 3–6 個月；有中風險 → 6 個月；其餘 → 6–12 個月。**牙醫設定的間隔優先。**

## 6. 安全不變條件（自動測試）

| ID | 條件 |
|---|---|
| INV-1 | 6 歲以下不會被建議任何漱口水；有在用就出現停用警告 |
| INV-2 | 3 歲以下牙膏用量一定是「米粒」，3–5 歲一定是「豌豆」 |
| INV-3 | 10 歲以下不會被建議處方高氟牙膏 |
| INV-4 | 沒有自己的牙齒時，不出現牙縫與牙膏建議 |
| INV-5 | 有任何警訊就一定有分流，而且急症永遠排第一 |
| INV-6 | 6 歲以下牙齒脫落，絕不出現「放回去」 |
| INV-7 | 每份計畫都有「這不是診斷」的說明；前三優先最多 3 條 |
| INV-8 | 所有引用來源都存在；臨床文件引用的規則 ID 都存在於引擎、且沒有重複 |

```bash
node --test prototype/engine.test.js
```

目前 14 項測試全數通過（含 6 個人物情境與 2000 組隨機答案）。

## 7. 原型（`prototype/`）

| 檔案 | 內容 |
|---|---|
| `index.html` | 四個畫面：計畫、評估、刷牙教練、紀錄。單檔、無框架、無追蹤碼 |
| `engine.js` | 規則引擎（UMD：瀏覽器 `window.ToothKeeper`、Node `require`） |
| `engine.test.js` | 測試 |

- 資料只存在瀏覽器的 localStorage（原型用途；正式版改用加密的本機資料庫）。
- 本機預覽：`python -m http.server 8765 --directory prototype`，再開 `http://localhost:8765`（`.claude/launch.json` 也有同樣的設定）。直接雙擊 `index.html` 也可以在多數瀏覽器執行。

---

## 8. 正式版技術架構建議

### 8.1 平台選擇

| | React Native＋Expo（建議） | Flutter |
|---|---|---|
| 語言 | TypeScript | Dart |
| 規則引擎 | 原型 `engine.js` 可直接轉 TS 共用 | 需改寫，或把規則轉成 JSON 再寫解譯器 |
| 一份程式碼 | iOS、Android、Web | iOS、Android、Web、桌面 |
| 內容熱更新 | EAS Update（JS 與內容，不含原生碼） | 需自建內容下載 |
| 原生整合 | HealthKit 等需 config plugin／dev client | 外掛生態成熟 |
| 適合 | 小團隊、想共用引擎與測試 | 團隊熟 Dart、重自訂動畫 |

建議 Expo：現在的引擎與測試可以直接搬進 `packages/engine`，網頁版評估（行銷用）也能共用。

### 8.2 專案結構（monorepo）

```
apps/mobile        Expo（iOS／Android）
apps/web           官網＋網頁版評估（選用）
packages/engine    規則引擎（TypeScript 純函式）＋測試
packages/content   文案、來源、版本、審閱紀錄（JSON／Markdown）
docs/              本資料夾
```

### 8.3 模組

| 模組 | 職責 |
|---|---|
| Assessment | 問卷、草稿、重新評估 |
| Plan | 呈現計畫、來源 |
| Coach | 計時、分區、提示音與震動、螢幕常亮 |
| Tracker | 打卡、連續天數、完成度 |
| Reminders | 本機通知排程 |
| Profiles | 自己、孩子、長輩；照顧者模式 |
| Content | 版本化內容、來源、審閱者 |
| Sync（第 2 階段） | 雙人與家庭同步，只同步必要欄位 |

### 8.4 資料模型（草案）

```ts
type Profile = { id: string; kind: 'self' | 'child' | 'elder'; displayName: string; birthYear: number; createdAt: string };
type Assessment = { id: string; profileId: string; answers: Answers; engineVersion: string; contentVersion: string; createdAt: string };
type HabitLog = { profileId: string; date: string; itemId: string; done: boolean; source: 'manual' | 'coach' | 'healthkit' };
type Reminder = { id: string; profileId: string; kind: 'wake' | 'bedtime' | 'brush_replace' | 'visit' | 'varnish'; schedule: string };
type DentalVisit = { profileId: string; date: string; recallMonths?: number; notes?: string }; // 牙醫設定的間隔優先
type ToolState = { profileId: string; brushReplacedAt?: string; interdentalSize?: string };
```

只存「答案＋版本」，計畫文字由引擎重算。內容更新後，舊評估也能重新產生最新的計畫。

### 8.5 通知設計

- 錨點：起床後 15 分鐘、睡前 30 分鐘；輪班者以主要睡眠時間為準。
- 每天最多 2 則；連續 3 天忽略就降頻，並詢問要不要調整時間。
- 週期提醒：換牙刷 90 天、回診（牙醫設定或估計間隔）、兒童塗氟 6 個月。
- iOS：每個 App 最多 64 則排程中的本機通知 → 用重複觸發，不要逐日排程。
- Android：13 以上需要通知權限；12 以上精確鬧鐘受限 → 用非精確排程即可；各廠牌省電模式要實機測試。
- 跨時區：依裝置當地時間重排。

### 8.6 隱私與安全（Privacy by design）

- 預設只存在裝置；同步是選用、可關閉的。
- 健康相關答案視為敏感資料：最小蒐集（只問出生年，不問姓名、身分證）。
- 本機資料庫加密（例如 SQLCipher 類方案），金鑰放在 iOS Keychain／Android Keystore。
- 分析事件不含健康答案（只記「完成評估」「完成刷牙」這類事件）；選用、可關閉。
- 一鍵匯出（JSON／PDF）、一鍵刪除（含雲端）。
- 雙人模式只分享「完成與否」，可隨時撤回。
- 參考 OWASP MASVS；上架前盤點所有第三方 SDK。

### 8.7 內容治理

- 每條內容：`id`、版本、文字、來源、證據強度、審閱者、審閱日、下次審閱日。
- 牙醫簽核才可上線；台灣公共資源每 6 個月重新查證。
- 內容透過熱更新發布，引擎版本與內容版本分開記錄。
- 使用者可以回報「這條建議不適合我」，進入審閱佇列。

### 8.8 未來：影像與 AI（第 3 階段，需先做法規評估）

- 先做「牙菌斑顯示劑挑戰」：使用者自己拍照、對照教學圖，**不做自動判讀**。
- AI 判讀蛀牙或牙周病屬於醫療器材軟體範疇，需依食藥署「醫用軟體分類分級參考指引」與 AI／ML 醫療器材軟體查驗登記技術指引評估。
- LLM 問答：只檢索已審閱的內容（RAG）、拒絕診斷、偵測到警訊就導向分流、對話紀錄定期審查。

### 8.9 測試策略

- 引擎：牙醫簽核的「黃金案例」＋安全不變條件＋隨機測試（已有雛形）。
- 介面：E2E 測試（Maestro 或 Detox）跑完整評估流程。
- 無障礙：VoiceOver、TalkBack、字級放大、色弱模擬。
- 通知：主要 Android 廠牌與 iOS 實機測試。

## 9. 工程下一步

1. **規則目錄匯出**：自動產生每條規則的「條件說明＋實際文字＋來源」，給牙醫審閱。
2. 引擎轉 TypeScript、補型別。
3. 牙醫調整權重後，把黃金案例加入測試。
4. 建立 Expo 骨架：評估 → 計畫 → 教練 → 打卡 → 本機提醒。
