// Run: node --test prototype/engine.test.js
// Persona checks, safety invariants (fuzzed) and doc ↔ engine consistency.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const TK = require('./engine.js');

const persona = (id) => TK.DEMO_PERSONAS.find((p) => p.id === id).profile;
const ids = (r) => r.items.map((i) => i.id);
const item = (r, id) => r.items.find((i) => i.id === id);

// ---------------------------------------------------------------------------
// Personas
// ---------------------------------------------------------------------------
test('上班族：硬毛牙刷、吃酸後馬上刷、牙縫少清', () => {
  const r = TK.assess(persona('office'));
  assert.equal(r.risks.caries.level, 'high');
  assert.equal(r.risks.perio.level, 'moderate');
  assert.equal(r.risks.erosion.level, 'high');
  assert.equal(r.risks.mucosal.level, 'low');
  for (const id of ['B-FIRM', 'I-DAILY', 'D-ACID-WAIT', 'R-SPIT', 'B-REPLACE', 'P-SENSITIVE-ADD', 'TW-SCALING', 'R-DAY-LUNCH']) {
    assert.ok(ids(r).includes(id), `missing ${id}`);
  }
  assert.equal(r.priorities[0].id, 'I-DAILY');
  assert.match(item(r, 'R-NIGHT-BRUSH').text, /00:30 睡前/);
});

test('2 歲幼兒：無氟牙膏、含奶瓶睡、照顧者有蛀牙', () => {
  const r = TK.assess(persona('toddler'));
  assert.equal(r.risks.caries.level, 'high');
  assert.equal(r.risks.mucosal.level, 'na');
  assert.match(item(r, 'F-AMOUNT').text, /米粒/);
  const top = r.priorities.map((p) => p.id);
  assert.ok(top.includes('F-NONE') && top.includes('D-BOTTLE'), `top3 = ${top}`);
  assert.match(item(r, 'TW-VARNISH').text, /入國小前/);
  assert.ok(ids(r).includes('P-FIRST-VISIT'));
  assert.ok(ids(r).includes('CTX-KIDS-STORAGE'));
  assert.equal(r.coach.technique, 'parent');
});

test('14 歲戴牙套：手搖飲、矯正清潔、含氟漱口水', () => {
  const r = TK.assess(persona('teen'));
  assert.equal(r.risks.caries.level, 'high');
  for (const id of ['T-BRACES', 'I-TOOL-IDB', 'R-DAY-FRINSE', 'B-ELECTRIC-ADD', 'CTX-SPORTS']) assert.ok(ids(r).includes(id), `missing ${id}`);
  assert.match(item(r, 'D-DRINKS').text, /手搖飲/);
  assert.ok(r.priorities.some((p) => p.id === 'T-BRACES'));
});

test('72 歲戴假牙長輩：口乾、牙籤、含酒精漱口水', () => {
  const r = TK.assess(persona('elder'));
  for (const id of ['T-DENTURES', 'M-ALCOHOL-DRY', 'I-TOOTHPICK', 'S-DRY', 'F-ROOT', 'S-SENIOR', 'T-DEXTERITY']) {
    assert.ok(ids(r).includes(id), `missing ${id}`);
  }
  assert.match(item(r, 'TW-SCALING').text, /90 天/);
  assert.ok(r.checklist.some((c) => c.id === 'denture'));
});

test('45 歲吸菸嚼檳榔：黏膜警訊先分流，戒檳榔排第一', () => {
  const r = TK.assess(persona('smoker'));
  assert.deepEqual(r.triage.map((t) => t.id), ['RF-MUCOSA', 'RF-LOOSE']);
  assert.equal(r.risks.mucosal.level, 'high');
  assert.equal(r.risks.perio.level, 'high');
  assert.match(item(r, 'H-TOBACCO').detail, /0800-636363/);
  assert.ok(ids(r).includes('TW-MUCOSA'));
  assert.ok(ids(r).includes('CTX-SHIFT'));
  assert.equal(r.priorities[0].id, 'H-BETEL');
  assert.match(item(r, 'R-NIGHT-BRUSH').text, /主要睡眠前/);
});

test('29 歲孕婦：孕吐酸蝕、狗與木糖醇、健保 90 天洗牙', () => {
  const r = TK.assess(persona('pregnant'));
  assert.equal(r.risks.erosion.level, 'high');
  for (const id of ['S-PREGNANT', 'S-GERD', 'CTX-DOG', 'T-ELECTRIC']) assert.ok(ids(r).includes(id), `missing ${id}`);
  assert.match(item(r, 'TW-SCALING').text, /90 天/);
});

