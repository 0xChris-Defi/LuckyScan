/**
 * 占星骰子算法 (Astro Dice)
 * 模拟掷出三颗骰子（行星、星座、宫位），给出占星解读
 */

// 行星数据（加密货币场景）
const PLANETS = [
  { id: 1, name_cn: "太阳", name_en: "Sun", meaning: "代币核心价值，项目生命力，市场地位" },
  { id: 2, name_cn: "月亮", name_en: "Moon", meaning: "市场情绪，投资者直觉，短期波动" },
  { id: 3, name_cn: "水星", name_en: "Mercury", meaning: "交易活跃度，信息传播，社区互动" },
  { id: 4, name_cn: "金星", name_en: "Venus", meaning: "代币吸引力，投资回报，持有价值" },
  { id: 5, name_cn: "火星", name_en: "Mars", meaning: "价格冲动，交易量爆发，投机行为" },
  { id: 6, name_cn: "木星", name_en: "Jupiter", meaning: "价格上涨，市值扩张，长期增长" },
  { id: 7, name_cn: "土星", name_en: "Saturn", meaning: "价格压力，风险控制，市场考验" },
  { id: 8, name_cn: "天王星", name_en: "Uranus", meaning: "价格突破，创新模式，市场变革" },
  { id: 9, name_cn: "海王星", name_en: "Neptune", meaning: "投机泡沫，市场幻觉，虚假繁荣" },
  { id: 10, name_cn: "冥王星", name_en: "Pluto", meaning: "市场转折，深度调整，重生机会" },
];

// 星座数据（加密货币场景）
const ZODIACS = [
  { id: 1, name_cn: "白羊", name_en: "Aries", meaning: "快速入场，冲动交易，领先布局" },
  { id: 2, name_cn: "金牛", name_en: "Taurus", meaning: "稳定持有，价值投资，长期积累" },
  { id: 3, name_cn: "双子", name_en: "Gemini", meaning: "频繁交易，多元配置，灵活调整" },
  { id: 4, name_cn: "巨蟹", name_en: "Cancer", meaning: "情绪化交易，防御性持仓，保守策略" },
  { id: 5, name_cn: "狮子", name_en: "Leo", meaning: "高调宣传，明星项目，强势表现" },
  { id: 6, name_cn: "处女", name_en: "Virgo", meaning: "精准分析，技术面研究，完美执行" },
  { id: 7, name_cn: "天秤", name_en: "Libra", meaning: "平衡配置，合作项目，和谐增长" },
  { id: 8, name_cn: "天蝎", name_en: "Scorpio", meaning: "深度研究，激进投资，隐藏巨鲸" },
  { id: 9, name_cn: "射手", name_en: "Sagittarius", meaning: "探索新项目，跨链布局，自由投资" },
  { id: 10, name_cn: "摩羯", name_en: "Capricorn", meaning: "长期持有，稳健增长，目标明确" },
  { id: 11, name_cn: "水瓶", name_en: "Aquarius", meaning: "创新项目，去中心化，独立判断" },
  { id: 12, name_cn: "双鱼", name_en: "Pisces", meaning: "跟随市场，感性投资，梦想驱动" },
];

// 宫位数据（加密货币场景）
const HOUSES = [
  { id: 1, name_cn: "第一宫", name_en: "1st House", meaning: "代币形象，首次亮相，项目启动" },
  { id: 2, name_cn: "第二宫", name_en: "2nd House", meaning: "代币价值，资产积累，持仓收益" },
  { id: 3, name_cn: "第三宫", name_en: "3rd House", meaning: "社区互动，信息传播，合作伙伴" },
  { id: 4, name_cn: "第四宫", name_en: "4th House", meaning: "项目基础，团队背景，长期持有" },
  { id: 5, name_cn: "第五宫", name_en: "5th House", meaning: "创新模式，投机机会，高风险投资" },
  { id: 6, name_cn: "第六宫", name_en: "6th House", meaning: "日常运营，技术维护，实用价值" },
  { id: 7, name_cn: "第七宫", name_en: "7th House", meaning: "合作项目，交易对手，市场关系" },
  { id: 8, name_cn: "第八宫", name_en: "8th House", meaning: "深度调整，流动性危机，重大变化" },
  { id: 9, name_cn: "第九宫", name_en: "9th House", meaning: "跨链扩张，国际市场，长期愿景" },
  { id: 10, name_cn: "第十宫", name_en: "10th House", meaning: "市值排名，行业地位，公开成就" },
  { id: 11, name_cn: "第十一宫", name_en: "11th House", meaning: "社区共识，持有者团体，未来愿景" },
  { id: 12, name_cn: "第十二宫", name_en: "12th House", meaning: "隐藏风险，潜在危机，未知因素" },
];

interface DiceResult {
  planet: { name_cn: string; name_en: string; meaning: string };
  zodiac: { name_cn: string; name_en: string; meaning: string };
  house: { name_cn: string; name_en: string; meaning: string };
  interpretation: string;
  score: number;
  level: string;
  timestamp: number;
}

/**
 * 生成占星骰子结果
 */
