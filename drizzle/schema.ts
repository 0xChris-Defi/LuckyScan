import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, unique, index, boolean } from "drizzle-orm/mysql-core";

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
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. (Optional for wallet-only users) */
  openId: varchar("openId", { length: 64 }).unique(),
  /** Wallet address for Web3 wallet login (EVM address, lowercase) */
  walletAddress: varchar("walletAddress", { length: 42 }).unique(),
  /** Display name shown in UI */
  displayName: varchar("displayName", { length: 100 }),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
  /** Last login time (for wallet login) */
  lastLoginAt: timestamp("lastLoginAt"),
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
/**
 * 占卜结果全局缓存表
 * 存储所有代币的占卜结果，所有用户共享
 * 同一CA只有一份占卜结果，永久有效
 */
export const divinationCache = mysqlTable("divination_cache", {
  id: int("id").autoincrement().primaryKey(),
  /** 代币合约地址（小写，用于查询和去重） */
  contractAddress: varchar("contractAddress", { length: 255 }).notNull().unique(),
  /** 原始地址（保留大小写，用于显示） */
  originalAddress: varchar("originalAddress", { length: 255 }),
  /** 代币符号 */
  tokenSymbol: varchar("tokenSymbol", { length: 50 }),
  /** 代币名称 */
  tokenName: varchar("tokenName", { length: 255 }),
  
  /** 六爻完整数据（JSON） */
  liuyaoData: text("liuyaoData"),
  /** 梅花易数完整数据（JSON） */
  meihuaData: text("meihuaData"),
  /** 塔罗牌完整数据（JSON） */
  tarotData: text("tarotData"),
  /** 占星骰子完整数据（JSON） */
  diceData: text("diceData"),
  
  /** 六爻评分（0-100） */
  liuyaoScore: int("liuyaoScore"),
  /** 梅花评分（0-100） */
  meihuaScore: int("meihuaScore"),
  /** 塔罗评分（0-100） */
  tarotScore: int("tarotScore"),
  /** 骰子评分（0-100） */
  diceScore: int("diceScore"),
  /** 最终加权评分（0-100） */
  finalScore: int("finalScore"),
  /** 评级（大吉/吉/中平/凶/大凶） */
  rating: varchar("rating", { length: 20 }),
  
  /** 完整的占卜报告JSON（DivinationReport类型） */
  reportData: text("reportData"),
  
  /** 查询次数（类似PV统计） */
  queryCount: int("queryCount").default(1).notNull(),
  
  /** 首次占卜时间（永久不变） */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DivinationCache = typeof divinationCache.$inferSelect;
export type InsertDivinationCache = typeof divinationCache.$inferInsert;

/**
 * 价格数据缓存表
 * 存储代币的价格历史数据，24小时有效
 */
export const priceCache = mysqlTable("price_cache", {
  id: int("id").autoincrement().primaryKey(),
  /** 代币合约地址（唯一） */
  contractAddress: varchar("contractAddress", { length: 255 }).notNull().unique(),
  
  /** 当前价格（USD） */
  currentPrice: varchar("currentPrice", { length: 50 }),
  /** 24小时涨跌幅（%） */
  priceChange24h: varchar("priceChange24h", { length: 20 }),
  /** 24小时价格历史数据（JSON） */
  priceHistory: text("priceHistory"),
  /** 24小时交易量 */
  volume24h: varchar("volume24h", { length: 50 }),
  /** 市值 */
  marketCap: varchar("marketCap", { length: 50 }),
  /** 流动性 */
  liquidity: varchar("liquidity", { length: 50 }),
  /** 数据来源（DexScreener） */
  dataSource: varchar("dataSource", { length: 50 }),
  
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 最后更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  /** 过期时间（24小时后） */
  expiresAt: timestamp("expiresAt").notNull(),
});

export type PriceCache = typeof priceCache.$inferSelect;
export type InsertPriceCache = typeof priceCache.$inferInsert;

/**
 * 用户收藏代币表
 * 存储用户收藏的代币列表
 */
export const userFavorites = mysqlTable("user_favorites", {
  id: int("id").autoincrement().primaryKey(),
  /** 用户ID */
  userId: int("userId").notNull(),
  /** 代币合约地址 */
  contractAddress: varchar("contractAddress", { length: 255 }).notNull(),
  /** 代币名称（冗余字段，方便查询） */
  tokenName: varchar("tokenName", { length: 100 }),
  /** 代币符号（冗余字段，方便查询） */
  tokenSymbol: varchar("tokenSymbol", { length: 50 }),
  /** 收藏时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  // 唯一索引：一个用户不能重复收藏同一个代币
  uniqueUserToken: unique().on(table.userId, table.contractAddress),
}));

export type UserFavorite = typeof userFavorites.$inferSelect;export type InsertUserFavorites = typeof userFavorites.$inferInsert;

/**
 * 系统配置表
 * 存储所有可配置的系统参数
 */
export const systemConfig = mysqlTable("system_config", {
  id: int("id").autoincrement().primaryKey(),
  /** 配置键（唯一） */
  configKey: varchar("configKey", { length: 100 }).notNull().unique(),
  /** 配置值 */
  configValue: text("configValue").notNull(),
  /** 配置类型 */
  configType: mysqlEnum("configType", ["string", "number", "json", "boolean"]).default("string").notNull(),
  /** 配置描述 */
  description: varchar("description", { length: 255 }),
  /** 更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  /** 更新人 */
  updatedBy: varchar("updatedBy", { length: 100 }),
});

export type SystemConfig = typeof systemConfig.$inferSelect;
export type InsertSystemConfig = typeof systemConfig.$inferInsert;

/**
 * 管理员操作日志表
 * 记录所有配置修改操作
 */
export const adminLogs = mysqlTable("admin_logs", {
  id: int("id").autoincrement().primaryKey(),
  /** 管理员用户名 */
  adminUser: varchar("adminUser", { length: 100 }).notNull(),
  /** 操作类型 */
  action: varchar("action", { length: 50 }).notNull(),
  /** 目标配置项 */
  targetConfig: varchar("targetConfig", { length: 100 }),
  /** 旧值 */
  oldValue: text("oldValue"),
  /** 新值 */
  newValue: text("newValue"),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AdminLog = typeof adminLogs.$inferSelect;
export type InsertAdminLog = typeof adminLogs.$inferInsert;

/**
 * 钱包账号绑定表
 * 存储用户绑定的Web3钱包地址
 */
export const walletAccounts = mysqlTable("wallet_accounts", {
  id: int("id").autoincrement().primaryKey(),
  /** 用户ID */
  userId: int("userId").notNull(),
  /** 链类型（EVM或Solana） */
  chainType: mysqlEnum("chainType", ["evm", "solana"]).notNull(),
  /** 钱包地址 */
  walletAddress: varchar("walletAddress", { length: 255 }).notNull(),
  /** 钱包类型（metamask, phantom, walletconnect等） */
  walletType: varchar("walletType", { length: 50 }),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 最后登录时间 */
  lastLoginAt: timestamp("lastLoginAt"),
}, (table) => ({
  // 唯一索引：同一个钱包地址只能绑定一个用户
  uniqueWallet: unique().on(table.chainType, table.walletAddress),
  // 用户ID索引
  userIdIdx: index("userIdIdx").on(table.userId),
}));

export type WalletAccount = typeof walletAccounts.$inferSelect;
export type InsertWalletAccount = typeof walletAccounts.$inferInsert;

/**
 * 钱包签名 Nonce 临时表
 * 用于防重放攻击，存储签名时使用的临时nonce
 */
export const walletNonces = mysqlTable("wallet_nonces", {
  id: int("id").autoincrement().primaryKey(),
  /** 钱包地址 */
  walletAddress: varchar("walletAddress", { length: 255 }).notNull(),
  /** 随机Nonce字符串 */
  nonce: varchar("nonce", { length: 64 }).notNull(),
  /** 过期时间（5分钟后） */
  expiresAt: timestamp("expiresAt").notNull(),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  // 索引：根据钱包地址和nonce查询
  walletNonceIdx: index("walletNonceIdx").on(table.walletAddress, table.nonce),
  // 索引：根据过期时间清理
  expiresIdx: index("expiresIdx").on(table.expiresAt),
}));

export type WalletNonce = typeof walletNonces.$inferSelect;
export type InsertWalletNonce = typeof walletNonces.$inferInsert;

/**
 * OAuth账号绑定表
 * 存储用户绑定的第三方OAuth账号（Google、X等）
 */
export const oauthAccounts = mysqlTable("oauth_accounts", {
  id: int("id").autoincrement().primaryKey(),
  /** 用户ID */
  userId: int("userId").notNull(),
  /** OAuth提供商（google, twitter） */
  provider: mysqlEnum("provider", ["google", "twitter"]).notNull(),
  /** OAuth提供商的用户ID */
  providerId: varchar("providerId", { length: 255 }).notNull(),
  /** 邮箱地址 */
  email: varchar("email", { length: 320 }),
  /** 用户名称 */
  name: varchar("name", { length: 255 }),
  /** 头像URL */
  avatarUrl: text("avatarUrl"),
  /** Access Token（加密存储） */
  accessToken: text("accessToken"),
  /** Refresh Token（加密存储） */
  refreshToken: text("refreshToken"),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 最后更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  // 唯一索引：同一个OAuth账号只能绑定一个用户
  uniqueProviderAccount: unique().on(table.provider, table.providerId),
  // 用户ID索引
  userIdIdx: index("userIdIdx_oauth").on(table.userId),
}));

export type OAuthAccount = typeof oauthAccounts.$inferSelect;
export type InsertOAuthAccount = typeof oauthAccounts.$inferInsert;

/**
 * 网站配置表
 * 存储网站的基本信息和配置
 */
export const siteConfig = mysqlTable("site_config", {
  id: int("id").autoincrement().primaryKey(),
  /** 配置键（唯一） */
  configKey: varchar("configKey", { length: 100 }).notNull().unique(),
  /** 配置值 */
  configValue: text("configValue"),
  /** 配置类型 */
  configType: mysqlEnum("configType", ["string", "number", "json", "boolean", "url"]).default("string").notNull(),
  /** 配置描述 */
  description: varchar("description", { length: 255 }),
  /** 更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  /** 更新人 */
  updatedBy: varchar("updatedBy", { length: 100 }),
});

export type SiteConfig = typeof siteConfig.$inferSelect;
export type InsertSiteConfig = typeof siteConfig.$inferInsert;

/**
 * 友情链接表
 * 存储网站页脚的友情链接
 */
export const friendLinks = mysqlTable("friend_links", {
  id: int("id").autoincrement().primaryKey(),
  /** 链接名称 */
  name: varchar("name", { length: 100 }).notNull(),
  /** 链接URL */
  url: varchar("url", { length: 500 }).notNull(),
  /** 链接描述 */
  description: varchar("description", { length: 255 }),
  /** 显示顺序 */
  sortOrder: int("sortOrder").default(0).notNull(),
  /** 是否启用 */
  isEnabled: boolean("isEnabled").default(true).notNull(),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FriendLink = typeof friendLinks.$inferSelect;
export type InsertFriendLink = typeof friendLinks.$inferInsert;

/**
 * 统计数据缓存表
 * 存储聚合后的统计数据，减少实时计算
 */
export const statisticsCache = mysqlTable("statistics_cache", {
  id: int("id").autoincrement().primaryKey(),
  /** 统计类型（daily_queries, total_queries, active_users等） */
  statType: varchar("statType", { length: 50 }).notNull(),
  /** 统计日期（对于按日统计的数据） */
  statDate: varchar("statDate", { length: 10 }),
  /** 统计值（JSON格式） */
  statValue: text("statValue").notNull(),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  // 索引：根据统计类型和日期查询
  statTypeIdx: index("statTypeIdx").on(table.statType, table.statDate),
}));

export type StatisticsCache = typeof statisticsCache.$inferSelect;
export type InsertStatisticsCache = typeof statisticsCache.$inferInsert;

/**
 * Telegram用户表
 * 存储与Bot互动的Telegram用户信息
 */
export const telegramUsers = mysqlTable("telegram_users", {
  id: int("id").autoincrement().primaryKey(),
  /** Telegram用户ID */
  telegramId: varchar("telegramId", { length: 50 }).notNull().unique(),
  /** 用户名 */
  username: varchar("username", { length: 100 }),
  /** 名字 */
  firstName: varchar("firstName", { length: 100 }),
  /** 姓氏 */
  lastName: varchar("lastName", { length: 100 }),
  /** 是否为Bot */
  isBot: boolean("isBot").default(false).notNull(),
  /** 语言代码 */
  languageCode: varchar("languageCode", { length: 10 }),
  /** 首次互动时间 */
  firstInteractionAt: timestamp("firstInteractionAt").defaultNow().notNull(),
  /** 最后互动时间 */
  lastInteractionAt: timestamp("lastInteractionAt").defaultNow().onUpdateNow().notNull(),
  /** 互动次数（总数，包括所有消息） */
  interactionCount: int("interactionCount").default(0).notNull(),
  /** 有效互动次数（只统计Bot响应的消息） */
  effectiveInteractionCount: int("effectiveInteractionCount").default(0).notNull(),
  /** 查询次数（只统计CA地址分析请求） */
  queryCount: int("queryCount").default(0).notNull(),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  telegramIdIdx: index("telegramIdIdx").on(table.telegramId),
}));

export type TelegramUser = typeof telegramUsers.$inferSelect;
export type InsertTelegramUser = typeof telegramUsers.$inferInsert;

/**
 * Telegram群组表
 * 存储Bot加入的群组信息
 */
export const telegramGroups = mysqlTable("telegram_groups", {
  id: int("id").autoincrement().primaryKey(),
  /** Telegram群组ID */
  telegramGroupId: varchar("telegramGroupId", { length: 50 }).notNull().unique(),
  /** 群组标题 */
  title: varchar("title", { length: 255 }),
  /** 群组类型（group, supergroup, channel） */
  groupType: varchar("groupType", { length: 20 }),
  /** 群组用户名 */
  username: varchar("username", { length: 100 }),
  /** 群组成员数量 */
  memberCount: int("memberCount").default(0),
  /** Bot加入时间 */
  joinedAt: timestamp("joinedAt").defaultNow().notNull(),
  /** 最后活跃时间 */
  lastActiveAt: timestamp("lastActiveAt").defaultNow().onUpdateNow().notNull(),
  /** 是否活跃（Bot是否还在群组中） */
  isActive: boolean("isActive").default(true).notNull(),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  telegramGroupIdIdx: index("telegramGroupIdIdx").on(table.telegramGroupId),
}));

export type TelegramGroup = typeof telegramGroups.$inferSelect;
export type InsertTelegramGroup = typeof telegramGroups.$inferInsert;

/**
 * Webhook状态表
 * 记录各个服务的webhook状态，用于监控和自动恢复
 */
export const webhookStatus = mysqlTable("webhook_status", {
  id: int("id").autoincrement().primaryKey(),
  /** 服务名称（telegram, discord等） */
  service: varchar("service", { length: 50 }).notNull().unique(),
  /** Webhook URL */
  webhookUrl: varchar("webhookUrl", { length: 500 }).notNull(),
  /** 是否激活 */
  isActive: boolean("isActive").default(false).notNull(),
  /** 最后检查时间 */
  lastCheckAt: timestamp("lastCheckAt"),
  /** 最后成功时间 */
  lastSuccessAt: timestamp("lastSuccessAt"),
  /** 最后错误时间 */
  lastErrorAt: timestamp("lastErrorAt"),
  /** 连续错误次数 */
  errorCount: int("errorCount").default(0).notNull(),
  /** 最后错误信息 */
  lastErrorMessage: text("lastErrorMessage"),
  /** 管理员配置的webhook URL */
  configuredUrl: varchar("configured_url", { length: 500 }),
  /** 配置URL的时间 */
  configuredAt: timestamp("configured_at"),
  /** 配置者 */
  configuredBy: varchar("configured_by", { length: 255 }),
  /** 配置是否锁定（锁定后健康检查不会自动修改） */
  configLocked: boolean("config_locked").default(false).notNull(),
  /** 创建时间 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 更新时间 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  serviceIdx: index("serviceIdx").on(table.service),
}));

export type WebhookStatus = typeof webhookStatus.$inferSelect;
export type InsertWebhookStatus = typeof webhookStatus.$inferInsert;

/**
 * Webhook请求日志表
 * 记录每次webhook请求的详细信息，用于问题排查和性能监控
 */
export const webhookLogs = mysqlTable("webhook_logs", {
  id: int("id").autoincrement().primaryKey(),
  /** 服务名称 (telegram/discord等) */
  service: varchar("service", { length: 50 }).notNull(),
  /** 消息类型 (message/callback_query/inline_query等) */
  messageType: varchar("message_type", { length: 100 }),
  /** 用户ID */
  userId: varchar("user_id", { length: 100 }),
  /** 群组ID */
  chatId: varchar("chat_id", { length: 100 }),
  /** 处理结果 (success/error) */
  status: varchar("status", { length: 20 }).notNull(),
  /** 错误信息 */
  errorMessage: text("error_message"),
  /** 响应时间(毫秒) */
  responseTime: int("response_time"),
  /** 请求时间 */
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  // 索引：根据服务和时间查询
  serviceTimeIdx: index("serviceTimeIdx").on(table.service, table.createdAt),
  // 索引：根据状态查询
  statusIdx: index("statusIdx").on(table.status),
}));

export type WebhookLog = typeof webhookLogs.$inferSelect;
export type InsertWebhookLog = typeof webhookLogs.$inferInsert;

/**
 * Bot重启历史记录表
 * 记录每次Bot启动/重启的详细信息，用于运维追踪和问题排查
 */
export const botRestartHistory = mysqlTable("bot_restart_history", {
  id: int("id").autoincrement().primaryKey(),
  /** 服务名称 (telegram/discord等) */
  service: varchar("service", { length: 50 }).notNull(),
  /** 重启原因 (manual/auto/startup/health_check等) */
  reason: varchar("reason", { length: 100 }).notNull(),
  /** 操作人（手动重启时记录，自动重启为system） */
  operator: varchar("operator", { length: 255 }).notNull(),
  /** 是否成功 */
  success: boolean("success").notNull(),
  /** 错误信息（失败时记录） */
  errorMessage: text("error_message"),
  /** 重启时间 */
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  // 索引：根据服务和时间查询
  serviceTimeIdx: index("serviceTimeIdx").on(table.service, table.createdAt),
}));

export type BotRestartHistory = typeof botRestartHistory.$inferSelect;
export type InsertBotRestartHistory = typeof botRestartHistory.$inferInsert;

/**
 * 分析任务队列表
 * 存储异步处理的占卜分析任务
 */
export const analysisQueue = mysqlTable('analysis_queue', {
  id: int('id').primaryKey().autoincrement(),
  /** Telegram用户ID */
  userId: varchar('user_id', { length: 255 }).notNull(),
  /** Telegram聊天ID */
  chatId: varchar('chat_id', { length: 255 }).notNull(),
  /** 原始消息ID，用于回复 */
  messageId: int('message_id').notNull(),
  /** 合约地址 */
  contractAddress: varchar('contract_address', { length: 255 }).notNull(),
  /** 链类型 */
  chainType: varchar('chain_type', { length: 50 }).notNull(),
  /** 任务状态 */
  status: mysqlEnum('status', ['pending', 'processing', 'completed', 'failed']).default('pending').notNull(),
  /** 重试次数 */
  retryCount: int('retry_count').notNull().default(0),
  /** 最大重试次数 */
  maxRetries: int('max_retries').notNull().default(3),
  /** 错误信息 */
  errorMessage: text('error_message'),
  /** 分析结果（JSON格式） */
  result: text('result'),
  /** 创建时间 */
  createdAt: timestamp('created_at').notNull().defaultNow(),
  /** 开始处理时间 */
  startedAt: timestamp('started_at'),
  /** 完成时间 */
  completedAt: timestamp('completed_at'),
}, (table) => ({
  // 索引：根据状态和创建时间查询
  statusTimeIdx: index('statusTimeIdx').on(table.status, table.createdAt),
  // 索引：根据用户ID查询
  userIdIdx: index('userIdIdx_queue').on(table.userId),
}));

export type AnalysisQueue = typeof analysisQueue.$inferSelect;
export type InsertAnalysisQueue = typeof analysisQueue.$inferInsert;
