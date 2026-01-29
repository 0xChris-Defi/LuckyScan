import { eq, sql, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, divinationCache, InsertDivinationCache, priceCache, InsertPriceCache, userFavorites, InsertUserFavorites, walletAccounts, InsertWalletAccount, systemConfig, InsertSystemConfig, adminLogs, InsertAdminLog, siteConfig } from "../drizzle/schema";
import { ENV } from './_core/env';
import { isErrorWithCode } from "../shared/errorUtils";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// TODO: add feature queries here as your schema grows.

/**
 * 占卜缓存相关操作
 */

// 根据合约地址查询占卜缓存
export async function getDivinationCache(contractAddress: string) {
  const db = await getDb();
  if (!db) return null;
  
  // 统一转换为小写
  const normalizedCA = contractAddress.toLowerCase();
  
  const result = await db
    .select()
    .from(divinationCache)
    .where(eq(divinationCache.contractAddress, normalizedCA))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

// 创建占卜缓存
export async function createDivinationCache(data: InsertDivinationCache) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // 保存原始地址，并将contractAddress转换为小写用于查询
  const normalizedData = {
    ...data,
    originalAddress: data.contractAddress, // 保留原始大小写
    contractAddress: data.contractAddress.toLowerCase(), // 小写用于查询
  };
  
  try {
    // 使用 onDuplicateKeyUpdate 实现 upsert 操作
    await db.insert(divinationCache).values(normalizedData).onDuplicateKeyUpdate({
      set: {
        tokenSymbol: normalizedData.tokenSymbol,
        tokenName: normalizedData.tokenName,
        reportData: normalizedData.reportData,
        liuyaoData: normalizedData.liuyaoData,
        meihuaData: normalizedData.meihuaData,
        tarotData: normalizedData.tarotData,
        diceData: normalizedData.diceData,
        liuyaoScore: normalizedData.liuyaoScore,
        meihuaScore: normalizedData.meihuaScore,
        tarotScore: normalizedData.tarotScore,
        diceScore: normalizedData.diceScore,
        finalScore: normalizedData.finalScore,
        rating: normalizedData.rating,
      },
    });
  } catch (error: unknown) {
    console.error('[createDivinationCache] Upsert failed:', error);
    console.error('[createDivinationCache] Data:', JSON.stringify(normalizedData, null, 2));
    throw error;
  }
}

// 增加查询次数
export async function incrementQueryCount(contractAddress: string) {
  const db = await getDb();
  if (!db) return;
  
  // 统一转换为小写
  const normalizedCA = contractAddress.toLowerCase();
  
  await db
    .update(divinationCache)
    .set({ queryCount: sql`${divinationCache.queryCount} + 1` })
    .where(eq(divinationCache.contractAddress, normalizedCA));
}

// 获取热门代币（按查询次数和评分排序）
export async function getHotTokens(limit: number = 8, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];
  
  // 关联price_cache表，获取价格数据
  const result = await db
    .select({
      contractAddress: divinationCache.originalAddress, // 使用原始地址（保留大小写）
      tokenSymbol: divinationCache.tokenSymbol,
      tokenName: divinationCache.tokenName,
      queryCount: divinationCache.queryCount,
      finalScore: divinationCache.finalScore,
      rating: divinationCache.rating,
      // 价格数据（从price_cache表）
      currentPrice: priceCache.currentPrice,
      priceChange24h: priceCache.priceChange24h,
      priceHistory: priceCache.priceHistory,
      priceUpdatedAt: priceCache.updatedAt,
    })
    .from(divinationCache)
    .leftJoin(
      priceCache,
      eq(divinationCache.contractAddress, priceCache.contractAddress)
    )
    .orderBy(
      desc(divinationCache.queryCount), // 优先按查询次数排序
      desc(divinationCache.finalScore)  // 其次按评分排序
    )
    .limit(limit)
    .offset(offset);
  
  console.log(`[getHotTokens] 查询到 ${result.length} 个热门代币`);
  return result;
}

/**
 * 价格缓存相关操作
 */

// 根据合约地址查询价格缓存
export async function getPriceCache(contractAddress: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(priceCache)
    .where(eq(priceCache.contractAddress, contractAddress))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

// 创建或更新价格缓存
export async function upsertPriceCache(data: InsertPriceCache) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .insert(priceCache)
    .values(data)
    .onDuplicateKeyUpdate({
      set: {
        currentPrice: data.currentPrice,
        priceChange24h: data.priceChange24h,
        priceHistory: data.priceHistory,
        volume24h: data.volume24h,
        marketCap: data.marketCap,
        liquidity: data.liquidity,
        dataSource: data.dataSource,
        updatedAt: new Date(),
        expiresAt: data.expiresAt,
      },
    });
}


// ========== 用户收藏相关操作 ==========

/**
 * 添加收藏
 */
export async function addFavorite(favorite: InsertUserFavorites): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    await db.insert(userFavorites).values(favorite);
  } catch (error: unknown) {
    // 如果是重复收藏错误，忽略
    if (isErrorWithCode(error, 'ER_DUP_ENTRY')) {
      return;
    }
    throw error;
  }
}

