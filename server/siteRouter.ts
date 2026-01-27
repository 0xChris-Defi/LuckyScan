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
        "site.favicon",
        "site.description",
        "site.contact_email",
        "site.social_twitter",
        "site.social_telegram",
        "site.social_discord",
        "site.social_github",
        "site.social_medium",
        "site.social_youtube",
        "site.footer_copyright",
        "site.footer_beian",
        "site.footer_beian_url",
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
      scoreRange: z.enum(["0-20", "20-40", "40-60", "60-80", "80-100"]).optional(),
      rating: z.enum(["大凶", "凶", "中平", "吉", "大吉"]).optional(),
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
      
      // 评分范围筛选（需要JOIN divination_cache表）
      if (input.scoreRange) {
        const [min, max] = input.scoreRange.split("-").map(Number);
        conditions.push(sql`${divinationCache.finalScore} >= ${min} AND ${divinationCache.finalScore} < ${max}`);
      }
      
      // 评级筛选（需要JOIN divination_cache表）
      if (input.rating) {
        conditions.push(eq(divinationCache.rating, input.rating));
      }

      // 判断是否需要JOIN divination_cache表
      const needJoin = input.scoreRange || input.rating;
      
      // 计算总数
      let totalResult;
      if (needJoin) {
        totalResult = await db
          .select({ count: count() })
          .from(divinationHistory)
          .leftJoin(divinationCache, eq(divinationHistory.contractAddress, divinationCache.contractAddress))
          .where(conditions.length > 0 ? and(...conditions) : undefined);
      } else {
        totalResult = await db
          .select({ count: count() })
          .from(divinationHistory)
          .where(conditions.length > 0 ? and(...conditions) : undefined);
      }
      const total = totalResult[0]?.count || 0;

      // 获取分页数据
      const offset = (input.page - 1) * input.pageSize;
      let logs;
      if (needJoin) {
        logs = await db
          .select({
            id: divinationHistory.id,
            userId: divinationHistory.userId,
            contractAddress: divinationHistory.contractAddress,
            tokenName: divinationCache.tokenName,
            tokenSymbol: divinationCache.tokenSymbol,
            reportData: divinationHistory.reportData,
            createdAt: divinationHistory.createdAt,
            finalScore: divinationCache.finalScore,
            rating: divinationCache.rating,
          })
          .from(divinationHistory)
          .leftJoin(divinationCache, eq(divinationHistory.contractAddress, divinationCache.contractAddress))
          .where(conditions.length > 0 ? and(...conditions) : undefined)
          .orderBy(desc(divinationHistory.createdAt))
          .limit(input.pageSize)
          .offset(offset);
      } else {
        // 即使不需要JOIN，也返回相同的字段结构以保持类型一致
        logs = await db
          .select({
            id: divinationHistory.id,
            userId: divinationHistory.userId,
            contractAddress: divinationHistory.contractAddress,
            tokenName: sql<string | null>`NULL`,
            tokenSymbol: sql<string | null>`NULL`,
            reportData: divinationHistory.reportData,
            createdAt: divinationHistory.createdAt,
            finalScore: sql<number | null>`NULL`,
            rating: sql<string | null>`NULL`,
          })
          .from(divinationHistory)
          .where(conditions.length > 0 ? and(...conditions) : undefined)
          .orderBy(desc(divinationHistory.createdAt))
          .limit(input.pageSize)
          .offset(offset);
      }

      return {
        logs,
        total,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: Math.ceil(total / input.pageSize),
      };
    }),

  /**
   * 获取占卜方法使用分布（从查询记录聚合）
   */
  getMethodDistribution: protectedProcedure
    .query(async ({ ctx }) => {
      // 权限检查：仅admin可查看
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      // 查询每种占卜方法的使用次数（从 divination_cache 表聚合）
      // 使用 divination_cache 表的各个 Data 字段判断是否使用了某种占卜方法
      const result = await db
        .select({
          method: sql<string>`CASE 
            WHEN ${divinationCache.liuyaoData} IS NOT NULL THEN 'liuyao'
            WHEN ${divinationCache.meihuaData} IS NOT NULL THEN 'meihua'
            WHEN ${divinationCache.tarotData} IS NOT NULL THEN 'tarot'
            WHEN ${divinationCache.diceData} IS NOT NULL THEN 'dice'
            ELSE 'unknown'
          END`,
          count: count(),
        })
        .from(divinationCache)
        .groupBy(sql`CASE 
          WHEN ${divinationCache.liuyaoData} IS NOT NULL THEN 'liuyao'
          WHEN ${divinationCache.meihuaData} IS NOT NULL THEN 'meihua'
          WHEN ${divinationCache.tarotData} IS NOT NULL THEN 'tarot'
          WHEN ${divinationCache.diceData} IS NOT NULL THEN 'dice'
          ELSE 'unknown'
        END`);

      // 转换为前端需要的格式
      const methodNames: Record<string, string> = {
        liuyao: "六爱",
        meihua: "梅花易数",
        tarot: "塔罗牌",
        dice: "占星骰子",
      };

      return result
        .filter(r => r.method !== "unknown")
        .map(r => ({
          name: methodNames[r.method] || r.method,
          value: r.count,
        }));
    }),

  /**
   * 获取评分分布（0-20/20-40/40-60/60-80/80-100）
   */
  getScoreDistribution: protectedProcedure
    .query(async ({ ctx }) => {
      // 权限检查：仅admin可查看
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      // 查询评分分布（从 divination_cache 表）
      const result = await db
        .select({
          range: sql<string>`CASE 
            WHEN ${divinationCache.finalScore} >= 0 AND ${divinationCache.finalScore} < 20 THEN '0-20'
            WHEN ${divinationCache.finalScore} >= 20 AND ${divinationCache.finalScore} < 40 THEN '20-40'
            WHEN ${divinationCache.finalScore} >= 40 AND ${divinationCache.finalScore} < 60 THEN '40-60'
            WHEN ${divinationCache.finalScore} >= 60 AND ${divinationCache.finalScore} < 80 THEN '60-80'
            WHEN ${divinationCache.finalScore} >= 80 AND ${divinationCache.finalScore} <= 100 THEN '80-100'
            ELSE 'unknown'
          END`,
          count: count(),
        })
        .from(divinationCache)
        .where(sql`${divinationCache.finalScore} IS NOT NULL`)
        .groupBy(sql`CASE 
          WHEN ${divinationCache.finalScore} >= 0 AND ${divinationCache.finalScore} < 20 THEN '0-20'
          WHEN ${divinationCache.finalScore} >= 20 AND ${divinationCache.finalScore} < 40 THEN '20-40'
          WHEN ${divinationCache.finalScore} >= 40 AND ${divinationCache.finalScore} < 60 THEN '40-60'
          WHEN ${divinationCache.finalScore} >= 60 AND ${divinationCache.finalScore} < 80 THEN '60-80'
          WHEN ${divinationCache.finalScore} >= 80 AND ${divinationCache.finalScore} <= 100 THEN '80-100'
          ELSE 'unknown'
        END`);

      return result
        .filter(r => r.range !== "unknown")
        .map(r => ({
          range: r.range,
          count: r.count,
        }));
    }),

  /**
   * 获取评级分布（大凶/凶/中平/吉/大吉）
   */
  getRatingDistribution: protectedProcedure
    .query(async ({ ctx }) => {
      // 权限检查：仅admin可查看
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "数据库连接失败" });

      // 查询评级分布（从 divination_cache 表）
      const result = await db
        .select({
          rating: divinationCache.rating,
          count: count(),
        })
        .from(divinationCache)
        .where(sql`${divinationCache.rating} IS NOT NULL`)
        .groupBy(divinationCache.rating);

      return result.map(r => ({
        rating: r.rating,
        count: r.count,
      }));
    }),

  /**
   * 重启服务器（仅管理员可用）
   */
  restartServer: protectedProcedure
    .mutation(async ({ ctx }) => {
      // 权限检查：仅admin可重启
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      try {
        // 记录重启操作到日志
        console.log(`[Server Restart] 管理员 ${ctx.user.name} (${ctx.user.email}) 触发服务器重启`);

        // 延迟1秒后重启，给客户端时间接收响应
        setTimeout(() => {
          console.log("[Server Restart] 正在重启服务器...");
          process.exit(0); // 退出进程，由进程管理器（如PM2、systemd）自动重启
        }, 1000);

        return {
          success: true,
          message: "服务器将在1秒后重启",
        };
      } catch (error) {
        console.error("[Server Restart Error]", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "重启服务器失败",
        });
      }
    }),
});
