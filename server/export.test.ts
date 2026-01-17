import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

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

describe("Export and Share Features", () => {
  it("should generate report for demo token", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const report = await caller.divination.generateReport({
      contractAddress: "$AOGSTR",
    });

    expect(report).toBeDefined();
    expect(report.token_info).toBeDefined();
    expect(report.token_info.symbol).toBe("AOGSTR");
    expect(report.liuyao).toBeDefined();
    expect(report.meihua).toBeDefined();
    expect(report.tarot).toBeDefined();
    expect(report.dice).toBeDefined();
    expect(report.scores).toBeDefined();
    expect(report.scores.total_score).toBeGreaterThanOrEqual(0);
    expect(report.scores.total_score).toBeLessThanOrEqual(100);
  });

  it("should generate reports for all demo tokens", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const tokens = ["$AOGSTR", "$SOL", "$USDC", "$BONK"];

    for (const token of tokens) {
      const report = await caller.divination.generateReport({
        contractAddress: token,
      });

      expect(report).toBeDefined();
      expect(report.token_info).toBeDefined();
      expect(report.scores.total_score).toBeGreaterThanOrEqual(0);
      expect(report.scores.total_score).toBeLessThanOrEqual(100);
    }
  });

  it("should have consistent structure for export", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const report = await caller.divination.generateReport({
      contractAddress: "$AOGSTR",
    });

    // 验证报告结构适合导出为长图
    expect(report.token_info.name).toBeTruthy();
    expect(report.token_info.symbol).toBeTruthy();
    expect(report.token_info.price).toBeGreaterThanOrEqual(0);
    
    // 验证六爻数据
    expect(report.liuyao.bengua.name).toBeTruthy();
    expect(report.liuyao.bengua.lines).toHaveLength(6);
    
    // 验证梅花易数数据
    expect(report.meihua.bengua.name).toBeTruthy();
    expect(report.meihua.relationship).toBeTruthy();
    
    // 验证塔罗牌数据
    expect(report.tarot).toHaveLength(3);
    report.tarot.forEach(card => {
      expect(card.name_cn).toBeTruthy();
      expect(card.orientation).toBeTruthy();
      expect(card.position).toBeTruthy();
    });
    
    // 验证占星骰子数据
    expect(report.dice.planet.name_cn).toBeTruthy();
    expect(report.dice.zodiac.name_cn).toBeTruthy();
    expect(report.dice.house.name_cn).toBeTruthy();
    
    // 验证评分数据
    expect(report.scores.level).toMatch(/大吉|吉|中平|凶|大凶/);
    expect(report.scores.individual_scores.liuyao).toBeDefined();
    expect(report.scores.individual_scores.meihua).toBeDefined();
    expect(report.scores.individual_scores.tarot).toBeDefined();
    expect(report.scores.individual_scores.dice).toBeDefined();
  });
});
