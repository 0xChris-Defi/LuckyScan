/**
 * 历史记录 tRPC 路由
 * 提供占卜历史记录的保存、查询和删除功能
 */

import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { divinationHistory } from "../drizzle/schema";
import { desc, eq, and, sql, gte } from "drizzle-orm";

export const historyRouter = router({
  /**
   * 保存占卜记录
   */
  saveHistory: publicProcedure
    .input(
      z.object({
        contractAddress: z.string(),
        tokenName: z.string(),
        tokenSymbol: z.string(),
        reportData: z.string(), // JSON string
        totalScore: z.number(),
        level: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("数据库不可用");

      const userId = ctx.user?.id || null;

      const [record] = await db.insert(divinationHistory).values({
        userId,
        contractAddress: input.contractAddress,
        tokenName: input.tokenName,
        tokenSymbol: input.tokenSymbol,
        reportData: input.reportData,
        totalScore: input.totalScore,
        level: input.level,
      });

      return { success: true, id: record.insertId };
    }),

  /**
   * 获取历史记录列表
   */
  getHistory: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("数据库不可用");

      const userId = ctx.user?.id;

      // 如果用户已登录，只返回该用户的记录
      // 如果未登录，返回空数组（可以后续改为使用浏览器本地存储）
      if (!userId) {
        return {
          records: [],
          total: 0,
        };
      }

        // 使用窗口函数ROW_NUMBER()为每个contractAddress的记录编号，并统计查询次数
    const subquery = db.$with("ranked").as(
      db
        .select({
          id: divinationHistory.id,
          userId: divinationHistory.userId,
          contractAddress: divinationHistory.contractAddress,
          tokenName: divinationHistory.tokenName,
          tokenSymbol: divinationHistory.tokenSymbol,
          reportData: divinationHistory.reportData,
          totalScore: divinationHistory.totalScore,
          level: divinationHistory.level,
          createdAt: divinationHistory.createdAt,
          rowNum: sql<number>`ROW_NUMBER() OVER (PARTITION BY ${divinationHistory.contractAddress} ORDER BY ${divinationHistory.createdAt} DESC)`.as(
            "row_num"
          ),
          queryCount: sql<number>`COUNT(*) OVER (PARTITION BY ${divinationHistory.contractAddress})`.as(
            "query_count"
          ),
        })
        .from(divinationHistory)
        .where(eq(divinationHistory.userId, userId))
    );

      const records = await db
        .with(subquery)
        .select({
          id: subquery.id,
          userId: subquery.userId,
          contractAddress: subquery.contractAddress,
          tokenName: subquery.tokenName,
          tokenSymbol: subquery.tokenSymbol,
          reportData: subquery.reportData,
          totalScore: subquery.totalScore,
          level: subquery.level,
          createdAt: subquery.createdAt,
          queryCount: subquery.queryCount,
        })
        .from(subquery)
        .where(eq(subquery.rowNum, 1))
        .orderBy(desc(subquery.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      // 统计去重后的总数（不同的contractAddress数量）
      const [countResult] = await db
        .select({ count: sql<number>`COUNT(DISTINCT ${divinationHistory.contractAddress})` })
        .from(divinationHistory)
        .where(eq(divinationHistory.userId, userId));

      return {
        records,
        total: countResult?.count || 0,
      };
    }),

  /**
   * 获取单条历史记录详情
   */
  getHistoryById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("数据库不可用");

      const userId = ctx.user?.id;

      if (!userId) {
        throw new Error("请先登录");
      }

      const [record] = await db
        .select()
        .from(divinationHistory)
        .where(
          and(
            eq(divinationHistory.id, input.id),
            eq(divinationHistory.userId, userId)
          )
        )
        .limit(1);

      if (!record) {
        throw new Error("记录不存在");
      }

      return record;
    }),

  /**
   * 删除历史记录
   */
  deleteHistory: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("数据库不可用");

      const userId = ctx.user?.id;

      if (!userId) {
        throw new Error("请先登录");
      }

      await db
        .delete(divinationHistory)
        .where(
          and(
            eq(divinationHistory.id, input.id),
            eq(divinationHistory.userId, userId)
          )
        );

      return { success: true };
    }),

  /**
   * 批量删除历史记录
   */
  batchDeleteHistory: publicProcedure
    .input(z.object({ ids: z.array(z.number()).min(1) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("数据库不可用");

      const userId = ctx.user?.id;

      if (!userId) {
        throw new Error("请先登录");
      }

      // 逐个删除每条记录，确保只删除当前用户的记录
      for (const id of input.ids) {
        await db
          .delete(divinationHistory)
          .where(
            and(
              eq(divinationHistory.id, id),
              eq(divinationHistory.userId, userId)
            )
          );
      }

      return { success: true, deletedCount: input.ids.length };
    }),

  /**
   * 获取代币的历史记录（用于趋势对比）
   */
  getTokenHistory: publicProcedure
    .input(z.object({ contractAddress: z.string() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("数据库不可用");

      const userId = ctx.user?.id;

      if (!userId) {
        return { records: [] };
      }

      const records = await db
        .select()
        .from(divinationHistory)
        .where(
          and(
            eq(divinationHistory.contractAddress, input.contractAddress),
            eq(divinationHistory.userId, userId)
          )
        )
        .orderBy(desc(divinationHistory.createdAt))
        .limit(10);

      return { records };
    }),

  /**
   * 获取热门代币（按一周内查询次数排序）
   */
  getHotTokens: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(20).default(4),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("数据库不可用");

      // 计算一周前的日期
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      // 查询一周内查询次数最多的代币
      const hotTokens = await db
        .select({
          tokenSymbol: divinationHistory.tokenSymbol,
          tokenName: divinationHistory.tokenName,
          contractAddress: divinationHistory.contractAddress,
          queryCount: sql<number>`COUNT(*)`
        })
        .from(divinationHistory)
        .where(gte(divinationHistory.createdAt, oneWeekAgo))
        .groupBy(
          divinationHistory.contractAddress,
          divinationHistory.tokenSymbol,
          divinationHistory.tokenName
        )
        .orderBy(desc(sql`COUNT(*)`))
        .limit(input.limit);

      return { hotTokens };
    }),

  /**
   * 对比多个代币的占卜结果（从全局缓存读取）
   */
  compareTokens: publicProcedure
    .input(
      z.object({
        contractAddresses: z.array(z.string()).min(2).max(5),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("数据库不可用");

      // 从 divination_cache 批量查询
      const { divinationCache } = await import("../drizzle/schema");
      const { inArray } = await import("drizzle-orm");

      const results = await db
        .select({
          contractAddress: divinationCache.contractAddress,
          tokenSymbol: divinationCache.tokenSymbol,
          tokenName: divinationCache.tokenName,
          liuyaoScore: divinationCache.liuyaoScore,
          meihuaScore: divinationCache.meihuaScore,
          tarotScore: divinationCache.tarotScore,
          diceScore: divinationCache.diceScore,
          finalScore: divinationCache.finalScore,
          rating: divinationCache.rating,
          queryCount: divinationCache.queryCount,
        })
        .from(divinationCache)
        .where(inArray(divinationCache.contractAddress, input.contractAddresses));

      return {
        tokens: results.map((r) => ({
          contractAddress: r.contractAddress,
          tokenSymbol: r.tokenSymbol,
          tokenName: r.tokenName,
          scores: {
            liuyao: r.liuyaoScore,
            meihua: r.meihuaScore,
            tarot: r.tarotScore,
            dice: r.diceScore,
            final: r.finalScore,
          },
          rating: r.rating,
          queryCount: r.queryCount,
        })),
      };
    }),

  /**
   * 获取24小时价格历史数据（使用DexScreener API）
   */
  getTokenPriceHistory: publicProcedure
    .input(
      z.object({
        contractAddress: z.string(),
      })
    )
    .query(async ({ input }) => {
      try {
        // 尝试从 DexScreener API 获取真实数据
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000); // 8秒超时
        
        const response = await fetch(
          `https://api.dexscreener.com/latest/dex/search?q=${input.contractAddress}`,
          {
            headers: {
              'Accept': 'application/json',
            },
            signal: controller.signal,
          }
        );
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          console.log(`DexScreener API 返回错误: ${response.status}`);
          // 如果API调用失败，返回模拟数据
          return {
            prices: generateMockPriceData(),
            success: false,
            error: `API返回错误: ${response.status}`,
            useMockData: true,
          };
        }
        
        const data = await response.json();
        
        // DexScreener返回的数据格式：{ pairs: [{ priceUsd, priceChange: { h24 }, ... }] }
        if (data.pairs && Array.isArray(data.pairs) && data.pairs.length > 0) {
          const pair = data.pairs[0]; // 使用第一个交易对
          const currentPrice = parseFloat(pair.priceUsd || '0');
          const priceChange24h = pair.priceChange?.h24 || 0;
          
          // 生成24小时的价格历史数据（基于当前价格和24小时变化）
          const prices = generatePriceHistoryFromCurrent(currentPrice, priceChange24h);
          
          return {
            prices,
            success: true,
            useMockData: false,
            currentPrice,
            priceChange24h,
          };
        } else {
          // 数据格式不正确或没有找到交易对，返回模拟数据
          console.log('DexScreener未找到交易对数据');
          return {
            prices: generateMockPriceData(),
            success: false,
            error: '未找到交易对数据',
            useMockData: true,
          };
        }
      } catch (error) {
        console.error('获取价格数据失败:', error);
        // 返回模拟数据作为后备
        return {
          prices: generateMockPriceData(),
          success: false,
          error: error instanceof Error ? error.message : '未知错误',
          useMockData: true,
        };
      }
    }),
});

