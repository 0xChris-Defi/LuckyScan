/**
 * 共享的占卜数据类型定义
 * 用于前后端类型一致性
 */

export interface TokenInfo {
  name: string;
  symbol: string;
  address: string;
  price: number;
  price_change_1h: number;
  price_change_24h: number;
  market_cap: number;
  fdv: number;
  liquidity: number;
  volume_24h: number;
  chain: string;
  pair_address: string;
  dex: string;
}

export interface YaoLine {
  position: string;      // 初、二、三、四、五、上
  type: "阳" | "阴";         // 阳爱或阴爱
  moving: boolean;       // 是否动爱
  liuqin: string;        // 六亲：兄、子、财、官、父
  wuxing: string;        // 五行：金、木、水、火、土
  dizhi: string;         // 地支：子、丑、寅、卢、辰、巳、午、未、申、酉、戌、亥
  tiangan?: string;      // 天干：甲、乙、丙、丁、戊、己、庚、辛、壬、癸
  liushen?: string;      // 六神：龙、玄、虎、蛇、勾、雀
  marker?: string;       // 世应标记：世、应
  fushen?: {             // 伏神信息
    liuqin: string;
    tiangan: string;
    wuxing: string;
  };
}

export interface Hexagram {
  name: string;
  lines: YaoLine[];
}

export interface LiuyaoResult {
  bengua: Hexagram;
  biangua: Hexagram | null;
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
}

export interface MeihuaGua {
  name: string;
  wuxing: string;
  upper: number;  // 上卦编号 1-8
  lower: number;  // 下卦编号 1-8
  upperGuaName: string;  // 上卦名称（乾、兌、离等）
  lowerGuaName: string;  // 下卦名称（乾、兌、离等）
}

export interface MeihuaResult {
  bengua: MeihuaGua;
  hugua: MeihuaGua;
  biangua: MeihuaGua;
  cuogua: MeihuaGua;
  zonggua: MeihuaGua;
  ti: string;
  yong: string;
  relationship: string;
}

export interface TarotCard {
  name_cn: string;
  name_en: string;
  orientation: "正位" | "逆位";
  meaning: string;
  position: string;
}

export interface TarotResult {
  cards: TarotCard[];
  score: number;
  level: string;
  timestamp: number;
}

export interface DiceResult {
  planet: { name_cn: string; name_en: string; meaning: string };
  zodiac: { name_cn: string; name_en: string; meaning: string };
  house: { name_cn: string; name_en: string; meaning: string };
  interpretation: string;
}

export interface ScoreDetail {
  score: number;
  level: string;
}

export interface ScoreResult {
  total_score: number;
  level: string;
  individual_scores: {
    liuyao: ScoreDetail;
    meihua: ScoreDetail;
    tarot: ScoreDetail;
    dice: ScoreDetail;
  };
}

export interface DivinationReport {
  token_info: TokenInfo;
  liuyao: LiuyaoResult;
  meihua: MeihuaResult;
  tarot: TarotResult;
  dice: DiceResult;
  scores: ScoreResult;
  timestamp: number;
}
