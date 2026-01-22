import { getTokenPrice, formatNumber } from "../ave";
import { getDivinationCache } from "../db";

/**
 * 生成Telegram Bot的文字摘要
 * @param contractAddress 合约地址
 * @param tokenSymbol 代币符号
 * @param tokenName 代币名称
 * @param chain 链类型（'solana' | 'ethereum'）
 */
export async function generateTokenSummary(
  contractAddress: string,
  tokenSymbol: string,
  tokenName: string,
  chain: 'solana' | 'ethereum' = 'solana'
): Promise<string> {
  // 1. 获取Ave API数据
  const aveData = await getTokenPrice(contractAddress, chain);
  
  // 2. 获取占卜缓存数据
  const divinationData = await getDivinationCache(contractAddress);
  
  // 3. 构建文字摘要
  const lines: string[] = [];
  
  // 标题
  lines.push(`📖📖 ${tokenSymbol} (${tokenName}) 📖📖`);
  // CA地址
  lines.push(`🪙 CA: \`${contractAddress}\``);
  
  // Ave API数据
  if (aveData) {
    const price = parseFloat(aveData.current_price_usd);
    const priceStr = price < 0.01 ? price.toFixed(6) : price.toFixed(4);
    lines.push(`💰 当前价格: ${priceStr}`);
    
    const marketCap = formatNumber(aveData.market_cap);
    lines.push(`🚀 市值: ${marketCap}`);
    
    const priceChange = parseFloat(aveData.price_change_24h);
    const changeStr = priceChange > 0 ? `+${priceChange.toFixed(2)}%` : `${priceChange.toFixed(2)}%`;
    lines.push(`🔥 24小时涨幅: ${changeStr}`);
    
    const volume = formatNumber(aveData.tx_volume_u_24h);
    lines.push(`🌊 24小时交易量: ${volume}`);
  }
  
  // 占卜数据
  if (divinationData) {
    // 评分
    const liuyaoScore = divinationData.liuyaoScore || 0;
    const liuyaoLevel = getScoreLevel(liuyaoScore);
    lines.push(`☯️ 卦象评分: ${liuyaoScore} (${liuyaoLevel})`);
    
    const meihuaScore = divinationData.meihuaScore || 0;
    const meihuaLevel = getScoreLevel(meihuaScore);
    lines.push(`♣️ 梅花评分: ${meihuaScore} (${meihuaLevel})`);
    
    const tarotScore = divinationData.tarotScore || 0;
    const tarotLevel = getScoreLevel(tarotScore);
    lines.push(`🔮 塔罗评分: ${tarotScore} (${tarotLevel})`);
    
    const diceScore = divinationData.diceScore || 0;
    const diceLevel = getScoreLevel(diceScore);
    lines.push(`🎲 占星骰子: ${diceScore} (${diceLevel})`);
    
    const finalScore = divinationData.finalScore || 0;
    const finalLevel = divinationData.rating || "中平";
    lines.push(`*💯 综合评分: ${finalScore} (${finalLevel})*`);
    
    // 查询次数（数据库中已经是正确的值，不需要+1）
    const queryCount = divinationData.queryCount || 1;
    lines.push(`⏱️ 查询次数: ${queryCount}次`);
  } else {
    lines.push(`⏱️ 查询次数: 1次`);
  }
  
  return lines.join("\n");
}

/**
 * 获取评分等级
 */
function getScoreLevel(score: number): string {
  if (score >= 80) return "大吉";
  if (score >= 60) return "吉";
  if (score >= 40) return "中平";
  if (score >= 20) return "凶";
  return "大凶";
}
