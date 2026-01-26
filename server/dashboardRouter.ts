import { z } from "zod";
import { protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { divinationCache, userFavorites } from "../drizzle/schema";
import { eq, desc, sql, and, gte } from "drizzle-orm";

export const dashboardRouter = router({
  /**
   * 获取用户的分析记录
   * 从divination_cache表查询，按queryCount排序
   */
  getUserAnalyses: protectedProcedure
    .input(
      z.object({
        limit: z.number().optional().default(20),
        offset: z.number().optional().default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      // 注意：divination_cache表是全局缓存，没有userId字段
      // 这里我们返回查询次数最多的代币作为"热门分析"
      // 如果需要用户专属的分析记录，应该使用divination_history表
      
    const db = await getDb();
    if (!db) {
      return [];
    }

    const analyses = await db
      .select({
          id: divinationCache.id,
          contractAddress: divinationCache.originalAddress,
          tokenName: divinationCache.tokenName,
          tokenSymbol: divinationCache.tokenSymbol,
          finalScore: divinationCache.finalScore,
          rating: divinationCache.rating, // 评级（大吉/吉/中平/凶/大凶）
          liuyaoScore: divinationCache.liuyaoScore, // 添加六爻评分
          meihuaScore: divinationCache.meihuaScore, // 添加梅花评分
          tarotScore: divinationCache.tarotScore, // 添加塔罗评分
          diceScore: divinationCache.diceScore, // 添加骰子评分
          queryCount: divinationCache.queryCount,
          createdAt: divinationCache.createdAt,
          reportData: divinationCache.reportData, // 添加reportData字段
        })
        .from(divinationCache)
        .orderBy(desc(divinationCache.queryCount), desc(divinationCache.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      console.log('[getUserAnalyses] Returning analyses:', analyses.length, 'items');
      if (analyses.length > 0) {
        console.log('[getUserAnalyses] First analysis has reportData:', !!analyses[0].reportData);
        console.log('[getUserAnalyses] First analysis reportData length:', analyses[0].reportData?.length);
      }
      return analyses;
    }),

  /**
   * 获取用户统计数据
   */
  getUserStats: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.user.id;

    const db = await getDb();
    if (!db) {
      return {
        favoritesCount: 0,
        totalAnalyses: 0,
        avgScore: "0.0",
      };
    }

    // 获取收藏数量
    const favoritesCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(userFavorites)
      .where(eq(userFavorites.userId, userId));

    // 获取总分析次数（使用divination_cache的queryCount总和）
    const totalAnalyses = await db
      .select({ total: sql<number>`sum(${divinationCache.queryCount})` })
      .from(divinationCache);

    // 获取平均评分
    const avgScore = await db
      .select({ avg: sql<number>`avg(${divinationCache.finalScore})` })
      .from(divinationCache);

    return {
      favoritesCount: Number(favoritesCount[0]?.count || 0),
      totalAnalyses: Number(totalAnalyses[0]?.total || 0),
      avgScore: Number(avgScore[0]?.avg || 0).toFixed(1),
    };
  }),

  /**
   * 获取最近7天的分析趋势
   */
  getAnalysisTrend: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) {
      return [];
    }

    // 获取最近7天的数据
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const trend = await db
      .select({
        date: sql<string>`DATE(${divinationCache.createdAt})`,
        count: sql<number>`count(*)`,
      })
      .from(divinationCache)
      .where(gte(divinationCache.createdAt, sevenDaysAgo))
      .groupBy(sql`DATE(${divinationCache.createdAt})`)
      .orderBy(sql`DATE(${divinationCache.createdAt})`);

    return trend.map((item) => ({
      date: item.date,
      count: Number(item.count),
    }));
  }),
});
