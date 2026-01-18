import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, divinationCache, InsertDivinationCache, priceCache, InsertPriceCache, userFavorites, InsertUserFavorite } from "../drizzle/schema";
import { ENV } from './_core/env';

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
  
  const result = await db
    .select()
    .from(divinationCache)
    .where(eq(divinationCache.contractAddress, contractAddress))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

// 创建占卜缓存
export async function createDivinationCache(data: InsertDivinationCache) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(divinationCache).values(data);
}

// 增加查询次数
export async function incrementQueryCount(contractAddress: string) {
  const db = await getDb();
  if (!db) return;
  
  await db
    .update(divinationCache)
    .set({ queryCount: sql`${divinationCache.queryCount} + 1` })
    .where(eq(divinationCache.contractAddress, contractAddress));
}

// 获取热门代币（按查询次数排序）
export async function getHotTokens(limit: number = 10) {
  const db = await getDb();
  if (!db) return [];
  
  // 获取一周内的热门代币
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  
  const result = await db
    .select({
      contractAddress: divinationCache.contractAddress,
      tokenSymbol: divinationCache.tokenSymbol,
      tokenName: divinationCache.tokenName,
      queryCount: divinationCache.queryCount,
      finalScore: divinationCache.finalScore,
      rating: divinationCache.rating,
    })
    .from(divinationCache)
    .where(sql`${divinationCache.createdAt} > ${oneWeekAgo}`)
    .orderBy(sql`${divinationCache.queryCount} DESC`)
    .limit(limit);
  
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
export async function addFavorite(favorite: InsertUserFavorite): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  try {
    await db.insert(userFavorites).values(favorite);
  } catch (error: any) {
    // 如果是重复收藏错误，忽略
    if (error.code === 'ER_DUP_ENTRY') {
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
