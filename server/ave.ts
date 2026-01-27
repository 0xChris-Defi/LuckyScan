import { ENV } from "./_core/env";

/**
 * Ave API 响应格式
 */
interface AveResponse<T> {
  status: number;
  msg: string;
  data: T;
}

/**
 * Ave API 代币价格数据
 */
export interface AveTokenPrice {
  current_price_usd: string;
  price_change_1d: string;
  price_change_24h: string;
  tvl: string;
  fdv: string;
  market_cap: string;
  tx_volume_u_24h: string;
  token_id: string;
  updated_at: number;
}

/**
 * 调用Ave API获取代币价格信息
 */
export async function getTokenPrice(
  tokenAddress: string,
  chain: string = "solana"
): Promise<AveTokenPrice | null> {
  try {
    const tokenId = `${tokenAddress}:${chain}`;
    
    const response = await fetch("https://prod.ave-api.com/v2/tokens/price", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": ENV.aveApiKey,
      },
      body: JSON.stringify({
        token_ids: [tokenId],
      }),
    });

    if (!response.ok) {
      console.error(`[Ave API] HTTP ${response.status}: ${response.statusText}`);
      return null;
    }

    const result: AveResponse<AveTokenPrice[]> = await response.json();
    
    if (result.status !== 1 || !result.data || result.data.length === 0) {
      console.error("[Ave API] No data returned for token:", tokenId);
      return null;
    }

    return result.data[0];
  } catch (error) {
    console.error("[Ave API] Error fetching token price:", error);
    return null;
  }
}

/**
 * 格式化数字（K/M/B）
 */
export function formatNumber(value: string | number): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  
  if (isNaN(num)) return "0";
  
  if (num >= 1_000_000_000) {
    return (num / 1_000_000_000).toFixed(1) + "B";
  }
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(1) + "M";
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(1) + "K";
  }
  
  return num.toFixed(2);
}
