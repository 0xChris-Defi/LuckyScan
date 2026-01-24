/**
 * 打分系统单元测试
 * 验证Min-Max归一化、方差惩罚和置信度计算
 */

import { describe, it, expect } from "vitest";
import {
  calculateTotalScore,
  getLevelDescription,
  getLevelColor,
  getConfidenceDescription,
} from "./scoring";

describe("打分系统 - Min-Max归一化", () => {
  it("应该正确归一化所有模块的分数到[0, 100]区间", () => {
    const result = calculateTotalScore(50, 50, 50, 50);

    expect(result.normalized_scores.liuyao).toBe(50);
    expect(result.normalized_scores.meihua).toBe(50);
    expect(result.normalized_scores.tarot).toBe(50);
    expect(result.normalized_scores.dice).toBe(50);
  });

  it("应该正确处理极端值（全0分）", () => {
    const result = calculateTotalScore(0, 0, 0, 0);

    expect(result.normalized_scores.liuyao).toBe(0);
    expect(result.normalized_scores.meihua).toBe(0);
    expect(result.normalized_scores.tarot).toBe(0);
    expect(result.normalized_scores.dice).toBe(0);
    expect(result.total_score).toBe(0);
  });

  it("应该正确处理极端值（全100分）", () => {
    const result = calculateTotalScore(100, 100, 100, 100);

    expect(result.normalized_scores.liuyao).toBe(100);
    expect(result.normalized_scores.meihua).toBe(100);
    expect(result.normalized_scores.tarot).toBe(100);
    expect(result.normalized_scores.dice).toBe(100);
    expect(result.total_score).toBe(100);
  });
});

describe("打分系统 - 加权计算", () => {
  it("应该按照正确的权重计算总分（六爻35% + 梅花25% + 塔罗20% + 骰子20%）", () => {
    // 测试用例：六爻100, 梅花100, 塔罗100, 骰子100
    // 期望：100 * 0.35 + 100 * 0.25 + 100 * 0.20 + 100 * 0.20 = 100
    const result1 = calculateTotalScore(100, 100, 100, 100);
    expect(result1.total_score).toBe(100);

    // 测试用例：六爻80, 梅花60, 塔罗40, 骰子20
    // 归一化后都不变（已经在[0,100]区间）
    // 加权：80*0.35 + 60*0.25 + 40*0.20 + 20*0.20 = 28 + 15 + 8 + 4 = 55
    // 但需要考虑方差惩罚
    const result2 = calculateTotalScore(80, 60, 40, 20);
    // 标准差约为21.6，惩罚约为8.6，最终约为46
    expect(result2.total_score).toBeGreaterThan(40);
    expect(result2.total_score).toBeLessThan(55);
  });
});

describe("打分系统 - 方差惩罚机制", () => {
  it("当四个模块完全一致时，不应有惩罚", () => {
    const result = calculateTotalScore(70, 70, 70, 70);

    // 标准差为0，无惩罚
    expect(result.confidence).toBe(100); // 置信度100%
    expect(result.total_score).toBe(70); // 无惩罚，保持70分
  });

  it("当四个模块分歧较大时，应有明显惩罚", () => {
    // 极端分歧：0, 100, 0, 100
    const result = calculateTotalScore(0, 100, 0, 100);

    // 归一化后：0, 100, 0, 100
    // 加权：0*0.35 + 100*0.25 + 0*0.20 + 100*0.20 = 45
    // 标准差：50，惩罚：0.4 * 50 = 20
    // 最终：45 - 20 = 25
    expect(result.total_score).toBeLessThan(45);
    expect(result.total_score).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBe(0); // 置信度0%（严重分歧）
  });

  it("当四个模块分歧适中时，应有适度惩罚", () => {
    // 适中分歧：50, 60, 70, 80
    const result = calculateTotalScore(50, 60, 70, 80);

    // 归一化后：50, 60, 70, 80
    // 加权：50*0.35 + 60*0.25 + 70*0.20 + 80*0.20 = 17.5 + 15 + 14 + 16 = 62.5
    // 标准差约为11.2，惩罚约为4.5
    // 最终约为58
    expect(result.total_score).toBeGreaterThan(55);
    expect(result.total_score).toBeLessThan(63);
    expect(result.confidence).toBeGreaterThan(70); // 置信度较高
  });
});

