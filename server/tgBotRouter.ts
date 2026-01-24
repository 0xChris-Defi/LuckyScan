import { router, adminProcedure } from "./_core/trpc";
import { getDb } from "./db";
import { telegramUsers, telegramGroups } from "../drizzle/schema";
import { sql, desc, count } from "drizzle-orm";

/**
 * Telegram Bot统计路由
 * 提供Bot粉丝数量、群组数量等统计数据
 */
export const tgBotRouter = router({
  /**
   * 获取TG Bot统计概览
   * 包括总粉丝数、活跃粉丝数、总群组数、活跃群组数
   */
  getStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 获取总粉丝数（排除Bot用户）
    const totalUsersResult = await db
      .select({ count: count() })
      .from(telegramUsers)
      .where(sql`${telegramUsers.isBot} = false`);
    const totalUsers = totalUsersResult[0]?.count || 0;

    // 获取活跃粉丝数（最近7天有互动）
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const activeUsersResult = await db
      .select({ count: count() })
      .from(telegramUsers)
      .where(
        sql`${telegramUsers.isBot} = false AND ${telegramUsers.lastInteractionAt} >= ${sevenDaysAgo}`
      );
    const activeUsers = activeUsersResult[0]?.count || 0;

    // 获取总群组数
    const totalGroupsResult = await db
      .select({ count: count() })
      .from(telegramGroups);
    const totalGroups = totalGroupsResult[0]?.count || 0;

    // 获取活跃群组数（Bot仍在群组中）
    const activeGroupsResult = await db
      .select({ count: count() })
      .from(telegramGroups)
      .where(sql`${telegramGroups.isActive} = true`);
    const activeGroups = activeGroupsResult[0]?.count || 0;

    return {
      totalUsers,
      activeUsers,
      totalGroups,
      activeGroups,
    };
  }),

  /**
   * 获取最近的TG用户列表
   */
  getRecentUsers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const users = await db
      .select()
      .from(telegramUsers)
      .where(sql`${telegramUsers.isBot} = false`)
      .orderBy(desc(telegramUsers.lastInteractionAt))
      .limit(10);

    return users;
  }),

  /**
   * 获取TG群组列表
   */
  getGroups: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const groups = await db
      .select()
      .from(telegramGroups)
      .orderBy(desc(telegramGroups.lastActiveAt));

    return groups;
  }),

  /**
   * 获取每日新增用户统计（最近30天）
   */
  getDailyNewUsers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // 使用原生SQL避免GROUP BY问题
    const result = await db.execute<{ date: string; count: number }>(sql`
      SELECT DATE(firstInteractionAt) as date, COUNT(*) as count
      FROM telegram_users
      WHERE isBot = false AND firstInteractionAt >= ${thirtyDaysAgo}
      GROUP BY DATE(firstInteractionAt)
      ORDER BY DATE(firstInteractionAt)
    `);

    // drizzle-orm的execute返回的是数组，不需要.rows
    return Array.isArray(result) ? result : [];
  }),

  /**
   * 获取互动次数排行榜（Top 10用户）
   */
  getTopUsers: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const topUsers = await db
      .select()
      .from(telegramUsers)
      .where(sql`${telegramUsers.isBot} = false`)
      .orderBy(desc(telegramUsers.interactionCount))
      .limit(10);

    return topUsers;
  }),
});
