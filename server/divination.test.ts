import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { generateLiuYao } from "./divination/liuyao";
import { generateMeihua } from "./divination/meihua";
import { generateTarot } from "./divination/tarot";
import { generateAstroDice } from "./divination/dice";
import { calculateTotalScore } from "./divination/scoring";

function createTestContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("Divination Algorithms", () => {
  describe("Liu Yao (六爻)", () => {
    it("should generate valid hexagram with timestamp", () => {
      const timestamp = Date.now();
      const result = generateLiuYao(timestamp);

      expect(result).toBeDefined();
      expect(result.bengua).toBeDefined();
      expect(result.bengua.name).toBeTruthy();
      expect(result.bengua.lines).toHaveLength(6);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.level).toMatch(/大吉|吉|中平|凶|大凶/);
    });

    it("should generate consistent results for same timestamp", () => {
      const timestamp = 1234567890000;
      const result1 = generateLiuYao(timestamp);
      const result2 = generateLiuYao(timestamp);

      expect(result1.bengua.name).toBe(result2.bengua.name);
      expect(result1.score).toBe(result2.score);
    });
  });

  describe("Meihua Yishu (梅花易数)", () => {
    it("should generate valid meihua result", () => {
      const timestamp = Date.now();
      const result = generateMeihua(timestamp);

      expect(result).toBeDefined();
      expect(result.bengua.name).toBeTruthy();
      expect(result.hugua.name).toBeTruthy();
      expect(result.biangua.name).toBeTruthy();
      expect(result.dongyao).toBeGreaterThanOrEqual(1);
      expect(result.dongyao).toBeLessThanOrEqual(6);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it("should have valid wuxing relationship", () => {
      const result = generateMeihua();
      expect(result.ti).toMatch(/金|木|水|火|土/);
      expect(result.yong).toMatch(/金|木|水|火|土/);
      expect(result.relationship).toBeTruthy();
    });
  });

  describe("Tarot (塔罗牌)", () => {
    it("should draw three cards", () => {
      const result = generateTarot();

      expect(result.cards).toHaveLength(3);
      expect(result.cards[0].position).toBe("过去");
      expect(result.cards[1].position).toBe("现状");
      expect(result.cards[2].position).toBe("未来");
    });

    it("should have valid orientations", () => {
      const result = generateTarot();

      result.cards.forEach((card) => {
        expect(card.orientation).toMatch(/正位|逆位/);
        expect(card.name_cn).toBeTruthy();
        expect(card.meaning).toBeTruthy();
      });
    });
  });

  describe("Astro Dice (占星骰子)", () => {
    it("should generate valid astro dice result", () => {
      const result = generateAstroDice();

      expect(result.planet.name_cn).toBeTruthy();
      expect(result.zodiac.name_cn).toBeTruthy();
      expect(result.house.name_cn).toBeTruthy();
      expect(result.interpretation).toBeTruthy();
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });

  describe("Scoring System (评分系统)", () => {
    it("should calculate weighted total score", () => {
      const scores = calculateTotalScore(80, 60, 70, 50);

      expect(scores.total_score).toBeGreaterThanOrEqual(0);
      expect(scores.total_score).toBeLessThanOrEqual(100);
      expect(scores.level).toMatch(/大吉|吉|中平|凶|大凶/);
    });

    it("should apply correct weights", () => {
      // 六爻35% + 梅花25% + 塔罗20% + 骰子20%
      const scores = calculateTotalScore(100, 0, 0, 0);
      expect(scores.total_score).toBe(35);

      const scores2 = calculateTotalScore(0, 100, 0, 0);
      expect(scores2.total_score).toBe(25);

      const scores3 = calculateTotalScore(0, 0, 100, 0);
      expect(scores3.total_score).toBe(20);

      const scores4 = calculateTotalScore(0, 0, 0, 100);
      expect(scores4.total_score).toBe(20);
    });
  });
});

describe("Divination tRPC Router", () => {
  it("should generate individual divination results", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const liuyao = await caller.divination.generateLiuYao({});
    expect(liuyao).toBeDefined();
    expect(liuyao.bengua).toBeDefined();

    const meihua = await caller.divination.generateMeihua({});
    expect(meihua).toBeDefined();
    expect(meihua.bengua).toBeDefined();

    const tarot = await caller.divination.generateTarot({});
    expect(tarot).toBeDefined();
    expect(tarot.cards).toHaveLength(3);

    const dice = await caller.divination.generateDice({});
    expect(dice).toBeDefined();
    expect(dice.planet).toBeDefined();
  });

  it("should validate contract address format", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // 测试无效地址
    await expect(
      caller.divination.getTokenInfo({ contractAddress: "invalid" })
    ).rejects.toThrow("无效的合约地址格式");

    await expect(
      caller.divination.getTokenInfo({ contractAddress: "" })
    ).rejects.toThrow();
  });

  // 注意：这个测试需要真实的网络请求，可能会失败
  // 在实际环境中应该使用 mock
  it.skip("should fetch real token info from DexScreener", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // 使用一个已知的 Solana 代币地址进行测试
    const tokenInfo = await caller.divination.getTokenInfo({
      contractAddress: "So11111111111111111111111111111111111111112", // Wrapped SOL
    });

    expect(tokenInfo).toBeDefined();
    if (tokenInfo) {
      expect(tokenInfo.symbol).toBeTruthy();
      expect(tokenInfo.price).toBeGreaterThanOrEqual(0);
    }
  });
});
