/**
 * 综合评分系统（优化版）
 * 
 * 核心改进：
 * 1. Min-Max归一化：消除不同占卜方法的量纲差异
 * 2. 方差惩罚机制：当四个模块分歧度大时降低置信度
 * 3. 加权计算：六爻35% + 梅花25% + 塔罗20% + 骰子20%
 */

interface IndividualScore {
  score: number;
  level: string;
}

interface ScoreResult {
  total_score: number;
  level: string;
  confidence: number; // 置信度（0-100），分歧度越大越低
  individual_scores: {
    liuyao: IndividualScore;
    meihua: IndividualScore;
    tarot: IndividualScore;
    dice: IndividualScore;
  };
  normalized_scores: {
    liuyao: number;
    meihua: number;
    tarot: number;
    dice: number;
  };
}

/**
 * Min-Max归一化配置
 * 定义每个占卜方法的理论最小值和最大值
 */
const NORMALIZATION_CONFIG = {
  liuyao: { min: 0, max: 100 },
  meihua: { min: 0, max: 100 },
  tarot: { min: 0, max: 100 },
  dice: { min: 0, max: 100 },
};

/**
 * 方差惩罚系数
 * lambda越大，对分歧的惩罚越重
 */
const VARIANCE_PENALTY_LAMBDA = 0.4;

/**
 * Min-Max归一化函数
 * 将原始分数映射到[0, 100]区间
 */
function normalizeScore(rawScore: number, min: number, max: number): number {
  if (max === min) return 50; // 避免除零错误
  const normalized = ((rawScore - min) / (max - min)) * 100;
  return Math.max(0, Math.min(100, normalized));
}

/**
 * 计算标准差
 */
function calculateStdDev(scores: number[]): number {
  const mean = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  const variance = scores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) / scores.length;
  return Math.sqrt(variance);
}

/**
 * 计算综合评分（优化版）
 */
export function calculateTotalScore(
  liuyaoScore: number,
  meihuaScore: number,
  tarotScore: number,
  diceScore: number
): ScoreResult {
  // Step 1: Min-Max归一化
  const normalizedLiuyao = normalizeScore(
    liuyaoScore,
    NORMALIZATION_CONFIG.liuyao.min,
    NORMALIZATION_CONFIG.liuyao.max
  );
  const normalizedMeihua = normalizeScore(
    meihuaScore,
    NORMALIZATION_CONFIG.meihua.min,
    NORMALIZATION_CONFIG.meihua.max
  );
  const normalizedTarot = normalizeScore(
    tarotScore,
    NORMALIZATION_CONFIG.tarot.min,
    NORMALIZATION_CONFIG.tarot.max
  );
  const normalizedDice = normalizeScore(
    diceScore,
    NORMALIZATION_CONFIG.dice.min,
    NORMALIZATION_CONFIG.dice.max
  );

  // Step 2: 加权求和
  const weightedScore =
    normalizedLiuyao * 0.35 +
    normalizedMeihua * 0.25 +
    normalizedTarot * 0.20 +
    normalizedDice * 0.20;

  // Step 3: 计算分歧度（标准差）
  const normalizedScores = [
    normalizedLiuyao,
    normalizedMeihua,
    normalizedTarot,
    normalizedDice,
  ];
  const stdDev = calculateStdDev(normalizedScores);

  // Step 4: 应用方差惩罚
  // finalScore = weightedScore - (lambda * stdDev)
  const penalizedScore = weightedScore - VARIANCE_PENALTY_LAMBDA * stdDev;
  const finalScore = Math.max(0, Math.min(100, penalizedScore));

  // Step 5: 计算置信度（分歧度越小，置信度越高）
  // 标准差范围：0（完全一致）到50（极端分歧）
  // 置信度映射：stdDev=0 → 100%, stdDev=50 → 0%
  const confidence = Math.max(0, Math.min(100, 100 - stdDev * 2));

  const roundedScore = Math.round(finalScore);
  const level = getScoreLevel(roundedScore);

  return {
    total_score: roundedScore,
    level,
    confidence: Math.round(confidence),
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
    normalized_scores: {
      liuyao: Math.round(normalizedLiuyao),
      meihua: Math.round(normalizedMeihua),
      tarot: Math.round(normalizedTarot),
      dice: Math.round(normalizedDice),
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

/**
 * 获取置信度描述
 */
export function getConfidenceDescription(confidence: number): string {
  if (confidence >= 80) return "高度一致";
  if (confidence >= 60) return "较为一致";
  if (confidence >= 40) return "存在分歧";
  if (confidence >= 20) return "分歧较大";
  return "严重分歧";
}
