/**
 * 配置预设模板
 * 
 * 提供三种预设模板：保守型、平衡型、激进型
 * 每种模板对应不同的算法参数配置策略
 */

export interface PresetTemplate {
  id: string;
  name: string;
  description: string;
  configs: Record<string, string>;
}

/**
 * 保守型模板
 * 特点：低风险偏好，注重稳定性
 * - 评分权重偏向六爻（传统方法）
 * - 评级区间较严格
 * - 加分项较少，减分项较多
 */
export const CONSERVATIVE_TEMPLATE: PresetTemplate = {
  id: "conservative",
  name: "保守型",
  description: "低风险偏好，注重稳定性和传统方法",
  configs: {
    // 评分权重：偏向六爻
    "scoring.weights.liuyao": "40",
    "scoring.weights.meihua": "30",
    "scoring.weights.tarot": "15",
    "scoring.weights.dice": "15",
    
    // 评级区间：较严格
    "scoring.rating.excellent_min": "85",
    "scoring.rating.good_min": "70",
    "scoring.rating.neutral_min": "50",
    "scoring.rating.poor_min": "30",
    
    // 六爻算法：保守参数
    "algorithm.liuyao.base_score": "45",
    "algorithm.liuyao.favorable_bonus": "10",
    "algorithm.liuyao.unfavorable_penalty": "-15",
    "algorithm.liuyao.dynamic_change_bonus": "5",
    
    // 梅花易数：保守参数
    "algorithm.meihua.base_score": "45",
    "algorithm.meihua.tiyu_match_bonus": "15",
    "algorithm.meihua.tiyu_conflict_penalty": "-25",
    "algorithm.meihua.mutual_bonus": "8",
    
    // 塔罗牌：保守参数
    "algorithm.tarot.base_score": "45",
    "algorithm.tarot.upright_bonus": "12",
    "algorithm.tarot.reversed_penalty": "-18",
    "algorithm.tarot.position_weight.past": "0.3",
    "algorithm.tarot.position_weight.present": "0.5",
    "algorithm.tarot.position_weight.future": "0.2",
    
    // 占星骰子：保守参数
    "algorithm.dice.base_score": "45",
    "algorithm.dice.favorable_planet_bonus": "12",
    "algorithm.dice.unfavorable_planet_penalty": "-18",
    "algorithm.dice.favorable_house_bonus": "8",
  },
};

/**
 * 平衡型模板（默认）
 * 特点：风险与收益平衡
 * - 评分权重均衡分配
 * - 评级区间适中
 * - 加分减分项平衡
 */
export const BALANCED_TEMPLATE: PresetTemplate = {
  id: "balanced",
  name: "平衡型",
  description: "风险与收益平衡，适合大多数场景",
  configs: {
    // 评分权重：均衡分配
    "scoring.weights.liuyao": "35",
    "scoring.weights.meihua": "25",
    "scoring.weights.tarot": "20",
    "scoring.weights.dice": "20",
    
    // 评级区间：适中
    "scoring.rating.excellent_min": "80",
    "scoring.rating.good_min": "60",
    "scoring.rating.neutral_min": "40",
    "scoring.rating.poor_min": "20",
    
    // 六爻算法：平衡参数
    "algorithm.liuyao.base_score": "50",
    "algorithm.liuyao.favorable_bonus": "15",
    "algorithm.liuyao.unfavorable_penalty": "-15",
    "algorithm.liuyao.dynamic_change_bonus": "10",
    
    // 梅花易数：平衡参数
    "algorithm.meihua.base_score": "50",
    "algorithm.meihua.tiyu_match_bonus": "20",
    "algorithm.meihua.tiyu_conflict_penalty": "-20",
    "algorithm.meihua.mutual_bonus": "10",
    
    // 塔罗牌：平衡参数
    "algorithm.tarot.base_score": "50",
    "algorithm.tarot.upright_bonus": "15",
    "algorithm.tarot.reversed_penalty": "-15",
    "algorithm.tarot.position_weight.past": "0.2",
    "algorithm.tarot.position_weight.present": "0.5",
    "algorithm.tarot.position_weight.future": "0.3",
    
    // 占星骰子：平衡参数
    "algorithm.dice.base_score": "50",
    "algorithm.dice.favorable_planet_bonus": "15",
    "algorithm.dice.unfavorable_planet_penalty": "-15",
    "algorithm.dice.favorable_house_bonus": "10",
  },
};

/**
 * 激进型模板
 * 特点：高风险高收益
 * - 评分权重偏向新兴方法（塔罗、骰子）
 * - 评级区间较宽松
 * - 加分项较多，减分项较少
 */
export const AGGRESSIVE_TEMPLATE: PresetTemplate = {
  id: "aggressive",
  name: "激进型",
  description: "高风险高收益，追求机会最大化",
  configs: {
    // 评分权重：偏向新兴方法
    "scoring.weights.liuyao": "25",
    "scoring.weights.meihua": "20",
    "scoring.weights.tarot": "30",
    "scoring.weights.dice": "25",
    
    // 评级区间：较宽松
    "scoring.rating.excellent_min": "75",
    "scoring.rating.good_min": "55",
    "scoring.rating.neutral_min": "35",
    "scoring.rating.poor_min": "15",
    
    // 六爻算法：激进参数
    "algorithm.liuyao.base_score": "55",
    "algorithm.liuyao.favorable_bonus": "20",
    "algorithm.liuyao.unfavorable_penalty": "-10",
    "algorithm.liuyao.dynamic_change_bonus": "15",
    
    // 梅花易数：激进参数
    "algorithm.meihua.base_score": "55",
    "algorithm.meihua.tiyu_match_bonus": "25",
    "algorithm.meihua.tiyu_conflict_penalty": "-15",
    "algorithm.meihua.mutual_bonus": "12",
    
    // 塔罗牌：激进参数
    "algorithm.tarot.base_score": "55",
    "algorithm.tarot.upright_bonus": "20",
    "algorithm.tarot.reversed_penalty": "-12",
    "algorithm.tarot.position_weight.past": "0.15",
    "algorithm.tarot.position_weight.present": "0.45",
    "algorithm.tarot.position_weight.future": "0.4",
    
    // 占星骰子：激进参数
    "algorithm.dice.base_score": "55",
    "algorithm.dice.favorable_planet_bonus": "20",
    "algorithm.dice.unfavorable_planet_penalty": "-12",
    "algorithm.dice.favorable_house_bonus": "12",
  },
};

/**
 * 所有预设模板列表
 */
export const ALL_PRESET_TEMPLATES: PresetTemplate[] = [
  CONSERVATIVE_TEMPLATE,
  BALANCED_TEMPLATE,
  AGGRESSIVE_TEMPLATE,
];

/**
 * 根据ID获取预设模板
 */
export function getPresetTemplateById(id: string): PresetTemplate | undefined {
  return ALL_PRESET_TEMPLATES.find(template => template.id === id);
}
