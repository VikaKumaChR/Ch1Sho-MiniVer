// 字体：霞鹜文楷 GB（LXGW WenKai GB）子集，由 tools/gen-fonts.py 产生（第三轮换掉缺字的思源柔黑；第四轮把 TC 换成大陆规范字形的 GB）。
// 设了 config.fontBaseUrl（自行托管的 https）就从网址载入；没设就用程序包里的 base64（Data URL，基础库 3.7.9 起支持）。
// 没载入成功或基础库太旧时，WXSS 里的备用字体会接手，文字不会空白（app.wxss 的 font-family）。
const cfg = require('../config');

const FAMILY = 'TK WenKai';
const DATA_URL_MIN = '3.7.9';
const WEIGHTS = ['400', '500']; // 只用 Regular 与 Medium
const state = { 400: 'idle', 500: 'idle' };

function compareVersion(a, b) {
  const x = String(a).split('.');
  const y = String(b).split('.');
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

function sdkVersion() {
  try {
    const info = wx.getAppBaseInfo ? wx.getAppBaseInfo() : wx.getSystemInfoSync();
    return info.SDKVersion || '0';
  } catch (e) {
    return '0';
  }
}

function embedded(weight) {
  if (weight === '500') return require('../assets/fonts/tk-wenkai-500');
  return require('../assets/fonts/tk-wenkai-400');
}

function sourceFor(weight, sdk) {
  if (cfg.fontBaseUrl) return 'url("' + cfg.fontBaseUrl.replace(/\/+$/, '') + '/tk-wenkai-' + weight + '.woff")';
  if (compareVersion(sdk, DATA_URL_MIN) < 0) return '';
  return 'url("data:font/woff;base64,' + embedded(weight) + '")';
}

// 在 app.js 的 onLaunch 里调用一次（global: true 要在 app.js 调用才全局生效）
function load() {
  const sdk = sdkVersion();
  WEIGHTS.forEach((w) => {
    const source = sourceFor(w, sdk);
    if (!source) {
      state[w] = 'unsupported';
      return;
    }
    state[w] = 'loading';
    wx.loadFontFace({
      global: true,
      family: FAMILY,
      source,
      desc: { weight: w },
      scopes: ['webview', 'native'],
      success: () => { state[w] = 'ok'; },
      fail: () => { state[w] = 'fail'; },
    });
  });
}

module.exports = { FAMILY, DATA_URL_MIN, WEIGHTS, state, compareVersion, sourceFor, load };