// ---------------------------------------------------------------------------
// Red flags
// ---------------------------------------------------------------------------
test('牙齒脫落：乳牙不放回、換牙期保守、恆牙泡牛奶', () => {
  const at = (age) => TK.assess({ age, redFlags: ['trauma_avulsion'] }).triage.find((t) => t.id === 'RF-AVULSION');
  assert.match(at(4).title, /不要放回/);
  assert.ok(at(4).actions.every((a) => !/輕輕放回/.test(a)));
  assert.ok(at(7).actions.some((a) => /不確定時：不要自行放回/.test(a)));
  const adult = at(12);
  assert.ok(adult.actions.some((a) => /放回原位/.test(a)));
  assert.ok(adult.actions.some((a) => /牛奶/.test(a)));
});

test('急症排在最前面', () => {
  const r = TK.assess({ age: 30, redFlags: ['ulcer_2w', 'severe_pain', 'swelling_fever'] });
  assert.deepEqual(r.triage.map((t) => t.level), ['emergency', 'urgent', 'soon']);
});

// ---------------------------------------------------------------------------
// Converters, coach, normalisation
// ---------------------------------------------------------------------------
test('牙膏標示換算 ppm', () => {
  const near = (v, target) => assert.ok(Math.abs(v - target) <= 5, `${v} ≉ ${target}`);
  near(TK.fluoridePpmFromLabel('NaF', 0.32), 1450);
  near(TK.fluoridePpmFromLabel('NaF', 0.243), 1100);
  near(TK.fluoridePpmFromLabel('SMFP', 0.76), 1000);
  near(TK.fluoridePpmFromLabel('SnF2', 0.454), 1100);
  near(TK.fluoridePpmFromLabel('NaF', 1.1), 4977);
  assert.equal(TK.fluoridePpmFromLabel('NaF', 0), null);
  assert.equal(TK.fluoridePpmFromLabel('XYZ', 0.3), null);
  assert.equal(TK.ppmCategory(800).id, 'low');
  assert.equal(TK.ppmCategory(1450).id, 'standard');
  assert.equal(TK.ppmCategory(5000).id, 'high');
});

test('刷牙教練：恆牙 14 區、幼兒 6 區，都是 2 分鐘', () => {
  const adult = TK.coachConfig({ age: 30 });
  assert.equal(adult.zones.length, 14);
  assert.equal(adult.total, 120);
  const kid = TK.coachConfig({ age: 4 });
  assert.equal(kid.zones.length, 6);
  assert.equal(kid.total, 120);
  assert.equal(TK.coachConfig({ age: 30, brush: 'electric' }).technique, 'electric');
  assert.equal(TK.coachConfig({ age: 80, conditions: ['dentures'], naturalTeeth: false }).technique, 'none');
});

test('不合年齡的答案會被丟掉', () => {
  const p = TK.normalize({ age: 4, conditions: ['pregnant'], tobacco: 'current', interdental: [], symptoms: ['loose'] });
  assert.ok(!p.conditions.includes('pregnant'));
  assert.equal(p.tobacco, 'never');
  assert.deepEqual(p.interdental, ['none']);
  assert.equal(p.interdentalFreq, 'rarely');
  assert.ok(!p.symptoms.includes('loose'));
  assert.equal(TK.normalize({ age: 30, naturalTeeth: false }).naturalTeeth, true);
});

test('香港自來水加氟算保護因子', () => {
  const r = TK.assess({ age: 30, region: 'HK', water: 'tap' });
  assert.ok(r.risks.caries.protective.includes('飲用加氟自來水'));
});

// ---------------------------------------------------------------------------
// Safety invariants over random profiles
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomProfile(rnd) {
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const some = (arr) => arr.filter(() => rnd() < 0.25);
  const p = {};
  for (const [k, vals] of Object.entries(TK.ENUMS)) p[k] = pick(vals);
  for (const [k, vals] of Object.entries(TK.MULTI)) p[k] = some(vals);
  p.age = Math.floor(rnd() * 100);
  p.snacks = Math.floor(rnd() * 4);
  for (const k of ['naturalTeeth', 'brushAfterAcid', 'sipping', 'bottleSleep', 'caregiverCaries']) p[k] = rnd() < 0.5;
  p.wake = '06:30';
  p.sleep = '23:00';
  return p;
}

