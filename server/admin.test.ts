import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { Context } from "./_core/trpc";

/**
 * Admin后台管理系统单元测试
 * 
 * 测试范围：
 * 1. 权限控制：仅admin角色可访问
 * 2. 配置管理：CRUD操作
 * 3. 日志记录：操作审计
 */

// Mock context for admin user
const createAdminContext = (): Context => ({
  req: {} as any,
  res: {} as any,
  user: {
    id: 1,
    openId: "admin_test",
    name: "Admin Test",
    email: "admin@test.com",
    role: "admin",
    loginMethod: "oauth",
    lastSignedIn: new Date(),
    createdAt: new Date(),
  },
});

// Mock context for regular user
const createUserContext = (): Context => ({
  req: {} as any,
  res: {} as any,
  user: {
    id: 2,
    openId: "user_test",
    name: "User Test",
    email: "user@test.com",
    role: "user",
    loginMethod: "oauth",
    lastSignedIn: new Date(),
    createdAt: new Date(),
  },
});

// Mock context for unauthenticated user
const createUnauthContext = (): Context => ({
  req: {} as any,
  res: {} as any,
  user: undefined,
});

describe("Admin Router - Permission Control", () => {
  it("should allow admin user to access getAllConfigs", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    // 应该不抛出错误
    const result = await caller.admin.getAllConfigs();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should deny regular user access to getAllConfigs", async () => {
    const caller = appRouter.createCaller(createUserContext());
    
    // 应该抛出FORBIDDEN错误
    await expect(caller.admin.getAllConfigs()).rejects.toThrow("Admin access required");
  });

  it("should deny unauthenticated user access to getAllConfigs", async () => {
    const caller = appRouter.createCaller(createUnauthContext());
    
    // 应该抛出UNAUTHORIZED错误
    await expect(caller.admin.getAllConfigs()).rejects.toThrow();
  });
});

describe("Admin Router - Config Management", () => {
  const testKey = "test.config.key";
  const testValue = "test_value";

  beforeAll(async () => {
    // 清理测试数据
    const caller = appRouter.createCaller(createAdminContext());
    try {
      await caller.admin.deleteConfig({ key: testKey });
    } catch {
      // 忽略删除失败（配置可能不存在）
    }
  });

  it("should create new config", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    const result = await caller.admin.setConfig({
      key: testKey,
      value: testValue,
      type: "string",
      description: "Test config",
    });

    expect(result.success).toBe(true);
    expect(result.key).toBe(testKey);
  });

  it("should get config by key", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    const config = await caller.admin.getConfig({ key: testKey });
    
    expect(config).not.toBeNull();
    expect(config?.configKey).toBe(testKey);
    expect(config?.configValue).toBe(testValue);
  });

  it("should update existing config", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const newValue = "updated_value";
    
    await caller.admin.setConfig({
      key: testKey,
      value: newValue,
      type: "string",
    });

    const config = await caller.admin.getConfig({ key: testKey });
    expect(config?.configValue).toBe(newValue);
  });

  it("should get configs by prefix", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    const configs = await caller.admin.getConfigsByPrefix({ prefix: "test." });
    
    expect(Array.isArray(configs)).toBe(true);
    expect(configs.length).toBeGreaterThan(0);
    expect(configs.some(c => c.configKey === testKey)).toBe(true);
  });

  it("should batch set configs", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    const result = await caller.admin.batchSetConfigs({
      configs: [
        { key: "test.batch.1", value: "value1", type: "string" },
        { key: "test.batch.2", value: "value2", type: "string" },
      ],
    });

    expect(result.success).toBe(true);
    expect(result.results.length).toBe(2);
  });

  it("should delete config", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    const result = await caller.admin.deleteConfig({ key: testKey });
    expect(result.success).toBe(true);

    const config = await caller.admin.getConfig({ key: testKey });
    expect(config).toBeNull();
  });

  it("should throw error when deleting non-existent config", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    await expect(
      caller.admin.deleteConfig({ key: "non.existent.key" })
    ).rejects.toThrow("Config not found");
  });
});

