// 测试共用：本地时间的时间戳
function at(y, m, d, h, min) {
  return new Date(y, m - 1, d, h, min || 0).getTime();
}

function fullDay(key) {
  // 产生一个三阶段都完成的日子（早 07:30、晚 23:00）
  const [y, m, d] = key.split('-').map(Number);
  return {
    brushes: [
      { at: at(y, m, d, 7, 30), sec: 130, ok: true },
      { at: at(y, m, d, 23, 0), sec: 130, ok: true },
    ],
  };
}

module.exports = { at, fullDay };
