/**
 * OKX Web3 Market API Integration
 * 
 * Provides access to token trading information including:
 * - holders: Number of token holding addresses
 * - marketCap: Token market capitalization
 * - price: Latest token price
 * - volume24H: 24-hour trading volume
 * - liquidity: Token pool liquidity
 * 
 * API Documentation: https://web3.okx.com/build/dev-docs/wallet-api/market-token-price-info
 */

import crypto from 'crypto';
import axios from 'axios';
const OKX_API_BASE_URL = 'https://web3.okx.com';
const OKX_API_KEY = process.env.OKX_API_KEY!;
const OKX_SECRET_KEY = process.env.OKX_SECRET_KEY!;
const OKX_PASSPHRASE = process.env.OKX_PASSPHRASE!;

/**
 * Generate HMAC SHA256 signature for OKX API request
 * 
 * @param timestamp ISO 8601 timestamp
 * @param method HTTP method (GET/POST)
 * @param requestPath API endpoint path
 * @param body Request body (empty string for GET)
 * @returns Base64-encoded signature
 */
function generateSignature(
  timestamp: string,
  method: string,
  requestPath: string,
  body: string
): string {
  const message = timestamp + method + requestPath + body;
  return crypto
    .createHmac('sha256', OKX_SECRET_KEY)
    .update(message)
    .digest('base64');
}

/**
 * Token trading information response from OKX API
 */
export interface OKXTokenData {
  chainIndex: string;
  tokenContractAddress: string;
  time: string;
  price: string;
  marketCap: string;
  priceChange5M: string;
  priceChange1H: string;
  priceChange4H: string;
  priceChange24H: string;
  volume5M: string;
  volume1H: string;
  volume4H: string;
  volume24H: string;
  txs5M: string;
  txs1H: string;
  txs4H: string;
  txs24H: string;
  maxPrice: string;
  tradeNum: string;
  minPrice: string;
  circSupply: string;
  liquidity: string;
  holders: string;
}

/**
 * Simplified token data for LuckyScan
 */
export interface TokenOnchainData {
  holderCount: number;
  marketCap: number;
  price: number;
  volume24H: number;
  liquidity: number;
  priceChange24H: number;
}

/**
 * Get token trading information from OKX API
 * 
 * @param contractAddress Token contract address (Solana)
 * @param chainIndex Chain ID (default: "501" for Solana)
 * @returns Token onchain data
 * @throws Error if API request fails
 */
export async function getOKXTokenData(
  contractAddress: string,
  chainIndex: string = '501' // Solana
): Promise<TokenOnchainData> {
  const timestamp = new Date().toISOString();
  const method = 'POST';
  const requestPath = '/api/v6/dex/market/price-info';
  const body = JSON.stringify([
    {
      chainIndex,
      tokenContractAddress: contractAddress,
    },
  ]);

  const signature = generateSignature(timestamp, method, requestPath, body);

  try {
    const response = await axios.post<{
      code: string;
      data: OKXTokenData[];
      msg: string;
    }>(
      `${OKX_API_BASE_URL}${requestPath}`,
      JSON.parse(body),
      {
        headers: {
          'Content-Type': 'application/json',
          'OK-ACCESS-KEY': OKX_API_KEY,
          'OK-ACCESS-SIGN': signature,
          'OK-ACCESS-PASSPHRASE': OKX_PASSPHRASE,
          'OK-ACCESS-TIMESTAMP': timestamp,
        },
        timeout: 10000, // 10 seconds timeout
      }
    );

    if (response.data.code !== '0') {
      throw new Error(`OKX API error: ${response.data.msg}`);
    }

    if (!response.data.data || response.data.data.length === 0) {
      throw new Error('No data returned from OKX API');
    }

    const data = response.data.data[0];

    return {
      holderCount: Math.round(parseFloat(data.holders)), // Round to integer
      marketCap: parseFloat(data.marketCap),
      price: parseFloat(data.price),
      volume24H: parseFloat(data.volume24H),
      liquidity: parseFloat(data.liquidity),
      priceChange24H: parseFloat(data.priceChange24H),
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        throw new Error(
          `OKX API error: ${error.response.status} ${error.response.statusText}`
        );
      } else if (error.request) {
        throw new Error('OKX API request timeout or network error');
      }
    }
    throw error;
  }
}

/**
 * Batch get token trading information from OKX API
 * 
 * @param contractAddresses Array of token contract addresses (max 100)
 * @param chainIndex Chain ID (default: "501" for Solana)
 * @returns Array of token onchain data
 * @throws Error if API request fails
 */
export async function getOKXTokenDataBatch(
  contractAddresses: string[],
  chainIndex: string = '501'
): Promise<TokenOnchainData[]> {
  if (contractAddresses.length > 100) {
    throw new Error('OKX API supports max 100 tokens per request');
  }

  const timestamp = new Date().toISOString();
  const method = 'POST';
  const requestPath = '/api/v6/dex/market/price-info';
  const body = JSON.stringify(
    contractAddresses.map((address) => ({
      chainIndex,
      tokenContractAddress: address,
    }))
  );

  const signature = generateSignature(timestamp, method, requestPath, body);

  try {
    const response = await axios.post<{
      code: string;
      data: OKXTokenData[];
      msg: string;
    }>(
      `${OKX_API_BASE_URL}${requestPath}`,
      JSON.parse(body),
      {
        headers: {
          'Content-Type': 'application/json',
          'OK-ACCESS-KEY': OKX_API_KEY,
          'OK-ACCESS-SIGN': signature,
          'OK-ACCESS-PASSPHRASE': OKX_PASSPHRASE,
          'OK-ACCESS-TIMESTAMP': timestamp,
        },
        timeout: 15000, // 15 seconds timeout for batch request
      }
    );

    if (response.data.code !== '0') {
      throw new Error(`OKX API error: ${response.data.msg}`);
    }

    return response.data.data.map((data) => ({
      holderCount: Math.round(parseFloat(data.holders)),
      marketCap: parseFloat(data.marketCap),
      price: parseFloat(data.price),
      volume24H: parseFloat(data.volume24H),
      liquidity: parseFloat(data.liquidity),
      priceChange24H: parseFloat(data.priceChange24H),
    }));
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        throw new Error(
          `OKX API error: ${error.response.status} ${error.response.statusText}`
        );
      } else if (error.request) {
        throw new Error('OKX API request timeout or network error');
      }
    }
    throw error;
  }
}
