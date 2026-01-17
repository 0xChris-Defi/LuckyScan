/**
 * 占卜分析 tRPC 路由
 * 提供代币占卜分析的 API 端点
 */

import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { getTokenInfo, isValidContractAddress } from "./data/dexscreener";
import { generateLiuYao } from "./divination/liuyao";
import { generateMeihua } from "./divination/meihua";
import { generateTarot } from "./divination/tarot";
import { generateAstroDice } from "./divination/dice";
import { calculateTotalScore } from "./divination/scoring";

export const divinationRouter = router({
  /**
   * 生成完整的占卜报告
   */
  generateReport: publicProcedure
    .input(
      z.object({
        contractAddress: z.string().min(1, "合约地址不能为空"),
      })
    )
    .query(async ({ input }) => {
      const { contractAddress } = input;

      // 验证合约地址格式
      if (!isValidContractAddress(contractAddress)) {
        throw new Error("无效的合约地址格式");
      }

      // 获取代币信息
      const tokenInfo = await getTokenInfo(contractAddress);
      
      if (!tokenInfo) {
        throw new Error("无法获取代币信息，请检查合约地址是否正确");
      }

      // 使用当前时间戳生成占卜结果
      const timestamp = Date.now();

      // 生成各种占卜结果
      const liuyaoResult = generateLiuYao(timestamp);
      const meihuaResult = generateMeihua(timestamp);
      const tarotResult = generateTarot(timestamp);
      const diceResult = generateAstroDice(timestamp);

      // 计算综合评分
      const scores = calculateTotalScore(
        liuyaoResult.score,
        meihuaResult.score,
        tarotResult.score,
        diceResult.score
      );

      // 返回完整报告
      return {
        token_info: tokenInfo,
        liuyao: {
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
        },
        meihua: {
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
          relationship: meihuaResult.relationship,
        },
        tarot: tarotResult.cards,
        dice: {
          planet: diceResult.planet,
          zodiac: diceResult.zodiac,
          house: diceResult.house,
          interpretation: diceResult.interpretation,
        },
        scores,
        timestamp,
      };
    }),

  /**
   * 仅生成六爻排盘
   */
  generateLiuYao: publicProcedure
    .input(
      z.object({
        timestamp: z.number().optional(),
      })
    )
    .query(({ input }) => {
      return generateLiuYao(input.timestamp);
    }),

  /**
   * 仅生成梅花易数
   */
  generateMeihua: publicProcedure
    .input(
      z.object({
        timestamp: z.number().optional(),
      })
    )
    .query(({ input }) => {
      return generateMeihua(input.timestamp);
    }),

  /**
   * 仅生成塔罗牌
   */
  generateTarot: publicProcedure
    .input(
      z.object({
        timestamp: z.number().optional(),
      })
    )
    .query(({ input }) => {
      return generateTarot(input.timestamp);
    }),

  /**
   * 仅生成占星骰子
   */
  generateDice: publicProcedure
    .input(
      z.object({
        timestamp: z.number().optional(),
      })
    )
    .query(({ input }) => {
      return generateAstroDice(input.timestamp);
    }),

  /**
   * 获取代币信息（不包含占卜）
   */
  getTokenInfo: publicProcedure
    .input(
      z.object({
        contractAddress: z.string().min(1, "合约地址不能为空"),
      })
    )
    .query(async ({ input }) => {
      const { contractAddress } = input;

      if (!isValidContractAddress(contractAddress)) {
        throw new Error("无效的合约地址格式");
      }

      const tokenInfo = await getTokenInfo(contractAddress);

      if (!tokenInfo) {
        throw new Error("无法获取代币信息，请检查合约地址是否正确");
      }

      return tokenInfo;
    }),
});
