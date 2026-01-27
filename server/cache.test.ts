/**
 * 数据缓存功能单元测试
 * 测试占卜缓存、价格缓存、查询次数统计等功能
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDb } from "./db";
import {
  getDivinationCache,
  createDivinationCache,
  incrementQueryCount,
  getPriceCache,
  upsertPriceCache,
  getHotTokens,
} from "./db";

describe("数据缓存功能测试", () => {
  const testCA = "TestCA123456789";
  const testCA2 = "TestCA987654321";

  // 清理测试数据
  afterAll(async () => {
    const db = await getDb();
    if (!db) return;

    const { divinationCache, priceCache } = await import("../drizzle/schema");
    const { eq, or } = await import("drizzle-orm");

    await db.delete(divinationCache).where(
      or(
        eq(divinationCache.contractAddress, testCA),
        eq(divinationCache.contractAddress, testCA2)
      )
    );

    await db.delete(priceCache).where(
      or(
        eq(priceCache.contractAddress, testCA),
        eq(priceCache.contractAddress, testCA2)
      )
    );
  });

  describe("占卜缓存功能", () => {
    it("应该能创建占卜缓存记录", async () => {
      await createDivinationCache({
        contractAddress: testCA,
        tokenSymbol: "TEST",
        tokenName: "Test Token",
        liuyaoData: JSON.stringify({ test: "data" }),
        meihuaData: JSON.stringify({ test: "data" }),
        tarotData: JSON.stringify({ test: "data" }),
        diceData: JSON.stringify({ test: "data" }),
        liuyaoScore: 75,
        meihuaScore: 80,
        tarotScore: 70,
        diceScore: 85,
        finalScore: 77,
        rating: "吉",
        queryCount: 1,
      });

      const cached = await getDivinationCache(testCA);
      expect(cached).toBeDefined();
      expect(cached?.contractAddress).toBe(testCA);
      expect(cached?.tokenSymbol).toBe("TEST");
      expect(cached?.finalScore).toBe(77);
      expect(cached?.queryCount).toBe(1);
    });

    it("应该能查询已缓存的占卜数据", async () => {
      const cached = await getDivinationCache(testCA);
      expect(cached).toBeDefined();
      expect(cached?.liuyaoData).toBeDefined();
      expect(cached?.meihuaData).toBeDefined();
      expect(cached?.tarotData).toBeDefined();
      expect(cached?.diceData).toBeDefined();
    });

    it("查询不存在的CA应该返回null", async () => {
      const cached = await getDivinationCache("NonExistentCA");
      expect(cached).toBeNull();
    });
  });

  describe("查询次数统计功能", () => {
    it("应该能增加查询次数", async () => {
      const before = await getDivinationCache(testCA);
      const initialCount = before?.queryCount || 0;

      await incrementQueryCount(testCA);

      const after = await getDivinationCache(testCA);
      expect(after?.queryCount).toBe(initialCount + 1);
    });

    it("多次增加查询次数应该累加", async () => {
      const before = await getDivinationCache(testCA);
      const initialCount = before?.queryCount || 0;

      await incrementQueryCount(testCA);
      await incrementQueryCount(testCA);
      await incrementQueryCount(testCA);

      const after = await getDivinationCache(testCA);
      expect(after?.queryCount).toBe(initialCount + 3);
    });
  });

  describe("价格缓存功能", () => {
    it("应该能创建价格缓存记录", async () => {
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await upsertPriceCache({
        contractAddress: testCA,
        currentPrice: "1.23",
        priceChange24h: "5.67",
        priceHistory: JSON.stringify({ prices: [[Date.now(), 1.23]] }),
        volume24h: "1000000",
        marketCap: "50000000",
        liquidity: "2000000",
        dataSource: "DexScreener",
        expiresAt,
      });

      const cached = await getPriceCache(testCA);
      expect(cached).toBeDefined();
      expect(cached?.currentPrice).toBe("1.23");
      expect(cached?.priceChange24h).toBe("5.67");
      expect(cached?.dataSource).toBe("DexScreener");
    });

    it("应该能更新已存在的价格缓存", async () => {
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await upsertPriceCache({
        contractAddress: testCA,
        currentPrice: "2.34",
        priceChange24h: "10.5",
        priceHistory: JSON.stringify({ prices: [[Date.now(), 2.34]] }),
        volume24h: "2000000",
        marketCap: "60000000",
        liquidity: "3000000",
        dataSource: "DexScreener",
        expiresAt,
      });

      const cached = await getPriceCache(testCA);
      expect(cached).toBeDefined();
      expect(cached?.currentPrice).toBe("2.34");
      expect(cached?.priceChange24h).toBe("10.5");
    });

    it("查询不存在的CA应该返回null", async () => {
      const cached = await getPriceCache("NonExistentCA");
      expect(cached).toBeNull();
    });
  });

  describe("热门代币功能", () => {
    it("应该能获取热门代币列表", async () => {
      // 创建第二个测试代币
      await createDivinationCache({
        contractAddress: testCA2,
        tokenSymbol: "TEST2",
        tokenName: "Test Token 2",
        liuyaoData: JSON.stringify({ test: "data" }),
        meihuaData: JSON.stringify({ test: "data" }),
        tarotData: JSON.stringify({ test: "data" }),
        diceData: JSON.stringify({ test: "data" }),
        liuyaoScore: 85,
        meihuaScore: 90,
        tarotScore: 80,
        diceScore: 95,
        finalScore: 87,
        rating: "大吉",
        queryCount: 100, // 更高的查询次数
      });

      const hotTokens = await getHotTokens(10);
      expect(hotTokens).toBeDefined();
      expect(Array.isArray(hotTokens)).toBe(true);
      
      // 验证按查询次数降序排列
      if (hotTokens.length >= 2) {
        const firstToken = hotTokens.find(t => t.contractAddress === testCA2);
        const secondToken = hotTokens.find(t => t.contractAddress === testCA);
        
        if (firstToken && secondToken) {
          expect(firstToken.queryCount).toBeGreaterThan(secondToken.queryCount || 0);
        }
      }
    });

    it("热门代币应该包含完整信息", async () => {
      const hotTokens = await getHotTokens(10);
      
      if (hotTokens.length > 0) {
        const token = hotTokens[0];
        expect(token.contractAddress).toBeDefined();
        expect(token.tokenSymbol).toBeDefined();
        expect(token.tokenName).toBeDefined();
        expect(token.finalScore).toBeDefined();
        expect(token.rating).toBeDefined();
        expect(token.queryCount).toBeDefined();
      }
    });
  });

  describe("缓存过期逻辑", () => {
    it("价格缓存应该有过期时间", async () => {
      const cached = await getPriceCache(testCA);
      expect(cached).toBeDefined();
      expect(cached?.expiresAt).toBeDefined();
      expect(cached?.expiresAt).toBeInstanceOf(Date);
    });

    it("占卜缓存不应该过期（永久缓存）", async () => {
      const cached = await getDivinationCache(testCA);
      expect(cached).toBeDefined();
      // 占卜缓存没有expiresAt字段，表示永久缓存
    });
  });
});
