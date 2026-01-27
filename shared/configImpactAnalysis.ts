/**
 * 配置影响分析工具
 * 
 * 用于分析算法参数变更对评分结果的影响
 */

export interface ConfigImpact {
  category: string;
  parameter: string;
  oldValue: number;
  newValue: number;
  change: number;
  changePercent: number;
  impact: "positive" | "negative" | "neutral";
  impactLevel: "high" | "medium" | "low";
  description: string;
}

export interface ImpactAnalysisResult {
  totalImpact: number;
  impactLevel: "high" | "medium" | "low";
  changes: ConfigImpact[];
  summary: string;
}

/**
 * 分析单个配置变更的影响
 */
function analyzeConfigChange(
  key: string,
  oldValue: string,
  newValue: string
): ConfigImpact | null {
  const oldNum = parseFloat(oldValue);
  const newNum = parseFloat(newValue);

  if (isNaN(oldNum) || isNaN(newNum) || oldNum === newNum) {
    return null;
  }

  const change = newNum - oldNum;
  const changePercent = oldNum !== 0 ? (change / Math.abs(oldNum)) * 100 : 0;

  // 判断影响方向
  let impact: "positive" | "negative" | "neutral" = "neutral";
  if (key.includes("bonus") || key.includes("favorable")) {
    impact = change > 0 ? "positive" : "negative";
  } else if (key.includes("penalty") || key.includes("unfavorable")) {
    impact = change < 0 ? "positive" : "negative";
  } else if (key.includes("base_score")) {
    impact = change > 0 ? "positive" : "negative";
  }

  // 判断影响程度
  let impactLevel: "high" | "medium" | "low" = "low";
  const absChange = Math.abs(change);
  if (absChange >= 10 || Math.abs(changePercent) >= 20) {
    impactLevel = "high";
  } else if (absChange >= 5 || Math.abs(changePercent) >= 10) {
    impactLevel = "medium";
  }

  // 生成描述
  let description = "";
  const [category, ...rest] = key.split(".");
  const parameter = rest.join(".");

  if (category === "scoring") {
    if (parameter.startsWith("weights")) {
      description = `${parameter.split(".")[1]} 权重 ${change > 0 ? "增加" : "减少"} ${Math.abs(change)}%`;
    } else if (parameter.startsWith("rating")) {
      description = `${parameter.split(".")[1]} 评级阈值 ${change > 0 ? "提高" : "降低"} ${Math.abs(change)} 分`;
    }
  } else if (category === "algorithm") {
    const method = rest[0];
    const param = rest.slice(1).join(".");
    description = `${method} - ${param} ${change > 0 ? "增加" : "减少"} ${Math.abs(change)}`;
  }

  return {
    category,
    parameter,
    oldValue: oldNum,
    newValue: newNum,
    change,
    changePercent,
    impact,
    impactLevel,
    description,
  };
}

/**
 * 分析配置变更的整体影响
 */
export function analyzeConfigImpact(
  oldConfigs: Record<string, string>,
  newConfigs: Record<string, string>
): ImpactAnalysisResult {
  const changes: ConfigImpact[] = [];

  // 分析所有变更
  for (const key in newConfigs) {
    if (oldConfigs[key] !== undefined) {
      const impact = analyzeConfigChange(key, oldConfigs[key], newConfigs[key]);
      if (impact) {
        changes.push(impact);
      }
    }
  }

  // 计算总体影响
  let totalImpact = 0;
  let highImpactCount = 0;
  let mediumImpactCount = 0;

  for (const change of changes) {
    if (change.impactLevel === "high") {
      highImpactCount++;
      totalImpact += Math.abs(change.change) * 2;
    } else if (change.impactLevel === "medium") {
      mediumImpactCount++;
      totalImpact += Math.abs(change.change);
    } else {
      totalImpact += Math.abs(change.change) * 0.5;
    }
  }

  // 判断整体影响程度
  let impactLevel: "high" | "medium" | "low" = "low";
  if (highImpactCount >= 3 || totalImpact >= 50) {
    impactLevel = "high";
  } else if (highImpactCount >= 1 || mediumImpactCount >= 3 || totalImpact >= 20) {
    impactLevel = "medium";
  }

  // 生成摘要
  let summary = "";
  if (changes.length === 0) {
    summary = "没有检测到配置变更";
  } else {
    const positiveChanges = changes.filter(c => c.impact === "positive").length;
    const negativeChanges = changes.filter(c => c.impact === "negative").length;

    if (impactLevel === "high") {
      summary = `检测到 ${changes.length} 项重大配置变更，`;
    } else if (impactLevel === "medium") {
      summary = `检测到 ${changes.length} 项中等配置变更，`;
    } else {
      summary = `检测到 ${changes.length} 项轻微配置变更，`;
    }

    if (positiveChanges > negativeChanges) {
      summary += `整体趋向于提高评分（${positiveChanges} 项正面变更）`;
    } else if (negativeChanges > positiveChanges) {
      summary += `整体趋向于降低评分（${negativeChanges} 项负面变更）`;
    } else {
      summary += `正负面变更相当（${positiveChanges} 正 / ${negativeChanges} 负）`;
    }
  }

  return {
    totalImpact,
    impactLevel,
    changes,
    summary,
  };
}

/**
 * 预估配置变更对评分的影响
 * 
 * @param oldConfigs 旧配置
 * @param newConfigs 新配置
 * @param sampleScore 样本评分（默认50）
 * @returns 预估的新评分
 */
export function estimateScoreImpact(
  oldConfigs: Record<string, string>,
  newConfigs: Record<string, string>,
  sampleScore: number = 50
): number {
  const analysis = analyzeConfigImpact(oldConfigs, newConfigs);

  // 简单的线性估算模型
  let scoreDelta = 0;

  for (const change of analysis.changes) {
    if (change.category === "algorithm") {
      // 算法参数直接影响评分
      if (change.parameter.includes("base_score")) {
        scoreDelta += change.change * 0.5; // 基础分变化影响50%
      } else if (change.parameter.includes("bonus")) {
        scoreDelta += change.change * 0.3; // 加分项影响30%
      } else if (change.parameter.includes("penalty")) {
        scoreDelta += change.change * 0.3; // 减分项影响30%
      }
    } else if (change.category === "scoring" && change.parameter.startsWith("weights")) {
      // 权重变化间接影响评分
      scoreDelta += change.change * 0.1;
    }
  }

  // 限制评分范围在0-100之间
  const newScore = Math.max(0, Math.min(100, sampleScore + scoreDelta));
  return Math.round(newScore * 10) / 10; // 保留一位小数
}
