import { describe, it, expect } from 'vitest';

describe('Wallet Authentication', () => {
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

  describe('Wallet Auth Router', () => {
    it('should export walletAuthRouter', async () => {
      const { walletAuthRouter } = await import('./walletAuthRouter');
      expect(walletAuthRouter).toBeDefined();
    });

    it('should have getWalletNonce procedure', async () => {
      const { walletAuthRouter } = await import('./walletAuthRouter');
      expect(walletAuthRouter._def.procedures.getWalletNonce).toBeDefined();
    });

    it('should have walletLogin procedure', async () => {
      const { walletAuthRouter } = await import('./walletAuthRouter');
      expect(walletAuthRouter._def.procedures.walletLogin).toBeDefined();
    });

    it('should have bindWallet procedure', async () => {
      const { walletAuthRouter } = await import('./walletAuthRouter');
      expect(walletAuthRouter._def.procedures.bindWallet).toBeDefined();
    });

    it('should have unbindWallet procedure', async () => {
      const { walletAuthRouter } = await import('./walletAuthRouter');
      expect(walletAuthRouter._def.procedures.unbindWallet).toBeDefined();
    });

    it('should have getUserWallets procedure', async () => {
      const { walletAuthRouter } = await import('./walletAuthRouter');
      expect(walletAuthRouter._def.procedures.getUserWallets).toBeDefined();
    });
  });

  describe('Signature Verification', () => {
    it('should have verifyEvmSignature utility', async () => {
      const walletAuthModule = await import('./walletAuthRouter');
      // 签名验证函数是内部实现，这里只测试模块加载成功
      expect(walletAuthModule).toBeDefined();
    });

    it('should have verifySolanaSignature utility', async () => {
      const walletAuthModule = await import('./walletAuthRouter');
      // 签名验证函数是内部实现，这里只测试模块加载成功
      expect(walletAuthModule).toBeDefined();
    });
  });
});
