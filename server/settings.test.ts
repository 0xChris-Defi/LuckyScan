import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { users, userSettings } from "../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Settings API", () => {
  let testUserId: number;
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 创建测试用户
    const [user] = await db
      .insert(users)
      .values({
        openId: `test-settings-${Date.now()}`,
        displayName: "Test Settings User",
        email: "settings@test.com",
        role: "user",
      })
      .$returningId();

    testUserId = user.id;

    // 创建caller with mock context
    caller = appRouter.createCaller({
      user: {
        id: testUserId,
        openId: `test-settings-${Date.now()}`,
        displayName: "Test Settings User",
        email: "settings@test.com",
        role: "user",
      },
      req: {} as any,
      res: {} as any,
    });
  });

  it("should get default settings for new user", async () => {
    const settings = await caller.settings.getSettings();

    expect(settings).toBeDefined();
    expect(settings.userId).toBe(testUserId);
    expect(settings.notifyDivination).toBe(true);
    expect(settings.notifyHotTokens).toBe(true);
    expect(settings.notifySystem).toBe(true);
    expect(settings.publicHistory).toBe(false);
    expect(settings.allowAnalytics).toBe(true);
  });

  it("should update user settings", async () => {
    const updated = await caller.settings.updateSettings({
      nickname: "神秘占卜师",
      notifyDivination: false,
      notifyHotTokens: true,
      publicHistory: true,
    });

    expect(updated.nickname).toBe("神秘占卜师");
    expect(updated.notifyDivination).toBe(false);
    expect(updated.notifyHotTokens).toBe(true);
    expect(updated.publicHistory).toBe(true);
  });

  it("should persist settings across calls", async () => {
    // 第一次调用：更新设置
    await caller.settings.updateSettings({
      nickname: "测试用户",
      notifySystem: false,
      allowAnalytics: false,
    });

    // 第二次调用：获取设置
    const settings = await caller.settings.getSettings();

    expect(settings.nickname).toBe("测试用户");
    expect(settings.notifySystem).toBe(false);
    expect(settings.allowAnalytics).toBe(false);
  });

  it("should handle partial updates", async () => {
    // 只更新部分字段
    const updated = await caller.settings.updateSettings({
      notifyDivination: true,
    });

    // 其他字段应保持不变
    expect(updated.notifyDivination).toBe(true);
    expect(updated.nickname).toBe("测试用户"); // 前一个测试设置的值
  });
});
