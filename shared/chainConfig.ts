/**
 * 支持的区块链配置
 */

export type SupportedChain = 
  | 'solana'
  | 'ethereum'
  | 'bsc'
  | 'polygon'
  | 'optimism'
  | 'arbitrum'
  | 'base';

export interface ChainInfo {
  id: string; // Ave API使用的链ID
  name: string; // 显示名称
  symbol: string; // 链的原生代币符号
  icon: string; // 图标emoji或URL
  addressPrefix?: string; // 地址前缀（如0x）
  addressLength?: number; // 地址长度
}

/**
 * 链配置映射
 */
export const CHAIN_CONFIG: Record<SupportedChain, ChainInfo> = {
  solana: {
    id: 'solana',
    name: 'Solana',
    symbol: 'SOL',
    icon: '◎',
    addressLength: 44,
  },
  ethereum: {
    id: 'ethereum',
    name: 'Ethereum',
    symbol: 'ETH',
    icon: 'Ξ',
    addressPrefix: '0x',
    addressLength: 42,
  },
  bsc: {
    id: 'bsc',
    name: 'BNB Chain',
    symbol: 'BNB',
    icon: '🔶',
    addressPrefix: '0x',
    addressLength: 42,
  },
  polygon: {
    id: 'polygon',
    name: 'Polygon',
    symbol: 'MATIC',
    icon: '🟣',
    addressPrefix: '0x',
    addressLength: 42,
  },
  optimism: {
    id: 'optimism',
    name: 'Optimism',
    symbol: 'ETH',
    icon: '🔴',
    addressPrefix: '0x',
    addressLength: 42,
  },
  arbitrum: {
    id: 'arbitrum',
    name: 'Arbitrum',
    symbol: 'ETH',
    icon: '🔵',
    addressPrefix: '0x',
    addressLength: 42,
  },
  base: {
    id: 'base',
    name: 'Base',
    symbol: 'ETH',
    icon: '🔷',
    addressPrefix: '0x',
    addressLength: 42,
  },
};

/**
 * 获取所有EVM链
 */
export function getEVMChains(): SupportedChain[] {
  return ['ethereum', 'bsc', 'polygon', 'optimism', 'arbitrum', 'base'];
}

/**
 * 获取所有支持的链
 */
export function getAllChains(): SupportedChain[] {
  return Object.keys(CHAIN_CONFIG) as SupportedChain[];
}

/**
 * 根据地址格式检测链类型
 */
export function detectChainType(address: string): 'evm' | 'solana' | 'unknown' {
  const trimmed = address.trim();
  
  // EVM链地址：0x开头，42个字符
  if (trimmed.startsWith('0x') && trimmed.length === 42) {
    return 'evm';
  }
  
  // Solana地址：32-44个字符，不以0x开头
  if (!trimmed.startsWith('0x') && trimmed.length >= 32 && trimmed.length <= 44) {
    return 'solana';
  }
  
  return 'unknown';
}

/**
 * 获取默认链（根据地址类型）
 */
export function getDefaultChain(address: string): SupportedChain {
  const chainType = detectChainType(address);
  
  if (chainType === 'evm') {
    return 'ethereum'; // EVM地址默认使用Ethereum
  }
  
  return 'solana'; // Solana地址或未知地址默认使用Solana
}
