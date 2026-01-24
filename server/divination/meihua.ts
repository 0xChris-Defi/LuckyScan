/**
 * 梅花易数算法 (Meihua Yishu)
 * 根据时间生成卦象，输出本卦、互卦、变卦及体用关系
 */

// 八卦基础数据
const BAGUA: Record<number, { name: string; wuxing: string; symbol: string }> = {
  1: { name: "乾", wuxing: "金", symbol: "☰" },
  2: { name: "兑", wuxing: "金", symbol: "☱" },
  3: { name: "离", wuxing: "火", symbol: "☲" },
  4: { name: "震", wuxing: "木", symbol: "☳" },
  5: { name: "巽", wuxing: "木", symbol: "☴" },
  6: { name: "坎", wuxing: "水", symbol: "☵" },
  7: { name: "艮", wuxing: "土", symbol: "☶" },
  8: { name: "坤", wuxing: "土", symbol: "☷" },
};

// 六十四卦卦名
const HEXAGRAM_NAMES: Record<string, string> = {
  "11": "乾为天", "12": "天泽履", "13": "天火同人", "14": "天雷无妄",
  "15": "天风姤", "16": "天水讼", "17": "天山遁", "18": "天地否",
  "21": "泽天夬", "22": "兑为泽", "23": "泽火革", "24": "泽雷随",
  "25": "泽风大过", "26": "泽水困", "27": "泽山咸", "28": "泽地萃",
  "31": "火天大有", "32": "火泽睽", "33": "离为火", "34": "火雷噬嗑",
  "35": "火风鼎", "36": "火水未济", "37": "火山旅", "38": "火地晋",
  "41": "雷天大壮", "42": "雷泽归妹", "43": "雷火丰", "44": "震为雷",
  "45": "雷风恒", "46": "雷水解", "47": "雷山小过", "48": "雷地豫",
  "51": "风天小畜", "52": "风泽中孚", "53": "风火家人", "54": "风雷益",
  "55": "巽为风", "56": "风水涣", "57": "风山渐", "58": "风地观",
  "61": "水天需", "62": "水泽节", "63": "水火既济", "64": "水雷屯",
  "65": "水风井", "66": "坎为水", "67": "水山蹇", "68": "水地比",
  "71": "山天大畜", "72": "山泽损", "73": "山火贲", "74": "山雷颐",
  "75": "山风蛊", "76": "山水蒙", "77": "艮为山", "78": "山地剥",
  "81": "地天泰", "82": "地泽临", "83": "地火明夷", "84": "地雷复",
  "85": "地风升", "86": "地水师", "87": "地山谦", "88": "坤为地",
};

// 五行生克关系
const WUXING_SHENG: Record<string, string> = {
  "金": "水", "水": "木", "木": "火", "火": "土", "土": "金",
};

const WUXING_KE: Record<string, string> = {
  "金": "木", "木": "土", "土": "水", "水": "火", "火": "金",
};

interface MeihuaGua {
  upper: number;
  lower: number;
  name: string;
  wuxing: string;
  upperGuaName: string;  // 上卦名称（乾、兌、离等）
  lowerGuaName: string;  // 下卦名称（乾、兌、离等）
}

interface MeihuaResult {
  bengua: MeihuaGua;
  hugua: MeihuaGua;
  biangua: MeihuaGua;
  cuogua: MeihuaGua;  // 错卦（阴阳互换）
  zonggua: MeihuaGua; // 综卦（上下颠倒）
  dongyao: number;
  ti: string;
  yong: string;
  relationship: string;
  score: number;
  level: string;
  timestamp: number;
}

/**
 * 基于时间戳生成梅花易数卦象
 */
export function generateMeihua(timestamp?: number): MeihuaResult {
  const ts = timestamp || Date.now();
  const date = new Date(ts);
  
  // 提取时间信息
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = date.getHours();
  const minute = date.getMinutes();
  
  // 计算上卦和下卦
  const upperNum = (year + month + day) % 8 || 8;
  const lowerNum = (year + month + day + hour) % 8 || 8;
  
  // 计算动爻（1-6）
  const dongyao = ((year + month + day + hour + minute) % 6) || 6;
  
  // 生成本卦
  const bengua = createGua(upperNum, lowerNum);
  
  // 生成互卦（由本卦2、3、4爻组成下卦，3、4、5爻组成上卦）
  const hugua = createHugua(upperNum, lowerNum);
  
  // 生成变卦（动爱变化）
  const biangua = createBiangua(upperNum, lowerNum, dongyao);
  
  // 生成错卦（阴阳互换）
  const cuogua = createCuogua(upperNum, lowerNum);
  
  // 生成综卦（上下颠倒）
  const zonggua = createZonggua(upperNum, lowerNum);
  
  // 确定体用关系
  const tiYong = determineTiYong(dongyao);
  const ti = tiYong.ti === "upper" ? BAGUA[upperNum].wuxing : BAGUA[lowerNum].wuxing;
  const yong = tiYong.yong === "upper" ? BAGUA[upperNum].wuxing : BAGUA[lowerNum].wuxing;
  
  // 判断体用生克关系
  const relationship = getWuxingRelationship(ti, yong);
  
  // 计算评分
  const score = calculateMeihuaScore(ti, yong, relationship, bengua);
  const level = getScoreLevel(score);
  
  return {
    bengua,
    hugua,
    biangua,
    cuogua,
    zonggua,
    dongyao,
    ti,
    yong,
    relationship,
    score,
    level,
    timestamp: ts,
  };
}

