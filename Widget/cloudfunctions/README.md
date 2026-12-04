# 提醒云函数：开通步骤

提醒用一次性订阅消息，发送由微信云开发处理（规格见 `docs/06` §2.5.1）。没完成下面的步骤前，`miniprogram/config.js` 留空，提醒按钮会显示「提醒功能还没开通」，其余功能照常。

1. **正式 AppID**：在公众平台注册小程序，服务类目选「工具 > 健康管理」。微信开放社区有人回报测试号不支持云开发（社区回复，非官方文档），所以提醒要用正式 AppID。
2. **开通云开发**：开发者工具点「云开发」，建环境（开发期可用免费环境；发布后第 15 天到期，要转付费）。把环境 ID 填进 `miniprogram/config.js` 的 `cloudEnv`。
3. **建集合**：云开发控制台 → 数据库 → 新建集合 `reminders`，权限设「仅创建者可读写」。
4. **申请模板**：公众平台 → 订阅消息 → 公共模板库，找「刷牙／打卡／待办提醒」这类模板（标题要能对应提醒内容）。模板 ID 填进：
   - `miniprogram/config.js` 的 `tmplIds`
   - `cloudfunctions/reminderTick/config.js` 的 `tmplIds`，并依模板的字段名改 `buildData`（thing 最多 20 个字）。
5. **上传云函数**：开发者工具里对 `reminderSubscribe`、`reminderTick`、`reminderDelete` 右键「上传并部署：云端安装依赖」；`reminderTick` 再右键「上传触发器」。
6. **真机测试**：开发版把 `reminderTick/config.js` 的 `state` 设 `developer`。要确认两件事：勾了「总是保持以上选择」后，每次点击是否都累加一次次数；早晚用两个不同标题的模板时，一次弹窗能否同时订。

云端只存这几个栏位：`_openid`、`morning/night.time`、`morning/night.quota`、`morning/night.lastSentDate`、`updatedAt`。打卡记录和问卷答案不上传。