/**
 * 基于当前价格和24小时变化生成价格历史数据
 * 优化版：增加数据点密度和波动性，更接近真实市场走势
 */
function generatePriceHistoryFromCurrent(currentPrice: number, priceChange24h: number): [number, number][] {
  const now = Date.now();
  const prices: [number, number][] = [];
  
  // 计算24小时前的价格
  const price24hAgo = currentPrice / (1 + priceChange24h / 100);
  
  // 生成24小时的数据点，每15分钟一个点（96个点）
  const intervalMinutes = 15;
  const totalPoints = (24 * 60) / intervalMinutes + 1; // 96 + 1 = 97个点
  
  for (let i = totalPoints - 1; i >= 0; i--) {
    const timestamp = now - i * intervalMinutes * 60 * 1000;
    const progress = (totalPoints - 1 - i) / (totalPoints - 1);
    
    // 线性插值
    const interpolatedPrice = price24hAgo + (currentPrice - price24hAgo) * progress;
    
    // 增强波动性：30%波动 + 正弦波 + 随机噪音
    const volatility = Math.abs(currentPrice - price24hAgo) * 0.3;
    
    // 添加正弦波模拟市场周期性波动
    const sineWave = Math.sin(progress * Math.PI * 4) * volatility * 0.3;
    
    // 随机噪音
    const randomNoise = (Math.random() - 0.5) * volatility * 0.7;
    
    const price = interpolatedPrice + sineWave + randomNoise;
    prices.push([timestamp, Math.max(0, price)]); // 确保价格不为负
  }
  
  return prices;
}