export function generateAstroDice(timestamp?: number): DiceResult {
  const ts = timestamp || Date.now();
  
  // 使用时间戳作为随机种子
  const planetIndex = seededRandom(ts) % PLANETS.length;
  const zodiacIndex = seededRandom(ts + 1000) % ZODIACS.length;
  const houseIndex = seededRandom(ts + 2000) % HOUSES.length;
  
  const planet = PLANETS[planetIndex];
  const zodiac = ZODIACS[zodiacIndex];
  const house = HOUSES[houseIndex];
  
  // 生成解读
  const interpretation = generateInterpretation(planet, zodiac, house);
  
  // 计算评分
  const score = calculateDiceScore(planet, zodiac, house);
  const level = getScoreLevel(score);
  
  return {
    planet: {
      name_cn: planet.name_cn,
      name_en: planet.name_en,
      meaning: planet.meaning,
    },
    zodiac: {
      name_cn: zodiac.name_cn,
      name_en: zodiac.name_en,
      meaning: zodiac.meaning,
    },
    house: {
      name_cn: house.name_cn,
      name_en: house.name_en,
      meaning: house.meaning,
    },
    interpretation,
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
 * 生成占星解读
 */
function generateInterpretation(
  planet: typeof PLANETS[0],
  zodiac: typeof ZODIACS[0],
  house: typeof HOUSES[0]
): string {
  return `${planet.name_cn}在${zodiac.name_cn}座落入${house.name_cn}，表示${planet.meaning}的能量通过${zodiac.meaning}的方式在${house.meaning}领域展现。`;
}

/**
 * 计算占星骰子评分
 */
function calculateDiceScore(
  planet: typeof PLANETS[0],
  zodiac: typeof ZODIACS[0],
  house: typeof HOUSES[0]
): number {
  let score = 50; // 基础分
  
  // 根据行星调整分数
  const beneficPlanets = ["木星", "金星", "太阳"];
  const maleficPlanets = ["土星", "火星", "冥王星"];
  
  if (beneficPlanets.includes(planet.name_cn)) {
    score += 15;
  } else if (maleficPlanets.includes(planet.name_cn)) {
    score -= 10;
  } else {
    score += 5; // 中性行星
  }
  
  // 根据星座调整分数
  const fireZodiacs = ["白羊", "狮子", "射手"];
  const earthZodiacs = ["金牛", "处女", "摩羯"];
  const airZodiacs = ["双子", "天秤", "水瓶"];
  const waterZodiacs = ["巨蟹", "天蝎", "双鱼"];
  
  // 四象评分平衡优化（消除偏见）
  if (fireZodiacs.includes(zodiac.name_cn)) {
    score += 6; // 火象：行动力（从+10降低）
  } else if (earthZodiacs.includes(zodiac.name_cn)) {
    score += 8; // 土象：稳定性（保持）
  } else if (airZodiacs.includes(zodiac.name_cn)) {
    score += 7; // 风象：灵活性（从+6提高）
  } else if (waterZodiacs.includes(zodiac.name_cn)) {
    score += 8; // 水象：直觉力（从+4大幅提高）
  }
  
  // 根据宫位调整分数
  const angularHouses = [1, 4, 7, 10]; // 始宫
  const succedentHouses = [2, 5, 8, 11]; // 续宫
  const cadentHouses = [3, 6, 9, 12]; // 果宫
  
  if (angularHouses.includes(house.id)) {
    score += 12; // 始宫最强
  } else if (succedentHouses.includes(house.id)) {
    score += 8; // 续宫次之
  } else if (cadentHouses.includes(house.id)) {
    score += 4; // 果宫较弱
  }
  
  // === 庙旺落陷判断 ===
  // 行星在特定星座的强弱关系
  const exaltationScore = checkExaltation(planet.name_cn, zodiac.name_cn);
  score += exaltationScore;
  
  // 特殊组合加分
  if (planet.name_cn === "木星" && house.id === 5) {
    score += 10; // 木星五宫，创造与幸运
  }
  if (planet.name_cn === "金星" && house.id === 7) {
    score += 10; // 金星七宫，关系和谐
  }
  if (planet.name_cn === "土星" && (house.id === 8 || house.id === 12)) {
    score -= 10; // 土星八宫或十二宫，困难
  }
  
  return Math.max(0, Math.min(100, score));
}

/**
 * 检查行星在星座的庙旺落陷关系
 * @param planet 行星名称
 * @param zodiac 星座名称
 * @returns 分数调整值
 */
function checkExaltation(planet: string, zodiac: string): number {
  // 庙旺组合（行星在此星座力量最强）
  const exaltations: Record<string, string[]> = {
    "太阳": ["狮子", "白羊"], // 太阳庙狮子，旺白羊
    "月亮": ["巨蟹", "金牛"], // 月亮庙巨蟹，旺金牛
    "水星": ["双子", "处女"], // 水星庙双子/处女
    "金星": ["金牛", "天秤", "双鱼"], // 金星庙金牛/天秤，旺双鱼
    "火星": ["白羊", "天蝎", "摩羯"], // 火星庙白羊/天蝎，旺摩羯
    "木星": ["射手", "双鱼", "巨蟹"], // 木星庙射手/双鱼，旺巨蟹
    "土星": ["摩羯", "水瓶", "天秤"], // 土星庙摩羯/水瓶，旺天秤
  };
  
  // 落陷组合（行星在此星座力量最弱）
  const debilitations: Record<string, string[]> = {
    "太阳": ["水瓶", "天秤"], // 太阳陷水瓶，落天秤
    "月亮": ["摩羯", "天蝎"], // 月亮陷摩羯，落天蝎
    "水星": ["射手", "双鱼"], // 水星陷射手/双鱼
    "金星": ["白羊", "天蝎", "处女"], // 金星陷白羊/天蝎，落处女
    "火星": ["金牛", "天秤", "巨蟹"], // 火星陷金牛/天秤，落巨蟹
    "木星": ["双子", "处女", "摩羯"], // 木星陷双子/处女，落摩羯
    "土星": ["巨蟹", "狮子", "白羊"], // 土星陷巨蟹/狮子，落白羊
  };
  
  // 判断庙旺
  if (exaltations[planet]?.includes(zodiac)) {
    return 15; // 庙旺，大吉
  }
  
  // 判断落陷
  if (debilitations[planet]?.includes(zodiac)) {
    return -10; // 落陷，凶
  }
  
  return 0; // 普通关系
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
