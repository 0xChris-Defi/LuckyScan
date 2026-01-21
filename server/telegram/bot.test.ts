import { describe, it, expect } from 'vitest';

describe('Telegram Bot - CA Address Detection', () => {
  // Solana CA地址正则（32-44个Base58字符）
  const CA_REGEX = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;

  it('should detect valid Solana contract address', () => {
    const text = '请帮我分析一下这个代币 7EYnhQoR9YM3N7UoZKRSJFzxR2HbkqF3SjZVXqGKpump';
    const matches = text.match(CA_REGEX);
    
    expect(matches).not.toBeNull();
    expect(matches).toHaveLength(1);
    expect(matches![0]).toBe('7EYnhQoR9YM3N7UoZKRSJFzxR2HbkqF3SjZVXqGKpump');
  });

  it('should detect CA address in mixed content', () => {
    const text = '这个代币怎么样？CA: pump5Gg1RqGmN7UoZKRSJFzxR2HbkqF3SjZVXqGKpump 值得买吗？';
    const matches = text.match(CA_REGEX);
    
    expect(matches).not.toBeNull();
    expect(matches).toHaveLength(1);
  });

  it('should not detect invalid short strings', () => {
    const text = '这是一个短字符串 ABC123 不应该被识别';
    const matches = text.match(CA_REGEX);
    
    expect(matches).toBeNull();
  });

  it('should not detect strings with invalid Base58 characters', () => {
    const text = '这个包含0和O的字符串 0OIl1234567890123456789012345678901234 不应该被识别';
    const matches = text.match(CA_REGEX);
    
    expect(matches).toBeNull();
  });

  it('should detect multiple CA addresses', () => {
    const text = '比较这两个代币：7EYnhQoR9YM3N7UoZKRSJFzxR2HbkqF3SjZVXqGKpump 和 pump5Gg1RqGmN7UoZKRSJFzxR2HbkqF3SjZVXqGKpump';
    const matches = text.match(CA_REGEX);
    
    expect(matches).not.toBeNull();
    expect(matches).toHaveLength(2);
  });

  it('should handle empty text', () => {
    const text = '';
    const matches = text.match(CA_REGEX);
    
    expect(matches).toBeNull();
  });

  it('should handle text without CA addresses', () => {
    const text = '今天天气真好，适合投资加密货币！';
    const matches = text.match(CA_REGEX);
    
    expect(matches).toBeNull();
  });
});

describe('Telegram Bot - Rate Limiting', () => {
  // 简单的频率限制实现（测试用）
  class RateLimiter {
    private userRequestTimes = new Map<number, number[]>();

    checkRateLimit(userId: number): boolean {
      const now = Date.now();
      const userTimes = this.userRequestTimes.get(userId) || [];
      
      // 清除1分钟前的记录
      const recentTimes = userTimes.filter(time => now - time < 60000);
      
      // 限制每分钟3次
      if (recentTimes.length >= 3) {
        return false;
      }
      
      recentTimes.push(now);
      this.userRequestTimes.set(userId, recentTimes);
      return true;
    }
  }

  it('should allow first request', () => {
    const limiter = new RateLimiter();
    const userId = 12345;
    
    expect(limiter.checkRateLimit(userId)).toBe(true);
  });

  it('should allow up to 3 requests per minute', () => {
    const limiter = new RateLimiter();
    const userId = 12345;
    
    expect(limiter.checkRateLimit(userId)).toBe(true);
    expect(limiter.checkRateLimit(userId)).toBe(true);
    expect(limiter.checkRateLimit(userId)).toBe(true);
  });

  it('should block 4th request within a minute', () => {
    const limiter = new RateLimiter();
    const userId = 12345;
    
    limiter.checkRateLimit(userId);
    limiter.checkRateLimit(userId);
    limiter.checkRateLimit(userId);
    
    expect(limiter.checkRateLimit(userId)).toBe(false);
  });

  it('should allow requests from different users', () => {
    const limiter = new RateLimiter();
    const userId1 = 12345;
    const userId2 = 67890;
    
    expect(limiter.checkRateLimit(userId1)).toBe(true);
    expect(limiter.checkRateLimit(userId2)).toBe(true);
  });
});
