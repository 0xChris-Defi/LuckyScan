/**
 * 占星骰子算法 (Astro Dice)
 * 模拟掷出三颗骰子（行星、星座、宫位），给出占星解读
 */

// 行星数据
const PLANETS = [
  { id: 1, name_cn: "太阳", name_en: "Sun", meaning: "自我，生命力，核心" },
  { id: 2, name_cn: "月亮", name_en: "Moon", meaning: "情感，直觉，潜意识" },
  { id: 3, name_cn: "水星", name_en: "Mercury", meaning: "沟通，思维，交流" },
  { id: 4, name_cn: "金星", name_en: "Venus", meaning: "爱情，美，价值" },
  { id: 5, name_cn: "火星", name_en: "Mars", meaning: "行动，冲动，欲望" },
  { id: 6, name_cn: "木星", name_en: "Jupiter", meaning: "扩张，幸运，成长" },
  { id: 7, name_cn: "土星", name_en: "Saturn", meaning: "限制，责任，考验" },
  { id: 8, name_cn: "天王星", name_en: "Uranus", meaning: "变革，创新，突破" },
  { id: 9, name_cn: "海王星", name_en: "Neptune", meaning: "梦想，幻觉，灵性" },
  { id: 10, name_cn: "冥王星", name_en: "Pluto", meaning: "转化，深度，重生" },
];

// 星座数据
const ZODIACS = [
  { id: 1, name_cn: "白羊", name_en: "Aries", meaning: "开创，冲动，领导" },
  { id: 2, name_cn: "金牛", name_en: "Taurus", meaning: "稳定，物质，享受" },
  { id: 3, name_cn: "双子", name_en: "Gemini", meaning: "沟通，多变，灵活" },
  { id: 4, name_cn: "巨蟹", name_en: "Cancer", meaning: "情感，家庭，保护" },
  { id: 5, name_cn: "狮子", name_en: "Leo", meaning: "表现，创造，荣耀" },
  { id: 6, name_cn: "处女", name_en: "Virgo", meaning: "分析，服务，完美" },
  { id: 7, name_cn: "天秤", name_en: "Libra", meaning: "平衡，关系，和谐" },
  { id: 8, name_cn: "天蝎", name_en: "Scorpio", meaning: "深度，转化，神秘" },
  { id: 9, name_cn: "射手", name_en: "Sagittarius", meaning: "探索，哲学，自由" },
  { id: 10, name_cn: "摩羯", name_en: "Capricorn", meaning: "野心，结构，成就" },
  { id: 11, name_cn: "水瓶", name_en: "Aquarius", meaning: "创新，独立，人道" },
  { id: 12, name_cn: "双鱼", name_en: "Pisces", meaning: "同情，灵性，梦幻" },
];

// 宫位数据
const HOUSES = [
  { id: 1, name_cn: "第一宫", name_en: "1st House", meaning: "自我，外表，开始" },
  { id: 2, name_cn: "第二宫", name_en: "2nd House", meaning: "财富，价值，资源" },
  { id: 3, name_cn: "第三宫", name_en: "3rd House", meaning: "沟通，学习，兄弟" },
  { id: 4, name_cn: "第四宫", name_en: "4th House", meaning: "家庭，根基，情感" },
  { id: 5, name_cn: "第五宫", name_en: "5th House", meaning: "创造，娱乐，爱情" },
  { id: 6, name_cn: "第六宫", name_en: "6th House", meaning: "工作，健康，服务" },
  { id: 7, name_cn: "第七宫", name_en: "7th House", meaning: "伙伴，关系，合作" },
  { id: 8, name_cn: "第八宫", name_en: "8th House", meaning: "转化，共享，神秘" },
  { id: 9, name_cn: "第九宫", name_en: "9th House", meaning: "哲学，旅行，高等教育" },
  { id: 10, name_cn: "第十宫", name_en: "10th House", meaning: "事业，地位，成就" },
  { id: 11, name_cn: "第十一宫", name_en: "11th House", meaning: "朋友，团体，愿望" },
  { id: 12, name_cn: "第十二宫", name_en: "12th House", meaning: "潜意识，隐藏，灵性" },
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
  
  if (fireZodiacs.includes(zodiac.name_cn)) {
    score += 10; // 火象星座积极
  } else if (earthZodiacs.includes(zodiac.name_cn)) {
    score += 8; // 土象星座稳定
  } else if (airZodiacs.includes(zodiac.name_cn)) {
    score += 6; // 风象星座灵活
  } else if (waterZodiacs.includes(zodiac.name_cn)) {
    score += 4; // 水象星座情感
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
 * 根据分数获取等级
 */
function getScoreLevel(score: number): string {
  if (score >= 80) return "大吉";
  if (score >= 60) return "吉";
  if (score >= 40) return "中平";
  if (score >= 20) return "凶";
  return "大凶";
}
