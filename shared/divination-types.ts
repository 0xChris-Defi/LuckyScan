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
  position: string;
  type: "阳" | "阴";
  moving: boolean;
  liuqin: string;
  wuxing: string;
  dizhi: string;
  marker?: string;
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
}

export interface MeihuaGua {
  name: string;
  wuxing: string;
}

export interface MeihuaResult {
  bengua: MeihuaGua;
  hugua: MeihuaGua;
  biangua: MeihuaGua;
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
  tarot: TarotCard[];
  dice: DiceResult;
  scores: ScoreResult;
  timestamp: number;
}
