/**
 * Telegram Bot占卜生成辅助函数
 * 复用divinationRouter的逻辑，为Bot提供自动生成占卜报告的能力
 */

import { getTokenInfo } from "../data/dexscreener";
import { generateLiuYao } from "../divination/liuyao";
import { generateMeihua } from "../divination/meihua";
import { generateTarot } from "../divination/tarot";
import { generateAstroDice } from "../divination/dice";
import { calculateTotalScore } from "../divination/scoring";
import { createDivinationCache } from "../db";

/**
 * 为指定代币生成占卜报告并保存到缓存
 * @param contractAddress 合约地址
 * @param chain 链类型（'solana' | 'ethereum'）
 */
export async function generateDivinationReport(
  contractAddress: string,
  chain: 'solana' | 'ethereum' = 'solana'
) {
  // 统一转换为小写，避免大小写敏感问题
  const normalizedCA = contractAddress.toLowerCase();
  
  console.log(`[generateDivinationReport] 📊 Starting for CA: ${contractAddress}, chain: ${chain}`);
  
  // 1. 获取代币信息（使用原始地址查询API）
  console.log(`[generateDivinationReport] 🔍 Fetching token info for ${contractAddress}...`);
  const tokenInfo = await getTokenInfo(contractAddress);
  if (!tokenInfo) {
    console.error(`[generateDivinationReport] ❌ Failed to get token info for ${contractAddress}`);
    throw new Error("无法获取代币信息，请检查合约地址是否正确");
  }
  console.log(`[generateDivinationReport] ✅ Token info retrieved: ${tokenInfo.symbol} (${tokenInfo.name})`);

  // 2. 使用当前时间戳生成占卜结果
  const timestamp = Date.now();

  // 3. 生成各种占卜结果
  const liuyaoResult = generateLiuYao(timestamp);
  const meihuaResult = generateMeihua(timestamp);
  const tarotResult = generateTarot(timestamp);
  const diceResult = generateAstroDice(timestamp);

  // 4. 计算综合评分
  const scores = calculateTotalScore(
    liuyaoResult.score,
    meihuaResult.score,
    tarotResult.score,
    diceResult.score
  );

  // 5. 获取评分等级
  function getScoreLevel(score: number): string {
    if (score >= 80) return "大吉";
    if (score >= 60) return "吉";
    if (score >= 40) return "中平";
    if (score >= 20) return "凶";
    return "大凶";
  }

  // 6. 保存到占卜缓存（使用小写地址）
  console.log(`[generateDivinationReport] 💾 Saving to cache for ${normalizedCA}...`);
  await createDivinationCache({
    contractAddress: normalizedCA,
    tokenSymbol: tokenInfo.symbol,
    tokenName: tokenInfo.name,
    liuyaoData: JSON.stringify({
      bengua: {
        name: liuyaoResult.bengua.name,
        lines: liuyaoResult.bengua.lines,
      },
      biangua: liuyaoResult.biangua
        ? {
            name: liuyaoResult.biangua.name,
            lines: liuyaoResult.biangua.lines,
          }
        : null,
      ganzhi: liuyaoResult.ganzhi,
      jieqi: liuyaoResult.jieqi,
      kongwang: liuyaoResult.kongwang,
      lunarDate: liuyaoResult.lunarDate,
    }),
    meihuaData: JSON.stringify({
      bengua: {
        name: meihuaResult.bengua.name,
        wuxing: meihuaResult.bengua.wuxing,
        upper: meihuaResult.bengua.upper,
        lower: meihuaResult.bengua.lower,
        upperGuaName: meihuaResult.bengua.upperGuaName,
        lowerGuaName: meihuaResult.bengua.lowerGuaName,
      },
      hugua: {
        name: meihuaResult.hugua.name,
        wuxing: meihuaResult.hugua.wuxing,
        upper: meihuaResult.hugua.upper,
        lower: meihuaResult.hugua.lower,
        upperGuaName: meihuaResult.hugua.upperGuaName,
        lowerGuaName: meihuaResult.hugua.lowerGuaName,
      },
      biangua: {
        name: meihuaResult.biangua.name,
        wuxing: meihuaResult.biangua.wuxing,
        upper: meihuaResult.biangua.upper,
        lower: meihuaResult.biangua.lower,
        upperGuaName: meihuaResult.biangua.upperGuaName,
        lowerGuaName: meihuaResult.biangua.lowerGuaName,
      },
      cuogua: {
        name: meihuaResult.cuogua.name,
        wuxing: meihuaResult.cuogua.wuxing,
        upper: meihuaResult.cuogua.upper,
        lower: meihuaResult.cuogua.lower,
        upperGuaName: meihuaResult.cuogua.upperGuaName,
        lowerGuaName: meihuaResult.cuogua.lowerGuaName,
      },
      zonggua: {
        name: meihuaResult.zonggua.name,
        wuxing: meihuaResult.zonggua.wuxing,
        upper: meihuaResult.zonggua.upper,
        lower: meihuaResult.zonggua.lower,
        upperGuaName: meihuaResult.zonggua.upperGuaName,
        lowerGuaName: meihuaResult.zonggua.lowerGuaName,
      },
      ti: meihuaResult.ti,
      yong: meihuaResult.yong,
      dongyao: meihuaResult.dongyao,
    }),
    tarotData: JSON.stringify({
      cards: tarotResult.cards,
    }),
    diceData: JSON.stringify({
      planet: diceResult.planet,
      zodiac: diceResult.zodiac,
      house: diceResult.house,
      interpretation: diceResult.interpretation,
    }),
    liuyaoScore: liuyaoResult.score,
    meihuaScore: meihuaResult.score,
    tarotScore: tarotResult.score,
    diceScore: diceResult.score,
    finalScore: scores.total_score,
    rating: scores.level,
    queryCount: 1,
  });

  console.log(`[Telegram Bot] Generated new divination report for ${contractAddress}`);

  // 返回生成的数据
  return {
    tokenSymbol: tokenInfo.symbol,
    tokenName: tokenInfo.name,
    finalScore: scores.total_score,
    rating: scores.level,
    liuyaoScore: liuyaoResult.score,
    meihuaScore: meihuaResult.score,
    tarotScore: tarotResult.score,
    diceScore: diceResult.score,
  };
}
