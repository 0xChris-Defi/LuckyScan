import { describe, it, expect } from 'vitest';
import { ENV } from './_core/env';

describe('Ave API Key Validation', () => {
  it('should successfully fetch token price with valid API key', async () => {
    // 测试用的Solana代币地址（USDC）
    const testTokenId = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v:solana';
    
    const response = await fetch('https://prod.ave-api.com/v2/tokens/price', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': ENV.aveApiKey,
      },
      body: JSON.stringify({
        token_ids: [testTokenId],
      }),
    });
    
    expect(response.status).toBe(200);
    
    const data = await response.json();
    
    // Ave API返回格式: { status: 1, msg: 'SUCCESS', data: [...] }
    expect(data).toHaveProperty('status');
    expect(data.status).toBe(1);
    expect(data).toHaveProperty('data');
    expect(Array.isArray(data.data)).toBe(true);
    expect(data.data.length).toBeGreaterThan(0);
    
    const tokenData = data.data[0];
    expect(tokenData).toHaveProperty('current_price_usd');
    expect(tokenData).toHaveProperty('market_cap');
    expect(tokenData).toHaveProperty('tx_volume_u_24h');
    
    console.log('[Ave API Test] Successfully fetched token price:', tokenData);
  }, 30000); // 30秒超时
});
