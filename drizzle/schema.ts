import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * 占卜历史记录表
 * 保存用户的代币占卜查询历史
 */
export const divinationHistory = mysqlTable("divination_history", {
  id: int("id").autoincrement().primaryKey(),
  /** 用户ID，如果用户未登录则为null */
  userId: int("userId"),
  /** 代币合约地址 */
  contractAddress: varchar("contractAddress", { length: 255 }).notNull(),
  /** 代币名称 */
  tokenName: varchar("tokenName", { length: 100 }),
  /** 代币符号 */
  tokenSymbol: varchar("tokenSymbol", { length: 50 }),
  /** 占卜结果JSON（完整的DivinationReport数据） */
  reportData: text("reportData").notNull(),
  /** 综合评分 */
  totalScore: int("totalScore").notNull(),
  /** 评级（大吉/吉/中平/凶/大凶） */
  level: varchar("level", { length: 20 }).notNull(),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DivinationHistory = typeof divinationHistory.$inferSelect;
export type InsertDivinationHistory = typeof divinationHistory.$inferInsert;