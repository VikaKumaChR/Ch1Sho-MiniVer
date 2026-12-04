/*!
 * 齒守 ToothKeeper — rules engine (prototype v0.1)
 *
 * Pure functions: no DOM, no network, no storage. Runs in the browser
 * (window.ToothKeeper) and in Node (require('./engine.js')).
 *
 * Every rule id matches docs/02-clinical-guidelines.md, so a dentist can
 * review and sign off rules one by one. This is health education and habit
 * coaching, NOT a diagnostic device. Content is pending professional review.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ToothKeeper = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ENGINE_VERSION = '0.1.0';
  const CONTENT_VERSION = '2026-11-09';

  // ---------------------------------------------------------------------------
  // Sources (short tag shown in the UI, full citation in the reference list)
  // ---------------------------------------------------------------------------
  const SOURCES = {
    WHO_OH2022: { short: 'WHO 2022', full: 'WHO. Global oral health status report: towards universal health coverage for oral health by 2030 (2022).' },
    WHO_SUGAR: { short: 'WHO 2015', full: 'WHO. Guideline: Sugars intake for adults and children (2015).' },
    WHO_EML: { short: 'WHO EML', full: 'WHO Model List of Essential Medicines, 22nd list (2021)：含氟牙膏列入基本藥物。' },
    ADA: { short: 'ADA', full: 'American Dental Association：MouthHealthy 衛教與 Council on Scientific Affairs 建議。' },
    ADA2014: { short: 'ADA 2014', full: 'ADA Council on Scientific Affairs. Fluoride toothpaste use for young children. JADA 2014;145(2):190-191.' },
    AAPD: { short: 'AAPD', full: 'American Academy of Pediatric Dentistry. Reference Manual：Fluoride therapy、Caries-risk assessment、Periodicity of examination。' },
    DBOH: { short: 'DBOH', full: 'UK OHID. Delivering better oral health: an evidence-based toolkit for prevention（第 4 版，2021，持續更新）。' },
    JP4S: { short: '日本四學會 2023', full: '日本口腔衛生学会・日本小児歯科学会・日本歯科保存学会・日本老年歯科医学会「フッ化物配合歯磨剤の推奨される利用方法」（2023）。' },
    COCH_FTP: { short: 'Cochrane 2019a', full: 'Walsh T, et al. Fluoride toothpastes of different concentrations for preventing dental caries. Cochrane Database Syst Rev 2019;CD007868.' },
    COCH_POWER: { short: 'Cochrane 2014', full: 'Yaacob M, et al. Powered versus manual toothbrushing for oral health. Cochrane Database Syst Rev 2014;CD002281.' },
    COCH_IDC: { short: 'Cochrane 2019b', full: 'Worthington HV, et al. Home use of interdental cleaning devices, in addition to toothbrushing, for preventing and controlling periodontal diseases and dental caries. Cochrane Database Syst Rev 2019;CD012018.' },
    COCH_VARNISH: { short: 'Cochrane 2013', full: 'Marinho VCC, et al. Fluoride varnishes for preventing dental caries in children and adolescents. Cochrane Database Syst Rev 2013;CD002279.' },
    COCH_RINSE: { short: 'Cochrane 2016', full: 'Marinho VCC, et al. Fluoride mouthrinses for preventing dental caries in children and adolescents. Cochrane Database Syst Rev 2016;CD002284.' },
    COCH_SEAL: { short: 'Cochrane 2017', full: 'Ahovuo-Saloranta A, et al. Pit and fissure sealants for preventing dental decay in permanent teeth. Cochrane Database Syst Rev 2017;CD001830.' },
    COCH_RECALL: { short: 'Cochrane 2020', full: 'Fee PA, et al. Recall intervals for oral health in primary care patients. Cochrane Database Syst Rev 2020;CD004346.' },
    COCH_CHX: { short: 'Cochrane 2017b', full: 'James P, et al. Chlorhexidine mouthrinse as an adjunctive treatment for gingival health. Cochrane Database Syst Rev 2017;CD008676.' },
    COCH_DM: { short: 'Cochrane 2022', full: 'Simpson TC, et al. Treatment of periodontitis for glycaemic control in people with diabetes mellitus. Cochrane Database Syst Rev 2022;CD004714.' },
    EFP: { short: 'EFP S3 2020', full: 'Sanz M, et al. Treatment of stage I–III periodontitis — The EFP S3 level clinical practice guideline. J Clin Periodontol 2020;47(S22):4-60.' },
    ACP: { short: 'ACP 2011', full: 'Felton D, et al. Evidence-based guidelines for the care and maintenance of complete dentures. JADA 2011;142(Suppl 1):1S-20S.' },
    IADT: { short: 'IADT 2020', full: 'International Association of Dental Traumatology guidelines for the management of traumatic dental injuries (2020)：恆牙脫落、乳牙外傷。' },
    AHA: { short: 'AHA 2021', full: 'Wilson WR, et al. Prevention of viridans group streptococcal infective endocarditis: a scientific statement from the AHA. Circulation 2021;143:e963-e978.' },
    AAOMS: { short: 'AAOMS 2022', full: 'Ruggiero SL, et al. AAOMS position paper on medication-related osteonecrosis of the jaws — 2022 update. J Oral Maxillofac Surg 2022;80:920-943.' },
    ACOG: { short: 'ACOG', full: 'ACOG Committee Opinion No. 569: Oral health care during pregnancy and through the lifespan (2013, reaffirmed).' },
    AAO: { short: 'AAO', full: 'American Association of Orthodontists：建議 7 歲左右做第一次齒顎矯正評估。' },
    HABIT: { short: '習慣研究', full: 'Lally P, et al. How are habits formed. Eur J Soc Psychol 2010;40:998-1009；Judah G, et al. Forming a flossing habit. Br J Health Psychol 2013;18:338-353.' },
    FLOSS_ORDER: { short: 'Mazhari 2018', full: 'Mazhari F, et al. The effect of toothbrushing and flossing sequence on interdental plaque reduction and fluoride retention. J Periodontol 2018;89:824-832.' },
    BRUSH_METHOD: { short: 'BDJ 2014', full: 'Wainwright J, Sheiham A. An analysis of methods of toothbrushing recommended by dental associations, toothpaste and toothbrush companies and in dental texts. Br Dent J 2014;217:E5.' },
    CHARCOAL: { short: 'JADA 2017', full: 'Brooks JK, et al. Charcoal and charcoal-based dentifrices: a literature review. JADA 2017;148:661-670.' },
    HAP: { short: 'HAp 試驗', full: 'Paszynska E, et al. Sci Rep 2021;11:2650（兒童）；Front Public Health 2023;11:1199728（成人）。' },
    STEPHAN: { short: 'Stephan 曲線', full: 'Stephan RM. Intra-oral hydrogen-ion concentrations associated with dental caries activity. J Dent Res 1944;23:257-266.' },
    WHITFORD: { short: 'Whitford', full: 'Whitford GM. Fluoride in dental products: safety considerations. J Dent Res 1987;66:1056-1060.' },
    CDC_TRAVEL: { short: 'CDC 旅遊', full: 'CDC Yellow Book：Food & water precautions（在用水不安全的地區以安全的水刷牙）。' },
    YONEYAMA: { short: 'Lancet 1999', full: 'Yoneyama T, et al. Oral care and pneumonia. Lancet 1999;354:515.' },
    IARC: { short: 'IARC', full: 'IARC Monographs Vol. 85、100E：檳榔（含或不含菸草）為第一類致癌物。' },
    FDA_XYLITOL: { short: 'FDA', full: 'U.S. FDA：Paws off xylitol — 木糖醇對狗具高度毒性。' },
    JDA_8020: { short: '8020 運動', full: '日本厚生省與日本歯科医師会「8020 運動」（1989）。' },
    TW_HPA: { short: '國健署', full: '衛福部國民健康署：口腔黏膜檢查（破斑硬突腫）、戒菸專線 0800-636363、口腔衛教。' },
    TW_ORAL: { short: '衛福部口腔司', full: '衛福部口腔健康司：兒童塗氟（2026 年 9 月起放寬至入國小前）、國小窩溝封填、國小含氟漱口水。' },
    TW_NHI: { short: '健保', full: '全民健保：牙結石清除一般每半年一次；孕婦、糖尿病、口乾症等高風險者每 90 天一次；牙周病統合照護計畫。' },
  };

  // ---------------------------------------------------------------------------
  // Regions: community water fluoridation (cwf) and the message shown
  // ---------------------------------------------------------------------------
  const REGIONS = {
    TW: { name: '台灣', cwf: 'none', water: '台灣自來水未加氟，含氟牙膏與專業塗氟是主要的氟來源。' },
    HK: { name: '香港', cwf: 'yes', water: '香港自來水已加氟（約 0.5 mg/L），仍需要每天使用含氟牙膏。' },
    SG: { name: '新加坡', cwf: 'yes', water: '新加坡自來水已加氟，仍需要每天使用含氟牙膏。' },
    CN: { name: '中國大陸', cwf: 'none', water: '中國大陸自來水一般未加氟，但部分地區地下水天然含氟偏高；有幼兒時更要控制牙膏用量，並可查詢當地水質。' },
    JP: { name: '日本', cwf: 'none', water: '日本自來水大多未加氟；日本四學會（2023）依年齡建議含氟牙膏的濃度與用量。' },
    US: { name: '美國', cwf: 'varies', water: '美國許多社區自來水加氟（約 0.7 mg/L），但 2025 年起部分州禁止加氟、政策仍在變動；請查當地水公司的年度水質報告。' },
    OTHER: { name: '其他地區', cwf: 'unknown', water: '請查詢當地自來水是否加氟，以及有哪些公共牙科服務。' },
  };

  // ---------------------------------------------------------------------------
  // Profile schema (single source of truth for allowed values)
  // ---------------------------------------------------------------------------
  const ENUMS = {
    subject: ['self', 'child', 'elder'],
    region: Object.keys(REGIONS),
    water: ['tap', 'filtered_ro', 'bottled', 'well', 'unknown'],
    brushDuration: ['lt1', '1to2', '2plus'],
    afterNightBrush: ['nothing', 'sometimes', 'often'],
    lastVisit: ['lt6m', '6to12m', '1to2y', '2plus', 'never'],
    brush: ['manual_soft', 'manual_firm', 'electric'],
    brushAge: ['lt3m', '3to6m', '6plus', 'unknown'],
    paste: ['f1000', 'flow', 'fhigh', 'none', 'unknown'],
    rinse: ['spit', 'small', 'full'],
    interdentalFreq: ['daily', 'weekly', 'rarely'],
    mouthwash: ['none', 'fluoride', 'antiseptic', 'alcohol', 'chx'],
    sweetDrinks: ['rare', 'weekly', 'daily', 'multi'],
    acidic: ['rare', 'daily', 'multi'],
    tobacco: ['never', 'former', 'current'],
    betel: ['never', 'former', 'current'],
    alcohol: ['none', 'social', 'frequent'],
    cavities3y: ['none', 'one', 'multi', 'unknown'],
  };
  const MULTI = {
    conditions: ['pregnant', 'braces', 'aligners', 'implants', 'dentures', 'diabetes', 'dry_mouth', 'gerd_vomiting', 'bruxism',
      'head_neck_radiation', 'antiresorptive', 'anticoagulant', 'heart_prophylaxis', 'limited_dexterity'],
    settings: ['office', 'shift', 'travel', 'outdoor', 'care', 'sports'],
    household: ['young_kids', 'dog'],
    brushTimes: ['wake', 'after_breakfast', 'after_lunch', 'after_dinner', 'bedtime'],
    pasteType: ['whitening', 'sensitive', 'charcoal', 'hap'],
    interdental: ['floss', 'floss_pick', 'idb', 'water_flosser', 'toothpick', 'none'],
    extras: ['tongue', 'end_tuft', 'gum', 'disclosing'],
    symptoms: ['bleeding', 'swollen', 'sensitive', 'bad_breath', 'recession', 'loose', 'cavity', 'white_spots'],
    redFlags: ['swelling_fever', 'airway', 'trauma_avulsion', 'trauma_other', 'bleeding_uncontrolled', 'severe_pain', 'abscess',
      'ulcer_2w', 'patch', 'lump', 'numb'],
  };
  const DEFAULTS = {
    subject: 'self', age: 30, naturalTeeth: true, conditions: [],
    region: 'TW', water: 'tap', settings: [], household: [],
    wake: '07:00', sleep: '23:30', brushTimes: ['wake', 'bedtime'], brushDuration: '1to2',
    afterNightBrush: 'nothing', brushAfterAcid: false, lastVisit: '6to12m',
    brush: 'manual_soft', brushAge: 'lt3m', paste: 'f1000', pasteType: [], rinse: 'small',
    interdental: ['floss'], interdentalFreq: 'weekly', mouthwash: 'none', extras: [],
    snacks: 1, sweetDrinks: 'weekly', sipping: false, acidic: 'rare',
    tobacco: 'never', betel: 'never', alcohol: 'none', bottleSleep: false, caregiverCaries: false,
    symptoms: [], cavities3y: 'none', redFlags: [],
  };

  const toBool = (v) => v === true || v === 'true' || v === 1 || v === '1';
  const clamp = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const isTime = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

  function normalize(input) {
    const src = input || {};
    const p = {};
    for (const k of Object.keys(DEFAULTS)) p[k] = src[k] !== undefined ? src[k] : DEFAULTS[k];
    for (const k of Object.keys(ENUMS)) if (!ENUMS[k].includes(p[k])) p[k] = DEFAULTS[k];
    for (const k of Object.keys(MULTI)) {
      const list = Array.isArray(p[k]) ? p[k] : [];
      p[k] = MULTI[k].filter((v) => list.includes(v)); // known values, canonical order
    }
    p.age = Math.floor(clamp(p.age, 0, 120, DEFAULTS.age));
    p.snacks = Math.round(clamp(p.snacks, 0, 3, DEFAULTS.snacks));
    for (const k of ['naturalTeeth', 'brushAfterAcid', 'sipping', 'bottleSleep', 'caregiverCaries']) p[k] = toBool(p[k]);
    if (!isTime(p.wake)) p.wake = DEFAULTS.wake;
    if (!isTime(p.sleep)) p.sleep = DEFAULTS.sleep;

    // Answers that only make sense for some ages are dropped, not trusted.
    if (p.age >= 2 && !p.conditions.includes('dentures')) p.naturalTeeth = true;
    if (p.age < 10 || p.age > 60) p.conditions = p.conditions.filter((c) => c !== 'pregnant');
    if (p.age < 10) { p.tobacco = 'never'; p.betel = 'never'; p.alcohol = 'none'; }
    if (p.age >= 6) { p.bottleSleep = false; p.caregiverCaries = false; }
    if (p.age < 13) p.symptoms = p.symptoms.filter((s) => s !== 'loose' && s !== 'recession');
    if (p.age >= 13) p.symptoms = p.symptoms.filter((s) => s !== 'white_spots');
    if (p.interdental.length > 1) p.interdental = p.interdental.filter((t) => t !== 'none');
    if (p.interdental.length === 0 || (p.interdental.length === 1 && p.interdental[0] === 'none')) {
      p.interdental = ['none'];
      p.interdentalFreq = 'rarely';
    }
    return p;
  }

  // ---------------------------------------------------------------------------
  // Labels
  // ---------------------------------------------------------------------------
  function ageBand(age) {
    if (age < 3) return 'toddler';
    if (age < 6) return 'preschool';
    if (age < 13) return 'child';
    if (age < 18) return 'teen';
    if (age < 65) return 'adult';
    return 'senior';
  }
  const BAND_LABEL = {
    toddler: '嬰幼兒（0–2 歲）', preschool: '學齡前（3–5 歲）', child: '兒童（6–12 歲）',
    teen: '青少年（13–17 歲）', adult: '成人（18–64 歲）', senior: '長者（65 歲以上）',
  };
  const LEVEL_LABEL = { low: '低', moderate: '中', high: '高', na: '不適用' };
  const RISK_DIMS = [
    { id: 'caries', label: '蛀牙', desc: '牙齒被酸溶解、形成蛀洞的風險' },
    { id: 'perio', label: '牙周', desc: '牙齦發炎、牙齒支持組織被破壞的風險' },
    { id: 'erosion', label: '酸蝕與磨耗', desc: '酸與摩擦造成牙齒表面流失的風險' },
    { id: 'mucosal', label: '口腔黏膜', desc: '與口腔癌相關的風險因子' },
  ];
  const SECTIONS = {
    morning: '早上', day: '白天', bedtime: '睡前',
    technique: '刷牙方法', interdental: '牙縫清潔', tools: '工具與材料', diet: '飲食',
    special: '你的特殊狀況與習慣', periodic: '定期要做的事', resources: '可以使用的公共資源',
    context: '生活情境', warnings: '需要注意的風險',
  };
  const SECTION_ORDER = ['morning', 'day', 'bedtime', 'technique', 'interdental', 'tools', 'diet', 'special', 'periodic', 'resources', 'context', 'warnings'];
  const TRIAGE = {
    emergency: { rank: 0, label: '立即就醫' },
    urgent: { rank: 1, label: '24–48 小時內就診' },
    soon: { rank: 2, label: '2 週內就診' },
  };

  // ---------------------------------------------------------------------------
  // Context
  // ---------------------------------------------------------------------------
  function makeContext(p) {
    const c = {
      p,
      age: p.age,
      band: ageBand(p.age),
      teeth: p.naturalTeeth,
      region: REGIONS[p.region] || REGIONS.OTHER,
      has: (x) => p.conditions.includes(x),
      sym: (x) => p.symptoms.includes(x),
      uses: (x) => p.interdental.includes(x),
      extra: (x) => p.extras.includes(x),
      setting: (x) => p.settings.includes(x),
      home: (x) => p.household.includes(x),
      isElectric: p.brush === 'electric',
      brushesTwice: p.brushTimes.length >= 2,
      brushesAtBedtime: p.brushTimes.includes('bedtime'),
    };
    c.wakeLabel = c.setting('shift') ? '起床後' : `${p.wake} 起床後`;
    c.sleepLabel = c.setting('shift') ? '主要睡眠前' : `${p.sleep} 睡前`;
    c.acidBreakfastHint = p.brushAfterAcid || p.acidic !== 'rare';
    return c;
  }

  // ---------------------------------------------------------------------------
  // Red-flag triage — always rendered before any plan
  // ---------------------------------------------------------------------------
  function avulsion(age) {
    if (age < 6) {
      return {
        id: 'RF-AVULSION', level: 'emergency', title: '乳牙撞掉：不要放回去，儘速就醫',
        actions: ['乳牙「不要」放回牙床，可能傷到底下的恆牙牙胚。', '用乾淨紗布輕壓止血，帶著牙齒儘速就醫檢查。'],
        src: ['IADT'],
      };
    }
    if (age < 9) {
      return {
        id: 'RF-AVULSION', level: 'emergency', title: '牙齒撞掉：立刻就醫',
        actions: [
          '先判斷：恆門牙通常比乳牙大，咬合邊緣有 3 個小鋸齒；孩子若已換過門牙，掉的多半是恆牙。',
          '確定是恆牙：拿牙冠、不碰牙根；髒了用冷的流動清水沖 10 秒內；能放回就輕輕放回並咬住紗布，否則泡在牛奶裡。',
          '不確定時：不要自行放回，把牙齒泡在牛奶裡，立刻就醫讓牙醫判斷。',
        ],
        src: ['IADT'],
      };
    }
    return {
      id: 'RF-AVULSION', level: 'emergency', title: '恆牙撞掉：越快處理越好',
      actions: [
        '拿牙冠（白色咬合部分），不要碰牙根。',
        '髒了就用冷的流動清水沖 10 秒以內，不要刷洗。',
        '能放回原位就輕輕放回，咬住乾淨紗布或手帕固定。',
        '無法放回時，泡在牛奶或生理食鹽水裡；不要用清水保存，也不要用衛生紙包著乾放。',
        '立刻就醫，最好在 60 分鐘內。',
      ],
      src: ['IADT'],
    };
  }

  function triage(p, c) {
    const f = new Set(p.redFlags);
    const out = [];
    if (f.has('swelling_fever') || f.has('airway')) {
      out.push({
        id: 'RF-INFECTION', level: 'emergency',
        title: f.has('airway') ? '吞嚥或呼吸困難：請立即就醫' : '臉頰或頸部腫脹合併發燒：請立即就醫',
        actions: [
          '可能是牙齒感染正在擴散，可能影響呼吸道。呼吸、吞嚥困難或腫脹快速擴大時，直接掛急診或撥 119。',
          '可以在臉頰外側冷敷減輕不適；不要熱敷，也不要自行刺破腫脹處。',
        ],
        src: [],
      });
    }
    if (f.has('trauma_avulsion')) out.push(avulsion(c.age));
    if (f.has('trauma_other')) {
      out.push({
        id: 'RF-TRAUMA', level: 'emergency', title: '牙齒受傷：今天就要就醫',
        actions: ['牙齒斷裂、移位、咬合改變或下巴疼痛，請當天就醫；斷片可以泡在牛奶裡帶去。', '有頭部撞擊、意識改變或嘔吐時，先到急診。'],
        src: ['IADT'],
      });
    }
    if (f.has('bleeding_uncontrolled')) {
      out.push({
        id: 'RF-BLEEDING', level: 'emergency', title: '出血止不住：請就醫',
        actions: ['用乾淨紗布對準出血處咬緊、持續加壓。', '加壓後仍持續出血，或你正在服用抗凝血藥，請立即就醫。'],
        src: [],
      });
    }
    if (f.has('severe_pain')) {
      out.push({
        id: 'RF-PAIN', level: 'urgent', title: '劇烈牙痛：24–48 小時內就診',
        actions: ['可依藥品說明使用一般止痛藥；不要把阿斯匹靈放在牙齦上，會灼傷黏膜。', '出現發燒或臉腫，改為立即就醫。'],
        src: [],
      });
    }
    if (f.has('abscess')) {
      out.push({
        id: 'RF-ABSCESS', level: 'urgent', title: '牙齦膿包：24–48 小時內就診',
        actions: ['膿包代表可能有感染，不要自行擠壓。', '出現發燒或臉腫，改為立即就醫。'],
        src: [],
      });
    }
    if (['ulcer_2w', 'patch', 'lump', 'numb'].some((x) => f.has(x))) {
      const actions = [
        '國健署口訣「破、斑、硬、突、腫」：破皮兩週未癒合、不明白斑或紅斑、黏膜變硬、突起、腫塊，都需要專業檢查。',
        '請到牙科或耳鼻喉科就診；有吸菸或嚼檳榔習慣的人更要儘快。',
      ];
      if (p.region === 'TW') actions.push('台灣 30 歲以上有吸菸或嚼檳榔（含已戒）者，每 2 年可免費檢查一次。');
      out.push({ id: 'RF-MUCOSA', level: 'soon', title: '口腔黏膜變化：2 週內做口腔黏膜檢查', actions, src: ['TW_HPA'] });
    }
    if (c.age >= 13 && c.sym('loose')) {
      out.push({
        id: 'RF-LOOSE', level: 'soon', title: '成人牙齒鬆動：2 週內做牙周檢查',
        actions: ['成人牙齒鬆動或位置改變，常見原因是牙周病進展，越早治療越能保住牙齒。'],
        src: ['EFP'],
      });
    }
    return out.sort((a, b) => TRIAGE[a.level].rank - TRIAGE[b.level].rank);
  }

  // ---------------------------------------------------------------------------
  // Risk tendencies (transparent points; disease indicators override to high)
  // ---------------------------------------------------------------------------
  const NA = (note) => ({ level: 'na', score: 0, indicator: false, drivers: [], protective: [], note: note || '' });

  function scorer() {
    const s = { score: 0, indicator: false, drivers: [], protective: [] };
    return {
      get score() { return s.score; },
      add(pts, label) { s.score += pts; s.drivers.push(label); },
      flag(label) { s.indicator = true; s.drivers.unshift(label); },
      protect(pts, label) { s.score -= pts; s.protective.push(label); },
      done(mod, high) {
        const score = Math.max(0, s.score);
        const level = s.indicator || score >= high ? 'high' : score >= mod ? 'moderate' : 'low';
        return { level, score, indicator: s.indicator, drivers: s.drivers, protective: s.protective, note: '' };
      },
    };
  }

  function cariesRisk(p, c) {
    if (!c.teeth) return NA('沒有自己的牙齒時，以假牙與黏膜照護為主。');
    const r = scorer();
    if (c.sym('cavity')) r.flag('自覺有蛀洞、黑點或常卡食物');
    if (c.age < 13 && c.sym('white_spots')) r.flag('牙齒有白堊色斑點（可能是早期蛀牙）');
    if (p.cavities3y === 'multi') r.flag('近 3 年蛀牙或補牙 2 次以上');
    else if (p.cavities3y === 'one') {
      if (c.age < 6) r.flag('幼兒近 3 年有蛀牙');
      else r.add(2, '近 3 年有蛀牙或補牙');
    }
    if (p.snacks >= 3) r.add(3, '兩餐間含糖 3 次以上／天');
    else if (p.snacks === 2) r.add(1, '兩餐間含糖 2 次／天');
    if (p.sweetDrinks === 'multi') r.add(2, '每天 2 杯以上含糖飲料');
    else if (p.sweetDrinks === 'daily') r.add(1, '每天喝含糖飲料');
    if (p.sipping && p.sweetDrinks !== 'rare') r.add(1, '飲料小口慢喝');
    if (p.paste === 'none') r.add(2, '牙膏不含氟');
    else if (p.paste === 'flow') r.add(2, '牙膏含氟低於 1000 ppm');
    else if (p.paste === 'unknown') r.add(1, '不確定牙膏是否含氟');
    if (!c.brushesTwice) r.add(2, '每天刷牙少於 2 次');
    if (!c.brushesAtBedtime) r.add(1, '睡前沒有刷牙');
    if (p.afterNightBrush === 'often') r.add(1, '睡前刷完常再吃喝');
    if (c.has('dry_mouth')) r.add(2, '口乾');
    if (c.has('head_neck_radiation')) r.add(3, '頭頸部放射治療');
    if (c.has('braces')) r.add(1, '固定式矯正器');
    if (c.age >= 18 && (c.sym('recession') || c.age >= 65)) r.add(1, '牙根暴露（根面蛀牙）');
    if (c.age < 6 && p.bottleSleep) r.add(3, '含奶瓶或邊喝奶邊睡');
    if (c.age < 6 && p.caregiverCaries) r.add(2, '主要照顧者近期有蛀牙');
    if (c.has('limited_dexterity')) r.add(1, '刷牙需要協助');
    if (c.age >= 1 && (p.lastVisit === '2plus' || p.lastVisit === 'never')) r.add(1, '超過 2 年沒看牙');
    if (p.mouthwash === 'fluoride' && c.age >= 6) r.protect(1, '使用含氟漱口水');
    if (c.region.cwf === 'yes' && p.water === 'tap') r.protect(1, '飲用加氟自來水');
    return r.done(2, 5);
  }

  function perioRisk(p, c) {
    if (!c.teeth) return NA('沒有自己的牙齒時，以假牙與黏膜照護為主。');
    const adult = c.age >= 13;
    const r = scorer();
    if (adult && c.sym('loose')) r.flag('成人牙齒鬆動或移位');
    if (c.sym('bleeding')) r.add(2, '刷牙或用牙線時流血');
    if (c.sym('swollen')) r.add(1, '牙齦紅腫');
    if (adult && c.sym('recession')) r.add(1, '牙齦萎縮');
    if (p.tobacco === 'current') r.add(3, '吸菸（含電子菸、加熱菸）');
    else if (p.tobacco === 'former') r.add(1, '曾經吸菸');
    if (p.betel === 'current') r.add(2, '嚼檳榔');
    if (c.has('diabetes')) r.add(2, '糖尿病');
    if (c.has('pregnant')) r.add(1, '懷孕（荷爾蒙使牙齦易發炎）');
    if (adult && p.interdentalFreq === 'rarely') r.add(1, '很少清潔牙縫');
    if (c.has('implants')) r.add(1, '植牙（植牙周圍炎）');
    else if (c.has('braces')) r.add(1, '矯正器（牙菌斑易堆積）');
    if (c.age >= 65) r.add(2, '65 歲以上');
    else if (c.age >= 45) r.add(1, '45 歲以上');
    if (c.age >= 3 && (p.lastVisit === '2plus' || p.lastVisit === 'never')) r.add(1, '超過 2 年沒洗牙');
    if (c.sym('bad_breath')) r.add(1, '持續口臭');
    return r.done(3, 6);
  }

  function erosionRisk(p, c) {
    if (!c.teeth) return NA('沒有自己的牙齒時不適用。');
    const r = scorer();
    if (p.acidic === 'multi') r.add(3, '每天多次酸性飲料');
    else if (p.acidic === 'daily') r.add(2, '每天喝酸性飲料');
    if (p.sipping && (p.acidic !== 'rare' || p.sweetDrinks !== 'rare')) r.add(1, '飲料小口慢喝');
    if (c.has('gerd_vomiting')) r.add(3, '胃酸逆流或常嘔吐');
    if (p.brushAfterAcid) r.add(1, '吃酸後馬上刷牙');
    if (p.brush === 'manual_firm') r.add(2, '中毛或硬毛牙刷');
    if (p.pasteType.includes('charcoal')) r.add(2, '竹炭／活性碳牙膏');
    else if (p.pasteType.includes('whitening')) r.add(1, '美白牙膏（研磨性較高）');
    if (c.has('bruxism')) r.add(2, '磨牙或緊咬');
    if (c.sym('sensitive')) r.add(1, '牙齒敏感');
    if (c.age >= 13 && c.sym('recession')) r.add(1, '牙齦萎縮（牙根暴露）');
    if (c.has('dry_mouth')) r.add(1, '口乾（唾液緩衝不足）');
    return r.done(2, 5);
  }

  function mucosalRisk(p, c) {
    const r = scorer();
    if (['ulcer_2w', 'patch', 'lump', 'numb'].some((x) => p.redFlags.includes(x))) r.flag('口腔黏膜出現警訊');
    if (p.betel === 'current') r.add(4, '嚼檳榔');
    else if (p.betel === 'former') r.add(2, '曾嚼檳榔');
    if (p.tobacco === 'current') r.add(3, '吸菸');
    else if (p.tobacco === 'former') r.add(1, '曾經吸菸');
    if (p.alcohol === 'frequent') r.add(2, '經常飲酒');
    const concurrent = [p.betel === 'current', p.tobacco === 'current', p.alcohol === 'frequent'].filter(Boolean).length;
    if (concurrent >= 2) r.add(2, '多項風險因子並存（風險相乘）');
    if (c.age >= 40 && r.score > 0) r.add(1, '40 歲以上');
    const res = r.done(2, 4);
    if (c.age < 13 && !res.indicator && res.score === 0) return NA('兒童通常沒有相關風險因子。');
    return res;
  }

  function visitInterval(c) {
    if (c.age < 6) return { months: 3, label: '3–6 個月' };
    const special = ['diabetes', 'pregnant', 'braces', 'implants', 'dry_mouth', 'head_neck_radiation'].some((x) => c.has(x)) ||
      c.p.tobacco === 'current' || c.p.betel === 'current';
    const levels = Object.values(c.risks).map((r) => r.level);
    if (special || levels.includes('high')) return { months: 3, label: '3–6 個月' };
    if (levels.includes('moderate')) return { months: 6, label: '6 個月' };
    return { months: 6, label: '6–12 個月' };
  }

  function fluorideAmount(age) {
    if (age < 3) {
      return {
        text: '牙膏：含氟 1000 ppm 以上，用量「米粒大小」（約 0.1 g，1–2 mm）。',
        detail: '由大人刷，刷完把多餘泡沫擦掉或吐掉。避免氟斑牙的方法是控制用量，不是改用低氟牙膏。',
      };
    }
    if (age < 6) {
      return {
        text: '牙膏：含氟 1000 ppm 以上，用量「豌豆大小」（約 0.25 g，約 5 mm）。',
        detail: '教孩子把泡沫吐掉、不要吞，刷完不需要大量漱口。',
      };
    }
    if (age < 9) {
      return {
        text: '牙膏：含氟 1000–1500 ppm，用量約 1–2 公分。',
        detail: '6–8 歲仍需要大人看著，避免吞下；日本四學會（2023）建議 6 歲以上用 1400–1500 ppm、約刷毛全長。',
      };
    }
    return {
      text: '牙膏：含氟 1000–1500 ppm，用量約 1.5–2 公分（覆蓋刷毛）。',
      detail: '日本四學會（2023）建議 6 歲以上到長者都用 1400–1500 ppm。',
    };
  }

  const overdue = (c) => c.age >= 3 && ['1to2y', '2plus', 'never'].includes(c.p.lastVisit);
  const needsIdb = (c) => c.has('braces') || c.has('implants') || c.sym('recession') || c.risks.perio.level === 'high';
  const highScalingGroup = (c) => ['pregnant', 'diabetes', 'dry_mouth', 'head_neck_radiation'].some((x) => c.has(x));

  // ---------------------------------------------------------------------------
  // Rules. Fields: id, section, kind (tools only: keep|change|add|tip),
  // level (warnings/context: info|caution|warning), priority (1 = most
  // important; number or fn returning number|null), when(ctx), text, detail,
  // src. text/detail/src may be functions of ctx.
  // ---------------------------------------------------------------------------
  const RULES = [
    // ----- Daily routine ------------------------------------------------------
    {
      id: 'R-GUM-WIPE', section: 'bedtime', when: (c) => !c.teeth && c.age < 2,
      text: '還沒長牙：每天用乾淨的濕紗布輕擦牙齦，讓寶寶習慣口腔清潔。',
      detail: '長出第一顆牙後，就開始用含氟牙膏刷牙（米粒大小）。', src: ['AAPD'],
    },
    {
      id: 'R-NIGHT-BRUSH', section: 'bedtime', when: (c) => c.teeth,
      priority: (c) => (c.brushesAtBedtime ? null : 1),
      text: (c) => `${c.sleepLabel}：用含氟牙膏刷牙 2 分鐘，這是一天中最重要的一次。`,
      detail: '睡眠時唾液分泌大幅減少，牙齒最缺乏保護；刷完後只喝白開水。', src: ['DBOH', 'WHO_OH2022', 'JP4S'],
    },
    {
      id: 'R-TWICE', section: 'bedtime', priority: 1, when: (c) => c.teeth && !c.brushesTwice && c.brushesAtBedtime,
      text: '在睡前之外，早上再加一次刷牙：每天 2 次是國際指引的基本。', src: ['WHO_OH2022', 'ADA', 'DBOH'],
    },
    {
      id: 'R-MOVE-TO-BEDTIME', section: 'bedtime',
      when: (c) => c.teeth && !c.brushesAtBedtime && c.p.brushTimes.includes('after_dinner'),
      text: '你習慣晚餐後刷牙：把它移到「睡前最後一件事」，或晚餐後刷完就不再吃東西。', src: ['DBOH'],
    },
    {
      id: 'R-NOTHING-AFTER', section: 'bedtime', when: (c) => c.teeth && c.p.afterNightBrush !== 'nothing',
      priority: (c) => (c.p.afterNightBrush === 'often' ? 1 : 3),
      text: '睡前刷完牙之後，只喝白開水。',
      detail: '日本四學會建議刷牙後 1–2 小時內不要飲食，讓氟留在牙面上；真的吃了宵夜，至少再刷一次或用清水漱口。', src: ['JP4S'],
    },
    {
      id: 'R-SPIT', section: 'bedtime', priority: 3, when: (c) => c.teeth && c.p.rinse === 'full',
      text: '刷完把泡沫吐掉就好，不要大口漱好幾次。',
      detail: '大量漱口會把牙膏裡的氟沖掉。不習慣的話，用一小口水（約 5–15 mL）漱一次。', src: ['DBOH', 'JP4S'],
    },
    {
      id: 'R-MORNING-BRUSH', section: 'morning', when: (c) => c.teeth,
      text: (c) => `${c.wakeLabel}：刷牙 2 分鐘（含氟牙膏）。`,
      detail: (c) => (c.acidBreakfastHint
        ? '早餐常有柳橙汁、水果或醋等酸性食物時，建議改在早餐前刷；早餐後才刷的話，先用清水漱口，等 30–60 分鐘。'
        : '早餐前或早餐後刷都可以；剛吃過酸性食物的話，先漱口、等一下再刷。'),
      src: ['DBOH', 'ADA'],
    },
    {
      id: 'R-DAY-LUNCH', section: 'day', when: (c) => c.teeth && c.age >= 6,
      text: (c) => (c.setting('office')
        ? '午餐後不方便刷牙沒關係：用清水漱口，或嚼無糖口香糖約 20 分鐘。'
        : '午餐後能刷就刷；不方便時用清水漱口，或嚼無糖口香糖約 20 分鐘。'),
      detail: '國際指引的最低標準是每天 2 次確實刷牙。口香糖要選無糖的；家裡有狗的話，木糖醇口香糖要收好。', src: ['ADA', 'DBOH'],
    },
    {
      id: 'R-DAY-FRINSE', section: 'day', priority: 3,
      when: (c) => c.teeth && c.age >= 8 && c.p.mouthwash !== 'fluoride' && (c.risks.caries.level === 'high' || c.has('braces')),
      text: '加一次含氟漱口水（0.05% 氟化鈉，每天一次），選在和刷牙不同的時段，例如午餐後。',
      detail: '刷完牙立刻用會沖掉牙膏的氟。8 歲以上、能確實吐掉才使用。', src: ['DBOH', 'COCH_RINSE'],
    },
    {
      id: 'R-DAY-FRINSE-TIMING', section: 'day', when: (c) => c.teeth && c.age >= 6 && c.p.mouthwash === 'fluoride',
      text: '含氟漱口水和刷牙分開時段使用（例如午餐後或放學後），保護就多一次。', src: ['DBOH'],
    },

    // ----- Technique ----------------------------------------------------------
    {
      id: 'T-PARENT-0-2', section: 'technique', when: (c) => c.teeth && c.age < 3,
      text: '由大人幫忙刷：讓孩子躺在你腿上、頭靠向你，一手撐開嘴唇，用嬰幼兒軟毛小牙刷小幅度輕刷。',
      detail: '特別注意上排門牙靠近牙齦的地方，幼兒蛀牙最常從這裡開始。每月做一次「掀唇檢查」：掀起上唇，看門牙近牙齦處有沒有白堊色或褐色斑點。',
      src: ['AAPD', 'DBOH'],
    },
    {
      id: 'T-PARENT-3-5', section: 'technique', when: (c) => c.teeth && c.age >= 3 && c.age < 6,
      text: '孩子先自己刷，大人再幫忙「完成」一次；睡前那次由大人負責。',
      detail: '孩子可以用畫小圓圈的方式（Fones 法）練習；大人從孩子身後或側邊逐顆輕刷。教孩子把泡沫吐掉。', src: ['DBOH', 'AAPD'],
    },
    {
      id: 'T-SUPERVISE-6-8', section: 'technique', when: (c) => c.teeth && c.age >= 6 && c.age < 9,
      text: '大人督導刷牙至少到 7–8 歲，並開始教「貝氏刷牙法」。',
      detail: '6 歲左右長出的第一大臼齒藏在最後面，最容易漏刷；可以用牙菌斑顯示劑，把漏刷的地方變成遊戲。', src: ['DBOH'],
    },
    {
      id: 'T-BASS', section: 'technique', when: (c) => c.teeth && c.age >= 9 && !c.isElectric,
      text: '改良式貝氏刷牙法：刷毛與牙面約 45° 斜向牙齦溝，兩顆兩顆小幅度來回震動約 10 下，再順勢往咬合面撥。',
      detail: '依固定順序刷完外側、內側與咬合面；前牙內側把牙刷直立上下刷。研究顯示各種刷牙法差異不大，關鍵是刷到牙齦溝、每個面都刷到、刷夠久、力道輕。',
      src: ['TW_HPA', 'BRUSH_METHOD'],
    },
    {
      id: 'T-ELECTRIC', section: 'technique', when: (c) => c.teeth && c.age >= 6 && c.isElectric,
      text: '電動牙刷不用自己刷動：刷頭斜 45° 貼著牙齦溝，每顆牙停留約 2 秒，再移到下一顆。',
      detail: '有壓力感應亮燈就放輕力道；一樣依固定順序走過外側、內側與咬合面。', src: ['COCH_POWER'],
    },
    {
      id: 'T-2MIN', section: 'technique', priority: 3, when: (c) => c.teeth && c.p.brushDuration !== '2plus',
      text: '每次刷滿 2 分鐘：用「刷牙教練」計時，它會帶你一區一區刷。', src: ['ADA', 'DBOH'],
    },
    {
      id: 'T-BRACES', section: 'technique', priority: 2, when: (c) => c.teeth && c.has('braces'),
      text: '矯正器：用 V 型矯正牙刷刷托槽上下兩側，單束毛牙刷清托槽周圍，牙間刷穿過弓線下方。',
      detail: '矯正期間是蛀牙（白斑）的高風險期；避免太黏、太硬的食物，可以加用沖牙機。', src: ['DBOH'],
    },
    {
      id: 'T-ALIGNERS', section: 'technique', when: (c) => c.teeth && c.has('aligners'),
      text: '透明牙套：除了白開水，吃喝前都先取下；戴回前先刷牙。',
      detail: '牙套用冷水和軟毛刷清潔，不要用熱水（會變形）。戴著牙套喝含糖或酸性飲料，等於讓牙齒泡在裡面。', src: ['ADA'],
    },
    {
      id: 'T-IMPLANTS', section: 'technique', when: (c) => c.teeth && c.has('implants'),
      text: '植牙周圍：軟毛牙刷加上合適尺寸的牙間刷（優先選包膠鐵絲），或搭配沖牙機。',
      detail: '植牙不會蛀，但會得「植牙周圍炎」，要和真牙一樣每天清潔、定期回診維護。', src: ['EFP'],
    },
    {
      id: 'T-DENTURES', section: 'technique', priority: 2, when: (c) => c.has('dentures'),
      text: '活動假牙：每天取下，用假牙刷搭配假牙清潔劑（或溫和肥皂）刷洗，不要用一般牙膏。',
      detail: '睡前取下，清潔後泡在清水或假牙清潔液中；不要用熱水。剩下的真牙、牙齦和舌頭也要清潔。假牙鬆動或壓痛請回診，不要自己磨。',
      src: ['ACP'],
    },
    {
      id: 'T-DEXTERITY', section: 'technique', when: (c) => c.has('limited_dexterity') || c.setting('care'),
      text: '需要協助刷牙時：讓對方坐穩、頭微微前傾，照顧者站在側後方扶穩頭部。',
      detail: '電動牙刷、加粗握柄、牙線架都能降低難度；有吞嚥困難的人用少量牙膏、少用水，必要時用紗布擦拭。長者做好口腔清潔，可以降低吸入性肺炎的風險。',
      src: ['YONEYAMA', 'DBOH'],
    },
    {
      id: 'T-TONGUE', section: 'technique', when: (c) => c.sym('bad_breath') || c.extra('tongue'),
      text: '清潔舌苔：用舌苔刷由後往前輕刮 3–5 次，不要用力。',
      detail: '口臭常和舌苔有關；清潔後仍持續口臭，可能是牙周病或其他疾病，請檢查。', src: ['ADA'],
    },

    // ----- Interdental --------------------------------------------------------
    {
      id: 'I-KIDS', section: 'interdental', when: (c) => c.teeth && c.age >= 2 && c.age < 10,
      text: '牙齒彼此貼緊的地方（多半是後牙），由大人每天用牙線或牙線棒幫忙清一次。',
      detail: '牙齒一旦相鄰，牙刷就刷不到中間；約 10 歲前多半需要大人協助。', src: ['ADA'],
    },
    {
      id: 'I-DAILY', section: 'interdental', when: (c) => c.teeth && c.age >= 10 && c.p.interdentalFreq !== 'daily',
      priority: (c) => (c.risks.perio.level !== 'low' ? 1 : 2),
      text: '每天清潔牙縫一次：牙刷刷不到牙齒相鄰的面，那裡正是蛀牙和牙周病最常開始的地方。',
      detail: '把它綁在一個固定動作上，例如「睡前刷牙前」。先牙線再刷牙，氟比較容易進到牙縫；先刷再牙線，習慣比較容易養成。選你做得到的那一個，從一個區域開始也好。',
      src: ['COCH_IDC', 'FLOSS_ORDER', 'HABIT'],
    },
    {
      id: 'I-TOOL-IDB', section: 'interdental', when: (c) => c.teeth && c.age >= 10 && needsIdb(c),
      text: '你的狀況優先用牙間刷：選能輕鬆進出、不用硬推的最大尺寸。',
      detail: '每個牙縫大小不同，洗牙時請牙醫或衛生師幫你挑尺寸；尺寸太大硬塞會傷牙齦。', src: ['EFP', 'COCH_IDC'],
    },
    {
      id: 'I-TOOL-FLOSS', section: 'interdental', when: (c) => c.teeth && c.age >= 10 && !needsIdb(c),
      text: '牙縫緊的地方用牙線或牙線棒：把線繞成 C 字形包住牙面，上下刮 3–5 次，兩側都要。',
      detail: '不要用力往下「啪」地壓進牙齦；用牙線棒時，換下一個牙縫前先沖一下。', src: ['ADA'],
    },
    {
      id: 'I-WATER-ONLY', section: 'interdental',
      when: (c) => c.teeth && c.uses('water_flosser') && !c.uses('floss') && !c.uses('floss_pick') && !c.uses('idb'),
      text: '沖牙機適合戴矯正器、植牙、牙橋或手部不便的人；一般人建議再搭配牙線或牙間刷做「刮除」。', src: ['COCH_IDC'],
    },
    {
      id: 'I-DEXTERITY', section: 'interdental', when: (c) => c.teeth && c.age >= 10 && c.has('limited_dexterity'),
      text: '手不方便時，牙線棒、有握柄的牙間刷或沖牙機都比纏繞式牙線容易。', src: ['DBOH'],
    },

    // ----- Tools & materials --------------------------------------------------
    {
      id: 'F-AMOUNT', section: 'tools', kind: 'tip', when: (c) => c.teeth,
      priority: (c) => (c.age < 6 ? 2 : null),
      text: (c) => fluorideAmount(c.age).text, detail: (c) => fluorideAmount(c.age).detail,
      src: (c) => (c.age < 6 ? ['ADA2014', 'AAPD', 'DBOH', 'JP4S'] : ['JP4S', 'DBOH', 'WHO_EML']),
    },
    {
      id: 'F-NONE', section: 'tools', kind: 'change', priority: 1, when: (c) => c.teeth && c.p.paste === 'none',
      text: '改用含氟牙膏。',
      detail: '含氟牙膏是防蛀證據最強、也最便宜的一步，WHO 已列入基本藥物清單。如果你刻意避開氟，請和牙醫討論替代方案；羥基磷灰石牙膏有初步研究支持，但證據仍少於氟化物。',
      src: ['COCH_FTP', 'WHO_EML', 'HAP'],
    },
    {
      id: 'F-LOW', section: 'tools', kind: 'change', priority: 1, when: (c) => c.teeth && c.p.paste === 'flow',
      text: '把低氟（低於 1000 ppm）牙膏換成 1000 ppm 以上。',
      detail: '低於 1000 ppm 的牙膏防蛀效果較弱。保護幼兒的方法是「控制用量」，不是降低濃度。', src: ['COCH_FTP', 'DBOH'],
    },
    {
      id: 'F-UNKNOWN', section: 'tools', kind: 'add', priority: 3, when: (c) => c.teeth && c.p.paste === 'unknown',
      text: '看一下牙膏背面的含氟量。',
      detail: '標示 ppm 最直接；只寫百分比時：氟化鈉 0.32% ≈ 1450 ppm、單氟磷酸鈉 0.76% ≈ 1000 ppm、氟化亞錫 0.454% ≈ 1100 ppm（可用 App 的換算器）。',
      src: ['DBOH'],
    },
    {
      id: 'F-OK-KEEP', section: 'tools', kind: 'keep', when: (c) => c.teeth && c.p.paste === 'f1000',
      text: '含氟 1000–1500 ppm 牙膏，繼續使用。', src: ['COCH_FTP'],
    },
    {
      id: 'F-HIGH-RX', section: 'tools', kind: 'tip', when: (c) => c.teeth && c.p.paste === 'fhigh' && c.age >= 10,
      text: '高濃度含氟牙膏屬於處方用途，請依牙醫指示使用（英國指引：10 歲以上高風險 2800 ppm、16 歲以上 5000 ppm）。', src: ['DBOH'],
    },
    {
      id: 'B-FIRM', section: 'tools', kind: 'change', when: (c) => c.teeth && c.p.brush === 'manual_firm',
      priority: (c) => (c.sym('recession') || c.sym('sensitive') ? 1 : 2),
      text: '換成軟毛牙刷。',
      detail: '中毛、硬毛加上用力橫刷，是牙齦萎縮和牙頸部磨耗的常見原因；力道大約像握筆就夠。', src: ['ADA'],
    },
    {
      id: 'B-SOFT-KEEP', section: 'tools', kind: 'keep', when: (c) => c.teeth && c.p.brush === 'manual_soft',
      text: '軟毛牙刷，繼續使用。', src: ['ADA'],
    },
    {
      id: 'B-ELECTRIC-KEEP', section: 'tools', kind: 'keep', when: (c) => c.teeth && c.isElectric,
      text: '電動牙刷，繼續使用。',
      detail: '研究顯示電動牙刷（特別是旋轉震動式）比手動多減少一些牙菌斑與牙齦炎；重點仍是刷到每個面。', src: ['COCH_POWER'],
    },
    {
      id: 'B-ELECTRIC-ADD', section: 'tools', kind: 'add',
      when: (c) => c.teeth && !c.isElectric && c.age >= 6 && (c.has('braces') || c.has('limited_dexterity') || c.risks.perio.level === 'high'),
      text: '可以考慮電動牙刷。',
      detail: '對戴矯正器、手部不便或牙齦發炎較明顯的人特別有幫助；預算有限時，軟毛手動牙刷刷得確實一樣有效。', src: ['COCH_POWER'],
    },
    {
      id: 'B-REPLACE', section: 'tools', kind: 'change', when: (c) => c.teeth && ['6plus', 'unknown'].includes(c.p.brushAge),
      text: '換新牙刷（或刷頭），之後每 3 個月換一次。',
      detail: '刷毛開花就提早換。ADA 建議每 3–4 個月更換。', src: ['ADA'],
    },
    {
      id: 'B-STORE', section: 'tools', kind: 'tip', when: (c) => c.teeth,
      text: '牙刷用完沖乾淨、刷頭朝上直立風乾；不要加蓋密封，也不要和家人共用。', src: ['ADA'],
    },
    {
      id: 'P-CHARCOAL', section: 'tools', kind: 'change', priority: 2, when: (c) => c.teeth && c.p.pasteType.includes('charcoal'),
      text: '停用竹炭／活性碳牙膏，改回含氟牙膏。',
      detail: '這類牙膏磨耗性可能較高、多數不含氟，目前沒有足夠證據證明安全有效。', src: ['CHARCOAL'],
    },
    {
      id: 'P-SENSITIVE-ADD', section: 'tools', kind: 'add', when: (c) => c.teeth && c.sym('sensitive') && !c.p.pasteType.includes('sensitive'),
      text: '改用抗敏感牙膏（含硝酸鉀、氟化亞錫或精胺酸等）。',
      detail: '要連續用 2–4 週才有感；刷完不要漱口。如果是單顆牙痛、咬合痛或越來越嚴重，可能是蛀牙或裂齒，請看牙。', src: ['ADA'],
    },
    {
      id: 'P-SENSITIVE-KEEP', section: 'tools', kind: 'keep', when: (c) => c.teeth && c.p.pasteType.includes('sensitive'),
      text: '抗敏感牙膏，繼續使用；連用 2–4 週仍沒改善，請看牙。', src: ['ADA'],
    },
    {
      id: 'P-HAP', section: 'tools', kind: 'tip', when: (c) => c.teeth && c.p.pasteType.includes('hap'),
      text: '羥基磷灰石牙膏：有隨機試驗顯示防蛀效果不輸含氟牙膏，但研究仍少；如果它不含氟，其他防蛀習慣要更確實。', src: ['HAP'],
    },
    {
      id: 'I-TOOTHPICK', section: 'tools', kind: 'change', priority: 3, when: (c) => c.teeth && c.uses('toothpick'),
      text: '把牙籤換成牙間刷或牙線。',
      detail: '牙籤容易刺傷牙齦、把食物往牙縫裡推，長期可能讓牙縫變大。', src: ['ADA'],
    },
    {
      id: 'M-ALCOHOL-DRY', section: 'tools', kind: 'change',
      when: (c) => c.p.mouthwash === 'alcohol' && (c.has('dry_mouth') || c.has('head_neck_radiation')),
      text: '把含酒精漱口水換成無酒精配方。', detail: '酒精會讓口乾更明顯。', src: ['ADA'],
    },
    {
      id: 'M-NOT-SUBSTITUTE', section: 'tools', kind: 'tip',
      when: (c) => c.teeth && c.age >= 6 && ['antiseptic', 'alcohol'].includes(c.p.mouthwash) && c.p.interdentalFreq === 'rarely',
      text: '漱口水只是輔助，不能取代刷牙和牙縫清潔。', src: ['COCH_IDC'],
    },

    // ----- Diet ---------------------------------------------------------------
    {
      id: 'D-BOTTLE', section: 'diet', priority: 1, when: (c) => c.age < 6 && c.p.bottleSleep,
      text: '不要讓孩子含著奶瓶（奶、果汁、含糖飲料）睡覺；長牙後的夜間餵食之後，用紗布或牙刷清潔。',
      detail: '持續哺乳本身沒有問題，關鍵是夜間餵食後的清潔；約 1 歲開始練習用杯子喝水。', src: ['AAPD'],
    },
    {
      id: 'D-INFANT', section: 'diet', when: (c) => c.age < 2,
      text: '1 歲以下不喝果汁；滿 6 個月後，兩餐之間最好的飲料是白開水。', src: ['AAPD'],
    },
    {
      id: 'D-SNACKS', section: 'diet', when: (c) => c.teeth && c.p.snacks >= 2,
      priority: (c) => (c.risks.caries.level === 'high' ? 1 : 2),
      text: '把甜食集中在正餐吃，兩餐之間改成無糖點心。',
      detail: '每吃一次糖，牙菌斑會產酸約 20–60 分鐘，所以「次數」比「總量」更傷牙。兩餐之間可以選無糖優格、起司、整顆水果，或堅果（幼兒注意噎到）。',
      src: ['STEPHAN', 'WHO_SUGAR'],
    },
    {
      id: 'D-DRINKS', section: 'diet', when: (c) => c.teeth && ['daily', 'multi'].includes(c.p.sweetDrinks),
      priority: (c) => (c.p.sweetDrinks === 'multi' || c.risks.caries.level === 'high' ? 1 : 2),
      text: (c) => (['TW', 'HK', 'CN'].includes(c.p.region)
        ? '手搖飲改「無糖或微糖」，而且 20 分鐘內喝完，不要一杯陪一整個下午。'
        : '含糖飲料改成無糖；要喝就集中在 20 分鐘內喝完。'),
      detail: '喝完用清水漱口。WHO 建議游離糖低於每日熱量的 10%，最好低於 5%（成人約 25 克），一杯全糖手搖飲就常常超過。',
      src: ['WHO_SUGAR'],
    },
    {
      id: 'D-SIPPING', section: 'diet', when: (c) => c.teeth && c.p.sipping,
      text: '別讓牙齒整段時間泡在飲料裡：含糖或酸的飲料要喝就集中喝完，其他時間喝白開水。', src: ['STEPHAN'],
    },
    {
      id: 'D-ACID', section: 'diet', when: (c) => c.teeth && ['daily', 'multi'].includes(c.p.acidic),
      priority: (c) => (c.risks.erosion.level === 'high' ? 2 : null),
      text: '酸性飲料（含無糖汽水、運動飲料、果汁、檸檬水、水果醋）：用吸管、不要含在嘴裡漱，喝完用清水漱口。', src: ['DBOH'],
    },
    {
      id: 'D-ACID-WAIT', section: 'diet', when: (c) => c.teeth && c.p.brushAfterAcid,
      priority: (c) => (c.risks.erosion.level === 'high' ? 1 : c.risks.erosion.level === 'moderate' ? 2 : 3),
      text: '吃完酸的（水果、果汁、醋、汽水）或嘔吐後，先用清水漱口，等約 30–60 分鐘再刷牙。',
      detail: '酸會暫時軟化牙齒表面，馬上用力刷可能加速磨耗。這項等待建議的研究結果並不一致，重點是不要因此跳過刷牙；早餐有酸性食物時，可以改成早餐前刷。',
      src: ['DBOH', 'ADA'],
    },

    // ----- Special conditions & habits ---------------------------------------
    {
      id: 'H-TOBACCO', section: 'special', priority: 1, when: (c) => c.p.tobacco === 'current',
      text: '戒菸（含電子菸、加熱菸）是對牙周和口腔黏膜最有效的單一行動。',
      detail: (c) => (c.p.region === 'TW'
        ? '台灣免費戒菸專線 0800-636363（週一至週六 9–21 時），也可以到戒菸門診。'
        : '可以尋求當地的戒菸服務或戒菸門診。'),
      src: (c) => (c.p.region === 'TW' ? ['WHO_OH2022', 'TW_HPA'] : ['WHO_OH2022']),
    },
    {
      id: 'H-BETEL', section: 'special', priority: 1, when: (c) => c.p.betel === 'current',
      text: '戒檳榔：檳榔是第一類致癌物，和口腔癌、口腔黏膜下纖維化密切相關。',
      detail: '台灣每年約 8 千人罹患口腔癌，男性患者約 7 成有嚼檳榔習慣（國健署）。', src: ['IARC', 'TW_HPA'],
    },
    {
      id: 'H-ALCOHOL', section: 'special', when: (c) => c.p.alcohol === 'frequent',
      text: '減少飲酒：酒精和菸、檳榔同時存在時，口腔癌風險會相乘。', src: ['WHO_OH2022'],
    },
    {
      id: 'H-BRUXISM', section: 'special', when: (c) => c.has('bruxism'),
      text: '磨牙或緊咬：請牙醫評估是否需要客製咬合板；白天提醒自己「嘴唇閉、牙齒分開、舌頭輕頂上顎」。', src: ['ADA'],
    },
    {
      id: 'S-PREGNANT', section: 'special', priority: 2, when: (c) => c.has('pregnant'),
      text: '懷孕期間看牙和洗牙是安全的，也建議做；孕期牙齦比較容易發炎流血，清潔更要確實。',
      detail: '孕吐後先用清水（或一杯水加一小匙小蘇打）漱口，等 30 分鐘以上再刷牙。', src: ['ACOG'],
    },
    {
      id: 'S-DIABETES', section: 'special', when: (c) => c.has('diabetes'),
      text: '糖尿病和牙周病會互相影響，治療牙周病有助血糖控制。請讓牙醫知道你的糖尿病，並規律回診。', src: ['COCH_DM'],
    },
    {
      id: 'S-DRY', section: 'special', priority: 2, when: (c) => c.has('dry_mouth'),
      text: '口乾：少量多次喝白開水，用無糖口香糖或喉糖刺激唾液，避免含酒精漱口水和睡前含糖飲食。',
      detail: '請醫師檢視是否有藥物造成口乾；口乾會明顯提高蛀牙風險，可以和牙醫討論加強用氟。', src: ['DBOH'],
    },
    {
      id: 'S-RADIATION', section: 'special', priority: 1, when: (c) => c.has('head_neck_radiation'),
      text: '頭頸部放射治療需要醫療團隊制定的專屬口腔照護（例如每日高濃度氟、侵入性治療前評估）；一般建議不足以涵蓋，請以團隊指示為準。',
      src: ['DBOH'],
    },
    {
      id: 'S-ANTIRES', section: 'special', when: (c) => c.has('antiresorptive'),
      text: '使用雙磷酸鹽或 denosumab 等藥物：拔牙、植牙前一定要告訴牙醫（顎骨壞死風險），不要自行停藥。', src: ['AAOMS'],
    },
    {
      id: 'S-ANTICOAG', section: 'special', when: (c) => c.has('anticoagulant'),
      text: '服用抗凝血或抗血小板藥：看牙前告訴牙醫，不要自行停藥；刷牙流血仍可能是牙齦發炎，需要檢查。', src: ['ADA'],
    },
    {
      id: 'S-HEART', section: 'special', when: (c) => c.has('heart_prophylaxis'),
      text: '人工瓣膜或曾患感染性心內膜炎：部分牙科治療前可能需要預防性抗生素，由醫師和牙醫判斷，請主動告知。', src: ['AHA'],
    },
    {
      id: 'S-GERD', section: 'special', when: (c) => c.has('gerd_vomiting'),
      text: '胃酸逆流或常嘔吐：胃酸會溶蝕牙齒。發作後先用清水漱口，不要馬上刷牙，並就醫處理原因。',
      detail: '如果嘔吐和飲食或情緒困擾有關，可以找信任的醫師或專業人員聊聊。', src: ['DBOH'],
    },
    {
      id: 'S-SENIOR', section: 'special', when: (c) => c.age >= 65,
      text: '長者重點：根面蛀牙、口乾和假牙問題會增加；目標是「8020」，80 歲仍保有 20 顆自己的牙。',
      detail: '咀嚼、吞嚥或說話變吃力（口腔衰弱），也可以請牙醫評估。', src: ['JDA_8020', 'WHO_OH2022'],
    },
    {
      id: 'F-HIGH-SUGGEST', section: 'special',
      when: (c) => c.teeth && c.age >= 10 && c.p.paste !== 'fhigh' && c.risks.caries.level === 'high',
      text: '蛀牙風險偏高：可以和牙醫討論處方高濃度含氟牙膏（依當地可取得性）或更密集的專業塗氟。', src: ['DBOH'],
    },
    {
      id: 'F-ROOT', section: 'special', when: (c) => c.teeth && c.age >= 18 && (c.age >= 65 || c.sym('recession')),
      text: '牙根暴露的地方比琺瑯質更容易蛀：確實用含氟牙膏刷到牙齦邊緣；口乾或高風險時，和牙醫討論加強用氟。', src: ['DBOH'],
    },

    // ----- Periodic -----------------------------------------------------------
    {
      id: 'P-FIRST-VISIT', section: 'periodic', priority: 2, when: (c) => c.age < 3 && c.p.lastVisit === 'never',
      text: '安排第一次看牙：長出第一顆牙後 6 個月內，最晚 1 歲。', src: ['AAPD', 'ADA'],
    },
    {
      id: 'P-VISIT', section: 'periodic', when: () => true,
      priority: (c) => (overdue(c) ? 2 : null),
      text: (c) => (overdue(c) ? '先預約一次牙科檢查與洗牙。' : '') + `和牙醫討論的回診間隔：每 ${visitInterval(c).label}。`,
      detail: '研究顯示回診間隔應依個人風險決定；牙醫檢查後設定的間隔，優先於 App 的估計。', src: ['COCH_RECALL', 'AAPD'],
    },
    { id: 'P-BRUSH', section: 'periodic', when: (c) => c.teeth, text: '每 3 個月更換牙刷或刷頭。', src: ['ADA'] },
    {
      id: 'P-VARNISH', section: 'periodic', when: (c) => c.teeth && c.age < 18,
      text: (c) => (c.age < 6 || c.risks.caries.level !== 'low' ? '每半年專業塗氟一次（高風險可以更頻繁）。' : '回診時請牙醫評估是否需要塗氟。'),
      src: ['COCH_VARNISH', 'DBOH'],
    },
    {
      id: 'P-SEALANT', section: 'periodic', when: (c) => c.teeth && c.age >= 5 && c.age <= 15,
      text: '第一大臼齒（約 6 歲）和第二大臼齒（約 12 歲）長出後，詢問「窩溝封填」。', src: ['COCH_SEAL'],
    },
    {
      id: 'P-ORTHO', section: 'periodic', when: (c) => c.teeth && c.age >= 6 && c.age <= 8,
      text: '7 歲左右可以做第一次齒列咬合評估。', src: ['AAO'],
    },
    {
      id: 'P-WISDOM', section: 'periodic', when: (c) => c.teeth && c.age >= 16 && c.age <= 25,
      text: '智齒常在 17–25 歲之間長出，回診時請牙醫一併評估。', src: ['ADA'],
    },
    {
      id: 'P-IMPLANT', section: 'periodic', when: (c) => c.has('implants'),
      text: '植牙定期回診維護（依牙醫建議，常見每 3–6 個月）。', src: ['EFP'],
    },
    {
      id: 'P-DENTURE', section: 'periodic', when: (c) => c.has('dentures'),
      text: '每年檢查假牙和口腔黏膜；假牙鬆動、壓痛或破損就回診。', src: ['ACP'],
    },
    {
      id: 'P-REASSESS', section: 'periodic', when: () => true,
      text: '每 3 個月回來重新評估一次，看看流血、敏感等狀況有沒有改善。', src: ['HABIT'],
    },

    // ----- Taiwan public resources (verified 2026-11) --------------------------
    {
      id: 'TW-VARNISH', section: 'resources', when: (c) => c.p.region === 'TW' && c.teeth && c.age < 12,
      text: (c) => (c.age < 7
        ? '兒童免費塗氟：0 歲至入國小前（入學當年 8/31 止）每半年一次，2026 年 9 月起放寬。'
        : '低收入戶、身心障礙、原住民族地區、偏遠及離島地區的兒童，未滿 12 歲可每 3 個月免費塗氟一次。'),
      detail: (c) => (c.age < 7
        ? '低收入戶、身心障礙、原住民族地區、偏遠及離島地區兒童，未滿 12 歲可每 3 個月一次。帶健保卡到牙科或兒科院所。'
        : '帶健保卡到牙科院所。'),
      src: ['TW_ORAL'],
    },
    {
      id: 'TW-SEALANT', section: 'resources', when: (c) => c.p.region === 'TW' && c.teeth && c.age >= 6 && c.age <= 9,
      text: '國小一、二年級學童可以免費做第一大臼齒（16、26、36、46）窩溝封填。',
      detail: '由學校巡迴或特約院所辦理，帶健保卡。', src: ['TW_ORAL'],
    },
    {
      id: 'TW-SCHOOL-RINSE', section: 'resources', when: (c) => c.p.region === 'TW' && c.teeth && c.age >= 6 && c.age <= 12,
      text: '國小每週一次在校含氟漱口水（需要家長同意），記得讓孩子參加。', src: ['TW_ORAL'],
    },
    {
      id: 'TW-SCALING', section: 'resources', when: (c) => c.p.region === 'TW' && c.teeth && c.age >= 12,
      text: (c) => (highScalingGroup(c)
        ? '健保洗牙：你屬於可以每 90 天洗牙一次的族群（懷孕、糖尿病、口乾症、惡性腫瘤等）。'
        : '健保洗牙：一般民眾每半年一次（年齡等細節以健保署公告為準）。'),
      detail: '洗牙時可以請牙醫或衛生師示範刷牙方法，並幫你挑牙間刷尺寸。', src: ['TW_NHI'],
    },
    {
      id: 'TW-MUCOSA', section: 'resources',
      when: (c) => c.p.region === 'TW' && ((c.age >= 30 && (c.p.betel !== 'never' || c.p.tobacco !== 'never')) || (c.age >= 18 && c.age < 30 && c.p.betel !== 'never')),
      priority: (c) => (c.p.betel === 'current' || c.p.tobacco === 'current' ? 2 : null),
      text: (c) => (c.age >= 30
        ? '你符合免費口腔黏膜檢查：30 歲以上有吸菸或嚼檳榔（含已戒）者，每 2 年一次。'
        : '18–29 歲有嚼檳榔（含已戒）的原住民族朋友，可以每 2 年免費做一次口腔黏膜檢查。'),
      detail: '帶健保卡到牙科或耳鼻喉科。記住「破、斑、硬、突、腫」：破皮兩週未癒合、白斑紅斑、黏膜變硬、突起、腫塊，要儘速就醫。', src: ['TW_HPA'],
    },
    {
      id: 'TW-PERIO', section: 'resources', when: (c) => c.p.region === 'TW' && c.teeth && c.age >= 18 && c.risks.perio.level === 'high',
      text: '如果經牙醫診斷為牙周病，可以詢問健保「牙周病統合照護計畫」的分階段治療（條件以健保署公告為準）。', src: ['TW_NHI'],
    },

    // ----- Context (environment) ---------------------------------------------
    { id: 'REGION-WATER', section: 'context', when: () => true, text: (c) => c.region.water, src: ['WHO_OH2022'] },
    {
      id: 'WATER-WELL', section: 'context', when: (c) => c.p.water === 'well',
      text: '井水或山泉水的含氟量差異很大，可能偏低也可能偏高；家裡有幼兒的話可以考慮檢測。', src: ['WHO_OH2022'],
    },
    {
      id: 'WATER-RO', section: 'context', when: (c) => c.p.water === 'filtered_ro' && c.region.cwf !== 'none',
      text: 'RO 逆滲透會去除水中大部分的氟；在有加氟的地區，等於少了自來水氟的保護。', src: ['ADA'],
    },
    {
      id: 'CTX-SHIFT', section: 'context', when: (c) => c.setting('shift') && c.teeth,
      text: '輪班：把「主要睡眠前」當作你的睡前刷牙，不管那是早上 8 點還是晚上 11 點。',
      detail: '夜班的點心和飲料盡量一次吃完，避免整個班次都在小口吃喝。', src: ['DBOH'],
    },
    {
      id: 'CTX-TRAVEL', section: 'context', when: (c) => c.setting('travel'),
      text: '旅行：準備隨身組（牙刷、牙膏、牙線或牙間刷）；跨時區時以當地的睡前為準。',
      detail: '在自來水不安全的地區，用瓶裝水或煮沸過的水刷牙。', src: ['CDC_TRAVEL'],
    },
    {
      id: 'CTX-OUTDOOR', section: 'context', when: (c) => c.setting('outdoor'),
      text: '缺水的環境：一小口水就能刷牙，刷完吐掉即可；牙刷放透氣盒保持乾燥。', src: ['DBOH'],
    },
    {
      id: 'CTX-SPORTS', section: 'context', when: (c) => c.setting('sports'),
      text: '打球或接觸性運動時戴護齒套。', detail: '牙齒被撞掉時，依「警訊」的處理方式，並儘快就醫。', src: ['IADT'],
    },
    {
      id: 'CTX-DOG', section: 'context', level: 'caution', when: (c) => c.home('dog'),
      text: '木糖醇對狗有劇毒：木糖醇口香糖、牙膏、喉糖放在狗拿不到的地方；不要用人用牙膏幫狗刷牙。', src: ['FDA_XYLITOL'],
    },
    {
      id: 'CTX-KIDS-STORAGE', section: 'context', level: 'caution', when: (c) => c.home('young_kids') || c.age < 6,
      text: '含氟牙膏、漱口水放在孩子拿不到的地方；孩子如果大量吞食，請立即就醫或撥 119 詢問。',
      detail: '氟的毒性和「體重 × 吞下量」有關：一條 100 g、1450 ppm 的牙膏約含 145 mg 氟，10 公斤的幼兒吞下約 1/3 條就可能需要處理。',
      src: ['WHITFORD'],
    },

    // ----- Warnings -----------------------------------------------------------
    {
      id: 'W-CAVITY', section: 'warnings', level: 'warning', priority: 1, when: (c) => c.teeth && c.sym('cavity'),
      text: '你看到疑似蛀洞或黑點：蛀牙不會自己好，請預約檢查，越早處理越簡單。', src: ['ADA'],
    },
    {
      id: 'W-WHITESPOT', section: 'warnings', level: 'warning', priority: 1, when: (c) => c.teeth && c.age < 13 && c.sym('white_spots'),
      text: '牙齒上的白堊色斑點可能是早期蛀牙，這個階段還有機會逆轉：請儘快給牙醫看。', src: ['AAPD', 'COCH_VARNISH'],
    },
    {
      id: 'M-UNDER6', section: 'warnings', level: 'warning', priority: 1, when: (c) => c.age < 6 && c.p.mouthwash !== 'none',
      text: '6 歲以下不建議使用任何漱口水（容易吞下），請停用。', src: ['DBOH', 'ADA'],
    },
    {
      id: 'F-HIGH-CHILD', section: 'warnings', level: 'warning', priority: 1, when: (c) => c.teeth && c.p.paste === 'fhigh' && c.age < 10,
      text: '高濃度含氟牙膏（高於 1500 ppm）不適合 10 歲以下兒童，請停用並詢問牙醫。', src: ['DBOH'],
    },
    {
      id: 'W-BLEEDING', section: 'warnings', level: 'caution', when: (c) => c.teeth && c.sym('bleeding'),
      text: '刷牙流血通常是牙齦發炎的訊號，不要因此避開那一區：用軟毛牙刷輕輕刷、每天清牙縫，多數 1–2 週會改善。',
      detail: '持續超過 2 週、自發性出血，或伴隨牙齒鬆動，請儘快檢查。', src: ['EFP', 'ADA'],
    },
    {
      id: 'M-CHX', section: 'warnings', level: 'caution', when: (c) => c.p.mouthwash === 'chx',
      text: '氯己定（CHX）漱口水是短期用藥，請依牙醫指示的天數使用。',
      detail: '長期使用會造成牙齒染色、味覺改變；和刷牙間隔 30 分鐘以上，因為牙膏成分會降低效果。', src: ['COCH_CHX'],
    },
    {
      id: 'P-WHITENING', section: 'warnings', level: 'caution',
      when: (c) => c.teeth && c.p.pasteType.includes('whitening') && (c.sym('recession') || c.sym('sensitive') || c.risks.erosion.level !== 'low'),
      text: '美白牙膏多靠研磨去除外在染色；牙齦萎縮、敏感或有酸蝕風險時可能更傷，建議改用一般含氟或抗敏感牙膏。',
      detail: '想美白，請先讓牙醫檢查，再選安全的專業方式。', src: ['ADA'],
    },
    {
      id: 'W-NOT-DIAGNOSIS', section: 'warnings', level: 'info', when: () => true,
      text: '這份計畫是根據你的回答估計的「風險傾向」，不是診斷。蛀牙和牙周病早期常沒有症狀，需要牙醫檢查（必要時拍 X 光）才能確認。',
      src: [],
    },
  ];

  // Tie-break among items with the same priority: higher weight first.
  // Kept in one table so a clinical reviewer can adjust the ranking directly.
  const WEIGHTS = {
    'H-BETEL': 10, 'H-TOBACCO': 9, 'S-RADIATION': 9,
    'W-CAVITY': 9, 'W-WHITESPOT': 9, 'M-UNDER6': 9, 'F-HIGH-CHILD': 9,
    'F-NONE': 8, 'D-BOTTLE': 8, 'R-NIGHT-BRUSH': 8, 'F-LOW': 7, 'R-TWICE': 7,
    'I-DAILY': 6,
    'B-FIRM': 5, 'D-DRINKS': 5, 'D-ACID-WAIT': 5, 'D-SNACKS': 4, 'R-NOTHING-AFTER': 4, 'S-PREGNANT': 4,
    'T-BRACES': 3, 'T-DENTURES': 3, 'S-DRY': 3, 'P-VISIT': 3, 'P-FIRST-VISIT': 3, 'TW-MUCOSA': 3,
    'F-AMOUNT': 2, 'D-ACID': 2,
  };

  // Top three: best-ranked items, at most one per section so the list covers
  // different parts of the routine; topped up in rank order if needed.
  function pickPriorities(items) {
    const rank = (a, b) => a.priority - b.priority || b.weight - a.weight || a.order - b.order;
    const candidates = items.filter((i) => i.priority != null).sort(rank);
    const picked = [];
    const sections = new Set();
    for (const i of candidates) {
      if (picked.length === 3) break;
      if (!sections.has(i.section)) { picked.push(i); sections.add(i.section); }
    }
    for (const i of candidates) {
      if (picked.length === 3) break;
      if (!picked.includes(i)) picked.push(i);
    }
    return picked.sort(rank);
  }

  // ---------------------------------------------------------------------------
  // Brushing coach
  // ---------------------------------------------------------------------------
  const Z = (id, arch, sector, band, label, fdi, sec, frontInner) => ({ id, arch, sector, band, label, fdi, sec, frontInner: !!frontInner });
  const ZONES_PERMANENT = [
    Z('UR-o', 'upper', 'right', 'outer', '右上・外側', '14–17', 8),
    Z('UA-o', 'upper', 'front', 'outer', '上前牙・外側', '13–23', 8),
    Z('UL-o', 'upper', 'left', 'outer', '左上・外側', '24–27', 8),
    Z('UL-i', 'upper', 'left', 'inner', '左上・內側', '24–27', 8),
    Z('UA-i', 'upper', 'front', 'inner', '上前牙・內側', '13–23', 8, true),
    Z('UR-i', 'upper', 'right', 'inner', '右上・內側', '14–17', 8),
    Z('LR-o', 'lower', 'right', 'outer', '右下・外側', '44–47', 8),
    Z('LA-o', 'lower', 'front', 'outer', '下前牙・外側', '33–43', 8),
    Z('LL-o', 'lower', 'left', 'outer', '左下・外側', '34–37', 8),
    Z('LL-i', 'lower', 'left', 'inner', '左下・內側', '34–37', 8),
    Z('LA-i', 'lower', 'front', 'inner', '下前牙・內側', '33–43', 8, true),
    Z('LR-i', 'lower', 'right', 'inner', '右下・內側', '44–47', 8),
    Z('U-occ', 'upper', 'all', 'occlusal', '上排・咬合面', '17–27', 12),
    Z('L-occ', 'lower', 'all', 'occlusal', '下排・咬合面', '37–47', 12),
  ];
  const ZONES_PRIMARY = [
    Z('U-o', 'upper', 'all', 'outer', '上排・外側', '55–65', 25),
    Z('U-i', 'upper', 'all', 'inner', '上排・內側', '55–65', 20),
    Z('U-occ', 'upper', 'all', 'occlusal', '上排・咬合面', '55–65', 15),
    Z('L-o', 'lower', 'all', 'outer', '下排・外側', '75–85', 25),
    Z('L-i', 'lower', 'all', 'inner', '下排・內側', '75–85', 20),
    Z('L-occ', 'lower', 'all', 'occlusal', '下排・咬合面', '75–85', 15),
  ];
  const TECHNIQUE_LABEL = { parent: '大人幫刷（幼兒）', bass: '改良式貝氏刷牙法', electric: '電動牙刷', none: '假牙與牙齦清潔' };

  function zoneTip(z, technique) {
    if (technique === 'electric') {
      if (z.band === 'occlusal') return '刷頭平放在咬合面，慢慢前後移動。';
      if (z.frontInner) return '刷頭直立，逐顆停留約 2 秒。';
      return '刷頭 45° 對準牙齦溝，每顆停 2 秒再移動，不用自己刷動。';
    }
    if (technique === 'parent') {
      if (z.band === 'occlusal') return '輕輕前後刷咬合面的溝。';
      if (z.band === 'outer') return '撐開嘴唇，小幅度輕刷，靠近牙齦的地方多刷幾下。';
      return '用刷頭前端輕刷內側。';
    }
    if (z.band === 'occlusal') return '刷毛平放在咬合面，前後短距離來回刷溝隙。';
    if (z.frontInner) return '牙刷直立，用刷頭前端由牙齦往咬合面上下刷。';
    return '刷毛 45° 斜向牙齦溝，兩顆一組小幅震動約 10 下，再往咬合面撥。';
  }

  function coachConfig(input) {
    const p = normalize(input);
    if (!p.naturalTeeth) {
      return {
        technique: 'none', techniqueLabel: TECHNIQUE_LABEL.none, total: 0, zones: [],
        steps: p.age < 2
          ? ['用乾淨的濕紗布繞在手指上。', '輕擦上下牙齦，每次約 30 秒。', '長出第一顆牙後，改用含氟牙膏（米粒大小）刷牙。']
          : ['取下假牙，在裝了水的洗手台上方，用假牙刷和假牙清潔劑刷洗。', '用軟毛牙刷或紗布輕刷牙齦、上顎與舌頭。', '睡前把假牙泡在清水或清潔液中，不用熱水。'],
      };
    }
    const technique = p.age < 6 ? 'parent' : p.brush === 'electric' ? 'electric' : 'bass';
    const base = p.age < 6 ? ZONES_PRIMARY : ZONES_PERMANENT;
    const zones = base.map((z) => Object.assign({}, z, { tip: zoneTip(z, technique) }));
    return { technique, techniqueLabel: TECHNIQUE_LABEL[technique], total: zones.reduce((s, z) => s + z.sec, 0), zones, steps: [] };
  }

  // ---------------------------------------------------------------------------
  // Toothpaste label converter
  // ---------------------------------------------------------------------------
  const F_COMPOUNDS = {
    NaF: { name: '氟化鈉 NaF', fraction: 18.998 / 41.988 },
    SMFP: { name: '單氟磷酸鈉 SMFP', fraction: 18.998 / 143.95 },
    SnF2: { name: '氟化亞錫 SnF₂', fraction: (2 * 18.998) / 156.71 },
  };
  function fluoridePpmFromLabel(compound, percent) {
    const c = F_COMPOUNDS[compound];
    const pct = Number(percent);
    if (!c || !Number.isFinite(pct) || pct <= 0 || pct > 5) return null;
    return Math.round(pct * 10000 * c.fraction);
  }
  function ppmCategory(ppm) {
    if (!(ppm > 0)) return null;
    if (ppm < 1000) return { id: 'low', label: '低於 1000 ppm：防蛀效果較弱，不建議當主要牙膏' };
    if (ppm <= 1500) return { id: 'standard', label: '1000–1500 ppm：一般建議範圍' };
    return { id: 'high', label: '高於 1500 ppm：處方濃度，依牙醫指示使用' };
  }

  // ---------------------------------------------------------------------------
  // Assessment
  // ---------------------------------------------------------------------------
  const resolve = (v, c) => (typeof v === 'function' ? v(c) : v);

  function buildChecklist(c, items) {
    const list = [];
    if (!c.teeth && c.age < 2) list.push({ id: 'gums', label: '擦拭牙齦' });
    if (c.teeth) {
      list.push({ id: 'am', label: '早上刷牙' });
      list.push({ id: 'pm', label: '睡前刷牙', key: true });
    }
    if (c.teeth && c.age >= 2) list.push({ id: 'floss', label: c.age < 10 ? '大人幫忙清牙縫' : '清潔牙縫' });
    if (items.some((i) => i.id === 'R-DAY-FRINSE' || i.id === 'R-DAY-FRINSE-TIMING')) list.push({ id: 'frinse', label: '含氟漱口水' });
    if (c.has('dentures')) list.push({ id: 'denture', label: '假牙清潔、睡前取下' });
    if (c.teeth && c.p.afterNightBrush !== 'nothing') list.push({ id: 'nosnack', label: '刷完後不再吃喝' });
    return list;
  }

  function assess(input) {
    const p = normalize(input);
    const c = makeContext(p);
    c.risks = { caries: cariesRisk(p, c), perio: perioRisk(p, c), erosion: erosionRisk(p, c), mucosal: mucosalRisk(p, c) };
    if (c.age < 13 && c.risks.perio.level !== 'na') c.risks.perio.label = '牙齦';

    const items = [];
    RULES.forEach((r, order) => {
      if (!r.when(c)) return;
      const priority = resolve(r.priority, c);
      items.push({
        id: r.id, section: r.section, kind: r.kind || null, level: r.level || null,
        priority: Number.isFinite(priority) ? priority : null, weight: WEIGHTS[r.id] || 0, order,
        text: resolve(r.text, c), detail: resolve(r.detail, c) || '', src: resolve(r.src, c) || [],
      });
    });

    const sections = {};
    for (const s of SECTION_ORDER) sections[s] = items.filter((i) => i.section === s);
    const priorities = pickPriorities(items);
    const triageItems = triage(p, c);
    const used = new Set();
    for (const i of items) i.src.forEach((s) => used.add(s));
    for (const t of triageItems) t.src.forEach((s) => used.add(s));

    return {
      engineVersion: ENGINE_VERSION,
      contentVersion: CONTENT_VERSION,
      profile: p,
      band: c.band,
      bandLabel: BAND_LABEL[c.band],
      triage: triageItems,
      risks: c.risks,
      visit: visitInterval(c),
      priorities,
      items,
      sections,
      checklist: buildChecklist(c, items),
      coach: coachConfig(p),
      sources: [...used].filter((id) => SOURCES[id]).map((id) => Object.assign({ id }, SOURCES[id])),
    };
  }

  // ---------------------------------------------------------------------------
  // Demo personas (marked as examples in the UI; also used by the tests)
  // ---------------------------------------------------------------------------
  const DEMO_PERSONAS = [
    {
      id: 'office', label: '上班族・32 歲',
      profile: {
        subject: 'self', age: 32, region: 'TW', settings: ['office'], wake: '07:30', sleep: '00:30',
        brushTimes: ['after_breakfast', 'bedtime'], brushDuration: 'lt1', afterNightBrush: 'sometimes', brushAfterAcid: true,
        lastVisit: '1to2y', brush: 'manual_firm', brushAge: '6plus', paste: 'f1000', rinse: 'full',
        interdental: ['floss_pick'], interdentalFreq: 'rarely', mouthwash: 'none',
        snacks: 2, sweetDrinks: 'daily', sipping: true, acidic: 'daily', alcohol: 'social',
        symptoms: ['bleeding', 'sensitive'], cavities3y: 'one',
      },
    },
    {
      id: 'toddler', label: '幼兒・2 歲',
      profile: {
        subject: 'child', age: 2, naturalTeeth: true, region: 'TW', household: ['young_kids'],
        wake: '07:00', sleep: '21:00', brushTimes: ['bedtime'], brushDuration: '1to2', lastVisit: 'never',
        brush: 'manual_soft', paste: 'none', rinse: 'small', interdental: ['none'], mouthwash: 'none',
        snacks: 2, sweetDrinks: 'weekly', bottleSleep: true, caregiverCaries: true,
      },
    },
    {
      id: 'teen', label: '戴牙套國中生・14 歲',
      profile: {
        subject: 'child', age: 14, region: 'TW', conditions: ['braces'], settings: ['sports'],
        wake: '06:40', sleep: '23:00', brushTimes: ['wake', 'bedtime'], brushDuration: '1to2', lastVisit: 'lt6m',
        brush: 'manual_soft', paste: 'f1000', interdental: ['floss'], interdentalFreq: 'rarely',
        snacks: 3, sweetDrinks: 'multi', sipping: true, acidic: 'daily', symptoms: ['bleeding', 'swollen'],
      },
    },
    {
      id: 'elder', label: '戴假牙長輩・72 歲',
      profile: {
        subject: 'elder', age: 72, region: 'TW', conditions: ['dentures', 'dry_mouth', 'limited_dexterity'], naturalTeeth: true,
        settings: ['care'], wake: '06:00', sleep: '21:30', brushTimes: ['wake', 'bedtime'], brushDuration: '1to2', lastVisit: '2plus',
        brush: 'manual_firm', brushAge: 'unknown', paste: 'f1000', interdental: ['toothpick'], interdentalFreq: 'daily',
        mouthwash: 'alcohol', snacks: 1, sweetDrinks: 'rare', symptoms: ['recession', 'sensitive'],
      },
    },
    {
      id: 'smoker', label: '吸菸嚼檳榔・45 歲',
      profile: {
        subject: 'self', age: 45, region: 'TW', settings: ['shift'], brushTimes: ['wake'], brushDuration: 'lt1',
        afterNightBrush: 'often', lastVisit: 'never', brush: 'manual_firm', brushAge: 'unknown', paste: 'unknown',
        interdental: ['toothpick'], interdentalFreq: 'rarely', snacks: 1, sweetDrinks: 'daily',
        tobacco: 'current', betel: 'current', alcohol: 'frequent', symptoms: ['bleeding', 'bad_breath', 'loose'], redFlags: ['ulcer_2w'],
      },
    },
    {
      id: 'pregnant', label: '孕婦・29 歲',
      profile: {
        subject: 'self', age: 29, region: 'TW', conditions: ['pregnant', 'gerd_vomiting'], settings: ['office'], household: ['dog'],
        brushTimes: ['wake', 'bedtime'], brushDuration: '2plus', brushAfterAcid: true, lastVisit: '6to12m',
        brush: 'electric', paste: 'f1000', interdental: ['floss'], interdentalFreq: 'daily', extras: ['gum'],
        acidic: 'daily', symptoms: ['bleeding'],
      },
    },
  ];

  return {
    ENGINE_VERSION, CONTENT_VERSION, SOURCES, REGIONS, ENUMS, MULTI, DEFAULTS,
    BAND_LABEL, LEVEL_LABEL, RISK_DIMS, SECTIONS, SECTION_ORDER, TRIAGE, TECHNIQUE_LABEL, F_COMPOUNDS,
    DEMO_PERSONAS,
    ruleIds: () => RULES.map((r) => r.id),
    triageIds: () => ['RF-INFECTION', 'RF-AVULSION', 'RF-TRAUMA', 'RF-BLEEDING', 'RF-PAIN', 'RF-ABSCESS', 'RF-MUCOSA', 'RF-LOOSE'],
    ageBand, normalize, assess, coachConfig, fluoridePpmFromLabel, ppmCategory,
  };
});
