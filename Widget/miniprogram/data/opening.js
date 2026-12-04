// 开场的两个版本（第七轮 docs/12，你的回答：A 是现在的「盘子」，B 用尼安德特人的历史案例；插图跟着抽到的版本）。
// 第一次进开场时随机抽一个，存在开场进度里（oobe.opening），回到开场时还是同一个。
// - A：金句当标题（第七轮你改成「你可能是盘子，但牙齿不是……」，去掉「啊」）＋打招呼的正文；插图是牙齿。
// - B：尼安德特人的考古案例（Zubova 等 2026，出处只在卡册 H1）＋今天的工具；插图用你指定的「最早期的那个图示」——
//   第一轮开场的线稿（一颗牙、小洞、一块石器，assets/hook.png，tools/gen-icons.py 用开场的中性灰重画）。
// 健康句和史实都在白名单（data/assessment.js BASIS：NHC26-1、ZUBOVA26）；语气平和，不下指令。
const OPENINGS = [
  {
    id: 'a',
    title: '你可能是盘子，但牙齿不是……',
    body: '嗨，我是齿守。以后刷牙的时候，我在旁边陪着你，一起让牙齿用得久一点。',
    icon: 'dentistry-fill1',
  },
  {
    id: 'b',
    title: '约 5.9 万年前，就有人在治牙',
    body: '考古学家在一颗尼安德特人的臼齿上，发现了用石器处理蛀洞的痕迹。今天，我们有更好的工具：一把牙刷，两分钟。',
    art: '/assets/hook.png',
  },
];

function pick(rand) {
  const r = typeof rand === 'number' ? rand : Math.random();
  return OPENINGS[Math.min(OPENINGS.length - 1, Math.floor(r * OPENINGS.length))];
}

function byId(id) {
  return OPENINGS.filter((o) => o.id === id)[0] || null;
}

module.exports = { OPENINGS, pick, byId };