/**
 * 生成模拟的24小时价格数据（用于展示和后备）
 * 优化版：增加数据点密度和波动性
 */
function generateMockPriceData(): [number, number][] {
  const now = Date.now();
  const prices: [number, number][] = [];
  const basePrice = 0.5 + Math.random() * 2; // 基础价格 0.5-2.5
  const trend = (Math.random() - 0.5) * 0.4; // 随机趋势 -20% 到 +20%
  
  // 生成24小时的数据点，每15分钟一个点
  const intervalMinutes = 15;
  const totalPoints = (24 * 60) / intervalMinutes + 1; // 97个点
  
  for (let i = totalPoints - 1; i >= 0; i--) {
    const timestamp = now - i * intervalMinutes * 60 * 1000;
    const progress = (totalPoints - 1 - i) / (totalPoints - 1);
    
    // 线性趋势
    const trendPrice = basePrice * (1 + trend * progress);
    
    // 正弦波波动
    const sineWave = Math.sin(progress * Math.PI * 6) * basePrice * 0.08;
    
    // 随机噪音
    const randomNoise = (Math.random() - 0.5) * basePrice * 0.12;
    
    const price = trendPrice + sineWave + randomNoise;
    prices.push([timestamp, Math.max(0.01, price)]); // 确保价格为正
  }
  
  return prices;
}
