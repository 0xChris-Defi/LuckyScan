/**
 * 独立塔罗占卜模块
 * 用于Telegram Bot内联模式的塔罗牌占卜功能
 */

// 塔罗牌数据结构
interface TarotCard {
  name: string;
  emoji: string;
  upright: string; // 正位关键词
  reversed: string; // 逆位关键词
  uprightScore: number; // 正位评分影响
  reversedScore: number; // 逆位评分影响
}

// 塔罗牌占卜结果
export interface TarotReading {
  username: string;
  score: number; // 综合评分 0-100
  rating: string; // 评级：大吉/吉/中平/凶/大凶
  theme: string; // 主题关键词
  cards: Array<{
    name: string;
    emoji: string;
    position: '正位' | '逆位';
  }>;
  interpretation: string; // 解读文字
}

// 22张大阿卡纳塔罗牌
const TAROT_CARDS: TarotCard[] = [
  { name: '愚人', emoji: '🃏', upright: '新开始', reversed: '鲁莽', uprightScore: 8, reversedScore: -8 },
  { name: '魔术师', emoji: '🎩', upright: '创造力', reversed: '操纵', uprightScore: 10, reversedScore: -6 },
  { name: '女祭司', emoji: '🔮', upright: '直觉', reversed: '隐秘', uprightScore: 7, reversedScore: -5 },
  { name: '皇后', emoji: '👑', upright: '丰盛', reversed: '依赖', uprightScore: 12, reversedScore: -7 },
  { name: '皇帝', emoji: '🏛️', upright: '权威', reversed: '专制', uprightScore: 10, reversedScore: -10 },
  { name: '教皇', emoji: '⛪', upright: '传统', reversed: '叛逆', uprightScore: 6, reversedScore: -4 },
  { name: '恋人', emoji: '💕', upright: '选择', reversed: '失衡', uprightScore: 11, reversedScore: -8 },
  { name: '战车', emoji: '🏎️', upright: '胜利', reversed: '失控', uprightScore: 13, reversedScore: -12 },
  { name: '力量', emoji: '🦁', upright: '勇气', reversed: '软弱', uprightScore: 11, reversedScore: -9 },
  { name: '隐者', emoji: '🕯️', upright: '内省', reversed: '孤立', uprightScore: 5, reversedScore: -6 },
  { name: '命运之轮', emoji: '🎡', upright: '转机', reversed: '厄运', uprightScore: 14, reversedScore: -14 },
  { name: '正义', emoji: '⚖️', upright: '公平', reversed: '偏见', uprightScore: 9, reversedScore: -7 },
  { name: '倒吊人', emoji: '🙃', upright: '牺牲', reversed: '徒劳', uprightScore: 4, reversedScore: -10 },
  { name: '死神', emoji: '💀', upright: '转变', reversed: '停滞', uprightScore: 6, reversedScore: -11 },
  { name: '节制', emoji: '🔔', upright: '平衡', reversed: '过度', uprightScore: 10, reversedScore: -8 },
  { name: '恶魔', emoji: '😈', upright: '束缚', reversed: '解脱', uprightScore: -5, reversedScore: 8 },
  { name: '塔', emoji: '🗼', upright: '突变', reversed: '灾难', uprightScore: -8, reversedScore: -15 },
  { name: '星星', emoji: '⭐', upright: '希望', reversed: '失望', uprightScore: 15, reversedScore: -10 },
  { name: '月亮', emoji: '🌙', upright: '幻觉', reversed: '恐惧', uprightScore: 3, reversedScore: -12 },
  { name: '太阳', emoji: '☀️', upright: '成功', reversed: '延迟', uprightScore: 16, reversedScore: -5 },
  { name: '审判', emoji: '📯', upright: '觉醒', reversed: '自责', uprightScore: 12, reversedScore: -9 },
  { name: '世界', emoji: '🌍', upright: '完成', reversed: '未竟', uprightScore: 17, reversedScore: -6 }
];

/**
 * 随机抽取塔罗牌
 */
function drawTarotCards(count: number = 3) {
  const shuffled = [...TAROT_CARDS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map(card => ({
    card,
    position: Math.random() > 0.5 ? '正位' as const : '逆位' as const
  }));
}

/**
 * 计算综合评分
 */
function calculateScore(drawnCards: ReturnType<typeof drawTarotCards>): number {
  let score = 50; // 基础分

  drawnCards.forEach(({ card, position }) => {
    if (position === '正位') {
      score += card.uprightScore;
    } else {
      score += card.reversedScore;
    }
  });

  // 添加随机波动 (-5 到 +5)
  score += Math.random() * 10 - 5;

  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * 根据评分获取评级
 */
function getRating(score: number): string {
  if (score >= 80) return '大吉';
  if (score >= 60) return '吉';
  if (score >= 40) return '中平';
  if (score >= 20) return '凶';
  return '大凶';
}

/**
 * 生成主题关键词
 */
function generateTheme(drawnCards: ReturnType<typeof drawTarotCards>): string {
  const keywords = drawnCards.map(({ card, position }) =>
    position === '正位' ? card.upright : card.reversed
  );
  return keywords.join('');
}

/**
 * 生成解读文字
 */
function generateInterpretation(
  drawnCards: ReturnType<typeof drawTarotCards>,
  score: number
): string {
  const card1 = drawnCards[0];
  const card2 = drawnCards[1];
  const card3 = drawnCards[2];

  const keyword1 = card1.position === '正位' ? card1.card.upright : card1.card.reversed;
  const keyword2 = card2.position === '正位' ? card2.card.upright : card2.card.reversed;
  const keyword3 = card3.position === '正位' ? card3.card.upright : card3.card.reversed;

  // 根据评分生成不同的解读模板
  if (score >= 80) {
    return `${keyword1}带来好运，${keyword2}助力前行，${keyword3}迎接成功。`;
  } else if (score >= 60) {
    return `${keyword1}显现，${keyword2}相伴，${keyword3}需注意平衡。`;
  } else if (score >= 40) {
    return `${keyword1}与${keyword2}交织，${keyword3}提醒谨慎前行。`;
  } else if (score >= 20) {
    return `${keyword1}需警惕，${keyword2}带来挑战，${keyword3}需调整心态。`;
  } else {
    return `${keyword1}阻碍前路，${keyword2}增添困难，${keyword3}需耐心等待转机。`;
  }
}

/**
 * 生成完整的塔罗占卜结果
 */
export function generateTarotReading(username: string): TarotReading {
  const drawnCards = drawTarotCards(3);
  const score = calculateScore(drawnCards);
  const rating = getRating(score);
  const theme = generateTheme(drawnCards);
  const interpretation = generateInterpretation(drawnCards, score);

  return {
    username,
    score,
    rating,
    theme,
    cards: drawnCards.map(({ card, position }) => ({
      name: card.name,
      emoji: card.emoji,
      position
    })),
    interpretation
  };
}

/**
 * 格式化塔罗占卜消息
 */
export function formatTarotMessage(reading: TarotReading): string {
  const cardsText = reading.cards
    .map(c => `${c.emoji} ${c.name}${c.position === '逆位' ? '逆位' : ''}`)
    .join(' ');

  return `@${reading.username} ${reading.score}分 (${reading.rating})
${reading.theme}
${cardsText}
${reading.interpretation}`;
}
