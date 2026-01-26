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

// Mock data removed - all requests now use real API

/**
 * 缓存结构
 */
interface CacheEntry {
  data: TokenInfo;
  timestamp: number;
}

// 内存缓存（5分钟TTL）
const tokenCache = new Map<string, CacheEntry>();
const CACHE_TTL = 5 * 60 * 1000; // 5分钟

/**
 * 从缓存获取数据
 */
function getCachedToken(address: string): TokenInfo | null {
  const entry = tokenCache.get(address);
  if (!entry) return null;
  
  const now = Date.now();
  if (now - entry.timestamp > CACHE_TTL) {
    // 缓存过期，删除
    tokenCache.delete(address);
    return null;
  }
  
  return entry.data;
}

/**
 * 将数据存入缓存
 */
function setCachedToken(address: string, data: TokenInfo): void {
  tokenCache.set(address, {
    data,
    timestamp: Date.now(),
  });
  
  // 限制缓存大小，防止内存溢出
  if (tokenCache.size > 1000) {
    // 删除最旧的条目
    const firstKey = tokenCache.keys().next().value;
    if (firstKey) tokenCache.delete(firstKey);
  }
}

/**
 * 从 DexScreener 获取代币信息
 */
export async function getTokenInfo(contractAddress: string): Promise<TokenInfo | null> {
  console.log(`[getTokenInfo] 🔍 Fetching token info for ${contractAddress}`);
  
  // 先检查缓存
  const cached = getCachedToken(contractAddress);
  if (cached) {
    console.log(`[getTokenInfo] ✅ Cache hit for ${contractAddress}`);
    return cached;
  }
  
  try {
    const url = `https://api.dexscreener.com/latest/dex/tokens/${contractAddress}`;
    console.log(`[getTokenInfo] 🌐 Calling DexScreener API: ${url}`);
    
    const response = await axios.get<DexScreenerResponse>(url, {
      timeout: 10000,
      headers: {
        "User-Agent": "Luckyscan/1.0",
      },
    });
    
    console.log(`[getTokenInfo] 📦 API response received for ${contractAddress}`);
    
    if (!response.data || !response.data.pairs || response.data.pairs.length === 0) {
      console.warn(`[getTokenInfo] ⚠️ No pairs found for contract address: ${contractAddress}`);
      return null;
    }
    
    console.log(`[getTokenInfo] 🔢 Found ${response.data.pairs.length} pairs for ${contractAddress}`);
    
    // 选择流动性最高的交易对
    const pairs = response.data.pairs;
    const bestPair = pairs.reduce((prev, current) => {
      return (current.liquidity?.usd || 0) > (prev.liquidity?.usd || 0) ? current : prev;
    });
    
    const tokenInfo: TokenInfo = {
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
    
    // 存入缓存
    setCachedToken(contractAddress, tokenInfo);
    
    console.log(`[getTokenInfo] ✅ Token info retrieved successfully: ${tokenInfo.symbol} (${tokenInfo.name})`);
    return tokenInfo;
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
  
  // 以太坊地址格式：0x开头，42个字符
  const ethPattern = /^0x[a-fA-F0-9]{40}$/;
  
  // Solana地址格式：Base58编码，32-44个字符
  const solPattern = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  
  return ethPattern.test(address) || solPattern.test(address);
}
