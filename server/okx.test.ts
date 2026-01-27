/**
 * OKX API Integration Test
 * 
 * This test validates that the OKX API credentials are correct
 * by making a real API call to fetch token data.
 */

import { describe, it, expect } from 'vitest';
import { getOKXTokenData } from './_core/okx';

describe('OKX API Integration', () => {
  it('should fetch token data with valid credentials', async () => {
    // Use a well-known Solana token for testing (USDC)
    const USDC_CONTRACT_ADDRESS = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

    const data = await getOKXTokenData(USDC_CONTRACT_ADDRESS);

    // Validate response structure
    expect(data).toBeDefined();
    expect(data.holderCount).toBeGreaterThan(0);
    expect(data.marketCap).toBeGreaterThan(0);
    expect(data.price).toBeGreaterThan(0);
    expect(typeof data.holderCount).toBe('number');
    expect(typeof data.marketCap).toBe('number');
    expect(typeof data.price).toBe('number');

    console.log('✅ OKX API credentials are valid!');
    console.log('Sample data:', {
      holderCount: data.holderCount,
      marketCap: data.marketCap,
      price: data.price,
    });
  }, 15000); // 15 seconds timeout for API call
});
