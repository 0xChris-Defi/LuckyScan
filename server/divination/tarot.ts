/**
 * 塔罗牌算法 (Tarot)
 * 随机抽取三张牌（过去、现状、未来），包含正逆位判断
 */

// 塔罗牌数据
const TAROT_CARDS = [
  { id: 0, name_cn: "愚者", name_en: "The Fool", upright: "新开始，冒险，潜力", reversed: "鲁莽，风险，犹豫" },
  { id: 1, name_cn: "魔术师", name_en: "The Magician", upright: "技能，力量，行动", reversed: "操纵，欺骗，缺乏能力" },
  { id: 2, name_cn: "女祭司", name_en: "The High Priestess", upright: "直觉，神秘，潜意识", reversed: "秘密，隐藏，缺乏洞察" },
  { id: 3, name_cn: "女皇", name_en: "The Empress", upright: "丰饶，母性，自然", reversed: "依赖，空虚，创造力受阻" },
  { id: 4, name_cn: "皇帝", name_en: "The Emperor", upright: "权威，结构，控制", reversed: "专制，僵化，缺乏纪律" },
  { id: 5, name_cn: "教皇", name_en: "The Hierophant", upright: "传统，教导，信仰", reversed: "叛逆，非传统，个人信仰" },
  { id: 6, name_cn: "恋人", name_en: "The Lovers", upright: "爱情，和谐，选择", reversed: "失衡，冲突，错误选择" },
  { id: 7, name_cn: "战车", name_en: "The Chariot", upright: "意志，胜利，决心", reversed: "失控，缺乏方向，侵略" },
  { id: 8, name_cn: "力量", name_en: "Strength", upright: "勇气，耐心，控制", reversed: "自我怀疑，软弱，缺乏控制" },
  { id: 9, name_cn: "隐者", name_en: "The Hermit", upright: "内省，寻找，指引", reversed: "孤立，孤独，迷失" },
  { id: 10, name_cn: "命运之轮", name_en: "Wheel of Fortune", upright: "变化，循环，命运", reversed: "厄运，抵抗变化，失控" },
  { id: 11, name_cn: "正义", name_en: "Justice", upright: "公正，真相，因果", reversed: "不公，不诚实，逃避责任" },
  { id: 12, name_cn: "倒吊人", name_en: "The Hanged Man", upright: "牺牲，放手，新视角", reversed: "拖延，抵抗，停滞" },
  { id: 13, name_cn: "死神", name_en: "Death", upright: "结束，转变，过渡", reversed: "抵抗变化，停滞，腐朽" },
  { id: 14, name_cn: "节制", name_en: "Temperance", upright: "平衡，耐心，节制", reversed: "失衡，过度，缺乏和谐" },
  { id: 15, name_cn: "恶魔", name_en: "The Devil", upright: "束缚，物质，诱惑", reversed: "解脱，觉醒，脱离束缚" },
  { id: 16, name_cn: "塔", name_en: "The Tower", upright: "突变，灾难，启示", reversed: "避免灾难，延迟，恐惧变化" },
  { id: 17, name_cn: "星星", name_en: "The Star", upright: "希望，灵感，宁静", reversed: "绝望，缺乏信心，失去方向" },
  { id: 18, name_cn: "月亮", name_en: "The Moon", upright: "幻觉，恐惧，潜意识", reversed: "释放恐惧，困惑，焦虑" },
  { id: 19, name_cn: "太阳", name_en: "The Sun", upright: "成功，活力，喜悦", reversed: "过度乐观，失败，悲观" },
  { id: 20, name_cn: "审判", name_en: "Judgement", upright: "反思，觉醒，决定", reversed: "自我怀疑，内疚，逃避" },
  { id: 21, name_cn: "世界", name_en: "The World", upright: "完成，成就，旅程", reversed: "未完成，缺乏闭环，延迟" },
];

interface TarotCard {
  name_cn: string;
  name_en: string;
  orientation: "正位" | "逆位";
  meaning: string;
  position: string;
}

