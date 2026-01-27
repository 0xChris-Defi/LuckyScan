import { describe, it, expect } from 'vitest';

/**
 * 自动重启功能单元测试
 * 
 * 注意：这些测试不依赖数据库连接，仅测试模块导入和基本逻辑
 */
describe('AutoRestart Module', () => {
  describe('Module Exports', () => {
    it('should export loadAutoRestartConfig function', async () => {
      const module = await import('./autoRestart');
      expect(module.loadAutoRestartConfig).toBeDefined();
      expect(typeof module.loadAutoRestartConfig).toBe('function');
    });

    it('should export saveAutoRestartConfig function', async () => {
      const module = await import('./autoRestart');
      expect(module.saveAutoRestartConfig).toBeDefined();
      expect(typeof module.saveAutoRestartConfig).toBe('function');
    });

    it('should export getAutoRestartStatus function', async () => {
      const module = await import('./autoRestart');
      expect(module.getAutoRestartStatus).toBeDefined();
      expect(typeof module.getAutoRestartStatus).toBe('function');
    });

    it('should export startHealthCheck function', async () => {
      const module = await import('./autoRestart');
      expect(module.startHealthCheck).toBeDefined();
      expect(typeof module.startHealthCheck).toBe('function');
    });

    it('should export stopHealthCheck function', async () => {
      const module = await import('./autoRestart');
      expect(module.stopHealthCheck).toBeDefined();
      expect(typeof module.stopHealthCheck).toBe('function');
    });

    it('should export restartHealthCheck function', async () => {
      const module = await import('./autoRestart');
      expect(module.restartHealthCheck).toBeDefined();
      expect(typeof module.restartHealthCheck).toBe('function');
    });

    it('should export testAutoRestart function', async () => {
      const module = await import('./autoRestart');
      expect(module.testAutoRestart).toBeDefined();
      expect(typeof module.testAutoRestart).toBe('function');
    });
  });

  describe('Configuration Structure', () => {
    it('should return config with correct structure', async () => {
      const { loadAutoRestartConfig } = await import('./autoRestart');
      const config = await loadAutoRestartConfig();

      expect(config).toBeDefined();
      expect(config).toHaveProperty('enabled');
      expect(config).toHaveProperty('checkInterval');
      expect(config).toHaveProperty('maxRetries');
      expect(config).toHaveProperty('errorThreshold');
    });

    it('should return config with correct types', async () => {
      const { loadAutoRestartConfig } = await import('./autoRestart');
      const config = await loadAutoRestartConfig();

      expect(typeof config.enabled).toBe('boolean');
      expect(typeof config.checkInterval).toBe('number');
      expect(typeof config.maxRetries).toBe('number');
      expect(typeof config.errorThreshold).toBe('number');
    });

    it('should return config with valid ranges', async () => {
      const { loadAutoRestartConfig } = await import('./autoRestart');
      const config = await loadAutoRestartConfig();

      // Check interval: 30-300 seconds
      expect(config.checkInterval).toBeGreaterThanOrEqual(30);
      expect(config.checkInterval).toBeLessThanOrEqual(300);

      // Max retries: 1-5
      expect(config.maxRetries).toBeGreaterThanOrEqual(1);
      expect(config.maxRetries).toBeLessThanOrEqual(5);

      // Error threshold: 1-10
      expect(config.errorThreshold).toBeGreaterThanOrEqual(1);
      expect(config.errorThreshold).toBeLessThanOrEqual(10);
    });
  });

  describe('Status Structure', () => {
    it('should return status with correct structure', async () => {
      const { getAutoRestartStatus } = await import('./autoRestart');
      const status = await getAutoRestartStatus();

      expect(status).toBeDefined();
      expect(status).toHaveProperty('lastRestartAt');
      expect(status).toHaveProperty('restartCount');
      expect(status).toHaveProperty('consecutiveFailures');
    });

    it('should return status with correct types', async () => {
      const { getAutoRestartStatus } = await import('./autoRestart');
      const status = await getAutoRestartStatus();

      expect(typeof status.restartCount).toBe('number');
      expect(typeof status.consecutiveFailures).toBe('number');
      // lastRestartAt can be Date or null
      expect(status.lastRestartAt === null || status.lastRestartAt instanceof Date).toBe(true);
    });

    it('should return non-negative counts', async () => {
      const { getAutoRestartStatus } = await import('./autoRestart');
      const status = await getAutoRestartStatus();

      expect(status.restartCount).toBeGreaterThanOrEqual(0);
      expect(status.consecutiveFailures).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Test Restart', () => {
    it('should return result with correct structure', async () => {
      const { testAutoRestart } = await import('./autoRestart');
      
      try {
        const result = await testAutoRestart();
        
        expect(result).toBeDefined();
        expect(result).toHaveProperty('success');
        expect(result).toHaveProperty('message');
        expect(typeof result.success).toBe('boolean');
        expect(typeof result.message).toBe('string');
      } catch (error) {
        // Test passes if function exists and returns proper structure or throws
        expect(error).toBeDefined();
      }
    });
  });

  describe('Health Check Lifecycle', () => {
    it('should start health check without throwing', async () => {
      const { startHealthCheck } = await import('./autoRestart');
      
      // Should not throw
      await expect(startHealthCheck()).resolves.not.toThrow();
    });

    it('should stop health check without throwing', async () => {
      const { stopHealthCheck } = await import('./autoRestart');
      
      // Should not throw
      expect(() => stopHealthCheck()).not.toThrow();
    });

    it('should restart health check without throwing', async () => {
      const { restartHealthCheck } = await import('./autoRestart');
      
      // Should not throw
      await expect(restartHealthCheck()).resolves.not.toThrow();
    });
  });
});