/**
 * 取消收藏
 */
export async function removeFavorite(userId: number, contractAddress: string): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  await db
    .delete(userFavorites)
    .where(
      sql`${userFavorites.userId} = ${userId} AND ${userFavorites.contractAddress} = ${contractAddress}`
    );
}

/**
 * 获取用户收藏列表
 */
export async function getUserFavorites(userId: number) {
  const db = await getDb();
  if (!db) {
    return [];
  }

  return await db
    .select()
    .from(userFavorites)
    .where(eq(userFavorites.userId, userId))
    .orderBy(sql`${userFavorites.createdAt} DESC`);
}

/**
 * 检查是否已收藏
 */
export async function checkFavorite(userId: number, contractAddress: string): Promise<boolean> {
  const db = await getDb();
  if (!db) {
    return false;
  }

  const result = await db
    .select()
    .from(userFavorites)
    .where(
      sql`${userFavorites.userId} = ${userId} AND ${userFavorites.contractAddress} = ${contractAddress}`
    )
    .limit(1);

  return result.length > 0;
}

// ==================== 钱包账号相关操作 ====================

/**
 * 根据钱包地址查找用户
 */
export async function getUserByWallet(walletAddress: string, chainType: 'evm' | 'solana') {
  const db = await getDb();
  if (!db) return null;

  const [walletAccount] = await db
    .select()
    .from(walletAccounts)
    .where(sql`${walletAccounts.chainType} = ${chainType} AND ${walletAccounts.walletAddress} = ${walletAddress}`)
    .limit(1);

  if (!walletAccount) return null;

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, walletAccount.userId))
    .limit(1);

  return user || null;
}

/**
 * 创建钱包用户（钱包登录时自动创建用户）
 */
export async function createUserFromWallet(data: {
  walletAddress: string;
  chainType: 'evm' | 'solana';
  walletType?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // 1. 创建用户（使用钱包地址作为openId）
  const openId = `wallet_${data.chainType}_${data.walletAddress}`;
  const [insertResult] = await db.insert(users).values({
    openId,
    name: `${data.chainType.toUpperCase()} User`,
    loginMethod: 'wallet',
  });

  const userId = Number(insertResult.insertId);

  // 2. 绑定钱包
  await db.insert(walletAccounts).values({
    userId,
    chainType: data.chainType,
    walletAddress: data.walletAddress,
    walletType: data.walletType,
    lastLoginAt: new Date(),
  });

  // 3. 返回用户信息
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return user;
}

/**
 * 绑定钱包到现有用户
 */
export async function bindWalletToUser(userId: number, data: {
  walletAddress: string;
  chainType: 'evm' | 'solana';
  walletType?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // 检查钱包是否已被绑定
  const [existing] = await db
    .select()
    .from(walletAccounts)
    .where(sql`${walletAccounts.chainType} = ${data.chainType} AND ${walletAccounts.walletAddress} = ${data.walletAddress}`)
    .limit(1);

  if (existing) {
    throw new Error("Wallet already bound to another user");
  }

  await db.insert(walletAccounts).values({
    userId,
    chainType: data.chainType,
    walletAddress: data.walletAddress,
    walletType: data.walletType,
    lastLoginAt: new Date(),
  });
}

/**
 * 解绑钱包
 */
export async function unbindWallet(userId: number, walletAddress: string, chainType: 'evm' | 'solana') {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .delete(walletAccounts)
    .where(sql`${walletAccounts.userId} = ${userId} AND ${walletAccounts.chainType} = ${chainType} AND ${walletAccounts.walletAddress} = ${walletAddress}`);
}

/**
 * 获取用户绑定的所有钱包
 */
export async function getUserWallets(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(walletAccounts)
    .where(eq(walletAccounts.userId, userId));
}

/**
 * 更新钱包最后登录时间
 */
export async function updateWalletLoginTime(walletAddress: string, chainType: 'evm' | 'solana') {
  const db = await getDb();
  if (!db) return;

  await db
    .update(walletAccounts)
    .set({ lastLoginAt: new Date() })
    .where(sql`${walletAccounts.chainType} = ${chainType} AND ${walletAccounts.walletAddress} = ${walletAddress}`);
}


// ==================== 网站配置相关操作 ====================

/**
 * 根据配置键获取网站配置
 */
export async function getSiteConfigByKey(configKey: string) {
  const db = await getDb();
  if (!db) return null;

  const [config] = await db
    .select()
    .from(siteConfig)
    .where(eq(siteConfig.configKey, configKey))
    .limit(1);

  return config || null;
}

/**
 * 设置网站配置（插入或更新）
 */
export async function setSiteConfig(
  configKey: string,
  configValue: string,
  configType: "string" | "number" | "json" | "boolean" | "url" = "string",
  description?: string,
  updatedBy?: string
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .insert(siteConfig)
    .values({
      configKey,
      configValue,
      configType,
      description,
      updatedBy,
    })
    .onDuplicateKeyUpdate({
      set: {
        configValue,
        configType,
        description,
        updatedBy,
        updatedAt: new Date(),
      },
    });
}
