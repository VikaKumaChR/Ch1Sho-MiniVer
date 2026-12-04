// MD3 basic dialog（取代 wx.showModal）。
// <tk-dialog show="{{...}}" title="..." content="..." confirm-text="删除" cancel-text="先不删" bind:confirm="..." bind:cancel="..." />
Component({
  options: { addGlobalClass: true },
  properties: {
    show: { type: Boolean, value: false },
    title: { type: String, value: '' },
    content: { type: String, value: '' },
    confirmText: { type: String, value: '确定' },
    cancelText: { type: String, value: '取消' },
  },
  methods: {
    onConfirm() { this.triggerEvent('confirm'); },
    onCancel() { this.triggerEvent('cancel'); },
    noop() {},
  },
});
