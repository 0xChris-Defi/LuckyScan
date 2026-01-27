/**
 * 六爱排盘算法 (Liu Yao)
 * 基于时间戳起卦，展示本卦、变卦、六亲、世应
 */

import { Solar, Lunar } from 'lunar-typescript';

// 八卦基础数据
const TRIGRAMS: Record<number, { name: string; nature: string }> = {
  1: { name: "乾", nature: "金" },
  2: { name: "兑", nature: "金" },
  3: { name: "离", nature: "火" },
  4: { name: "震", nature: "木" },
  5: { name: "巽", nature: "木" },
  6: { name: "坎", nature: "水" },
  7: { name: "艮", nature: "土" },
  8: { name: "坤", nature: "土" },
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

// 六亲关系
const LIUQIN_MAP: Record<string, Record<string, string>> = {
  "金": { "金": "兄", "水": "孙", "木": "财", "火": "官", "土": "父" },
  "木": { "木": "兄", "火": "孙", "土": "财", "金": "官", "水": "父" },
  "水": { "水": "兄", "木": "孙", "火": "财", "土": "官", "金": "父" },
  "火": { "火": "兄", "土": "孙", "金": "财", "水": "官", "木": "父" },
  "土": { "土": "兄", "金": "孙", "水": "财", "木": "官", "火": "父" },
};

// 地支五行
const DIZHI_WUXING: Record<string, string> = {
  "子": "水", "丑": "土", "寅": "木", "卯": "木", "辰": "土", "巳": "火",
  "午": "火", "未": "土", "申": "金", "酉": "金", "戌": "土", "亥": "水",
};

// 地支配六爻
const DIZHI_SEQUENCE = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

interface YaoLine {
  position: string;      // 初、二、三、四、五、上
  type: "阳" | "阴";         // 阳爱或阴爱
  moving: boolean;       // 是否动爱
  liuqin: string;        // 六亲：兄、子、财、官、父
  wuxing: string;        // 五行：金、木、水、火、土
  dizhi: string;         // 地支：子、丑、寅、卯、辰、巳、午、未、申、酉、戌、亥
  tiangan?: string;      // 天干：甲、乙、丙、丁、戊、己、庚、辛、壬、癸
  liushen?: string;      // 六神：龙、玄、虎、蛇、勾、雀
  marker?: string;       // 世应标记：世、应
  fushen?: {             // 伏神信息
    liuqin: string;
    tiangan: string;
    wuxing: string;
  };
}

interface Hexagram {
  name: string;
  upper: number;
  lower: number;
  lines: YaoLine[];
}

interface LiuYaoResult {
  bengua: Hexagram;
  biangua?: Hexagram;
  timestamp: number;
  ganzhi: {
    year: string;
    month: string;
    day: string;
    hour: string;
  };
  jieqi: {             // 节气
    current: string;   // 当前节气
    start: string;     // 开始日期
    end: string;       // 结束日期
  };
  kongwang: {          // 空亡
    day: string;       // 日空
    hour: string;      // 时空
  };
  lunarDate: string;   // 农历日期
  guashen?: string;    // 卦身
  score: number;
  level: string;
}

/**
 * 基于时间戳生成六爻卦象
 */
export function generateLiuYao(timestamp?: number): LiuYaoResult {
  const ts = timestamp || Date.now();
  
  // 使用时间戳生成六个爻（0-3，0和3为变爻）
  const lines: number[] = [];
  let tempTs = ts;
  for (let i = 0; i < 6; i++) {
    lines.push((tempTs % 4));
    tempTs = Math.floor(tempTs / 4);
  }

  // 确定上下卦
  const lowerSum = lines.slice(0, 3).reduce((a, b) => a + b, 0);
  const upperSum = lines.slice(3, 6).reduce((a, b) => a + b, 0);
  
  const lowerGua = (lowerSum % 8) + 1;
  const upperGua = (upperSum % 8) + 1;

  // 计算干支先，以便获取日干
  const ganzhiDataTemp = calculateGanzhi(ts);
  const dayGanTemp = ganzhiDataTemp.day.charAt(0);
  
  // 生成本卦（传入日干）
  const bengua = generateHexagram(upperGua, lowerGua, lines, dayGanTemp);
  
  // 生成变卦（如果有变爱）
  const hasMoving = lines.some(l => l === 0 || l === 3);
  let biangua: Hexagram | undefined;
  
  if (hasMoving) {
    const changedLines = lines.map(l => {
      if (l === 0) return 1; // 老阴变阳
      if (l === 3) return 2; // 老阳变阴
      return l;
    });
    
    const changedLowerSum = changedLines.slice(0, 3).reduce((a, b) => a + b, 0);
    const changedUpperSum = changedLines.slice(3, 6).reduce((a, b) => a + b, 0);
    
    const changedLowerGua = (changedLowerSum % 8) + 1;
    const changedUpperGua = (changedUpperSum % 8) + 1;
    
    biangua = generateHexagram(changedUpperGua, changedLowerGua, changedLines, dayGanTemp);
  }

  // 计算干支、节气、空亡
  const ganzhiData = calculateGanzhi(ts);
  
  // 提取日干（用于计算六神）
  const dayGan = ganzhiData.day.charAt(0); // 获取日干支的第一个字（天干）

  // 获取农历月份（用于月令旺衰判断）
  const lunar = Solar.fromYmdHms(
    new Date(ts).getFullYear(),
    new Date(ts).getMonth() + 1,
    new Date(ts).getDate(),
    new Date(ts).getHours(),
    new Date(ts).getMinutes(),
    new Date(ts).getSeconds()
  ).getLunar();
  const lunarMonth = lunar.getMonth(); // 农历月份（1-12）
  
  // 计算评分
  const score = calculateLiuYaoScore(bengua, lunarMonth, dayGan, biangua);
  const level = getScoreLevel(score);

  return {
    bengua,
    biangua,
    timestamp: ts,
    ganzhi: {
      year: ganzhiData.year,
      month: ganzhiData.month,
      day: ganzhiData.day,
      hour: ganzhiData.hour,
    },
    jieqi: ganzhiData.jieqi,
    kongwang: ganzhiData.kongwang,
    lunarDate: ganzhiData.lunarDate,
    score,
    level,
  };
}

/**
 * 计算六神
 * @param dayGan 日干（甲、乙、丙、丁、戊、己、庚、辛、壬、癸）
 * @returns 六神序列（从初爱到上爱）
 */
function calculateLiushen(dayGan: string): string[] {
  // 六神序列：青龙、朱雀、勾陈、腾蛇、白虎、玄武
  const LIUSHEN_SEQUENCE = ["龙", "雀", "勾", "蛇", "虎", "武"];
  
  // 根据日干确定初爱的六神
  const LIUSHEN_START_MAP: Record<string, number> = {
    "甲": 0, "乙": 0,  // 龙（青龙）
    "丙": 1, "丁": 1,  // 雀（朱雀）
    "戊": 2,           // 勾（勾陈）
    "己": 3,           // 蛇（腾蛇）
    "庚": 4, "辛": 4,  // 虎（白虎）
    "壬": 5, "癸": 5,  // 武（玄武）
  };
  
  const startIndex = LIUSHEN_START_MAP[dayGan] ?? 0;
  const result: string[] = [];
  
  // 从初爱到上爱依次排列
  for (let i = 0; i < 6; i++) {
    result.push(LIUSHEN_SEQUENCE[(startIndex + i) % 6]);
  }
  
  return result;
}

/**
 * 生成卦象详情
 */
function generateHexagram(upper: number, lower: number, lines: number[], dayGan?: string): Hexagram {
  const hexagramKey = `${upper}${lower}`;
  const name = HEXAGRAM_NAMES[hexagramKey] || "未知卦";
  
  // 获取卦的五行属性（以下卦为主）
  const guaWuxing = TRIGRAMS[lower]?.nature || "金";
  
  // 生成六爱详情
  const yaoLines: YaoLine[] = [];
  const positions = ["初", "二", "三", "四", "五", "上"];
  
  // 计算六神（如果提供了日干）
  const liushenSequence = dayGan ? calculateLiushen(dayGan) : undefined;
  
  // 确定世应位置（简化版本）
  const shiYingPos = getShiYingPosition(upper, lower);
  
  for (let i = 0; i < 6; i++) {
    const lineValue = lines[i];
    const isYang = lineValue === 2 || lineValue === 3;
    const isMoving = lineValue === 0 || lineValue === 3;
    
    // 确定地支
    const dizhiIndex = (lower + i) % 12;
    const dizhi = DIZHI_SEQUENCE[dizhiIndex];
    const wuxing = DIZHI_WUXING[dizhi] || "金";
    
    // 确定六亲
    const liuqin = LIUQIN_MAP[guaWuxing]?.[wuxing] || "兄";
    
    // 确定世应标记
    let marker: string | undefined;
    if (i === shiYingPos.shi) marker = "世";
    if (i === shiYingPos.ying) marker = "应";
    
    yaoLines.push({
      position: positions[i],
      type: isYang ? "阳" : "阴",
      moving: isMoving,
      liuqin,
      wuxing,
      dizhi,
      marker,
      liushen: liushenSequence?.[i],
    });
  }
  
  return {
    name,
    upper,
    lower,
    lines: yaoLines,
  };
}

/**
 * 确定世应位置（简化算法）
 */
function getShiYingPosition(upper: number, lower: number): { shi: number; ying: number } {
  // 简化版本：世在三爻，应在六爻
  // 实际算法更复杂，需要根据八宫归属判断
  const diff = Math.abs(upper - lower);
  
  if (diff === 0) {
    return { shi: 2, ying: 5 }; // 八纯卦
  } else if (diff <= 2) {
    return { shi: 3, ying: 0 }; // 游魂卦
  } else {
    return { shi: 4, ying: 1 }; // 归魂卦
  }
}

/**
 * 计算六爻评分（优化版）
 * 核心改进：
 * 1. 添加爻位权重（世爻>应爻>其他爻）
 * 2. 优化动爻判断（区分世应用神）
 * 3. 简化五行生克（只判断核心关系）
 */
function calculateLiuYaoScore(bengua: Hexagram, lunarMonth: number, dayGan: string, biangua?: Hexagram): number {
  let score = 50; // 基础分
  
  // 获取关键爻位
  const shiLine = bengua.lines.find(l => l.marker === "世"); // 世爻（自己）
  const yingLine = bengua.lines.find(l => l.marker === "应"); // 应爻（对方）
  const movingLines = bengua.lines.filter(l => l.moving); // 所有动爻
  
  // 获取月令五行
  const monthElement = getMonthElement(lunarMonth);
  
  // 获取六神顺序
  const liushenOrder = getLiushenOrder(dayGan);
  
  // === 1. 动爻数量基础分（降低权重） ===
  const movingCount = movingLines.length;
  if (movingCount === 0) {
    score += 6; // 无动爻，静卢，稳定
  } else if (movingCount === 1) {
    score += 10; // 一爻动，最吉
  } else if (movingCount === 2 || movingCount === 3) {
    score += 3; // 两三爻动，尚可
  } else if (movingCount >= 4) {
    score -= 10; // 四爻以上动，乱卢，凶
  }
  
  // === 2. 世爻状态（降低权重） ===
  if (shiLine) {
    // 世爻阴阳属性
    if (shiLine.type === "阳") {
      score += 8; // 阳爻主动、强劲
    } else {
      score += 4; // 阴爻柔顺、守势
    }
    
    // 世爻六亲（用神判断）
    if (shiLine.liuqin === "财") {
      score += 10; // 财爻持世，大吉（财运亨通）
    } else if (shiLine.liuqin === "子") {
      score += 8; // 子孙持世，吉（生气旺盛）
    } else if (shiLine.liuqin === "兄") {
      score -= 4; // 兄弟持世，不利（竞争耗财）
    } else if (shiLine.liuqin === "官") {
      score -= 6; // 官鬶持世，凶（压力大）
    } else if (shiLine.liuqin === "父") {
      score += 2; // 父母持世，中平（有靠山）
    }
    
    // 世爻动静
    if (shiLine.moving) {
      score += 12; // 世爻发动，大吉（主动出击）
    }
  }
  
  // === 3. 应爻状态（降低权重） ===
  if (yingLine) {
    // 应爻阴阳属性
    if (yingLine.type === "阳") {
      score += 4; // 应爻阳，对方强劲
    } else {
      score += 2; // 应爻阴，对方柔弱
    }
    
    // 应爻动静
    if (yingLine.moving) {
      score -= 6; // 应爻发动，不利（对方主动）
    }
  }
  
  // === 4. 用神动爻判断 ===
  // 找出财爻和子孙爻（通常为用神）
  const yongshenMovingLines = bengua.lines.filter(l => 
    (l.liuqin === "财" || l.liuqin === "子") && l.moving
  );
  
  yongshenMovingLines.forEach(() => {
    score += 7; // 用神发动，吉
  });
  
  // === 5. 忌神动爻判断 ===
  // 找出官鬼和兄弟爻（通常为忌神）
  const jishenMovingLines = bengua.lines.filter(l => 
    (l.liuqin === "官" || l.liuqin === "兄") && l.moving
  );
  
  jishenMovingLines.forEach(() => {
    score -= 6; // 忌神发动，凶
  });
  
  // === 6. 简化五行生克关系（降低权重） ===
  // 只判断世爻与其他关键爻的生克
  if (shiLine && yingLine) {
    const shengkeScore = checkShengke(shiLine.wuxing, yingLine.wuxing);
    score += shengkeScore * 0.7; // 降低权重
  }
  
  // === 7. 五行平衡度检查（降低权重） ===
  const balanceScore = checkWuxingBalance(bengua.lines);
  score += balanceScore * 0.6; // 降低权重
  
  // === 8. 六神配置评分（新增） ===
  bengua.lines.forEach((line, index) => {
    const liushen = liushenOrder[index];
    const isShiyao = line.marker === "世";
    const liushenScore = calculateLiushenScore(liushen, line.liuqin, isShiyao, line.moving);
    score += liushenScore * 0.6; // 六神权重系数
  });
  
  // === 9. 月令旺衰判断（新增） ===
  // 世爻旺衰
  if (shiLine) {
    const shiStrength = getElementStrength(shiLine.wuxing, monthElement);
    const shiStrengthScore = getStrengthScore(shiStrength, "世爻");
    score += shiStrengthScore;
  }
  
  // 应爻旺衰
  if (yingLine) {
    const yingStrength = getElementStrength(yingLine.wuxing, monthElement);
    const yingStrengthScore = getStrengthScore(yingStrength, "应爻");
    score += yingStrengthScore;
  }
  
  // 用神旺衰（财爻、子孙爻）
  const yongshenLines = bengua.lines.filter(l => 
    l.liuqin === "财" || l.liuqin === "子"
  );
  yongshenLines.forEach(line => {
    const strength = getElementStrength(line.wuxing, monthElement);
    const strengthScore = getStrengthScore(strength, "用神");
    score += strengthScore * 0.5; // 非世应爻权重降低
  });
  
  // 忌神旺衰（官鬼、兄弟爻）
  const jishenLines = bengua.lines.filter(l => 
    l.liuqin === "官" || l.liuqin === "兄"
  );
  jishenLines.forEach(line => {
    const strength = getElementStrength(line.wuxing, monthElement);
    const strengthScore = getStrengthScore(strength, "忌神");
    score += strengthScore * 0.5; // 非世应爻权重降低
  });
  
  return Math.max(0, Math.min(100, score));
}

/**
 * 获取农历月份对应的当令五行
 */
function getMonthElement(lunarMonth: number): string {
  if ([1, 2].includes(lunarMonth)) return "木"; // 春季
  if ([4, 5].includes(lunarMonth)) return "火"; // 夏季
  if ([7, 8].includes(lunarMonth)) return "金"; // 秋季
  if ([10, 11].includes(lunarMonth)) return "水"; // 冬季
  return "土"; // 四季月（3, 6, 9, 12月）
}

/**
 * 判断五行旺衰状态
 * @param element 要判断的五行
 * @param monthElement 当月令的五行
 * @returns 旺、相、休、囚、死
 */
function getElementStrength(
  element: string,
  monthElement: string
): "旺" | "相" | "休" | "囚" | "死" {
  // 五行旺衰表
  const strengthMap: Record<string, Record<string, "旺" | "相" | "休" | "囚" | "死">> = {
    木: { 木: "旺", 火: "相", 水: "休", 金: "囚", 土: "死" },
    火: { 火: "旺", 土: "相", 木: "休", 水: "囚", 金: "死" },
    土: { 土: "旺", 金: "相", 火: "休", 木: "囚", 水: "死" },
    金: { 金: "旺", 水: "相", 土: "休", 火: "囚", 木: "死" },
    水: { 水: "旺", 木: "相", 金: "休", 土: "囚", 火: "死" },
  };
  return strengthMap[monthElement][element];
}

/**
 * 根据旺衰状态计算分数
 * @param strength 旺衰状态
 * @param role 爻的角色
 */
function getStrengthScore(
  strength: "旺" | "相" | "休" | "囚" | "死",
  role: "世爻" | "应爻" | "用神" | "忌神"
): number {
  const scoreMap: Record<string, Record<string, number>> = {
    世爻: { 旺: 20, 相: 12, 休: 5, 囚: -8, 死: -15 },
    应爻: { 旺: -10, 相: -5, 休: 0, 囚: 5, 死: 10 },
    用神: { 旺: 15, 相: 10, 休: 3, 囚: -5, 死: -10 },
    忌神: { 旺: -15, 相: -10, 休: -3, 囚: 5, 死: 10 },
  };
  return scoreMap[role][strength];
}

/**
 * 六神类型
 */
type LiushenType = "青龙" | "朱雀" | "勾陈" | "腾蛇" | "白虎" | "玄武";

/**
 * 根据日干获取六神顺序
 */
function getLiushenOrder(dayGan: string): LiushenType[] {
  const orderMap: Record<string, LiushenType[]> = {
    甲: ["青龙", "朱雀", "勾陈", "腾蛇", "白虎", "玄武"],
    乙: ["青龙", "朱雀", "勾陈", "腾蛇", "白虎", "玄武"],
    丙: ["朱雀", "勾陈", "腾蛇", "白虎", "玄武", "青龙"],
    丁: ["朱雀", "勾陈", "腾蛇", "白虎", "玄武", "青龙"],
    戊: ["勾陈", "腾蛇", "白虎", "玄武", "青龙", "朱雀"],
    己: ["腾蛇", "白虎", "玄武", "青龙", "朱雀", "勾陈"],
    庚: ["白虎", "玄武", "青龙", "朱雀", "勾陈", "腾蛇"],
    辛: ["白虎", "玄武", "青龙", "朱雀", "勾陈", "腾蛇"],
    壬: ["玄武", "青龙", "朱雀", "勾陈", "腾蛇", "白虎"],
    癸: ["玄武", "青龙", "朱雀", "勾陈", "腾蛇", "白虎"],
  };
  return orderMap[dayGan] || orderMap["甲"]; // 默认用甲日
}

/**
 * 计算六神评分
 * @param liushen 六神类型
 * @param liuqin 六亲（父母、兄弟、子孙、妻财、官鬼）
 * @param isShiyao 是否世爻
 * @param isDongyao 是否动爻
 */
function calculateLiushenScore(
  liushen: LiushenType,
  liuqin: string,
  isShiyao: boolean,
  isDongyao: boolean
): number {
  let score = 0;
  
  // 青龙评分（吉神）
  if (liushen === "青龙") {
    if (isShiyao) score += 15;
    else if (liuqin === "财") score += 12;
    else if (liuqin === "子") score += 10;
    else if (liuqin === "官") score += 5;
    else if (liuqin === "兄") score += 3;
    if (isDongyao) score += 8;
  }
  
  // 朱雀评分（中性偏凶）
  if (liushen === "朱雀") {
    if (isShiyao) score -= 8;
    else if (liuqin === "官") score -= 12;
    else if (liuqin === "兄") score -= 10;
    else if (liuqin === "财") score -= 5;
    else if (liuqin === "父") score += 5; // 特例：文书有利
    if (isDongyao) score -= 5;
  }
  
  // 勾陈评分（中性偏凶）
  if (liushen === "勾陈") {
    if (isShiyao) score -= 10;
    else if (liuqin === "官") score -= 15;
    else if (liuqin === "财") score -= 8;
    else if (liuqin === "父") score += 3; // 特例：不动产有利
    if (isDongyao) score -= 8;
  }
  
  // 腾蛇评分（凶神）
  if (liushen === "腾蛇") {
    if (isShiyao) score -= 12;
    else if (liuqin === "官") score -= 18;
    else if (liuqin === "财") score -= 10;
    else if (liuqin === "兄") score -= 8;
    if (isDongyao) score -= 10;
  }
  
  // 白虎评分（凶神）
  if (liushen === "白虎") {
    if (isShiyao) score -= 15;
    else if (liuqin === "官") score -= 20;
    else if (liuqin === "财") score -= 12;
    else if (liuqin === "兄") score -= 10;
    else if (liuqin === "子") score -= 8;
    if (isDongyao) score -= 12;
  }
  
  // 玄武评分（凶神）
  if (liushen === "玄武") {
    if (isShiyao) score -= 12;
    else if (liuqin === "财") score -= 15;
    else if (liuqin === "官") score -= 10;
    else if (liuqin === "兄") score -= 8;
    if (isDongyao) score -= 10;
  }
  
  return score;
}

/**
 * 检查两个五行之间的生克关系
 * @param wuxing1 世爻五行
 * @param wuxing2 应爻五行
 */
function checkShengke(wuxing1: string, wuxing2: string): number {
  // 五行相生：金生水、水生木、木生火、火生土、土生金
  const shengMap: Record<string, string> = {
    "金": "水", "水": "木", "木": "火", "火": "土", "土": "金",
  };
  
  // 五行相克：金克木、木克土、土克水、水克火、火克金
  const keMap: Record<string, string> = {
    "金": "木", "木": "土", "土": "水", "水": "火", "火": "金",
  };
  
  if (wuxing1 === wuxing2) {
    return 5; // 比和，小吉
  } else if (shengMap[wuxing1] === wuxing2) {
    return -5; // 世生应（我生他），泄气，不利
  } else if (shengMap[wuxing2] === wuxing1) {
    return 10; // 应生世（他生我），得生，大吉
  } else if (keMap[wuxing1] === wuxing2) {
    return 8; // 世克应（我克他），制住对方，吉
  } else if (keMap[wuxing2] === wuxing1) {
    return -12; // 应克世（他克我），被克，大凶
  }
  
  return 0; // 无直接关系
}

/**
 * 检查五行平衡
 */
function checkWuxingBalance(lines: YaoLine[]): number {
  const wuxingCount: Record<string, number> = {};
  
  lines.forEach(line => {
    wuxingCount[line.wuxing] = (wuxingCount[line.wuxing] || 0) + 1;
  });
  
  // 五行分布越均衡，分数越高
  const counts = Object.values(wuxingCount);
  const max = Math.max(...counts);
  const min = Math.min(...counts);
  
  if (max - min <= 1) return 10; // 非常均衡
  if (max - min <= 2) return 5;  // 较均衡
  if (max - min >= 4) return -10; // 失衡
  
  return 0;
}

/**
 * 查找空亡
 */
function getKongwang(ganzhi: string): string {
  // 空亡表（根据十天干起头的六十甲子）
  const KONGWANG_MAP: Record<string, string> = {
    // 甲子旬（甲子、乙丑、丙寅、丁卯、戊辰、己巳、庚午、辛未、壬申、癸酉）→ 空戌亥
    "甲子": "戌亥", "乙丑": "戌亥", "丙寅": "戌亥", "丁卯": "戌亥", "戊辰": "戌亥", 
    "己巳": "戌亥", "庚午": "戌亥", "辛未": "戌亥", "壬申": "戌亥", "癸酉": "戌亥",
    
    // 甲戌旬（甲戌、乙亥、丙子、丁丑、戊寅、己卯、庚辰、辛巳、壬午、癸未）→ 空申酉
    "甲戌": "申酉", "乙亥": "申酉", "丙子": "申酉", "丁丑": "申酉", "戊寅": "申酉",
    "己卯": "申酉", "庚辰": "申酉", "辛巳": "申酉", "壬午": "申酉", "癸未": "申酉",
    
    // 甲申旬（甲申、乙酉、丙戌、丁亥、戊子、己丑、庚寅、辛卯、壬辰、癸巳）→ 空午未
    "甲申": "午未", "乙酉": "午未", "丙戌": "午未", "丁亥": "午未", "戊子": "午未",
    "己丑": "午未", "庚寅": "午未", "辛卯": "午未", "壬辰": "午未", "癸巳": "午未",
    
    // 甲午旬（甲午、乙未、丙申、丁酉、戊戌、己亥、庚子、辛丑、壬寅、癸卯）→ 空辰巳
    "甲午": "辰巳", "乙未": "辰巳", "丙申": "辰巳", "丁酉": "辰巳", "戊戌": "辰巳",
    "己亥": "辰巳", "庚子": "辰巳", "辛丑": "辰巳", "壬寅": "辰巳", "癸卯": "辰巳",
    
    // 甲辰旬（甲辰、乙巳、丙午、丁未、戊申、己酉、庚戌、辛亥、壬子、癸丑）→ 空寅卯
    "甲辰": "寅卯", "乙巳": "寅卯", "丙午": "寅卯", "丁未": "寅卯", "戊申": "寅卯",
    "己酉": "寅卯", "庚戌": "寅卯", "辛亥": "寅卯", "壬子": "寅卯", "癸丑": "寅卯",
    
    // 甲寅旬（甲寅、乙卯、丙辰、丁巳、戊午、己未、庚申、辛酉、壬戌、癸亥）→ 空子丑
    "甲寅": "子丑", "乙卯": "子丑", "丙辰": "子丑", "丁巳": "子丑", "戊午": "子丑",
    "己未": "子丑", "庚申": "子丑", "辛酉": "子丑", "壬戌": "子丑", "癸亥": "子丑",
  };
  
  return KONGWANG_MAP[ganzhi] || '未知';
}

/**
 * 计算干支、节气、空亡
 */
function calculateGanzhi(timestamp: number): { 
  year: string; 
  month: string; 
  day: string; 
  hour: string;
  jieqi: { current: string; start: string; end: string };
  kongwang: { day: string; hour: string };
  lunarDate: string;
} {
  // 转换为北京时间 (UTC+8)
  const date = new Date(timestamp);
  const beijingOffset = 8 * 60; // 北京时区 UTC+8
  const localOffset = date.getTimezoneOffset(); // 本地时区偏移（分钟）
  const beijingTime = new Date(timestamp + (beijingOffset + localOffset) * 60 * 1000);
  
  // 使用北京时间计算干支
  const solar = Solar.fromYmdHms(
    beijingTime.getFullYear(),
    beijingTime.getMonth() + 1,
    beijingTime.getDate(),
    beijingTime.getHours(),
    beijingTime.getMinutes(),
    beijingTime.getSeconds()
  );
  const lunar = solar.getLunar();
  
  // 获取干支
  const yearGanzhi = lunar.getYearInGanZhi();
  const monthGanzhi = lunar.getMonthInGanZhi();
  const dayGanzhi = lunar.getDayInGanZhi();
  const hourGanzhi = lunar.getTimeInGanZhi();
  
  // 获取节气信息
  const currentJieqi = lunar.getCurrentJieQi();
  const nextJieqi = lunar.getNextJieQi();
  const prevJieqi = lunar.getPrevJieQi();
  
  // 计算空亡
  const dayKongwang = getKongwang(dayGanzhi);
  const hourKongwang = getKongwang(hourGanzhi);
  
  // 获取农历日期
  const lunarMonth = lunar.getMonthInChinese();
  const lunarDay = lunar.getDayInChinese();
  
  return {
    year: yearGanzhi,
    month: monthGanzhi,
    day: dayGanzhi,
    hour: hourGanzhi,
    jieqi: {
      current: currentJieqi?.getName() || prevJieqi?.getName() || '未知',
      start: prevJieqi?.getSolar().toYmd() || '',
      end: nextJieqi?.getSolar().toYmd() || '',
    },
    kongwang: {
      day: dayKongwang,
      hour: hourKongwang,
    },
    lunarDate: `${lunarMonth}${lunarDay}`,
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
