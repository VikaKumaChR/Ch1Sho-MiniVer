// 主题色（纯函数，第三轮 docs/08）：跟着「今天」完成几轮走，颜色只当暗示，不做说明。
// 0 轮 s0 土壤棕；1 轮 s1 麦秆金（提案）；2 轮 s2 新芽黄绿；3 轮 s3 温暖绿；3 轮而且在熬夜 s4 薄荷绿。
// 一天从起床前两小时开始（utils/time.js），所以主题也在那时回到 s0。日历的实心标记用同一套颜色。
// （第一轮「最近 7 天平均、降级一天最多一级」的规则作废。）

function stateOf(st) {
  if (!st) return 0;
  if (st.legacy) {
    // 第一轮的旧日子：全部完成算 3（熬夜日 4），其余按早晚刷了几次（最多 2）
    if (st.ratio >= 1 - 1e-9) return st.late ? 4 : 3;
    return Math.min(2, st.count);
  }
  if (st.count >= 3) return st.late ? 4 : 3;
  return st.count;
}

module.exports = { stateOf };