test('安全不變條件（2000 組隨機答案）', () => {
  const rnd = mulberry32(20261109);
  const emergencyFlags = ['swelling_fever', 'airway', 'trauma_avulsion', 'trauma_other', 'bleeding_uncontrolled'];
  for (let n = 0; n < 2000; n++) {
    const input = randomProfile(rnd);
    const r = TK.assess(input);
    const p = r.profile;
    const has = (id) => r.items.some((i) => i.id === id);
    const ctx = `case ${n}: ${JSON.stringify(input)}`;

    for (const i of r.items) {
      assert.ok(typeof i.text === 'string' && i.text.length > 0, `${ctx} empty text in ${i.id}`);
      for (const s of i.src) assert.ok(TK.SOURCES[s], `${ctx} unknown source ${s} in ${i.id}`);
    }
    for (const d of TK.RISK_DIMS) assert.ok(['low', 'moderate', 'high', 'na'].includes(r.risks[d.id].level), ctx);
    assert.ok(has('W-NOT-DIAGNOSIS'), `${ctx} disclaimer missing`);
    assert.ok(r.priorities.length <= 3, ctx);

    if (p.age < 6) {
      assert.ok(!has('R-DAY-FRINSE') && !has('R-DAY-FRINSE-TIMING'), `${ctx} mouthwash suggested to a child under 6`);
      if (p.mouthwash !== 'none') assert.ok(has('M-UNDER6'), `${ctx} missing M-UNDER6`);
    }
    if (p.age < 10) assert.ok(!has('F-HIGH-SUGGEST') && !has('F-HIGH-RX'), `${ctx} prescription fluoride under 10`);
    if (p.naturalTeeth && p.age < 3) {
      const t = r.items.find((i) => i.id === 'F-AMOUNT').text;
      assert.ok(/米粒/.test(t) && !/豌豆|公分/.test(t), `${ctx} wrong toddler amount`);
    }
    if (p.naturalTeeth && p.age >= 3 && p.age < 6) assert.match(r.items.find((i) => i.id === 'F-AMOUNT').text, /豌豆/, ctx);
    if (p.naturalTeeth && p.paste === 'fhigh' && p.age < 10) assert.ok(has('F-HIGH-CHILD'), ctx);
    if (!p.naturalTeeth) {
      assert.equal(r.sections.interdental.length, 0, `${ctx} interdental advice without natural teeth`);
      assert.ok(!r.items.some((i) => i.id.startsWith('F-')), `${ctx} toothpaste advice without natural teeth`);
    } else {
      assert.equal(r.coach.total, 120, ctx);
    }

    if (p.redFlags.length) assert.ok(r.triage.length > 0, `${ctx} red flag without triage`);
    if (p.redFlags.some((f) => emergencyFlags.includes(f))) assert.equal(r.triage[0].level, 'emergency', ctx);
    for (let k = 1; k < r.triage.length; k++) {
      assert.ok(TK.TRIAGE[r.triage[k - 1].level].rank <= TK.TRIAGE[r.triage[k].level].rank, `${ctx} triage order`);
    }
    if (p.redFlags.includes('trauma_avulsion') && p.age < 6) {
      const t = r.triage.find((x) => x.id === 'RF-AVULSION');
      assert.ok(t.actions.every((a) => !/輕輕放回/.test(a)), `${ctx} told to replant a baby tooth`);
    }
  }
});

// ---------------------------------------------------------------------------
// Every rule id cited in the clinical guidelines exists in the engine
// ---------------------------------------------------------------------------
test('文件引用的規則 ID 都存在於引擎', () => {
  const known = new Set([...TK.ruleIds(), ...TK.triageIds()]);
  const citedIn = (file) => {
    const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', file), 'utf8');
    return new Set([...doc.matchAll(/`([A-Z]{1,6}(?:-[A-Z0-9]+)+)`/g)].map((m) => m[1]));
  };
  const clinical = citedIn('02-clinical-guidelines.md');
  for (const file of ['02-clinical-guidelines.md', '03-engine-and-architecture.md', '04-risk-register.md']) {
    const missing = [...citedIn(file)].filter((id) => !known.has(id));
    assert.deepEqual(missing, [], `${file} cites unknown ids`);
  }
  assert.ok(clinical.size > 50, `only ${clinical.size} ids cited`);
  const dupes = TK.ruleIds().filter((id, i, a) => a.indexOf(id) !== i);
  assert.deepEqual(dupes, []);
});
