// 睡前刷完牙后的两个问题（docs/07）：
// 1. 到睡着前只喝白开水吗？（「刷后只喝白开水」并入睡前刷牙）
// 2. 确认只喝白开水之后，才问「今晚会熬夜吗？」；回答会，晚点还醒着时才出现熬夜后护理。
// step：water／eat（说了可能还会吃）／late。由页面记录答案，再决定下一步。
Component({
  options: { addGlobalClass: true },
  properties: {
    show: { type: Boolean, value: false },
    step: { type: String, value: 'water' },
  },
  methods: {
    onWaterYes() { this.triggerEvent('water', { yes: true }); },
    onWaterMaybe() { this.triggerEvent('water', { yes: false }); },
    onLateYes() { this.triggerEvent('late', { late: true }); },
    onLateNo() { this.triggerEvent('late', { late: false }); },
    onClose() { this.triggerEvent('close'); },
    noop() {},
  },
});