describe("Admin Router - Audit Logs", () => {
  it("should record operation logs", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    // 执行一个配置操作
    await caller.admin.setConfig({
      key: "test.log.key",
      value: "test_log_value",
      type: "string",
    });

    // 获取日志
    const logs = await caller.admin.getLogs({ limit: 10, offset: 0 });
    
    expect(Array.isArray(logs)).toBe(true);
    expect(logs.length).toBeGreaterThan(0);
    
    // 验证日志包含必要字段
    const latestLog = logs[0];
    expect(latestLog).toHaveProperty("adminUser");
    expect(latestLog).toHaveProperty("action");
    expect(latestLog).toHaveProperty("targetConfig");
    expect(latestLog).toHaveProperty("createdAt");
  });

  it("should support pagination", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    const page1 = await caller.admin.getLogs({ limit: 5, offset: 0 });
    const page2 = await caller.admin.getLogs({ limit: 5, offset: 5 });
    
    expect(Array.isArray(page1)).toBe(true);
    expect(Array.isArray(page2)).toBe(true);
    
    // 如果有足够的日志，两页应该不同
    if (page1.length > 0 && page2.length > 0) {
      expect(page1[0].id).not.toBe(page2[0].id);
    }
  });
});

describe("Admin Router - Default Configs", () => {
  it("should initialize default configs including all divination methods", { timeout: 10000 }, async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    const result = await caller.admin.initDefaultConfigs();
    
    expect(result.success).toBe(true);
    expect(result.count).toBeGreaterThanOrEqual(26); // 4权重 + 4评级 + 4六爱 + 4梅花 + 6塔罗 + 4骰子 = 26
  });

  it("should have scoring weights configs", { timeout: 10000 }, async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    await caller.admin.initDefaultConfigs();
    
    const configs = await caller.admin.getConfigsByPrefix({ prefix: "scoring.weights." });
    
    expect(configs.length).toBeGreaterThanOrEqual(4);
    expect(configs.some(c => c.configKey === "scoring.weights.liuyao")).toBe(true);
    expect(configs.some(c => c.configKey === "scoring.weights.meihua")).toBe(true);
    expect(configs.some(c => c.configKey === "scoring.weights.tarot")).toBe(true);
    expect(configs.some(c => c.configKey === "scoring.weights.dice")).toBe(true);
  });

  it("should have rating configs", { timeout: 10000 }, async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    await caller.admin.initDefaultConfigs();
    
    const configs = await caller.admin.getConfigsByPrefix({ prefix: "scoring.rating." });
    
    expect(configs.length).toBeGreaterThanOrEqual(4);
  });

  it("should have telegram configs", { timeout: 10000 }, async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    await caller.admin.initDefaultConfigs();
    
    const configs = await caller.admin.getConfigsByPrefix({ prefix: "telegram." });
    
    expect(configs.length).toBeGreaterThanOrEqual(2);
    expect(configs.some(c => c.configKey === "telegram.webhook_url")).toBe(true);
    expect(configs.some(c => c.configKey === "telegram.welcome_message")).toBe(true);
  });

  it("should have liuyao algorithm configs", { timeout: 10000 }, async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    await caller.admin.initDefaultConfigs();
    
    const configs = await caller.admin.getConfigsByPrefix({ prefix: "algorithm.liuyao." });
    
    expect(configs.length).toBeGreaterThanOrEqual(4);
    expect(configs.some(c => c.configKey === "algorithm.liuyao.base_score")).toBe(true);
  });

  it("should have meihua algorithm configs", { timeout: 10000 }, async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    await caller.admin.initDefaultConfigs();
    
    const configs = await caller.admin.getConfigsByPrefix({ prefix: "algorithm.meihua." });
    
    expect(configs.length).toBeGreaterThanOrEqual(4);
    expect(configs.some(c => c.configKey === "algorithm.meihua.base_score")).toBe(true);
    expect(configs.some(c => c.configKey === "algorithm.meihua.tiyu_match_bonus")).toBe(true);
  });

  it("should have tarot algorithm configs", { timeout: 10000 }, async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    await caller.admin.initDefaultConfigs();
    
    const configs = await caller.admin.getConfigsByPrefix({ prefix: "algorithm.tarot." });
    
    expect(configs.length).toBeGreaterThanOrEqual(6);
    expect(configs.some(c => c.configKey === "algorithm.tarot.base_score")).toBe(true);
    expect(configs.some(c => c.configKey === "algorithm.tarot.upright_bonus")).toBe(true);
    expect(configs.some(c => c.configKey === "algorithm.tarot.position_weight.present")).toBe(true);
  });

  it("should have dice algorithm configs", { timeout: 10000 }, async () => {
    const caller = appRouter.createCaller(createAdminContext());
    
    await caller.admin.initDefaultConfigs();
    
    const configs = await caller.admin.getConfigsByPrefix({ prefix: "algorithm.dice." });
    
    expect(configs.length).toBeGreaterThanOrEqual(4);
    expect(configs.some(c => c.configKey === "algorithm.dice.base_score")).toBe(true);
    expect(configs.some(c => c.configKey === "algorithm.dice.favorable_planet_bonus")).toBe(true);
  });
});
