// 把 Widget/miniprogram（微信小程序原始码）打包成浏览器能跑的 bundle.js，给 index.html 用。
// 用法：在这个资料夹执行 `node build.js`（改了小程序之后重跑一次就会同步）。
// 不改小程序的任何档案；只读进来、包成一个档案：
// - 每个 .js 包成一个 CommonJS 模组（runtime.js 提供 require、Page、Component、App、wx）
// - .wxml 原样存起来（runtime.js 在浏览器里解析）
// - .wxss 转成 CSS：页面、元件的样式加上范围前缀（小程序里页面、元件的样式本来就互不影响）；
//   page → .wx-page；vh → 手机屏幕的高度；env(safe-area-inset-*) → 手机框的安全区
// - 图片转成 data URI；app.json 与各页面、元件的 .json 一起放进去
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..', 'Widget', 'miniprogram');
const OUT = path.join(__dirname, 'bundle.js');

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === 'miniprogram_npm') return;
      walk(p, out);
    } else out.push(p);
  });
  return out;
}

const rel = (p) => path.relative(SRC, p).split(path.sep).join('/');
const files = walk(SRC, []);

// ---------- CSS ----------
function inlineImports(css, file, seen) {
  return css.replace(/@import\s+["']([^"']+)["']\s*;/g, (m, ref) => {
    const target = path.resolve(path.dirname(file), ref);
    if (seen.has(target) || !fs.existsSync(target)) return '';
    seen.add(target);
    return inlineImports(fs.readFileSync(target, 'utf8'), target, seen);
  });
}

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function units(css) {
  return css
    .replace(/(\d*\.?\d+)vh\b/g, 'calc(var(--wxvh) * $1)')
    .replace(/(\d*\.?\d+)vw\b/g, 'calc(var(--wxvw) * $1)')
    .replace(/(\d*\.?\d+)rpx\b/g, 'calc(var(--wxrpx) * $1)')
    .replace(/env\(\s*safe-area-inset-bottom\s*\)/g, 'var(--sab)')
    .replace(/env\(\s*safe-area-inset-top\s*\)/g, 'var(--sat)');
}

