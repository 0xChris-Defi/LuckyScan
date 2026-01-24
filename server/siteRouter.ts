import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb, getSiteConfigByKey, setSiteConfig as dbSetSiteConfig } from "./db";
import { siteConfig, divinationHistory, divinationCache } from "../drizzle/schema";
import { eq, desc, and, gte, sql, count } from "drizzle-orm";

/**
 * 网站配置和统计相关路由
 */
export const siteRouter = router({
  /**
   * 获取网站配置（公开接口，用于前端显示）
   */
  getSiteConfig: publicProcedure
    .input(z.object({
      keys: z.array(z.string()).optional(), // 可选：指定要获取的配置键
    }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      const keys = input?.keys || [
        "site.title",
        "site.logo",
        "site.description",
        "site.contact.email",
        "site.contact.twitter",
        "site.contact.telegram",
      ];

      const configs = await Promise.all(
        keys.map(async (key) => {
          const config = await getSiteConfigByKey(key);
          return { key, value: config?.configValue || null };
        })
      );

      return configs.reduce((acc, { key, value }) => {
        acc[key] = value;
        return acc;
      }, {} as Record<string, string | null>);
    }),

  /**
   * 更新网站配置（管理员专用）
   */
  updateSiteConfig: protectedProcedure
    .input(z.object({
      configs: z.array(z.object({
        key: z.string(),
        value: z.string(),
        type: z.enum(["string", "number", "json", "boolean", "url"]).default("string"),
        description: z.string().optional(),
      })),
    }))
    .mutation(async ({ input, ctx }) => {
      // 权限检查：仅admin可操作
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      // 批量更新配置
      for (const config of input.configs) {
        await dbSetSiteConfig(
          config.key,
          config.value,
          config.type,
          config.description || `网站配置: ${config.key}`,
          ctx.user.displayName || ctx.user.name || "admin"
        );
      }

      return { success: true };
    }),

  /**
   * 获取统计数据
   */
  getStatistics: protectedProcedure
    .query(async ({ ctx }) => {
      // 权限检查：仅admin可查看
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      // 获取总查询次数（divination_cache表的queryCount总和）
      const totalQueriesResult = await db
        .select({ total: sql<number>`SUM(${divinationCache.queryCount})` })
        .from(divinationCache);
      const totalQueries = Number(totalQueriesResult[0]?.total || 0);

      // 获取今日查询次数（divination_history表今天的记录数）
      const today = new Date().toISOString().split('T')[0];
      const todayQueriesResult = await db
        .select({ count: count() })
        .from(divinationHistory)
        .where(gte(divinationHistory.createdAt, new Date(today)));
      const todayQueries = todayQueriesResult[0]?.count || 0;

      // 获取活跃用户数（divination_history表中不同userId的数量）
      const activeUsersResult = await db
        .select({ count: sql<number>`COUNT(DISTINCT ${divinationHistory.userId})` })
        .from(divinationHistory);
      const activeUsers = Number(activeUsersResult[0]?.count || 0);

      // 获取代币总数
      const totalTokensResult = await db
        .select({ count: count() })
        .from(divinationCache);
      const totalTokens = totalTokensResult[0]?.count || 0;

      return {
        totalQueries,
        todayQueries,
        activeUsers,
        totalTokens,
      };
    }),

  /**
   * 获取查询趋势数据（最近7天或30天）
   */
  getQueryTrends: protectedProcedure
    .input(z.object({
      days: z.number().min(1).max(90).default(7),
    }))
    .query(async ({ input, ctx }) => {
      // 权限检查：仅admin可查看
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      // 计算起始日期
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - input.days);

      // 按日期分组统计查询次数
      const trendsResult = await db
        .select({
          date: sql<string>`DATE(${divinationHistory.createdAt})`,
          count: count(),
        })
        .from(divinationHistory)
        .where(gte(divinationHistory.createdAt, startDate))
        .groupBy(sql`DATE(${divinationHistory.createdAt})`)
        .orderBy(sql`DATE(${divinationHistory.createdAt})`);

      return trendsResult.map((row: { date: string; count: number }) => ({
        date: row.date,
        count: row.count,
      }));
    }),

  /**
   * 获取热门代币排行（查询次数Top N）
   */
  getHotTokens: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(50).default(10),
    }))
    .query(async ({ input, ctx }) => {
      // 权限检查：仅admin可查看
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      // 从divination_cache表获取查询次数最多的代币
      const hotTokens = await db
        .select({
          contractAddress: divinationCache.contractAddress,
          tokenSymbol: divinationCache.tokenSymbol,
          tokenName: divinationCache.tokenName,
          queryCount: divinationCache.queryCount,
          finalScore: divinationCache.finalScore,
          rating: divinationCache.rating,
        })
        .from(divinationCache)
        .orderBy(desc(divinationCache.queryCount))
        .limit(input.limit);

      return hotTokens;
    }),

  /**
   * 获取查询记录（支持分页和筛选）
   */
  getQueryLogs: protectedProcedure
    .input(z.object({
      page: z.number().min(1).default(1),
      pageSize: z.number().min(1).max(100).default(20),
      userId: z.number().optional(),
      contractAddress: z.string().optional(),
      startDate: z.string().optional(), // YYYY-MM-DD
      endDate: z.string().optional(), // YYYY-MM-DD
    }))
    .query(async ({ input, ctx }) => {
      // 权限检查：仅admin可查看
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      // 构建查询条件
      const conditions = [];
      if (input.userId) {
        conditions.push(eq(divinationHistory.userId, input.userId));
      }
      if (input.contractAddress) {
        conditions.push(eq(divinationHistory.contractAddress, input.contractAddress));
      }
      if (input.startDate) {
        conditions.push(gte(divinationHistory.createdAt, new Date(input.startDate)));
      }
      if (input.endDate) {
        const endDate = new Date(input.endDate);
        endDate.setDate(endDate.getDate() + 1); // 包含结束日期当天
        conditions.push(sql`${divinationHistory.createdAt} < ${endDate}`);
      }

      // 计算总数
      const totalResult = await db
        .select({ count: count() })
        .from(divinationHistory)
        .where(conditions.length > 0 ? and(...conditions) : undefined);
      const total = totalResult[0]?.count || 0;

      // 获取分页数据
      const offset = (input.page - 1) * input.pageSize;
      const logs = await db
        .select()
        .from(divinationHistory)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(divinationHistory.createdAt))
        .limit(input.pageSize)
        .offset(offset);

      return {
        logs,
        total,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: Math.ceil(total / input.pageSize),
      };
    }),
});
