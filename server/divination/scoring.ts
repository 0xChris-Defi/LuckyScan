/**
 * 综合评分系统
 * 加权计算：六爻35% + 梅花25% + 塔罗20% + 骰子20%
 */

interface IndividualScore {
  score: number;
  level: string;
}

interface ScoreResult {
  total_score: number;
  level: string;
  individual_scores: {
    liuyao: IndividualScore;
    meihua: IndividualScore;
    tarot: IndividualScore;
    dice: IndividualScore;
  };
}

/**
 * 计算综合评分
 */
export function calculateTotalScore(
  liuyaoScore: number,
  meihuaScore: number,
  tarotScore: number,
  diceScore: number
): ScoreResult {
  // 加权计算
  const totalScore = 
    liuyaoScore * 0.35 +
    meihuaScore * 0.25 +
    tarotScore * 0.20 +
    diceScore * 0.20;
  
  const roundedScore = Math.round(totalScore);
  const level = getScoreLevel(roundedScore);
  
  return {
    total_score: roundedScore,
    level,
    individual_scores: {
      liuyao: {
        score: liuyaoScore,
        level: getScoreLevel(liuyaoScore),
      },
      meihua: {
        score: meihuaScore,
        level: getScoreLevel(meihuaScore),
      },
      tarot: {
        score: tarotScore,
        level: getScoreLevel(tarotScore),
      },
      dice: {
        score: diceScore,
        level: getScoreLevel(diceScore),
      },
    },
  };
}

/**
 * 根据分数获取等级
 */
function getScoreLevel(score: number): string {
  if (score >= 80) return "大吉";
  if (score >= 60) return "吉";
  if (score >= 40) return "中平";
  if (score >= 20) return "凶";
  return "大凶";
}

/**
 * 获取等级描述
 */
export function getLevelDescription(level: string): string {
  const descriptions: Record<string, string> = {
    "大吉": "极其看好，强烈建议关注",
    "吉": "看好，可以考虑",
    "中平": "持平，需要谨慎观察",
    "凶": "看衰，建议回避",
    "大凶": "极其看衰，强烈建议回避",
  };
  
  return descriptions[level] || "未知";
}

/**
 * 获取等级颜色
 */
export function getLevelColor(level: string): string {
  const colors: Record<string, string> = {
    "大吉": "#00ff00",
    "吉": "#00ff00",
    "中平": "#ffff00",
    "凶": "#ff9900",
    "大凶": "#ff0000",
  };
  
  return colors[level] || "#999999";
}