describe("打分系统 - 置信度计算", () => {
  it("完全一致时置信度应为100%", () => {
    const result = calculateTotalScore(50, 50, 50, 50);
    expect(result.confidence).toBe(100);
  });

  it("严重分歧时置信度应接近0%", () => {
    const result = calculateTotalScore(0, 100, 0, 100);
    expect(result.confidence).toBe(0);
  });

  it("适度分歧时置信度应在中间范围", () => {
    const result = calculateTotalScore(40, 50, 60, 70);
    expect(result.confidence).toBeGreaterThan(60);
    expect(result.confidence).toBeLessThan(90);
  });
});

describe("打分系统 - 等级判定", () => {
  it("应该正确判定大吉等级（80-100分）", () => {
    const result = calculateTotalScore(90, 90, 90, 90);
    expect(result.level).toBe("大吉");
    expect(result.total_score).toBeGreaterThanOrEqual(80);
  });

  it("应该正确判定吉等级（60-80分）", () => {
    const result = calculateTotalScore(70, 70, 70, 70);
    expect(result.level).toBe("吉");
    expect(result.total_score).toBeGreaterThanOrEqual(60);
    expect(result.total_score).toBeLessThan(80);
  });

  it("应该正确判定中平等级（40-60分）", () => {
    const result = calculateTotalScore(50, 50, 50, 50);
    expect(result.level).toBe("中平");
    expect(result.total_score).toBeGreaterThanOrEqual(40);
    expect(result.total_score).toBeLessThan(60);
  });

  it("应该正确判定凶等级（20-40分）", () => {
    const result = calculateTotalScore(30, 30, 30, 30);
    expect(result.level).toBe("凶");
    expect(result.total_score).toBeGreaterThanOrEqual(20);
    expect(result.total_score).toBeLessThan(40);
  });

  it("应该正确判定大凶等级（0-20分）", () => {
    const result = calculateTotalScore(10, 10, 10, 10);
    expect(result.level).toBe("大凶");
    expect(result.total_score).toBeLessThan(20);
  });
});

describe("打分系统 - 辅助函数", () => {
  it("getLevelDescription应该返回正确的等级描述", () => {
    expect(getLevelDescription("大吉")).toBe("极其看好，强烈建议关注");
    expect(getLevelDescription("吉")).toBe("看好，可以考虑");
    expect(getLevelDescription("中平")).toBe("持平，需要谨慎观察");
    expect(getLevelDescription("凶")).toBe("看衰，建议回避");
    expect(getLevelDescription("大凶")).toBe("极其看衰，强烈建议回避");
  });

  it("getLevelColor应该返回正确的颜色代码", () => {
    expect(getLevelColor("大吉")).toBe("#00ff00");
    expect(getLevelColor("吉")).toBe("#00ff00");
    expect(getLevelColor("中平")).toBe("#ffff00");
    expect(getLevelColor("凶")).toBe("#ff9900");
    expect(getLevelColor("大凶")).toBe("#ff0000");
  });

  it("getConfidenceDescription应该返回正确的置信度描述", () => {
    expect(getConfidenceDescription(90)).toBe("高度一致");
    expect(getConfidenceDescription(70)).toBe("较为一致");
    expect(getConfidenceDescription(50)).toBe("存在分歧");
    expect(getConfidenceDescription(30)).toBe("分歧较大");
    expect(getConfidenceDescription(10)).toBe("严重分歧");
  });
});

describe("打分系统 - 边界条件测试", () => {
  it("应该处理负数输入（自动归一化到0）", () => {
    const result = calculateTotalScore(-10, -20, -30, -40);
    expect(result.total_score).toBeGreaterThanOrEqual(0);
  });

  it("应该处理超过100的输入（自动归一化到100）", () => {
    const result = calculateTotalScore(150, 200, 120, 180);
    expect(result.total_score).toBeLessThanOrEqual(100);
  });

  it("应该保证最终分数在[0, 100]区间", () => {
    // 测试多组随机数据
    const testCases = [
      [0, 0, 0, 0],
      [100, 100, 100, 100],
      [25, 75, 50, 50],
      [10, 90, 30, 70],
      [80, 20, 60, 40],
    ];

    testCases.forEach(([l, m, t, d]) => {
      const result = calculateTotalScore(l, m, t, d);
      expect(result.total_score).toBeGreaterThanOrEqual(0);
      expect(result.total_score).toBeLessThanOrEqual(100);
    });
  });
});
