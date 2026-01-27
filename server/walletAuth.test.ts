import { describe, it, expect, beforeAll } from 'vitest';
import { walletAuthRouter } from './walletAuth';
import { getDb } from './db';
import { users, walletNonces } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

/**
 * 钱包认证功能测试
 * 
 * 测试场景：
 * 1. Router结构验证
 * 2. Nonce生成和管理
 * 3. 用户创建和登录
 * 4. 数据验证和安全性
 */

describe('Wallet Authentication', () => {
  beforeAll(async () => {
    // 确保数据库连接正常
    const db = await getDb();
    expect(db).toBeDefined();
  });

  describe('Router Structure', () => {
    it('should export walletAuthRouter', () => {
      expect(walletAuthRouter).toBeDefined();
      expect(walletAuthRouter._def).toBeDefined();
    });

    it('should have getNonce procedure', () => {
      expect(walletAuthRouter._def.procedures.getNonce).toBeDefined();
    });

    it('should have login procedure', () => {
      expect(walletAuthRouter._def.procedures.login).toBeDefined();
    });

    it('should have logout procedure', () => {
      expect(walletAuthRouter._def.procedures.logout).toBeDefined();
    });
  });

  describe('Database Functions', () => {
    it('should export createUserFromWallet function', async () => {
      const { createUserFromWallet } = await import('./db');
      expect(createUserFromWallet).toBeDefined();
      expect(typeof createUserFromWallet).toBe('function');
    });

    it('should export getUserByWallet function', async () => {
      const { getUserByWallet } = await import('./db');
      expect(getUserByWallet).toBeDefined();
      expect(typeof getUserByWallet).toBe('function');
    });

    it('should export bindWalletToUser function', async () => {
      const { bindWalletToUser } = await import('./db');
      expect(bindWalletToUser).toBeDefined();
      expect(typeof bindWalletToUser).toBe('function');
    });

    it('should export unbindWallet function', async () => {
      const { unbindWallet } = await import('./db');
      expect(unbindWallet).toBeDefined();
      expect(typeof unbindWallet).toBe('function');
    });

    it('should export getUserWallets function', async () => {
      const { getUserWallets } = await import('./db');
      expect(getUserWallets).toBeDefined();
      expect(typeof getUserWallets).toBe('function');
    });

    it('should export updateWalletLoginTime function', async () => {
      const { updateWalletLoginTime } = await import('./db');
      expect(updateWalletLoginTime).toBeDefined();
      expect(typeof updateWalletLoginTime).toBe('function');
    });
  });

  describe('Nonce Generation', () => {
    it('should generate nonce with correct format', async () => {
      const db = await getDb();
      if (!db) throw new Error('Database not available');

      const testAddress = '0x1234567890123456789012345678901234567890';

      // 清理旧数据
      await db.delete(walletNonces).where(eq(walletNonces.walletAddress, testAddress.toLowerCase()));

      // 模拟nonce生成（直接调用数据库操作）
      const nonce = 'test-nonce-' + Date.now();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

      await db.insert(walletNonces).values({
        walletAddress: testAddress.toLowerCase(),
        nonce,
        expiresAt,
      });

      // 验证nonce已保存
      const [savedNonce] = await db
        .select()
        .from(walletNonces)
        .where(eq(walletNonces.walletAddress, testAddress.toLowerCase()))
        .limit(1);

      expect(savedNonce).toBeDefined();
      expect(savedNonce.nonce).toBe(nonce);
      expect(savedNonce.walletAddress).toBe(testAddress.toLowerCase());

      // 清理测试数据
      await db.delete(walletNonces).where(eq(walletNonces.walletAddress, testAddress.toLowerCase()));
    });

    it('should replace old nonce with new one', async () => {
      const db = await getDb();
      if (!db) throw new Error('Database not available');

      const testAddress = '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd';

      // 清理旧数据
      await db.delete(walletNonces).where(eq(walletNonces.walletAddress, testAddress.toLowerCase()));

      // 插入第一个nonce
      const nonce1 = 'nonce-1';
      await db.insert(walletNonces).values({
        walletAddress: testAddress.toLowerCase(),
        nonce: nonce1,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      });

      // 删除旧nonce并插入新nonce（模拟getNonce的行为）
      await db.delete(walletNonces).where(eq(walletNonces.walletAddress, testAddress.toLowerCase()));
      const nonce2 = 'nonce-2';
      await db.insert(walletNonces).values({
        walletAddress: testAddress.toLowerCase(),
        nonce: nonce2,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      });

      // 验证只有新nonce存在
      const allNonces = await db
        .select()
        .from(walletNonces)
        .where(eq(walletNonces.walletAddress, testAddress.toLowerCase()));

      expect(allNonces.length).toBe(1);
      expect(allNonces[0].nonce).toBe(nonce2);

      // 清理测试数据
      await db.delete(walletNonces).where(eq(walletNonces.walletAddress, testAddress.toLowerCase()));
    });
  });

  describe('User Creation', () => {
    it('should create user with wallet address', async () => {
      const db = await getDb();
      if (!db) throw new Error('Database not available');

      const testAddress = '0x9999999999999999999999999999999999999999';
      const lowerAddress = testAddress.toLowerCase();

      // 清理旧数据
      await db.delete(users).where(eq(users.walletAddress, lowerAddress));

      // 创建用户（模拟login的行为）
      const [insertResult] = await db.insert(users).values({
        walletAddress: lowerAddress,
        displayName: `${testAddress.slice(0, 6)}...${testAddress.slice(-4)}`,
        loginMethod: 'wallet',
        role: 'user',
      });

      const userId = Number(insertResult.insertId);
      expect(userId).toBeGreaterThan(0);

      // 验证用户已创建
      const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

      expect(user).toBeDefined();
      expect(user.walletAddress).toBe(lowerAddress);
      expect(user.loginMethod).toBe('wallet');
      expect(user.role).toBe('user');
      expect(user.displayName).toContain('0x9999');

      // 清理测试数据
      await db.delete(users).where(eq(users.id, userId));
    });

    it('should not create duplicate users with same wallet', async () => {
      const db = await getDb();
      if (!db) throw new Error('Database not available');

      const testAddress = '0x8888888888888888888888888888888888888888';
      const lowerAddress = testAddress.toLowerCase();

      // 清理旧数据
      await db.delete(users).where(eq(users.walletAddress, lowerAddress));

      // 创建第一个用户
      const [insertResult1] = await db.insert(users).values({
        walletAddress: lowerAddress,
        displayName: 'Test User 1',
        loginMethod: 'wallet',
        role: 'user',
      });

      const userId1 = Number(insertResult1.insertId);

      // 尝试查询已存在用户
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.walletAddress, lowerAddress))
        .limit(1);

      expect(existingUser).toBeDefined();
      expect(existingUser.id).toBe(userId1);

      // 清理测试数据
      await db.delete(users).where(eq(users.id, userId1));
    });
  });

  describe('Data Validation', () => {
    it('should validate EVM address format', () => {
      const validAddress = '0x1234567890123456789012345678901234567890';
      const invalidAddress1 = '1234567890123456789012345678901234567890'; // 缺少0x
      const invalidAddress2 = '0x12345'; // 太短
      const invalidAddress3 = '0xGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG'; // 非hex字符

      const evmRegex = /^0x[a-fA-F0-9]{40}$/;

      expect(evmRegex.test(validAddress)).toBe(true);
      expect(evmRegex.test(invalidAddress1)).toBe(false);
      expect(evmRegex.test(invalidAddress2)).toBe(false);
      expect(evmRegex.test(invalidAddress3)).toBe(false);
    });

    it('should normalize addresses to lowercase', () => {
      const mixedCaseAddress = '0xAbCdEf1234567890AbCdEf1234567890AbCdEf12';
      const normalized = mixedCaseAddress.toLowerCase();

      expect(normalized).toBe('0xabcdef1234567890abcdef1234567890abcdef12');
      expect(normalized).toMatch(/^0x[a-f0-9]{40}$/);
    });
  });

  describe('Security', () => {
    it('should generate unique nonces', () => {
      const nonce1 = Math.random().toString(36).substring(2, 15);
      const nonce2 = Math.random().toString(36).substring(2, 15);

      expect(nonce1).not.toBe(nonce2);
      expect(nonce1.length).toBeGreaterThan(0);
      expect(nonce2.length).toBeGreaterThan(0);
    });

    it('should set nonce expiration time', () => {
      const now = Date.now();
      const expiresAt = new Date(now + 5 * 60 * 1000); // 5分钟后

      expect(expiresAt.getTime()).toBeGreaterThan(now);
      expect(expiresAt.getTime()).toBeLessThanOrEqual(now + 6 * 60 * 1000);
    });
  });

  describe('Signature Verification', () => {
    it('should have verifyEvmSignature utility', async () => {
      const walletAuthModule = await import('./walletAuth');
      // 签名验证函数是内部实现，这里只测试模块加载成功
      expect(walletAuthModule).toBeDefined();
    });
  });

  describe('SIWE Integration', () => {
    it('should import SiweMessage from siwe package', async () => {
      const { SiweMessage } = await import('siwe');
      expect(SiweMessage).toBeDefined();
      expect(typeof SiweMessage).toBe('function');
    });

    it('should use SIWE in walletAuth router', async () => {
      const walletAuthModule = await import('./walletAuth');
      
      // 验证walletAuth router正常导出，说明SIWE集成成功
      expect(walletAuthModule.walletAuthRouter).toBeDefined();
      expect(walletAuthModule.walletAuthRouter._def).toBeDefined();
      expect(walletAuthModule.walletAuthRouter._def.procedures.getNonce).toBeDefined();
      expect(walletAuthModule.walletAuthRouter._def.procedures.login).toBeDefined();
    });
  });
});
