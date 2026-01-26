/**
 * 占卜分析 tRPC 路由
 * 提供代币占卜分析的 API 端点
 * v2: 添加缓存逻辑和查询次数统计
 */

import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { getTokenInfo, isValidContractAddress } from "./data/dexscreener";
import { generateLiuYao } from "./divination/liuyao";
import { generateMeihua } from "./divination/meihua";
import { generateTarot } from "./divination/tarot";
import { generateAstroDice } from "./divination/dice";
import { calculateTotalScore } from "./divination/scoring";

// Helper function to get score level
function getScoreLevel(score: number): string {
  if (score >= 80) return "大吉";
  if (score >= 60) return "吉";
  if (score >= 40) return "中平";
  if (score >= 20) return "凶";
  return "大凶";
}
import {
  getDivinationCache,
  createDivinationCache,
  incrementQueryCount,
  getPriceCache,
  upsertPriceCache,
  getHotTokens,
} from "./db";

/**
 * 格式化时间差（用于显示缓存数据的时间）
 */
function formatTimeAgo(timestamp: Date): string {
  const now = Date.now();
  const diff = now - timestamp.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  return `${days}天前`;
}

export const divinationRouter = router({
  /**
   * 生成完整的占卜报告（带缓存）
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

      // 1. 查询占卜缓存
      const cachedDivination = await getDivinationCache(contractAddress);

      let divinationData: any;
      let isNewDivination = false;
      let queryCount = 1;

      if (cachedDivination) {
        // 占卜缓存命中，增加查询次数
        await incrementQueryCount(contractAddress);
        queryCount = (cachedDivination.queryCount || 0) + 1;

        // 解析JSON数据
        divinationData = {
          liuyao: cachedDivination.liuyaoData ? JSON.parse(cachedDivination.liuyaoData) : null,
          meihua: cachedDivination.meihuaData ? JSON.parse(cachedDivination.meihuaData) : null,
          tarot: cachedDivination.tarotData ? (() => {
            const parsed = JSON.parse(cachedDivination.tarotData);
            // 兼容旧格式：如果parsed是数组，说明是旧数据（只有cards）
            if (Array.isArray(parsed)) {
              return {
                cards: parsed,
                score: cachedDivination.tarotScore || 0,
                level: getScoreLevel(cachedDivination.tarotScore || 0),
                timestamp: new Date(cachedDivination.createdAt).getTime(),
              };
            }
            // 新格式：已经是完整对象
            return parsed;
          })() : null,
          dice: cachedDivination.diceData ? JSON.parse(cachedDivination.diceData) : null,
          scores: {
            individual_scores: {
              liuyao: { 
                score: cachedDivination.liuyaoScore || 0,
                level: getScoreLevel(cachedDivination.liuyaoScore || 0)
              },
              meihua: { 
                score: cachedDivination.meihuaScore || 0,
                level: getScoreLevel(cachedDivination.meihuaScore || 0)
              },
              tarot: { 
                score: cachedDivination.tarotScore || 0,
                level: getScoreLevel(cachedDivination.tarotScore || 0)
              },
              dice: { 
                score: cachedDivination.diceScore || 0,
                level: getScoreLevel(cachedDivination.diceScore || 0)
              },
            },
            total_score: cachedDivination.finalScore || 0,
            level: cachedDivination.rating || "中平",
          },
          fromCache: true,
          cachedAt: cachedDivination.createdAt?.getTime() || Date.now(),
        };
      } else {
        // 占卜缓存未命中，生成新数据
        isNewDivination = true;

        // 获取代币信息
        const tokenInfo = await getTokenInfo(contractAddress);
        if (!tokenInfo) {
          throw new Error("无法获取代币信息，请检查合约地址是否正确");
        }

        // 使用当前时间戳生成占卜结果
        const timestamp = Date.now();
        const now = timestamp; // 用于 cachedAt 字段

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

        // 构建完整的报告对象
        const fullReport = {
          token_info: {
            symbol: tokenInfo.symbol,
            name: tokenInfo.name,
            contractAddress,
          },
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
          tarot: {
            cards: tarotResult.cards,
            score: tarotResult.score,
            level: tarotResult.level,
            timestamp: tarotResult.timestamp,
          },
          dice: {
            planet: diceResult.planet,
            zodiac: diceResult.zodiac,
            house: diceResult.house,
            interpretation: diceResult.interpretation,
          },
          scores: scores,
          cachedAt: now,
        };

        // 保存到占卜缓存
        await createDivinationCache({
          contractAddress,
          tokenSymbol: tokenInfo.symbol,
          tokenName: tokenInfo.name,
          reportData: JSON.stringify(fullReport),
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
            relationship: meihuaResult.relationship,
          }),
          tarotData: JSON.stringify({
            cards: tarotResult.cards,
            score: tarotResult.score,
            level: tarotResult.level,
            timestamp: tarotResult.timestamp,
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

        divinationData = {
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
          tarot: {
            cards: tarotResult.cards,
            score: tarotResult.score,
            level: tarotResult.level,
            timestamp: tarotResult.timestamp,
          },
          dice: {
            planet: diceResult.planet,
            zodiac: diceResult.zodiac,
            house: diceResult.house,
            interpretation: diceResult.interpretation,
          },
          scores,
          fromCache: false,
          cachedAt: timestamp,
        };
      }

      // 2. 查询价格缓存
      const cachedPrice = await getPriceCache(contractAddress);
      const now = Date.now();
      const isPriceExpired = cachedPrice && cachedPrice.expiresAt && cachedPrice.expiresAt.getTime() < now;

      let priceData: any = null;

      if (cachedPrice && !isPriceExpired) {
        // 价格缓存有效，直接使用
        priceData = {
          currentPrice: cachedPrice.currentPrice,
          priceChange24h: cachedPrice.priceChange24h,
          priceHistory: cachedPrice.priceHistory ? JSON.parse(cachedPrice.priceHistory) : null,
          volume24h: cachedPrice.volume24h,
          marketCap: cachedPrice.marketCap,
          liquidity: cachedPrice.liquidity,
          fromCache: true,
          cachedAt: cachedPrice.updatedAt?.getTime() || now,
          dataAge: formatTimeAgo(cachedPrice.updatedAt || new Date()),
        };
      } else {
        // 价格缓存过期或不存在，调用API
        try {
          const tokenInfo = await getTokenInfo(contractAddress);
          if (tokenInfo) {
            // 保存/更新价格缓存
            const expiresAt = new Date(now + 24 * 60 * 60 * 1000); // 24小时后过期
            await upsertPriceCache({
              contractAddress,
              currentPrice: tokenInfo.price?.toString() || null,
              priceChange24h: tokenInfo.price_change_24h?.toString() || null,
              priceHistory: null, // DexScreener不提供历史数据，需要单独获取
              volume24h: tokenInfo.volume_24h?.toString() || null,
              marketCap: tokenInfo.market_cap?.toString() || null,
              liquidity: tokenInfo.liquidity?.toString() || null,
              dataSource: "DexScreener",
              expiresAt,
            });

            priceData = {
              currentPrice: tokenInfo.price,
              priceChange24h: tokenInfo.price_change_24h,
              priceHistory: null, // DexScreener不提供历史数据
              volume24h: tokenInfo.volume_24h,
              marketCap: tokenInfo.market_cap,
              liquidity: tokenInfo.liquidity,
              fromCache: false,
              cachedAt: now,
              dataAge: "刚刚",
            };
          }
        } catch (error) {
          console.error("[Price API Error]", error);
          // API失败，降级使用过期缓存
          if (cachedPrice) {
            priceData = {
              currentPrice: cachedPrice.currentPrice,
              priceChange24h: cachedPrice.priceChange24h,
              priceHistory: cachedPrice.priceHistory ? JSON.parse(cachedPrice.priceHistory) : null,
              volume24h: cachedPrice.volume24h,
              marketCap: cachedPrice.marketCap,
              liquidity: cachedPrice.liquidity,
              fromCache: true,
              cachedAt: cachedPrice.updatedAt?.getTime() || now,
              dataAge: formatTimeAgo(cachedPrice.updatedAt || new Date()),
              warning: "API暂时不可用，展示历史数据",
            };
          }
        }
      }

      // 获取代币信息（用于显示）
      let tokenInfo = null;
      try {
        tokenInfo = await getTokenInfo(contractAddress);
      } catch (error) {
        // 如果是缓存数据，使用缓存中的代币信息
        if (cachedDivination) {
          tokenInfo = {
            symbol: cachedDivination.tokenSymbol,
            name: cachedDivination.tokenName,
            contractAddress,
          };
        }
      }

      // 返回完整报告
      return {
        token_info: tokenInfo,
        ...divinationData,
        priceData,
        queryCount,
        timestamp: divinationData.cachedAt,
      };
    }),

  /**
   * 获取热门代币列表
   */
  getHotTokens: publicProcedure
    .input(z.object({
      offset: z.number().min(0).default(0),
    }).optional())
    .query(async ({ input }) => {
    const offset = input?.offset ?? 0;
    const hotTokens = await getHotTokens(8, offset); // 现在已经包含价格数据（LEFT JOIN price_cache）
    const now = Date.now();
    const CACHE_EXPIRY_MS = 5 * 60 * 1000; // 5分钟缓存过期时间

    // 检查并更新过期的价格缓存
    const tokensWithPrice = await Promise.all(
      hotTokens.map(async (token) => {
        // 使用LEFT JOIN返回的价格数据
        let currentPrice = token.currentPrice;
        let priceChange24h = token.priceChange24h;
        let priceHistory = token.priceHistory;
        let priceUpdatedAt = token.priceUpdatedAt;
        
        // 检查缓存是否过期（5分钟）
        const cacheAge = priceUpdatedAt ? now - priceUpdatedAt.getTime() : Infinity;
        const isCacheExpired = cacheAge > CACHE_EXPIRY_MS;
        
        if (!currentPrice || isCacheExpired) {
          // 缓存不存在或已过期，重新获取价格数据
          console.log(`[getHotTokens] 更新价格缓存: ${token.tokenSymbol} (${token.contractAddress})`);
          try {
            const tokenInfo = await getTokenInfo(token.contractAddress || "");
            if (tokenInfo) {
              const expiresAt = new Date(now + 24 * 60 * 60 * 1000);
              await upsertPriceCache({
                contractAddress: (token.contractAddress || "").toLowerCase(), // 使用小写地址匹配price_cache表
                currentPrice: tokenInfo.price?.toString() || null,
                priceChange24h: tokenInfo.price_change_24h?.toString() || null,
                priceHistory: null,
                volume24h: tokenInfo.volume_24h?.toString() || null,
                marketCap: tokenInfo.market_cap?.toString() || null,
                liquidity: tokenInfo.liquidity?.toString() || null,
                dataSource: "DexScreener",
                expiresAt,
              });
              // 更新局部变量
              currentPrice = tokenInfo.price?.toString() || null;
              priceChange24h = tokenInfo.price_change_24h?.toString() || null;
              priceUpdatedAt = new Date();
            }
          } catch (error) {
            console.error(`[getHotTokens] 更新价格失败: ${token.contractAddress}`, error);
          }
        }

        return {
          contractAddress: token.contractAddress,
          tokenSymbol: token.tokenSymbol,
          tokenName: token.tokenName,
          queryCount: token.queryCount,
          finalScore: token.finalScore,
          rating: token.rating,
          priceData: currentPrice
            ? {
                currentPrice,
                priceChange24h,
                priceHistory: priceHistory ? JSON.parse(priceHistory) : null,
                fromCache: true,
                cachedAt: priceUpdatedAt?.getTime() || Date.now(),
                dataAge: formatTimeAgo(priceUpdatedAt || new Date()),
              }
            : null,
        };
      })
    );

    return tokensWithPrice;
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

  /**
   * 通过合约地址获取占卜报告（用于分享页面）
   * 与generateReport类似，但不增加查询次数
   */
  getByAddress: publicProcedure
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

      // 查询占卜缓存
      const cachedDivination = await getDivinationCache(contractAddress);

      if (!cachedDivination) {
        throw new Error("未找到占卜记录，请先查询该代币");
      }

      // 解析JSON数据
      const divinationData = {
        liuyao: cachedDivination.liuyaoData ? JSON.parse(cachedDivination.liuyaoData) : null,
        meihua: cachedDivination.meihuaData ? JSON.parse(cachedDivination.meihuaData) : null,
        tarot: cachedDivination.tarotData ? (() => {
          const parsed = JSON.parse(cachedDivination.tarotData);
          // 兼容旧格式
          if (Array.isArray(parsed)) {
            return {
              cards: parsed,
              score: cachedDivination.tarotScore || 0,
              level: getScoreLevel(cachedDivination.tarotScore || 0),
              timestamp: new Date(cachedDivination.createdAt).getTime(),
            };
          }
          return parsed;
        })() : null,
        dice: cachedDivination.diceData ? JSON.parse(cachedDivination.diceData) : null,
        scores: {
          individual_scores: {
            liuyao: {
              score: cachedDivination.liuyaoScore || 0,
              level: getScoreLevel(cachedDivination.liuyaoScore || 0),
            },
            meihua: {
              score: cachedDivination.meihuaScore || 0,
              level: getScoreLevel(cachedDivination.meihuaScore || 0),
            },
            tarot: {
              score: cachedDivination.tarotScore || 0,
              level: getScoreLevel(cachedDivination.tarotScore || 0),
            },
            dice: {
              score: cachedDivination.diceScore || 0,
              level: getScoreLevel(cachedDivination.diceScore || 0),
            },
          },
          final_score: cachedDivination.finalScore || 0,
          rating: cachedDivination.rating || "中平",
        },
        tokenInfo: {
          symbol: cachedDivination.tokenSymbol,
          name: cachedDivination.tokenName,
          contractAddress: cachedDivination.contractAddress,
        },
        queryCount: cachedDivination.queryCount || 0,
        createdAt: cachedDivination.createdAt,
      };

      // 查询价格缓存
      const priceCache = await getPriceCache(contractAddress);
      let priceData = null;
      if (priceCache) {
        priceData = {
          currentPrice: priceCache.currentPrice,
          priceChange24h: priceCache.priceChange24h,
          priceHistory: priceCache.priceHistory ? JSON.parse(priceCache.priceHistory) : null,
          updatedAt: priceCache.updatedAt,
        };
      }

      return {
        token_info: divinationData.tokenInfo,
        liuyao: divinationData.liuyao,
        meihua: divinationData.meihua,
        tarot: divinationData.tarot,
        dice: divinationData.dice,
        scores: divinationData.scores,
        priceData,
        queryCount: divinationData.queryCount,
        timestamp: divinationData.createdAt,
        timeAgo: formatTimeAgo(new Date(cachedDivination.createdAt)),
      };
    }),
});
