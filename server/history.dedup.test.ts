import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createTestContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-open-id",
    walletAddress: null,
    displayName: "Test User",
    name: "Test",
    email: "test@example.com",
    loginMethod: "google",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    lastLoginAt: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return ctx;
}

describe("历史记录去重测试", () => {

  it("应该按contractAddress去重，每个代币只返回最新的一条记录", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.history.getHistory({
      limit: 20,
      offset: 0,
    });

    console.log(`\n[测试] 返回的历史记录数: ${result.records.length}`);
    console.log(`[测试] 去重后的总数: ${result.total}`);

    // 验证：返回的记录中，每个contractAddress只出现一次
    const addressSet = new Set<string>();
    const duplicates: string[] = [];

    result.records.forEach((record) => {
      if (addressSet.has(record.contractAddress)) {
        duplicates.push(record.contractAddress);
      }
      addressSet.add(record.contractAddress);
    });

    console.log(`[测试] 唯一的代币数: ${addressSet.size}`);
    if (duplicates.length > 0) {
      console.log(`[测试] 发现重复的地址: ${duplicates.join(", ")}`);
    }

    // 断言：没有重复的contractAddress
    expect(duplicates.length).toBe(0);
    expect(addressSet.size).toBe(result.records.length);
  });

  it("应该返回每个代币的最新记录", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.history.getHistory({
      limit: 20,
      offset: 0,
    });

    // 找到PsyopAnime的记录（数据库中有7条）
    const psyopRecord = result.records.find(
      (r) => r.contractAddress === "2nP9yKQNSGQy851iyawDvBkzkK2R2aqKArQCKc2gpump"
    );

    if (psyopRecord) {
      console.log(`\n[测试] PsyopAnime的最新记录:`);
      console.log(`  ID: ${psyopRecord.id}`);
      console.log(`  创建时间: ${psyopRecord.createdAt}`);

      // 验证：返回的是最新的记录（ID=300003）
      expect(psyopRecord.id).toBe(300003);
    } else {
      console.log(`\n[测试] 未找到PsyopAnime的记录`);
    }
  });

  it("分页功能应该正常工作", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // 第1页
    const page1 = await caller.history.getHistory({
      limit: 5,
      offset: 0,
    });

    // 第2页
    const page2 = await caller.history.getHistory({
      limit: 5,
      offset: 5,
    });

    console.log(`\n[测试] 第1页记录数: ${page1.records.length}`);
    console.log(`[测试] 第2页记录数: ${page2.records.length}`);
    console.log(`[测试] 总记录数: ${page1.total}`);

    // 验证：两页的记录不重复
    const page1Addresses = new Set(page1.records.map((r) => r.contractAddress));
    const page2Addresses = new Set(page2.records.map((r) => r.contractAddress));

    const overlap = [...page1Addresses].filter((addr) =>
      page2Addresses.has(addr)
    );

    if (overlap.length > 0) {
      console.log(`[测试] 两页之间有重复的地址: ${overlap.join(", ")}`);
    }

    // 断言：两页之间没有重复
    expect(overlap.length).toBe(0);
  });

  it("total统计应该是去重后的数量", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.history.getHistory({
      limit: 20,
      offset: 0,
    });

    console.log(`\n[测试] 返回的total: ${result.total}`);
    console.log(`[测试] 实际返回的记录数: ${result.records.length}`);

    // 根据数据库查询结果，用户1有11个不同的代币
    const expectedTotal = 11;

    // 断言：total应该等于不同代币的数量
    expect(result.total).toBe(expectedTotal);
  });
});
