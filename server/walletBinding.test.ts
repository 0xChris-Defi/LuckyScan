import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { users, walletAccounts } from "../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Wallet Binding API", () => {
  let testUserId: number;
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 创建测试用户
    const [user] = await db
      .insert(users)
      .values({
        openId: `test-wallet-binding-${Date.now()}`,
        displayName: "Test Wallet Binding User",
        email: "wallet@test.com",
        role: "user",
      })
      .$returningId();

    testUserId = user.id;

    // 创建caller with mock context
    caller = appRouter.createCaller({
      user: {
        id: testUserId,
        openId: `test-wallet-binding-${Date.now()}`,
        displayName: "Test Wallet Binding User",
        email: "wallet@test.com",
        role: "user",
      },
      req: {} as any,
      res: {} as any,
    });
  });

  it("should get empty wallet list for new user", async () => {
    const wallets = await caller.walletBinding.getWallets();

    expect(wallets).toBeDefined();
    expect(wallets).toBeInstanceOf(Array);
    expect(wallets.length).toBe(0);
  });

  it("should manually bind a wallet (bypassing signature verification)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 直接插入钱包记录（跳过签名验证）
    const testAddress = "0x1234567890123456789012345678901234567890";
    await db.insert(walletAccounts).values({
      userId: testUserId,
      chainType: "evm",
      walletAddress: testAddress.toLowerCase(),
      walletType: "metamask",
    });

    // 验证钱包已绑定
    const wallets = await caller.walletBinding.getWallets();
    expect(wallets.length).toBe(1);
    expect(wallets[0].walletAddress).toBe(testAddress.toLowerCase());
    expect(wallets[0].chainType).toBe("evm");
    expect(wallets[0].walletType).toBe("metamask");
  });

  it("should unbind a wallet", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 获取已绑定的钱包
    const wallets = await caller.walletBinding.getWallets();
    expect(wallets.length).toBeGreaterThan(0);

    const walletId = wallets[0].id;

    // 解绑钱包
    const result = await caller.walletBinding.unbindWallet({ walletId });
    expect(result.success).toBe(true);

    // 验证钱包已解绑
    const walletsAfter = await caller.walletBinding.getWallets();
    expect(walletsAfter.length).toBe(0);
  });

  it("should prevent unbinding wallet that does not belong to user", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 创建另一个用户的钱包
    const [otherUser] = await db
      .insert(users)
      .values({
        openId: `test-other-user-${Date.now()}`,
        displayName: "Other User",
        email: "other@test.com",
        role: "user",
      })
      .$returningId();

    const [otherWallet] = await db
      .insert(walletAccounts)
      .values({
        userId: otherUser.id,
        chainType: "evm",
        walletAddress: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
        walletType: "metamask",
      })
      .$returningId();

    // 尝试解绑其他用户的钱包
    await expect(
      caller.walletBinding.unbindWallet({ walletId: otherWallet.id })
    ).rejects.toThrow();
  });
});
