// 由五个状态的种子色生成 MD3 色票（SchemeTonalSpot，contrast 0）。第三轮：主题色跟着「今天完成几轮」走（utils/theme.js）。
// 用法：npm run gen:themes
// 输出：
//   tools/md3-stage-schemes.json      浅色＋深色全部角色（参考用）
//   miniprogram/styles/themes.wxss    浅色主题 CSS 变量＋日历格颜色（Phase 01 只做浅色）
//   miniprogram/data/themes.js        导航栏、tabBar 要用的颜色
import { writeFileSync } from 'node:fs';
import {
  Hct, argbFromHex, hexFromArgb, SchemeTonalSpot, SchemeFidelity, MaterialDynamicColors,
} from '@material/material-color-utilities';

// 种子色是建议值（docs/06 §2.3、docs/08）；改这里再重新生成。s1 是第三轮的提案色。
const SEEDS = [
  { id: 's0', name: '土壤棕（0 轮）', hex: '#8B5A2B' },
  { id: 's1', name: '麦秆金（1 轮，提案）', hex: '#8C6A27' },
  { id: 's2', name: '新芽黄绿（2 轮）', hex: '#807A35' },
  { id: 's3', name: '温暖绿（3 轮）', hex: '#5B8C32' },
  { id: 's4', name: '薄荷绿（3 轮且熬夜）', hex: '#3EB489' },
];

// 第五轮（docs/10）：开场的四种状态色。用 SchemeFidelity（primary-container 就是种子色本身，保留辨识度）；
// 黄绿、茶棕和首页同一个种子色（s2、s0），黄是新的种子色；一开始是中性灰。SchemeContent 在这四个种子色上的结果相同。
const OOBE_SEEDS = [
  { id: 'gray', name: '中性灰（还没有答案）', hex: '#8C8C8C' },
  { id: 'good', name: '黄绿（习惯良好；同首页 s2 的种子色）', hex: '#807A35' },
  { id: 'watch', name: '黄（值得留意）', hex: '#E5B635' },
  { id: 'risk', name: '茶棕（需要多照顾；同首页 s0 的种子色）', hex: '#8B5A2B' },
];

const ROLES = [
  'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'inversePrimary',
  'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
  'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
  'error', 'onError', 'errorContainer', 'onErrorContainer',
  'background', 'onBackground', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant',
  'surfaceDim', 'surfaceBright', 'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer',
  'surfaceContainerHigh', 'surfaceContainerHighest', 'inverseSurface', 'inverseOnSurface',
  'outline', 'outlineVariant', 'shadow', 'scrim', 'surfaceTint',
];

const kebab = (s) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const mdc = new MaterialDynamicColors();
const out = { generator: '@material/material-color-utilities 0.4.0 SchemeTonalSpot contrast 0', seeds: {} };

for (const s of SEEDS) {
  const hct = Hct.fromInt(argbFromHex(s.hex));
  const entry = { name: s.name, seed: s.hex };
  for (const dark of [false, true]) {
    const scheme = new SchemeTonalSpot(hct, dark, 0.0);
    const roles = {};
    for (const r of ROLES) roles[r] = hexFromArgb(mdc[r]().getArgb(scheme));
    entry[dark ? 'dark' : 'light'] = roles;
  }
  out.seeds[s.id] = entry;
}

out.oobe = { generator: '@material/material-color-utilities 0.4.0 SchemeFidelity contrast 0', seeds: {} };
for (const s of OOBE_SEEDS) {
  const scheme = new SchemeFidelity(Hct.fromInt(argbFromHex(s.hex)), false, 0.0);
  const roles = {};
  for (const r of ROLES) roles[r] = hexFromArgb(mdc[r]().getArgb(scheme));
  out.oobe.seeds[s.id] = { name: s.name, seed: s.hex, light: roles };
}

writeFileSync(new URL('./md3-stage-schemes.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');

let wxss = '/* 由 tools/gen-themes.mjs 生成，勿手改。Phase 01 只做浅色。 */\n';
for (const s of SEEDS) {
  const L = out.seeds[s.id].light;
  wxss += `.tk-theme-${s.id} {\n` + ROLES.map((r) => `  --md-sys-color-${kebab(r)}: ${L[r]};`).join('\n') + '\n}\n';
}
wxss += '\n/* 日历的实心标记：每一天用那天结束时的状态色（primary＋on-primary），不跟当前主题变；0 轮不标 */\n';
for (const s of SEEDS.slice(1)) {
  const L = out.seeds[s.id].light;
  wxss += `.tk-day-${s.id} { --tk-day-fill: ${L.primary}; --tk-day-on: ${L.onPrimary}; }\n`;
}
wxss += '\n/* 开场（OOBE）的状态色：SchemeFidelity；颜色只当暗示，不加文字或分数 */\n';
for (const s of OOBE_SEEDS) {
  const L = out.oobe.seeds[s.id].light;
  wxss += `.tk-oobe-${s.id} {\n` + ROLES.map((r) => `  --md-sys-color-${kebab(r)}: ${L[r]};`).join('\n') + '\n}\n';
}
writeFileSync(new URL('../miniprogram/styles/themes.wxss', import.meta.url), wxss);

const pick = ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer', 'secondaryContainer',
  'onSecondaryContainer', 'surface', 'onSurface', 'onSurfaceVariant', 'surfaceContainer', 'outlineVariant'];
const js = {};
for (const s of SEEDS) {
  js[s.id] = { name: s.name, seed: s.hex };
  for (const r of pick) js[s.id][r] = out.seeds[s.id].light[r];
}
writeFileSync(
  new URL('../miniprogram/data/themes.js', import.meta.url),
  '// 由 tools/gen-themes.mjs 生成，勿手改。\nmodule.exports = ' + JSON.stringify(js, null, 2) + ';\n',
);
console.log('themes generated:', SEEDS.map((s) => s.id).join(', '));
