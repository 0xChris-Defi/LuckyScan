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

describe("历史记录queryCount字段测试", () => {
  it("应该返回每个代币的查询次数", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.history.getHistory({
      limit: 20,
      offset: 0,
    });

    console.log(`\n[测试] 返回的历史记录数: ${result.records.length}`);

    // 验证：每条记录都有queryCount字段
    result.records.forEach((record) => {
      console.log(
        `[测试] ${record.tokenSymbol}: queryCount=${record.queryCount}`
      );
      expect(record.queryCount).toBeDefined();
      expect(typeof record.queryCount).toBe("number");
      expect(record.queryCount).toBeGreaterThan(0);
    });

    // 找到PsyopAnime的记录（数据库中有7条）
    const psyopRecord = result.records.find(
      (r) => r.contractAddress === "2nP9yKQNSGQy851iyawDvBkzkK2R2aqKArQCKc2gpump"
    );

    if (psyopRecord) {
      console.log(`\n[测试] PsyopAnime的queryCount: ${psyopRecord.queryCount}`);
      // 验证：PsyopAnime的queryCount应该是7
      expect(psyopRecord.queryCount).toBe(7);
    }

    // 找到fish的记录（数据库中有2条）
    const fishRecord = result.records.find(
      (r) => r.contractAddress === "CmgJ1PobhUqB7MEa8qDkiG2TUpMTskWj8d9JeZWSpump"
    );

    if (fishRecord) {
      console.log(`\n[测试] fish的queryCount: ${fishRecord.queryCount}`);
      // 验证：fish的queryCount应该是2
      expect(fishRecord.queryCount).toBe(2);
    }
  });
});
