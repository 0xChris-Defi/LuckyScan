import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { mainnet, polygon, optimism, arbitrum, base, bsc } from 'wagmi/chains';

export const wagmiConfig = getDefaultConfig({
  appName: 'LuckyScan',
  projectId: 'c4f79cc821944d9680842e34466bfbd', // 临时测试Project ID，生产环境需要从 WalletConnect Cloud 获取自己的
  chains: [mainnet, bsc, polygon, optimism, arbitrum, base],
  ssr: false, // 如果使用服务端渲染，设置为 true
});
