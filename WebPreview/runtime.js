/* 齿守浏览器预览版的执行环境：在浏览器里跑 Widget/miniprogram 的原始码（只给展示用，不是正式产品）。
 * 提供小程序这几样东西的最小实作，范围以齿守用到的为准：
 * - CommonJS 模组（require）、App／Page／Component、getApp、getCurrentPages
 * - WXML：view／text／button／block／picker／image／canvas／slot、wx:if／wx:elif／wx:else、wx:for（wx:key、wx:for-item）、
 *   {{ }} 运算式、bindtap／catchtap／bindchange／bind:自订事件、hover-class、data-*
 * - 自订元件：properties（含 observer）、observers、lifetimes、pageLifetimes、triggerEvent、selectComponent、slot
 * - 页面堆叠：navigateTo／redirectTo／navigateBack／switchTab／reLaunch；自订 tabBar
 * - wx：本机存储（localStorage；不能用时存记忆体）、视窗资讯、胶囊按钮位置、SelectorQuery（含 canvas 2d 节点）、loadFontFace 等
 * - picker（mode="time"）：仿微信原生的底部滚轮面板
 * - WXP.restart()：像关掉再打开小程序（展示面板的「重新开始」「载入示范资料」用）
 */
(function () {
  'use strict';
  const B = window.__WXP_BUNDLE__;
  if (!B) throw new Error('找不到 bundle.js，请先执行 node build.js');

  const SCREEN = { width: 390, height: 844, statusBar: 47, safeBottom: 34 };
  const MENU = { width: 87, height: 32, top: 51, bottom: 83, left: 281, right: 368 };
  const STORE_PREFIX = 'tkpreview:';
  const host = {}; // index.html 传进来的：screen 元素、缩放比例
  let uid = 0;

  // =====================================================================
  // 模组
  // =====================================================================
  const modCache = {};
  let defining = null; // 正在载入哪个页面／元件档（Page()、Component() 用来知道自己是谁）
  const defs = {};

  function resolveMod(from, req) {
    const parts = req.charAt(0) === '/' ? [] : from.split('/').slice(0, -1);
    req.replace(/^\//, '').split('/').forEach((seg) => {
      if (seg === '..') parts.pop();
      else if (seg && seg !== '.') parts.push(seg);
    });
    const p = parts.join('/');
    if (B.modules[p]) return p;
    if (B.modules[p + '.js']) return p + '.js';
    if (B.modules[p + '/index.js']) return p + '/index.js';
    throw new Error('找不到模组 ' + req + '（' + from + '）');
  }

  function loadMod(p) {
    if (modCache[p]) return modCache[p].exports;
    const module = { exports: {} };
    modCache[p] = module;
    const prev = defining;
    defining = p.replace(/\.js$/, '');
    try {
      B.modules[p].call(module.exports, (r) => loadMod(resolveMod(p, r)), module, module.exports);
    } finally {
      defining = prev;
    }
    return module.exports;
  }

  function defOf(base) {
    if (!defs[base]) loadMod(base + '.js');
    return defs[base];
  }

  // =====================================================================
  // WXML
  // =====================================================================
  const exprCache = new Map();
  function compileExpr(src) {
    let f = exprCache.get(src);
    if (!f) {
      try {
        // 非严格模式的函式才能用 with：运算式里的名字从目前的资料（含 wx:for 的 item、index）找
        f = new Function('$s', 'with($s){return (' + src + ');}');
      } catch (e) {
        console.warn('[WXML] 运算式无法解析：' + src);
        f = () => undefined;
      }
      exprCache.set(src, f);
    }
    return f;
  }

  function evalExpr(f, scope) {
    try {
      return f(scope);
    } catch (e) {
      return undefined; // 小程序里取不到的值显示成空字串
    }
  }

  function parseMustache(str) {
    const parts = [];
    let i = 0;
    while (i < str.length) {
      const a = str.indexOf('{{', i);
      if (a < 0) {
        parts.push(str.slice(i));
        break;
      }
      if (a > i) parts.push(str.slice(i, a));
      const b = str.indexOf('}}', a + 2);
      if (b < 0) {
        parts.push(str.slice(a));
        break;
      }
      parts.push({ fn: compileExpr(str.slice(a + 2, b).trim()) });
      i = b + 2;
    }
    return parts;
  }

  function toText(v) {
    if (v === undefined || v === null) return '';
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }

  // raw＝属性值只有一个 {{ }} 时，保留原本的型别（数字、布林、阵列）
  function evalParts(parts, scope, raw) {
    if (raw && parts.length === 1 && typeof parts[0] !== 'string') return evalExpr(parts[0].fn, scope);
    let s = '';
    parts.forEach((p) => { s += typeof p === 'string' ? p : toText(evalExpr(p.fn, scope)); });
    return s;
  }

  function parseWXML(src) {
    const root = { tag: '#root', children: [] };
    const stack = [root];
    let i = 0;
    const n = src.length;
    while (i < n) {
      if (src.startsWith('<!--', i)) {
        const e = src.indexOf('-->', i + 4);
        i = e < 0 ? n : e + 3;
        continue;
      }
      if (src[i] === '<' && src[i + 1] === '/') {
        const e = src.indexOf('>', i);
        const name = src.slice(i + 2, e).trim();
        for (let k = stack.length - 1; k > 0; k--) {
          if (stack[k].tag === name) {
            stack.length = k;
            break;
          }
        }
        i = e + 1;
        continue;
      }
      if (src[i] === '<' && /[a-zA-Z]/.test(src[i + 1] || '')) {
        let j = i + 1;
        while (j < n && /[a-zA-Z0-9_:-]/.test(src[j])) j += 1;
        const node = { id: ++uid, tag: src.slice(i + 1, j), attrs: [], children: [] };
        let self = false;
        while (j < n) {
          while (j < n && /\s/.test(src[j])) j += 1;
          if (src[j] === '>') {
            j += 1;
            break;
          }
          if (src[j] === '/' && src[j + 1] === '>') {
            self = true;
            j += 2;
            break;
          }
          let k = j;
          while (k < n && !/[\s=>]/.test(src[k]) && !(src[k] === '/' && src[k + 1] === '>')) k += 1;
          const name = src.slice(j, k);
          let value = '';
          j = k;
          while (j < n && /\s/.test(src[j])) j += 1;
          if (src[j] === '=') {
            j += 1;
            while (j < n && /\s/.test(src[j])) j += 1;
            const q = src[j];
            if (q === '"' || q === "'") {
              const e = src.indexOf(q, j + 1);
              value = src.slice(j + 1, e);
              j = e + 1;
            } else {
              let e = j;
              while (e < n && !/[\s>]/.test(src[e])) e += 1;
              value = src.slice(j, e);
              j = e;
            }
          }
          if (name) node.attrs.push([name, value]);
        }
        stack[stack.length - 1].children.push(node);
        if (!self) stack.push(node);
        i = j;
        continue;
      }
      let e = i;
      while (e < n && src[e] !== '<') {
        if (src.startsWith('{{', e)) {
          const b = src.indexOf('}}', e + 2);
          e = b < 0 ? n : b + 2;
        } else e += 1;
      }
      const text = src.slice(i, e);
      if (text.trim()) stack[stack.length - 1].children.push({ id: ++uid, text: text.replace(/\s*\n\s*/g, '') });
      i = e;
    }
    prep(root.children);
    return root.children;
  }

  function prep(nodes) {
    nodes.forEach((nd) => {
      if (nd.text !== undefined) {
        nd.parts = parseMustache(nd.text);
        return;
      }
      nd.map = {};
      nd.list = nd.attrs.map(([k, v]) => {
        const parts = parseMustache(v);
        nd.map[k] = parts;
        return [k, parts];
      });
      prep(nd.children);
    });
  }

  const tplCache = {};
  function templateOf(base) {
    if (!tplCache[base]) tplCache[base] = parseWXML(B.templates[base] || '');
    return tplCache[base];
  }

  const camel = (s) => s.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
  const truthy = (v) => !!v;
  const TAGS = { view: 'div', text: 'span', button: 'button', image: 'img', canvas: 'canvas', picker: 'div', 'scroll-view': 'div', label: 'label', input: 'input' };

  // 把模板节点变成虚拟节点。ctx：{ inst（事件的主人）、using（可用的自订元件）、slots（元件模板里的 <slot>）}
  function renderNodes(nodes, scope, ctx, out) {
    let chainDone = false; // wx:if／wx:elif／wx:else 是否已经有一个成立
    nodes.forEach((nd) => {
      if (nd.text !== undefined) {
        chainDone = false;
        const t = evalParts(nd.parts, scope);
        if (t !== '') out.push({ t: 'text', sid: nd.id, text: t });
        return;
      }
      const m = nd.map;
      if (m['wx:if']) {
        chainDone = truthy(evalParts(m['wx:if'], scope, true));
        if (!chainDone) return;
      } else if (m['wx:elif']) {
        if (chainDone) return;
        chainDone = truthy(evalParts(m['wx:elif'], scope, true));
        if (!chainDone) return;
      } else if (m['wx:else']) {
        if (chainDone) return;
        chainDone = true;
      } else chainDone = false;

      if (m['wx:for']) {
        let list = evalParts(m['wx:for'], scope, true);
        if (typeof list === 'number') list = Array.from({ length: list }, (x, k) => k);
        if (!list || typeof list !== 'object') return;
        const itemName = m['wx:for-item'] ? evalParts(m['wx:for-item'], scope) : 'item';
        const indexName = m['wx:for-index'] ? evalParts(m['wx:for-index'], scope) : 'index';
        const keyName = m['wx:key'] ? evalParts(m['wx:key'], scope) : '';
        const keys = Array.isArray(list) ? list.map((x, k) => k) : Object.keys(list);
        keys.forEach((k) => {
          const item = list[k];
          const child = Object.create(scope);
          child[itemName] = item;
          child[indexName] = k;
          let key = 'i' + k;
          if (keyName === '*this') key = 'k' + toText(item);
          else if (keyName && item && typeof item === 'object') key = 'k' + toText(item[keyName]);
          const start = out.length;
          renderOne(nd, child, ctx, out);
          for (let q = start; q < out.length; q++) out[q].key = key + (out.length - start > 1 ? '.' + (q - start) : '');
        });
        return;
      }
      renderOne(nd, scope, ctx, out);
    });
    return out;
  }

  function renderOne(nd, scope, ctx, out) {
    const tag = nd.tag;
    if (tag === 'block') {
      renderNodes(nd.children, scope, ctx, out);
      return;
    }
    if (tag === 'slot') {
      const name = nd.map.name ? evalParts(nd.map.name, scope) : 'default';
      ((ctx.slots && ctx.slots[name]) || []).forEach((v) => out.push(v));
      return;
    }
    const compPath = ctx.using && ctx.using[tag];
    if (compPath) {
      const v = { t: 'comp', sid: nd.id, name: tag, path: compPath, props: {}, events: {}, dataset: {}, cls: '', id: '', slots: {} };
      nd.list.forEach(([k, parts]) => {
        if (k.indexOf('wx:') === 0) return;
        const ev = /^(bind|catch):?(.+)$/.exec(k);
        if (ev) v.events[ev[2]] = { owner: ctx.inst, name: evalParts(parts, scope) };
        else if (k === 'class') v.cls = evalParts(parts, scope);
        else if (k === 'id') v.id = evalParts(parts, scope);
        else if (k === 'slot') v.slotName = evalParts(parts, scope);
        else if (k.indexOf('data-') === 0) v.dataset[camel(k.slice(5))] = evalParts(parts, scope, true);
        else v.props[camel(k)] = evalParts(parts, scope, true);
      });
      const kids = renderNodes(nd.children, scope, ctx, []);
      kids.forEach((c) => {
        const s = c.slotName || 'default';
        (v.slots[s] = v.slots[s] || []).push(c);
      });
      out.push(v);
      return;
    }
    const v = { t: 'el', sid: nd.id, wx: tag, tag: TAGS[tag] || 'div', attrs: {}, events: {}, dataset: {}, hover: '', children: [] };
    nd.list.forEach(([k, parts]) => {
      if (k.indexOf('wx:') === 0) return;
      const ev = /^(bind|catch):?(.+)$/.exec(k);
      if (ev) {
        v.events[ev[2]] = { owner: ctx.inst, name: evalParts(parts, scope), catch: ev[1] === 'catch' };
        return;
      }
      if (k.indexOf('data-') === 0) {
        v.dataset[camel(k.slice(5))] = evalParts(parts, scope, true);
        return;
      }
      if (k === 'slot') {
        v.slotName = evalParts(parts, scope);
        return;
      }
      if (k === 'hover-class') {
        v.hover = evalParts(parts, scope);
        return;
      }
      if (k === 'aria-role') {
        v.attrs.role = evalParts(parts, scope);
        return;
      }
      const val = evalParts(parts, scope, k === 'disabled' || k === 'value');
      if (tag === 'image' && k === 'src') v.attrs.src = B.assets[val] || val;
      else if (tag === 'image' && k === 'mode') v.attrs['data-mode'] = val;
      else if (tag === 'picker' && (k === 'mode' || k === 'value' || k === 'disabled')) v.picker = Object.assign(v.picker || {}, { [k]: val });
      else if (tag === 'canvas' && k === 'type') v.attrs['data-type'] = val;
      else if (k === 'disabled') {
        if (val === true || val === 'true') v.attrs.disabled = 'disabled';
      } else v.attrs[k] = toText(val);
    });
    if (tag === 'button') v.attrs.type = 'button';
    if (tag === 'picker') v.attrs.class = ((v.attrs.class || '') + ' wx-picker').trim();
    if (tag === 'image') v.attrs.alt = '';
    renderNodes(nd.children, scope, ctx, v.children);
    out.push(v);
  }

  // =====================================================================
  // 虚拟节点 → 实际的 DOM（按模板位置＋wx:key 配对，尽量重用节点：canvas、动画不会被打断）
  // =====================================================================
  function sigOf(v, counts) {
    if (v.key !== undefined) return v.sid + '|' + v.key;
    const c = (counts[v.sid] = (counts[v.sid] || 0) + 1);
    return v.sid + '#' + c;
  }

  function compatible(a, b) {
    return a.t === b.t && (b.t !== 'el' || a.tag === b.tag) && (b.t !== 'comp' || a.path === b.path);
  }

  function patchChildren(parent, oldCh, newCh, owner) {
    const oldMap = new Map();
    const oc = {};
    oldCh.forEach((v) => oldMap.set(sigOf(v, oc), v));
    const nc = {};
    const used = new Set();
    newCh.forEach((v) => {
      const old = oldMap.get(sigOf(v, nc));
      if (old && !used.has(old) && compatible(old, v)) {
        used.add(old);
        patchNode(old, v, owner);
      } else createNode(v, owner);
    });
    oldCh.forEach((v) => { if (!used.has(v)) removeNode(v); });
    let ref = parent.firstChild;
    newCh.forEach((v) => {
      if (v.el === ref) ref = ref.nextSibling;
      else parent.insertBefore(v.el, ref);
    });
  }

  function setAttrs(el, oldA, newA) {
    Object.keys(oldA || {}).forEach((k) => { if (!(k in newA)) el.removeAttribute(k); });
    Object.keys(newA).forEach((k) => {
      const val = newA[k];
      if (oldA && oldA[k] === val) return;
      if (k === 'src') el.src = val;
      else el.setAttribute(k, val);
    });
  }

  function createNode(v, owner) {
    if (v.t === 'text') {
      v.el = document.createTextNode(v.text);
      return v.el;
    }
    if (v.t === 'comp') return mountComp(v, owner);
    const el = document.createElement(v.tag);
    v.el = el;
    el.__v = v;
    setAttrs(el, null, v.attrs);
    v.children.forEach((c) => el.appendChild(createNode(c, owner)));
    return el;
  }

  function patchNode(old, v, owner) {
    v.el = old.el;
    if (v.t === 'text') {
      if (old.text !== v.text) v.el.data = v.text;
      return;
    }
    if (v.t === 'comp') {
      v.inst = old.inst;
      const cls = 'wxc-' + idOf(v.path) + (v.cls ? ' ' + v.cls : '');
      if (v.el.className !== cls) v.el.className = cls;
      v.inst.__update(v);
      return;
    }
    setAttrs(v.el, old.attrs, v.attrs);
    v.el.__v = v;
    patchChildren(v.el, old.children, v.children, owner);
  }

  function removeNode(v) {
    if (v.t === 'comp') v.inst.__detach();
    else if (v.t === 'el') v.children.forEach((c) => { if (c.t !== 'text') detachTree(c); });
    if (v.el && v.el.parentNode) v.el.parentNode.removeChild(v.el);
  }

  function detachTree(v) {
    if (v.t === 'comp') v.inst.__detach();
    else if (v.children) v.children.forEach((c) => { if (c.t !== 'text') detachTree(c); });
  }

  // =====================================================================
  // 资料
  // =====================================================================
  const clone = (o) => (o === undefined ? o : JSON.parse(JSON.stringify(o)));

  function setPath(obj, path, value) {
    const keys = [];
    path.replace(/\[(\d+)\]|([^.[\]]+)/g, (m, idx, name) => { keys.push(idx !== undefined ? Number(idx) : name); });
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] === undefined || o[keys[i]] === null || typeof o[keys[i]] !== 'object') o[keys[i]] = typeof keys[i + 1] === 'number' ? [] : {};
      o = o[keys[i]];
    }
    o[keys[keys.length - 1]] = value;
    return keys[0];
  }

  const idOf = (p) => p.replace(/^\//, '').replace(/\/index$/, '').replace(/[^a-zA-Z0-9]+/g, '-');

  // 渲染排程：同一轮的 setData 合并成一次
  const dirty = new Set();
  let scheduled = false;
  function schedule(inst, cb) {
    dirty.add(inst);
    if (cb) (inst.__cbs = inst.__cbs || []).push(cb);
    if (scheduled) return;
    scheduled = true;
    Promise.resolve().then(flush);
  }

  function flush() {
    scheduled = false;
    let guard = 0;
    while (dirty.size && guard++ < 50) {
      const list = Array.from(dirty);
      dirty.clear();
      list.forEach((inst) => { if (inst.__alive) inst.__render(); });
    }
    runQueue();
  }

  const lifeQueue = [];
  function runQueue() {
    while (lifeQueue.length) lifeQueue.shift()();
  }

  // =====================================================================
  // 元件
  // =====================================================================
  function normProps(def) {
    const out = {};
    Object.keys(def.properties || {}).forEach((k) => {
      const p = def.properties[k];
      if (typeof p === 'function') out[k] = { type: p, value: undefined };
      else out[k] = p || {};
    });
    return out;
  }

  function coerce(type, v) {
    if (type === Number) return v === undefined || v === null || v === '' ? 0 : Number(v);
    if (type === Boolean) return v === 'false' ? false : !!v;
    if (type === String) return v === undefined || v === null ? '' : String(v);
    return v;
  }

  function usingOf(base) {
    const j = B.json[base] || {};
    const map = Object.assign({}, (B.json.app || {}).usingComponents || {}, j.usingComponents || {});
    const out = {};
    Object.keys(map).forEach((k) => { out[k] = map[k].replace(/^\//, ''); });
    return out;
  }

  function mountComp(v, owner) {
    const hostEl = document.createElement('div');
    hostEl.setAttribute('data-wxc', v.name);
    hostEl.className = 'wxc-' + idOf(v.path) + (v.cls ? ' ' + v.cls : '');
    v.el = hostEl;
    const inst = createComponent(v.path, v, owner.__page || owner, owner);
    inst.__host = hostEl;
    v.inst = inst;
    inst.__render();
    lifeQueue.push(() => inst.__attach());
    return hostEl;
  }

  function createComponent(base, v, page, parent) {
    const def = defOf(base);
    const props = normProps(def);
    const inst = {};
    Object.keys(def.methods || {}).forEach((k) => { inst[k] = def.methods[k]; });
    inst.is = base;
    inst.id = v.id;
    inst.dataset = v.dataset;
    inst.data = clone(def.data || {});
    Object.keys(props).forEach((k) => {
      const p = props[k];
      inst.data[k] = k in v.props ? coerce(p.type, v.props[k]) : clone(p.value !== undefined ? p.value : coerce(p.type, undefined));
    });
    inst.properties = inst.data;
    inst.__page = page;
    inst.__parent = parent;
    inst.__alive = true;
    inst.__events = v.events;
    inst.__slots = v.slots;
    inst.__ast = templateOf(base);
    inst.__using = usingOf(base);
    inst.__vnodes = [];
    inst.__comps = [];
    inst.__def = def;
    inst.__props = props;

    inst.setData = function (patch, cb) {
      const changed = [];
      Object.keys(patch || {}).forEach((k) => changed.push(setPath(inst.data, k, patch[k])));
      runObservers(inst, changed);
      schedule(inst, cb);
    };
    inst.triggerEvent = function (name, detail) {
      const h = inst.__events[name];
      if (!h || !h.owner || typeof h.owner[h.name] !== 'function') return;
      h.owner[h.name]({ type: name, detail: detail || {}, currentTarget: { id: inst.id, dataset: inst.dataset }, target: { id: inst.id, dataset: inst.dataset } });
    };
    inst.selectComponent = (sel) => findComp(inst, sel);
    inst.createSelectorQuery = () => selectorQuery(() => inst.__host);
    inst.getPageId = () => page.__id;

    inst.__render = function () {
      const vnodes = renderNodes(inst.__ast, inst.data, { inst, using: inst.__using, slots: inst.__slots }, []);
      patchChildren(inst.__host, inst.__vnodes, vnodes, inst);
      inst.__vnodes = vnodes;
      inst.__comps = collectComps(vnodes);
      const cbs = inst.__cbs;
      inst.__cbs = null;
      if (cbs) cbs.forEach((f) => f.call(inst));
    };
    inst.__update = function (nv) {
      inst.__events = nv.events;
      inst.__slots = nv.slots;
      inst.dataset = nv.dataset;
      const changed = [];
      Object.keys(props).forEach((k) => {
        if (!(k in nv.props)) return;
        const val = coerce(props[k].type, nv.props[k]);
        const old = inst.data[k];
        if (JSON.stringify(old) === JSON.stringify(val)) return;
        inst.data[k] = val;
        changed.push(k);
        const ob = props[k].observer;
        if (typeof ob === 'function') ob.call(inst, val, old);
        else if (typeof ob === 'string' && typeof inst[ob] === 'function') inst[ob](val, old);
      });
      if (changed.length) runObservers(inst, changed);
      inst.__render(); // 父层重绘时，slot 的内容也要更新
    };
    inst.__attach = function () {
      const lt = def.lifetimes || {};
      (lt.attached || def.attached || (() => {})).call(inst);
      setTimeout(() => { if (inst.__alive) (lt.ready || def.ready || (() => {})).call(inst); }, 0);
    };
    inst.__detach = function () {
      if (!inst.__alive) return;
      inst.__comps.forEach((c) => c.__detach());
      inst.__alive = false;
      const lt = def.lifetimes || {};
      (lt.detached || def.detached || (() => {})).call(inst);
    };
    inst.__pageShow = function (show) {
      const pl = def.pageLifetimes || {};
      const f = show ? pl.show : pl.hide;
      if (f) f.call(inst);
      inst.__comps.forEach((c) => c.__pageShow(show));
    };

    const lt = def.lifetimes || {};
    (lt.created || def.created || (() => {})).call(inst);
    // 父层一开始就给的属性，也会触发 observers（和小程序一样）
    const given = Object.keys(props).filter((k) => k in v.props);
    if (given.length) runObservers(inst, given);
    return inst;
  }

  function runObservers(inst, changed) {
    const obs = inst.__def && inst.__def.observers;
    if (!obs) return;
    Object.keys(obs).forEach((key) => {
      const fields = key.split(',').map((s) => s.trim());
      if (!fields.some((f) => changed.indexOf(f.split('.')[0]) >= 0 || f === '**')) return;
      obs[key].apply(inst, fields.map((f) => inst.data[f.split('.')[0]]));
    });
  }

  function collectComps(vnodes) {
    const out = [];
    const walkV = (list) => list.forEach((v) => {
      if (v.t === 'comp') out.push(v.inst);
      else if (v.children) walkV(v.children);
    });
    walkV(vnodes);
    return out;
  }

  function findComp(inst, sel) {
    const id = sel.charAt(0) === '#' ? sel.slice(1) : null;
    const cls = sel.charAt(0) === '.' ? sel.slice(1) : null;
    const queue = inst.__comps.slice();
    while (queue.length) {
      const c = queue.shift();
      if (id && c.id === id) return c;
      if (cls && c.__host && c.__host.classList.contains(cls)) return c;
      if (!id && !cls && c.is.indexOf(sel) >= 0) return c;
      queue.push.apply(queue, c.__comps);
    }
    return null;
  }

  // =====================================================================
  // 页面与路由
  // =====================================================================
  const appDef = { inst: null };
  let stack = [];
  const tabPages = {};
  const tabList = ((B.json.app || {}).tabBar || {}).list || [];
  const isTab = (route) => tabList.some((t) => t.pagePath === route);

  function parseUrl(url) {
    const [p, q] = url.replace(/^\//, '').split('?');
    const query = {};
    (q || '').split('&').forEach((kv) => {
      if (!kv) return;
      const [k, val] = kv.split('=');
      query[decodeURIComponent(k)] = decodeURIComponent(val || '');
    });
    return { route: p, query };
  }

  function createPage(route, query) {
    const def = defOf(route);
    if (!def) throw new Error('没有这个页面：' + route);
    const inst = {};
    Object.keys(def).forEach((k) => {
      if (k === 'data') return;
      inst[k] = typeof def[k] === 'function' ? def[k] : clone(def[k]);
    });
    inst.data = clone(def.data || {});
    inst.route = route;
    inst.options = query;
    inst.__id = ++uid;
    inst.__page = inst;
    inst.__alive = true;
    inst.__ast = templateOf(route);
    inst.__using = usingOf(route);
    inst.__vnodes = [];
    inst.__comps = [];
    const container = document.createElement('div');
    container.className = 'wx-page wxp-' + idOf(route);
    const body = document.createElement('div');
    body.className = 'wx-page-body';
    container.appendChild(body);
    inst.__container = container;
    inst.__body = body;
    inst.setData = function (patch, cb) {
      Object.keys(patch || {}).forEach((k) => setPath(inst.data, k, patch[k]));
      schedule(inst, cb);
    };
    inst.selectComponent = (sel) => findComp(inst, sel);
    inst.createSelectorQuery = () => selectorQuery(() => inst.__container);
    inst.__render = function () {
      const vnodes = renderNodes(inst.__ast, inst.data, { inst, using: inst.__using }, []);
      patchChildren(body, inst.__vnodes, vnodes, inst);
      inst.__vnodes = vnodes;
      inst.__comps = collectComps(vnodes);
      const cbs = inst.__cbs;
      inst.__cbs = null;
      if (cbs) cbs.forEach((f) => f.call(inst));
    };
    if (isTab(route) && B.templates['custom-tab-bar/index']) {
      const tv = { t: 'comp', name: 'custom-tab-bar', path: 'custom-tab-bar/index', props: {}, events: {}, dataset: {}, cls: '', id: 'tabbar', slots: {} };
      const tabHost = mountComp(tv, inst);
      container.appendChild(tabHost);
      inst.__tabbar = tv.inst;
      inst.getTabBar = () => inst.__tabbar;
    }
    host.screen.insertBefore(container, host.overlay);
    inst.__render();
    runQueue();
    if (inst.onLoad) inst.onLoad(query || {});
    return inst;
  }

  function allComps(inst) {
    return inst.__comps.concat(inst.__tabbar ? [inst.__tabbar] : []);
  }

  function showPage(inst) {
    inst.__container.style.display = '';
    if (inst.onShow) inst.onShow();
    allComps(inst).forEach((c) => c.__pageShow(true));
    if (!inst.__ready) {
      inst.__ready = true;
      setTimeout(() => { if (inst.__alive && inst.onReady) inst.onReady(); }, 0);
    }
    host.onRoute && host.onRoute(inst.route);
  }

  function hidePage(inst) {
    if (!inst || !inst.__alive) return;
    inst.__container.style.display = 'none';
    if (inst.onHide) inst.onHide();
    allComps(inst).forEach((c) => c.__pageShow(false));
  }

  function unloadPage(inst) {
    if (!inst || !inst.__alive) return;
    if (inst.onUnload) inst.onUnload();
    allComps(inst).forEach((c) => c.__detach());
    inst.__alive = false;
    inst.__container.remove();
  }

  const top = () => stack[stack.length - 1];
  const done = (o, res) => {
    const r = Object.assign({ errMsg: 'ok' }, res || {});
    if (o && o.success) o.success(r);
    if (o && o.complete) o.complete(r);
  };
  // 小程序的路由在下一轮才执行（页面还在处理事件时不会马上切走）
  const later = (f) => setTimeout(f, 0);

  const router = {
    navigateTo(o) {
      later(() => {
        const { route, query } = parseUrl(o.url);
        hidePage(top());
        const p = createPage(route, query);
        stack.push(p);
        showPage(p);
        done(o);
      });
    },
    redirectTo(o) {
      later(() => {
        const { route, query } = parseUrl(o.url);
        const old = stack.pop();
        if (old && !tabPages[old.route]) unloadPage(old);
        else hidePage(old);
        const p = createPage(route, query);
        stack.push(p);
        showPage(p);
        done(o);
      });
    },
    navigateBack(o) {
      later(() => {
        let delta = (o && o.delta) || 1;
        while (delta-- > 0 && stack.length > 1) unloadPage(stack.pop());
        showPage(top());
        done(o);
      });
    },
    switchTab(o) {
      later(() => {
        const { route } = parseUrl(o.url);
        const cur = top();
        stack.forEach((p) => { if (!tabPages[p.route]) unloadPage(p); });
        if (cur && tabPages[cur.route] && cur.route !== route) hidePage(cur);
        let p = tabPages[route];
        if (!p) {
          p = createPage(route, {});
          tabPages[route] = p;
        }
        stack = [p];
        showPage(p);
        done(o);
      });
    },
    reLaunch(o) {
      later(() => {
        const { route, query } = parseUrl(o.url);
        stack.forEach(unloadPage);
        Object.keys(tabPages).forEach((k) => { unloadPage(tabPages[k]); delete tabPages[k]; });
        const p = createPage(route, query);
        if (isTab(route)) tabPages[route] = p;
        stack = [p];
        showPage(p);
        done(o);
      });
    },
  };

  // =====================================================================
  // 事件（在手机屏幕上统一接收：点按、hover-class、picker）
  // =====================================================================
  function evObj(type, node, e, detail) {
    const v = node.__v || {};
    const tv = (e && e.target && e.target.__v) || v;
    return {
      type,
      timeStamp: Date.now(),
      detail: detail || (e ? { x: e.clientX, y: e.clientY } : {}),
      currentTarget: { id: node.id || '', dataset: v.dataset || {} },
      target: { id: (e && e.target && e.target.id) || '', dataset: tv.dataset || {} },
      mark: {},
    };
  }

  function fire(h, type, node, e, detail) {
    if (!h || !h.owner || !h.name) return;
    const f = h.owner[h.name];
    if (typeof f !== 'function') {
      console.warn('[事件] 找不到 ' + h.name);
      return;
    }
    f.call(h.owner, evObj(type, node, e, detail));
  }

  function bubble(type, e, detail) {
    let node = e.target;
    while (node && node !== host.screen) {
      const v = node.__v;
      if (v && v.events && v.events[type]) {
        const h = v.events[type];
        if (!(v.attrs && v.attrs.disabled)) fire(h, type, node, e, detail);
        if (h.catch) return true;
      }
      node = node.parentNode;
    }
    return false;
  }

  // 时间选择器：仿微信原生 picker（mode="time"）的底部面板，画在手机屏幕里（小程序只用到 time）
  // 滚轮或点一下数字就会移到中间；「确定」才送出 change，跟微信一样
  const PK_ITEM = 34;
  const two = (n) => (n < 10 ? '0' : '') + n;

  function pickerColumn(count) {
    const col = document.createElement('div');
    col.className = 'wxp-pk-col';
    let html = '<div class="wxp-pk-pad"></div>';
    for (let i = 0; i < count; i += 1) html += '<div class="wxp-pk-item">' + two(i) + '</div>';
    col.innerHTML = html + '<div class="wxp-pk-pad"></div>';
    return col;
  }

  function openPicker(node) {
    const pk = node.__v.picker || {};
    if (pk.disabled === true || pk.disabled === 'true') return;
    if (pk.mode !== 'time' || host.screen.querySelector('.wxp-pk')) return;
    const m = /^(\d{1,2}):(\d{2})$/.exec(pk.value || '');
    const cur = m ? [Number(m[1]) % 24, Number(m[2]) % 60] : [0, 0];
    const root = document.createElement('div');
    root.className = 'wxp-pk';
    root.innerHTML = '<div class="wxp-pk-mask"></div><div class="wxp-pk-sheet">'
      + '<div class="wxp-pk-bar"><span class="wxp-pk-cancel" role="button">取消</span><span class="wxp-pk-ok" role="button">确定</span></div>'
      + '<div class="wxp-pk-body"><div class="wxp-pk-band"></div></div></div>';
    const body = root.querySelector('.wxp-pk-body');
    const cols = [pickerColumn(24), pickerColumn(60)];
    cols.forEach((c) => body.appendChild(c));
    host.screen.appendChild(root);
    cols.forEach((c, i) => { c.scrollTop = cur[i] * PK_ITEM; });
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('on')));
    const pick = (c, max) => Math.min(max, Math.max(0, Math.round(c.scrollTop / PK_ITEM)));
    let closing = false;
    const close = (ok) => {
      if (closing) return;
      closing = true;
      if (ok) {
        const val = two(pick(cols[0], 23)) + ':' + two(pick(cols[1], 59));
        if (val !== pk.value && node.__v.events.change) fire(node.__v.events.change, 'change', node, null, { value: val });
      }
      root.classList.remove('on');
      setTimeout(() => root.remove(), 260);
    };
    // 面板不属于小程序的画面：点击不往下传给页面
    root.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = e.target;
      if (t.classList.contains('wxp-pk-mask') || t.classList.contains('wxp-pk-cancel')) close(false);
      else if (t.classList.contains('wxp-pk-ok')) close(true);
      else if (t.classList.contains('wxp-pk-item')) {
        const c = t.parentNode;
        const idx = Array.prototype.indexOf.call(c.children, t) - 1;
        c.scrollTo({ top: idx * PK_ITEM, behavior: 'smooth' });
      }
    });
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  function bindScreen() {
    const s = host.screen;
    s.addEventListener('click', (e) => {
      let node = e.target;
      while (node && node !== s) {
        if (node.__v && node.__v.wx === 'picker') {
          openPicker(node);
          break;
        }
        node = node.parentNode;
      }
      bubble('tap', e);
    });
    let pressed = null;
    let timer = null;
    s.addEventListener('pointerdown', (e) => {
      let node = e.target;
      while (node && node !== s) {
        const v = node.__v;
        if (v && v.hover && v.hover !== 'none') {
          pressed = { node, cls: v.hover.split(/\s+/) };
          clearTimeout(timer);
          timer = setTimeout(() => { if (pressed) pressed.node.classList.add.apply(pressed.node.classList, pressed.cls); }, 20);
          return;
        }
        node = node.parentNode;
      }
    });
    const release = () => {
      clearTimeout(timer);
      if (!pressed) return;
      const p = pressed;
      pressed = null;
      p.node.classList.add.apply(p.node.classList, p.cls);
      setTimeout(() => p.node.classList.remove.apply(p.node.classList, p.cls), 120);
    };
    s.addEventListener('pointerup', release);
    s.addEventListener('pointercancel', release);
    s.addEventListener('pointerleave', release);
  }

  // =====================================================================
  // wx
  // =====================================================================
  function screenRect() {
    return host.screen.getBoundingClientRect();
  }

  function selectorQuery(scopeOf) {
    const tasks = [];
    const api = {
      in() { return api; },
      select(sel) {
        const node = {
          boundingClientRect(cb) {
            tasks.push({ sel, kind: 'rect', cb });
            return api;
          },
          fields(opts, cb) {
            tasks.push({ sel, kind: 'fields', opts: opts || {}, cb });
            return api;
          },
          node(cb) {
            tasks.push({ sel, kind: 'fields', opts: { node: true }, cb });
            return api;
          },
        };
        return node;
      },
      selectViewport() {
        return { scrollOffset(cb) { tasks.push({ kind: 'viewport', cb }); return api; } };
      },
      exec(cb) {
        setTimeout(() => {
          const k = host.scale || 1;
          const sr = screenRect();
          const res = tasks.map((t) => {
            if (t.kind === 'viewport') return { scrollTop: 0 };
            const scope = scopeOf();
            const el = scope && scope.querySelector(t.sel);
            let r = null;
            if (el) {
              const b = el.getBoundingClientRect();
              const rect = {
                id: el.id, dataset: (el.__v || {}).dataset || {},
                left: (b.left - sr.left) / k, top: (b.top - sr.top) / k, right: (b.right - sr.left) / k, bottom: (b.bottom - sr.top) / k,
                width: b.width / k, height: b.height / k,
              };
              if (t.kind === 'rect') r = rect;
              else {
                r = {};
                if (t.opts.size) Object.assign(r, { width: rect.width, height: rect.height });
                if (t.opts.rect) Object.assign(r, rect);
                if (t.opts.id) r.id = el.id;
                if (t.opts.node && el.tagName === 'CANVAS') {
                  if (!el.requestAnimationFrame) {
                    el.requestAnimationFrame = (f) => window.requestAnimationFrame(f);
                    el.cancelAnimationFrame = (id) => window.cancelAnimationFrame(id);
                  }
                  r.node = el;
                }
                if (t.opts.computedStyle) {
                  const cs = getComputedStyle(el);
                  t.opts.computedStyle.forEach((name) => { r[name] = cs[name]; });
                }
              }
            }
            if (t.cb) t.cb(r);
            return r;
          });
          if (cb) cb(res);
        }, 0);
        return api;
      },
    };
    return api;
  }

  function windowInfo() {
    return {
      pixelRatio: window.devicePixelRatio || 2,
      screenWidth: SCREEN.width, screenHeight: SCREEN.height,
      windowWidth: SCREEN.width, windowHeight: SCREEN.height,
      statusBarHeight: SCREEN.statusBar,
      safeArea: { left: 0, right: SCREEN.width, top: SCREEN.statusBar, bottom: SCREEN.height - SCREEN.safeBottom, width: SCREEN.width, height: SCREEN.height - SCREEN.statusBar - SCREEN.safeBottom },
      screenTop: 0,
    };
  }

  // 本机存储：localStorage 加前缀（跟同一个网址的其他资料分开）。
  // 浏览器不给用时（隐私设定、data: 网址）改存在记忆体里：照样能展示，关掉网页就没了。
  const backend = (() => {
    try {
      const ls = window.localStorage;
      ls.setItem(STORE_PREFIX + '__probe', '1');
      ls.removeItem(STORE_PREFIX + '__probe');
      return { persistent: true, get: (k) => ls.getItem(k), set: (k, v) => ls.setItem(k, v), remove: (k) => ls.removeItem(k), keys: () => Object.keys(ls) };
    } catch (e) {
      const mem = new Map();
      return { persistent: false, get: (k) => (mem.has(k) ? mem.get(k) : null), set: (k, v) => mem.set(k, String(v)), remove: (k) => mem.delete(k), keys: () => Array.from(mem.keys()) };
    }
  })();
  const storeKeys = () => backend.keys().filter((k) => k.indexOf(STORE_PREFIX) === 0).map((k) => k.slice(STORE_PREFIX.length));
  const fontsLoaded = new Set();

  const wx = {
    getStorageSync(k) {
      const raw = backend.get(STORE_PREFIX + k);
      if (raw === null) return '';
      try { return JSON.parse(raw); } catch (e) { return ''; }
    },
    setStorageSync(k, v) { backend.set(STORE_PREFIX + k, JSON.stringify(v)); },
    removeStorageSync(k) { backend.remove(STORE_PREFIX + k); },
    clearStorageSync() { storeKeys().forEach((k) => backend.remove(STORE_PREFIX + k)); },
    getStorageInfoSync() { return { keys: storeKeys(), currentSize: 0, limitSize: 10240 }; },
    getWindowInfo: windowInfo,
    getSystemInfoSync() { return Object.assign(windowInfo(), { SDKVersion: '3.9.0', platform: 'devtools', system: 'Web Preview', brand: 'browser', model: 'iPhone 13' }); },
    getAppBaseInfo() { return { SDKVersion: '3.9.0', language: 'zh_CN', theme: 'light' }; },
    getAccountInfoSync() { return { miniProgram: { appId: 'web-preview', envVersion: 'develop', version: '' } }; },
    getMenuButtonBoundingClientRect() { return Object.assign({}, MENU); },
    navigateTo: router.navigateTo,
    redirectTo: router.redirectTo,
    navigateBack: router.navigateBack,
    switchTab: router.switchTab,
    reLaunch: router.reLaunch,
    createSelectorQuery() { return selectorQuery(() => (top() ? top().__container : host.screen)); },
    pageScrollTo(o) {
      const p = top();
      if (p) p.__container.scrollTop = (o && o.scrollTop) || 0;
      done(o);
    },
    loadFontFace(o) {
      // 重新启动（WXP.restart）时 app.js 会再载一次字体：同一个字体、同一个粗细只加一次
      const fkey = o.family + '|' + ((o.desc && o.desc.weight) || '') + '|' + String(o.source).length;
      if (fontsLoaded.has(fkey)) {
        if (o.success) o.success({ status: 'loaded' });
        if (o.complete) o.complete({});
        return;
      }
      try {
        const ff = new FontFace(o.family, o.source, o.desc || {});
        ff.load().then((f) => {
          fontsLoaded.add(fkey);
          document.fonts.add(f);
          if (o.success) o.success({ status: 'loaded' });
          if (o.complete) o.complete({});
        }, (err) => {
          if (o.fail) o.fail({ errMsg: String(err) });
          if (o.complete) o.complete({});
        });
      } catch (e) {
        if (o.fail) o.fail({ errMsg: String(e) });
      }
    },
    setClipboardData(o) {
      const ok = () => done(o);
      if (navigator.clipboard) navigator.clipboard.writeText(o.data).then(ok, ok);
      else ok();
    },
    requestSubscribeMessage(o) {
      const r = { errMsg: 'requestSubscribeMessage:fail 浏览器预览版没有订阅消息' };
      if (o.fail) o.fail(r);
      if (o.complete) o.complete(r);
    },
    setNavigationBarColor(o) { done(o); },
    setNavigationBarTitle(o) { done(o); },
    setBackgroundColor(o) { done(o); },
    setKeepScreenOn(o) { done(o); },
    vibrateShort(o) { done(o); },
    hideHomeButton(o) { done(o); },
    nextTick(f) { Promise.resolve().then(f); },
    getUpdateManager() { return { onCheckForUpdate() {}, onUpdateReady() {}, onUpdateFailed() {}, applyUpdate() {} }; },
    showToast(o) { console.log('[wx.showToast]', o && o.title); done(o); },
    showModal(o) { const ok = window.confirm((o.title || '') + '\n' + (o.content || '')); done(o, { confirm: ok, cancel: !ok }); },
  };

  // =====================================================================
  // 启动
  // =====================================================================
  window.wx = wx;
  window.getApp = () => appDef.inst;
  window.getCurrentPages = () => stack.slice();
  window.App = (def) => { appDef.inst = def; };
  window.Page = (def) => { defs[defining] = def; };
  window.Component = (def) => { defs[defining] = def; };

  function injectStyles() {
    const add = (css, id) => {
      const st = document.createElement('style');
      st.setAttribute('data-wxss', id);
      st.textContent = css;
      document.head.appendChild(st);
    };
    add(B.styles.app, 'app');
    Object.keys(B.styles.comps).forEach((k) => add(B.styles.comps[k], k));
    Object.keys(B.styles.pages).forEach((k) => add(B.styles.pages[k], k));
  }

  function launch() {
    loadMod('app.js');
    const app = appDef.inst || {};
    if (app.onLaunch) app.onLaunch({ path: (B.json.app.pages || [])[0], query: {} });
    router.reLaunch({ url: '/' + (B.json.app.pages || [])[0] });
    if (app.onShow) app.onShow({});
  }

  window.WXP = {
    bundle: B,
    persistent: backend.persistent, // false＝资料只在记忆体里（关掉网页就没了）
    start(opts) {
      host.screen = opts.screen;
      host.overlay = opts.overlay || null;
      host.scale = opts.scale || 1;
      host.onRoute = opts.onRoute;
      injectStyles();
      bindScreen();
      launch();
    },
    // 像把小程序关掉再打开：页面全部卸载、模组重新载入、再跑一次 app.js（存储里的资料不动）
    restart() {
      host.screen.querySelectorAll('.wxp-pk').forEach((n) => n.remove());
      stack.forEach(unloadPage);
      Object.keys(tabPages).forEach((k) => { unloadPage(tabPages[k]); delete tabPages[k]; });
      stack = [];
      Object.keys(modCache).forEach((k) => { delete modCache[k]; });
      Object.keys(defs).forEach((k) => { delete defs[k]; });
      appDef.inst = null;
      launch();
    },
    setScale(k) { host.scale = k; },
    router,
    top,
  };
})();