interface TarotResult {
  cards: TarotCard[];
  score: number;
  level: string;
  timestamp: number;
}

/**
 * 生成塔罗牌占卜结果
 */
export function generateTarot(timestamp?: number): TarotResult {
  const ts = timestamp || Date.now();
  
  // 使用时间戳作为随机种子
  const seed = ts;
  
  // 抽取三张不重复的牌
  const selectedCards: TarotCard[] = [];
  const positions = ["过去", "现状", "未来"];
  const usedIndices = new Set<number>();
  
  for (let i = 0; i < 3; i++) {
    let cardIndex: number;
    let attempts = 0;
    
    do {
      // 使用伪随机算法
      cardIndex = seededRandom(seed + i + attempts) % TAROT_CARDS.length;
      attempts++;
    } while (usedIndices.has(cardIndex) && attempts < 100);
    
    usedIndices.add(cardIndex);
    
    const card = TAROT_CARDS[cardIndex];
    const isUpright = seededRandom(seed + i + 1000) % 2 === 0;
    
    selectedCards.push({
      name_cn: card.name_cn,
      name_en: card.name_en,
      orientation: isUpright ? "正位" : "逆位",
      meaning: isUpright ? card.upright : card.reversed,
      position: positions[i],
    });
  }
  
  // 计算评分
  const score = calculateTarotScore(selectedCards);
  const level = getScoreLevel(score);
  
  return {
    cards: selectedCards,
    score,
    level,
    timestamp: ts,
  };
}

/**
 * 伪随机数生成器（基于种子）
 */
function seededRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return Math.floor((x - Math.floor(x)) * 1000000);
}

/**
 * 计算塔罗牌评分
 */
function calculateTarotScore(cards: TarotCard[]): number {
  let score = 50; // 基础分
  
  // 根据每张牌的正逆位调整分数
  cards.forEach((card, index) => {
    // 权重分配：过去0.8、现状1.0、未来1.3（预测重点）
    const weights = [0.8, 1.0, 1.3];
    const weight = weights[index];
    
    if (card.orientation === "正位") {
      // 正位牌根据牌义判断
      if (isPositiveCard(card.name_cn)) {
        score += 15 * weight;
      } else if (isNegativeCard(card.name_cn)) {
        score -= 10 * weight;
      } else {
        score += 5 * weight;
      }
    } else {
      // 逆位牌
      if (isPositiveCard(card.name_cn)) {
        score -= 10 * weight; // 正面牌逆位减分
      } else if (isNegativeCard(card.name_cn)) {
        // 负面牌逆位：特殊逻辑优化
        if (card.name_cn === "死神") {
          score += 10 * weight; // 死神逆位：转机出现
        } else if (card.name_cn === "塔") {
          score -= 5 * weight; // 塔逆位：危机化解（从-10优化）
        } else if (card.name_cn === "恶魔") {
          score += 15 * weight; // 恶魔逆位：突破困境（从+5提高）
        } else {
          score += 5 * weight; // 其他负面牌逆位反而有利
        }
      } else {
        score -= 5 * weight;
      }
    }
  });
  
  // 根据牌组合调整
  const allUpright = cards.every(c => c.orientation === "正位");
  const allReversed = cards.every(c => c.orientation === "逆位");
  
  if (allUpright) score += 10; // 全正位加分
  if (allReversed) score -= 15; // 全逆位减分
  
  return Math.max(0, Math.min(100, score));
}

/**
 * 判断是否为正面牌
 */
function isPositiveCard(name: string): boolean {
  const positiveCards = ["太阳", "星星", "世界", "魔术师", "女皇", "恋人", "力量"];
  return positiveCards.includes(name);
}

/**
 * 判断是否为负面牌
 */
function isNegativeCard(name: string): boolean {
  const negativeCards = ["塔", "恶魔", "死神", "月亮", "倒吊人"];
  return negativeCards.includes(name);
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
