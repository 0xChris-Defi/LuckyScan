/**
 * DexScreener API 数据获取模块
 * 获取代币的实时价格、涨跌幅、市值、流动性等数据
 */

import axios from "axios";

interface TokenPair {
  chainId: string;
  dexId: string;
  url: string;
  pairAddress: string;
  baseToken: {
    address: string;
    name: string;
    symbol: string;
  };
  quoteToken: {
    address: string;
    name: string;
    symbol: string;
  };
  priceNative: string;
  priceUsd: string;
  txns: {
    m5: { buys: number; sells: number };
    h1: { buys: number; sells: number };
    h6: { buys: number; sells: number };
    h24: { buys: number; sells: number };
  };
  volume: {
    h24: number;
    h6: number;
    h1: number;
    m5: number;
  };
  priceChange: {
    m5: number;
    h1: number;
    h6: number;
    h24: number;
  };
  liquidity: {
    usd: number;
    base: number;
    quote: number;
  };
  fdv: number;
  marketCap: number;
  pairCreatedAt: number;
}

interface DexScreenerResponse {
  schemaVersion: string;
  pairs: TokenPair[] | null;
}

export interface TokenInfo {
  name: string;
  symbol: string;
  address: string;
  price: number;
  price_change_1h: number;
  price_change_24h: number;
  market_cap: number;
  fdv: number;
  liquidity: number;
  volume_24h: number;
  chain: string;
  pair_address: string;
  dex: string;
}

/**
 * 获取模拟代币数据（用于演示）
 */
function getMockTokenInfo(symbol: string): TokenInfo {
  const mockData: Record<string, TokenInfo> = {
    '$AOGSTR': {
      name: 'AOGSTR Token',
      symbol: 'AOGSTR',
      address: '6RsY95K4awstr3gy1...',
      price: 0.0002,
      price_change_1h: -1.2,
      price_change_24h: 5.8,
      market_cap: 789000,
      fdv: 1200000,
      liquidity: 520400,
      volume_24h: 125000,
      chain: 'solana',
      pair_address: 'mock-pair-address',
      dex: 'raydium',
    },
    '$SOL': {
      name: 'Solana',
      symbol: 'SOL',
      address: 'So11111111111111111111111111111111111111112',
      price: 98.45,
      price_change_1h: 0.8,
      price_change_24h: 3.2,
      market_cap: 45000000000,
      fdv: 50000000000,
      liquidity: 15000000,
      volume_24h: 2500000000,
      chain: 'solana',
      pair_address: 'sol-usdc-pair',
      dex: 'raydium',
    },
    '$USDC': {
      name: 'USD Coin',
      symbol: 'USDC',
      address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      price: 1.0,
      price_change_1h: 0.01,
      price_change_24h: 0.02,
      market_cap: 35000000000,
      fdv: 35000000000,
      liquidity: 25000000,
      volume_24h: 5000000000,
      chain: 'solana',
      pair_address: 'usdc-usdt-pair',
      dex: 'orca',
    },
    '$BONK': {
      name: 'Bonk',
      symbol: 'BONK',
      address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      price: 0.000012,
      price_change_1h: -2.5,
      price_change_24h: -8.3,
      market_cap: 850000000,
      fdv: 1200000000,
      liquidity: 3500000,
      volume_24h: 45000000,
      chain: 'solana',
      pair_address: 'bonk-sol-pair',
      dex: 'raydium',
    },
  };
  
  return mockData[symbol] || mockData['$AOGSTR'];
}

/**
 * 从 DexScreener 获取代币信息
 */
export async function getTokenInfo(contractAddress: string): Promise<TokenInfo | null> {
  // 如果是示例代币，返回模拟数据
  if (contractAddress.startsWith('$')) {
    return getMockTokenInfo(contractAddress);
  }
  
  try {
    const url = `https://api.dexscreener.com/latest/dex/tokens/${contractAddress}`;
    
    const response = await axios.get<DexScreenerResponse>(url, {
      timeout: 10000,
      headers: {
        "User-Agent": "Luckyscan/1.0",
      },
    });
    
    if (!response.data || !response.data.pairs || response.data.pairs.length === 0) {
      console.warn(`No pairs found for contract address: ${contractAddress}`);
      return null;
    }
    
    // 选择流动性最高的交易对
    const pairs = response.data.pairs;
    const bestPair = pairs.reduce((prev, current) => {
      return (current.liquidity?.usd || 0) > (prev.liquidity?.usd || 0) ? current : prev;
    });
    
    return {
      name: bestPair.baseToken.name,
      symbol: bestPair.baseToken.symbol,
      address: bestPair.baseToken.address,
      price: parseFloat(bestPair.priceUsd) || 0,
      price_change_1h: bestPair.priceChange?.h1 || 0,
      price_change_24h: bestPair.priceChange?.h24 || 0,
      market_cap: bestPair.marketCap || 0,
      fdv: bestPair.fdv || 0,
      liquidity: bestPair.liquidity?.usd || 0,
      volume_24h: bestPair.volume?.h24 || 0,
      chain: bestPair.chainId,
      pair_address: bestPair.pairAddress,
      dex: bestPair.dexId,
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(`DexScreener API error: ${error.message}`);
      if (error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data:`, error.response.data);
      }
    } else {
      console.error(`Unexpected error:`, error);
    }
    return null;
  }
}

/**
 * 获取多个代币的信息（批量查询）
 */
export async function getMultipleTokensInfo(addresses: string[]): Promise<Map<string, TokenInfo>> {
  const results = new Map<string, TokenInfo>();
  
  // 并发请求，但限制并发数量
  const batchSize = 5;
  for (let i = 0; i < addresses.length; i += batchSize) {
    const batch = addresses.slice(i, i + batchSize);
    const promises = batch.map(addr => getTokenInfo(addr));
    const batchResults = await Promise.all(promises);
    
    batchResults.forEach((info, index) => {
      if (info) {
        results.set(batch[index], info);
      }
    });
    
    // 避免请求过快
    if (i + batchSize < addresses.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return results;
}

/**
 * 验证合约地址格式
 */
export function isValidContractAddress(address: string): boolean {
  // 允许以 $ 开头的示例代币符号（用于演示）
  if (address.startsWith('$')) {
    return true;
  }
  
  // 以太坊地址格式：0x开头，42个字符
  const ethPattern = /^0x[a-fA-F0-9]{40}$/;
  
  // Solana地址格式：Base58编码，32-44个字符
  const solPattern = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  
  return ethPattern.test(address) || solPattern.test(address);
}
