function computeAbnormalities(row) {
  const att = 1 - (row.attendance_rate ?? 0);
  const con = (row.consumption_frequency_std ?? 0) * 0.6 + Math.abs(row.consumption_amount_change ?? 0) * 0.4;
  const gpa = (row.gpa_volatility ?? 0) * 0.7 + (1 - (row.gpa_trend ?? 0)) * 0.3;
  const online = (1 - (row.platform_login_frequency ?? 0)) * 0.4 + (1 - (row.learning_activity_level ?? 0)) * 0.6;
  return {
    att: Math.min(1, Math.max(0, att)),
    con: Math.min(1, Math.max(0, con)),
    gpa: Math.min(1, Math.max(0, gpa)),
    online: Math.min(1, Math.max(0, online))
  };
}

const WEIGHTS = { att: 0.25, con: 0.2, gpa: 0.3, online: 0.25 };
function behaviorScore(ab) {
  return ab.att * WEIGHTS.att + ab.con * WEIGHTS.con + ab.gpa * WEIGHTS.gpa + ab.online * WEIGHTS.online;
}

function scaleScore(p, g) {
  if (p == null) return 0;
  const gScore = g == null ? 0 : g;
  return (Math.min(1, p/27) * 0.6 + Math.min(1, gScore/21) * 0.4);
}

function calculateTotalRiskScore(s) {
  const ab = computeAbnormalities(s);
  const b = behaviorScore(ab);
  const sc = scaleScore(s.phq9_score, s.gad7_score);
  return s.phq9_score == null ? b : b * 0.7 + sc * 0.3;
}

function getRiskLevel(score) {
  if (score >= 0.7) return "需要更多关怀";
  if (score >= 0.4) return "持续关注";
  return "状态安稳";
}

function getRiskClass(level) {
  if (level === "需要更多关怀") return "high-risk-bg";
  if (level === "持续关注") return "medium-risk-bg";
  return "low-risk-bg";
}

function identifyConcerns(s) {
  let c = [];
  if (s.attendance_rate < 0.7) c.push("出勤率偏低");
  if (s.gpa_volatility > 0.15) c.push("学业波动大");
  if (s.consumption_frequency_std > 0.3) c.push("消费异常");
  if (s.platform_login_frequency < 0.4) c.push("线上参与低");
  if (s.phq9_score >= 10) c.push(`抑郁(${s.phq9_score}/27)`);
  if (s.gad7_score >= 8) c.push(`焦虑(${s.gad7_score}/21)`);
  if (!c.length) c.push("状态平稳");
  return c;
}

module.exports = {
  calculateTotalRiskScore,
  getRiskLevel,
  getRiskClass,
  identifyConcerns
};