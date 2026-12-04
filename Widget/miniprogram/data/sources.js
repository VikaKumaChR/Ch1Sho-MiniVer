// 健康内容的出处。程序里的每一则健康信息都用这里的 ID（docs/06 §1.3）。
// 摘要是改写，不是原文。

const NHC = {
  org: '国家卫生健康委',
  doc: '2026年全国爱牙日重点人群口腔健康核心信息',
  year: 2026,
  region: '中国大陆',
  url: 'https://www.nhc.gov.cn/ylyjs/gzdt/202609/a5d831441714460fb70d96791abd0553/files/3.2026%E5%B9%B4%E5%85%A8%E5%9B%BD%E7%88%B1%E7%89%99%E6%97%A5%E9%87%8D%E7%82%B9%E4%BA%BA%E7%BE%A4%E5%8F%A3%E8%85%94%E5%81%A5%E5%BA%B7%E6%A0%B8%E5%BF%83%E4%BF%A1%E6%81%AF.pdf',
};

function nhc(part, summary) {
  return Object.assign({ part, summary }, NHC);
}

const SOURCES = {
  'CN-NHC26-1': nhc('一', '每天用含氟牙膏刷牙两次，每次至少两分钟；晚上睡前刷牙更重要'),
  'CN-NHC26-1b': nhc('一', '养成早晚刷牙、饭后漱口、使用牙线或牙间隙刷的习惯'),
  'CN-NHC26-1c': nhc('一', '牙刷每三个月换一次，刷毛变形外翻或倒毛要及时换；一人一刷一口杯'),
  'CN-NHC26-2': nhc('二', '除了刷牙，每天还要用牙线或牙间隙刷清洁牙缝，预防邻面龋'),
  'CN-NHC26-2b': nhc('二', '种植牙、固定假牙要刷牙，并配合牙间隙刷和冲牙器清洁'),
  'CN-NHC26-3': nhc('三', '高糖、高脂、高盐饮食与肥胖、糖尿病等有关，也和龋病、牙周病密切相关；多吃新鲜蔬果'),
  'CN-NHC26-3b': nhc('三', '减少甜食和碳酸饮料的摄入量和频率；进食后及时漱口；晚上刷牙后不再进食'),
  'CN-NHC26-4': nhc('四', '使用含氟牙膏刷牙是安全、有效的防龋措施'),
  'CN-NHC26-4b': nhc('四', '有多颗龋齿或正在正畸治疗的青少年属于龋病高风险人群，更应接受专业涂氟'),
  'CN-NHC26-6': nhc('六（儿童部分）', '牙齿受伤应尽快去医院就诊'),
  'CN-NHC26-7': nhc('七（老年人部分）', '牙龈红肿出血、口腔异味、牙齿松动等情况应及时就诊'),
  'CN-NHC26-8': nhc('八', '口腔疾病早期大多没有明显症状，建议每年至少做 1～2 次口腔检查'),
  ZUBOVA26: {
    org: 'Zubova 等（PLOS One）',
    doc: 'Earliest evidence for invasive mitigation of dental caries by Neanderthals',
    year: 2026,
    region: '俄罗斯西伯利亚',
    part: '考古研究',
    summary: '约 5.9 万年前尼安德特人臼齿上有用石器处理蛀洞的痕迹（研究者的解读）；报道：Archaeology News Online Magazine，2026-05-14',
    url: 'https://doi.org/10.1371/journal.pone.0347662',
  },
};

// 内文只放短格式：「来源：国家卫生健康委 · 2026」，重复的合并（第二轮，docs/07）。
// 完整标题、章节、地区、链接放在点开后的面板（components/source-line）。
function short(ids) {
  const seen = [];
  (ids || []).forEach((id) => {
    const s = SOURCES[id];
    if (!s) return;
    const text = s.org + ' · ' + s.year;
    if (seen.indexOf(text) < 0) seen.push(text);
  });
  return seen.length ? '来源：' + seen.join('；') : '';
}

// 点开后的完整出处：同一份文件合并，列出用到的章节和摘要
function details(ids) {
  const groups = [];
  (ids || []).forEach((id) => {
    const s = SOURCES[id];
    if (!s) return;
    let g = groups.filter((x) => x.doc === s.doc)[0];
    if (!g) {
      g = { key: id, org: s.org, year: s.year, region: s.region, doc: s.doc, url: s.url, items: [] };
      groups.push(g);
    }
    if (!g.items.some((x) => x.summary === s.summary)) g.items.push({ id, part: s.part, summary: s.summary });
  });
  return groups;
}

const label = short;

module.exports = { SOURCES, short, details, label };
