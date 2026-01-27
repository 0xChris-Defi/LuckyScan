import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";

/**
 * TG Bot统计功能测试
 */
describe("TG Bot Stats API", () => {
  // 创建admin caller用于测试
  const adminCaller = appRouter.createCaller({
    user: {
      id: 1,
      openId: "test-admin",
      displayName: "Test Admin",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
      name: "Test Admin",
      email: "admin@test.com",
      loginMethod: "oauth",
      walletAddress: null,
      lastLoginAt: null,
    },
  });

  it("应该能够获取TG Bot统计概览", async () => {
    const stats = await adminCaller.tgBot.getStats();

    expect(stats).toBeDefined();
    expect(typeof stats.totalUsers).toBe("number");
    expect(typeof stats.activeUsers).toBe("number");
    expect(typeof stats.totalGroups).toBe("number");
    expect(typeof stats.activeGroups).toBe("number");
    expect(stats.totalUsers).toBeGreaterThanOrEqual(0);
    expect(stats.activeUsers).toBeGreaterThanOrEqual(0);
    expect(stats.totalGroups).toBeGreaterThanOrEqual(0);
    expect(stats.activeGroups).toBeGreaterThanOrEqual(0);
  });

  it("应该能够获取最近用户列表", async () => {
    const users = await adminCaller.tgBot.getRecentUsers();

    expect(Array.isArray(users)).toBe(true);
    // 数据库可能为空，所以只验证返回数组
    if (users.length > 0) {
      const user = users[0];
      expect(user).toHaveProperty("id");
      expect(user).toHaveProperty("telegramId");
      expect(user).toHaveProperty("interactionCount");
      expect(user).toHaveProperty("lastInteractionAt");
    }
  });

  it("应该能够获取群组列表", async () => {
    const groups = await adminCaller.tgBot.getGroups();

    expect(Array.isArray(groups)).toBe(true);
    // 数据库可能为空，所以只验证返回数组
    if (groups.length > 0) {
      const group = groups[0];
      expect(group).toHaveProperty("id");
      expect(group).toHaveProperty("telegramGroupId");
      expect(group).toHaveProperty("title");
      expect(group).toHaveProperty("isActive");
    }
  });

  it("应该能够获取每日新增用户统计", async () => {
    const dailyStats = await adminCaller.tgBot.getDailyNewUsers();

    // 验证返回类型为数组
    expect(Array.isArray(dailyStats)).toBe(true);
    // 数据库为空时返回空数组是正常的
    expect(dailyStats.length).toBeGreaterThanOrEqual(0);
  });

  it("应该能够获取互动排行榜", async () => {
    const topUsers = await adminCaller.tgBot.getTopUsers();

    expect(Array.isArray(topUsers)).toBe(true);
    expect(topUsers.length).toBeLessThanOrEqual(10);
    // 数据库可能为空，所以只验证返回数组
    if (topUsers.length > 0) {
      const user = topUsers[0];
      expect(user).toHaveProperty("id");
      expect(user).toHaveProperty("telegramId");
      expect(user).toHaveProperty("interactionCount");
      // 验证排序（互动次数应该是降序）
      if (topUsers.length > 1) {
        expect(topUsers[0].interactionCount).toBeGreaterThanOrEqual(topUsers[1].interactionCount);
      }
    }
  });

  it("非admin用户不应该能访问TG Bot统计", async () => {
    const userCaller = appRouter.createCaller({
      user: {
        id: 2,
        openId: "test-user",
        displayName: "Test User",
        role: "user",
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
        name: "Test User",
        email: "user@test.com",
        loginMethod: "oauth",
        walletAddress: null,
        lastLoginAt: null,
      },
    });

    await expect(userCaller.tgBot.getStats()).rejects.toThrow();
  });
});