/**
 * 创建卦象
 */
function createGua(upper: number, lower: number): MeihuaGua {
  const hexagramKey = `${upper}${lower}`;
  const name = HEXAGRAM_NAMES[hexagramKey] || "未知卦";
  
  // 卦的五行以下卦为主
  const wuxing = BAGUA[lower]?.wuxing || "金";
  
  return {
    upper,
    lower,
    name,
    wuxing,
    upperGuaName: BAGUA[upper]?.name || "乾",
    lowerGuaName: BAGUA[lower]?.name || "乾",
  };
}

/**
 * 创建互卦
 */
function createHugua(upper: number, lower: number): MeihuaGua {
  // 简化算法：互卦的上下卦根据原卦推导
  const huUpper = ((upper + lower) % 8) || 8;
  const huLower = ((upper + lower + 1) % 8) || 8;
  
  return createGua(huUpper, huLower);
}

/**
 * 创建变卦
 */
function createBiangua(upper: number, lower: number, dongyao: number): MeihuaGua {
  // 根据动爻位置改变上卦或下卦
  let newUpper = upper;
  let newLower = lower;
  
  if (dongyao <= 3) {
    // 动爻在下卦，下卦变化
    newLower = (lower % 8) + 1;
  } else {
    // 动爻在上卦，上卦变化
    newUpper = (upper % 8) + 1;
  }
  
  return createGua(newUpper, newLower);
}

/**
 * 创建错卦（阴阳互换）
 * 错卦是将本卦的所有阴阳爱互换
 * 八卦错对：乾1-坤8, 兌2-艮7, 离3-坎6, 震4-巽5
 */
function createCuogua(upper: number, lower: number): MeihuaGua {
  // 八卦错对关系：1<->8, 2<->7, 3<->6, 4<->5
  const cuoMap: Record<number, number> = {
    1: 8, 2: 7, 3: 6, 4: 5,
    5: 4, 6: 3, 7: 2, 8: 1,
  };
  
  const cuoUpper = cuoMap[upper];
  const cuoLower = cuoMap[lower];
  
  return createGua(cuoUpper, cuoLower);
}

/**
 * 创建综卦（上下颠倒）
 * 综卦是将本卦上下颠倒
 */
function createZonggua(upper: number, lower: number): MeihuaGua {
  // 综卦就是上下卦互换
  return createGua(lower, upper);
}

/**
 * 确定体用关系
 */
function determineTiYong(dongyao: number): { ti: "upper" | "lower"; yong: "upper" | "lower" } {
  // 动爻在下卦，下卦为用，上卦为体
  // 动爻在上卦，上卦为用，下卦为体
  if (dongyao <= 3) {
    return { ti: "upper", yong: "lower" };
  } else {
    return { ti: "lower", yong: "upper" };
  }
}

/**
 * 判断五行生克关系
 */
function getWuxingRelationship(ti: string, yong: string): string {
  if (ti === yong) return "比和";
  if (WUXING_SHENG[ti] === yong) return "体生用（泄）";
  if (WUXING_SHENG[yong] === ti) return "用生体（吉）";
  if (WUXING_KE[ti] === yong) return "体克用（吉）";
  if (WUXING_KE[yong] === ti) return "用克体（凶）";
  return "无直接关系";
}

/**
 * 计算梅花易数评分
 */
function calculateMeihuaScore(ti: string, yong: string, relationship: string, bengua: MeihuaGua): number {
  let score = 50; // 基础分
  
  // 根据体用关系调整分数
  if (relationship === "用生体（吉）") {
    score += 25;
  } else if (relationship === "体克用（吉）") {
    score += 20;
  } else if (relationship === "比和") {
    score += 10;
  } else if (relationship === "体生用（泄）") {
    score -= 10;
  } else if (relationship === "用克体（凶）") {
    score -= 25;
  }
  
  // 根据卦名调整（吉卦加分，凶卦减分）
  const jiGua = ["乾为天", "坤为地", "地天泰", "水火既济", "天雷无妄", "风雷益"];
  const xiongGua = ["天地否", "山泽损", "泽山咸", "水山蹇", "地水师"];
  
  if (jiGua.some(g => bengua.name.includes(g.slice(0, 2)))) {
    score += 10;
  }
  if (xiongGua.some(g => bengua.name.includes(g.slice(0, 2)))) {
    score -= 10;
  }
  
  // 根据五行属性调整
  if (ti === "金" || ti === "木") {
    score += 5; // 金木较吉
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
