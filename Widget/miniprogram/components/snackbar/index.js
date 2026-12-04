// MD3 snackbar（取代 wx.showToast：系统提示不能用思源柔黑，也不是 MD3 元件）。
// 用法：页面放 <tk-snackbar id="snack" nav="{{true}}" />，再 this.selectComponent('#snack').show('文字')
Component({
  options: { addGlobalClass: true },
  properties: {
    nav: { type: Boolean, value: false }, // 页面有底部导航栏时，往上让出 80px
  },
  data: { text: '', visible: false, action: '' },
  lifetimes: {
    detached() { clearTimeout(this.timer); },
  },
  methods: {
    // action：可选的操作文字（例如「撤销」）；按下时触发 bind:action
    show(text, duration, action) {
      clearTimeout(this.timer);
      this.setData({ text, visible: true, action: action || '' });
      this.timer = setTimeout(() => this.setData({ visible: false }), duration || (action ? 4000 : 2500));
    },
    onAction() {
      clearTimeout(this.timer);
      this.setData({ visible: false });
      this.triggerEvent('action');
    },
  },
});