// 把一段 CSS 拆成规则（会处理 @media 这类巢状区块；@keyframes、@font-face 原样保留）
function scopeCss(css, scope) {
  let out = '';
  let i = 0;
  const n = css.length;
  while (i < n) {
    const open = css.indexOf('{', i);
    if (open < 0) break;
    const head = css.slice(i, open).trim();
    // 找到对应的右括号
    let depth = 1;
    let j = open + 1;
    while (j < n && depth) {
      if (css[j] === '{') depth += 1;
      else if (css[j] === '}') depth -= 1;
      j += 1;
    }
    const body = css.slice(open + 1, j - 1);
    if (/^@(media|supports)/.test(head)) out += head + '{' + scopeCss(body, scope) + '}\n';
    else if (/^@/.test(head)) out += head + '{' + body + '}\n';
    else if (head) {
      const sel = head.split(',').map((s) => {
        const t = s.trim();
        if (!t) return t;
        if (!scope) return t.replace(/(^|[\s>+~])page(?=$|[\s.:#[>+~])/g, '$1.wx-page');
        if (/(^|[\s>+~])page(?=$|[\s.:#[>+~])/.test(t)) return t.replace(/(^|[\s>+~])page(?=$|[\s.:#[>+~])/g, '$1' + scope);
        return scope + ' ' + t;
      }).join(', ');
      out += sel + '{' + body + '}\n';
    }
    i = j;
  }
  return out;
}

function cssOf(file, scope) {
  const raw = inlineImports(fs.readFileSync(file, 'utf8'), file, new Set([file]));
  return scopeCss(units(stripComments(raw)), scope);
}

const idOf = (p) => p.replace(/\/index$/, '').replace(/[^a-zA-Z0-9]+/g, '-');

// ---------- 收集 ----------
const modules = [];
const templates = {};
const json = {};
const styles = { app: '', pages: {}, comps: {} };
const assets = {};
const appJson = JSON.parse(fs.readFileSync(path.join(SRC, 'app.json'), 'utf8'));
const pageSet = new Set(appJson.pages);

files.forEach((f) => {
  const r = rel(f);
  const ext = path.extname(f);
  const base = r.slice(0, -ext.length);
  if (ext === '.js') modules.push([r, fs.readFileSync(f, 'utf8')]);
  else if (ext === '.wxml') templates[base] = fs.readFileSync(f, 'utf8');
  else if (ext === '.json') json[base] = JSON.parse(fs.readFileSync(f, 'utf8'));
  else if (ext === '.png' || ext === '.jpg' || ext === '.svg') {
    const mime = ext === '.svg' ? 'image/svg+xml' : ext === '.png' ? 'image/png' : 'image/jpeg';
    assets['/' + r] = 'data:' + mime + ';base64,' + fs.readFileSync(f).toString('base64');
  }
});

files.filter((f) => f.endsWith('.wxss')).forEach((f) => {
  const r = rel(f);
  const base = r.slice(0, -5);
  if (base === 'app') styles.app = cssOf(f, '');
  else if (pageSet.has(base)) styles.pages[base] = cssOf(f, '.wxp-' + idOf(base));
  else if (r.startsWith('styles/')) return; // 被 app.wxss @import
  else styles.comps[base] = cssOf(f, '.wxc-' + idOf(base));
});

// ---------- 输出 ----------
let js = '/* 由 WebPreview/build.js 产生，勿手改。来源：Widget/miniprogram */\n';
js += 'window.__WXP_BUNDLE__ = {\n';
js += '  builtAt: ' + JSON.stringify(new Date().toISOString()) + ',\n';
js += '  modules: {\n';
modules.forEach(([r, code]) => {
  js += '    ' + JSON.stringify(r) + ': function (require, module, exports) {\n' + code + '\n    },\n';
});
js += '  },\n';
js += '  templates: ' + JSON.stringify(templates) + ',\n';
js += '  json: ' + JSON.stringify(json) + ',\n';
js += '  styles: ' + JSON.stringify(styles) + ',\n';
js += '  assets: ' + JSON.stringify(assets) + ',\n';
js += '};\n';
fs.writeFileSync(OUT, js);
console.log('bundle.js: ' + modules.length + ' modules, ' + Object.keys(templates).length + ' templates, '
  + Math.round(fs.statSync(OUT).size / 1024) + ' KB');

// ---------- 单一档案版：index.html + runtime.js + bundle.js 合成一个 .html ----------
// 传给别人只要这一个档案，双击用浏览器打开就能看（不用伺服器、不用连网）。
// 内嵌的程式码里如果出现 </script 或 <!--，HTML 会把 <script> 提早结束：先换成 JS 里等价的写法
const SINGLE = path.join(__dirname, 'dist', '齿守预览.html');
const inlineJs = (code) => code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--');
const runtime = fs.readFileSync(path.join(__dirname, 'runtime.js'), 'utf8');
let html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
// 用函式当替换值：程式码里的 $1、$& 不会被当成替换样式
html = html
  .replace('<script src="bundle.js"></script>', () => '<script>\n' + inlineJs(js) + '\n</script>')
  .replace('<script src="runtime.js"></script>', () => '<script>\n' + inlineJs(runtime) + '\n</script>');
if (/<script src=/.test(html)) throw new Error('index.html 的 <script src> 改过了，单一档案版没有把程式码放进去');
fs.mkdirSync(path.dirname(SINGLE), { recursive: true });
fs.writeFileSync(SINGLE, html);
console.log(path.relative(__dirname, SINGLE) + ': ' + Math.round(fs.statSync(SINGLE).size / 1024) + ' KB（单一档案，可直接传给别人）');
