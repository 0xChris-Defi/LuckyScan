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

      const records = await db
        .select()
        .from(divinationHistory)
        .where(eq(divinationHistory.userId, userId))
        .orderBy(desc(divinationHistory.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [countResult] = await db
        .select({ count: divinationHistory.id })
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
   * 获取24小时价格历史数据（使用CoinGecko API）
   */
  getTokenPriceHistory: publicProcedure
    .input(
      z.object({
        contractAddress: z.string(),
      })
    )
    .query(async ({ input }) => {
      try {
        // 尝试从 CoinGecko API 获取真实数据
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时
        
        const response = await fetch(
          `https://api.coingecko.com/api/v3/coins/solana/contract/${input.contractAddress}/market_chart/?vs_currency=usd&days=1`,
          {
            headers: {
              'Accept': 'application/json',
            },
            signal: controller.signal,
          }
        );
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          console.log(`CoinGecko API 返回错误: ${response.status}`);
          // 如果API调用失败，返回模拟数据
          return {
            prices: generateMockPriceData(),
            success: false,
            error: `API返回错误: ${response.status}`,
            useMockData: true,
          };
        }
        
        const data = await response.json();
        
        // CoinGecko返回的数据格式：{ prices: [[timestamp, price], ...] }
        if (data.prices && Array.isArray(data.prices) && data.prices.length > 0) {
          return {
            prices: data.prices,
            success: true,
            useMockData: false,
          };
        } else {
          // 数据格式不正确，返回模拟数据
          return {
            prices: generateMockPriceData(),
            success: false,
            error: '数据格式不正确',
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
 * 生成模拟的24小时价格数据（用于展示和后备）
 */
function generateMockPriceData(): [number, number][] {
  const now = Date.now();
  const prices: [number, number][] = [];
  const basePrice = 0.5 + Math.random() * 2; // 基础价格 0.5-2.5
  
  // 生成24小时的数据点，每小时一个点
  for (let i = 24; i >= 0; i--) {
    const timestamp = now - i * 60 * 60 * 1000; // 每小时
    const volatility = 0.1; // 波动性
    const price = basePrice * (1 + (Math.random() - 0.5) * volatility);
    prices.push([timestamp, price]);
  }
  
  return prices;
}
