import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { mainnet, polygon, optimism, arbitrum, base } from 'wagmi/chains';

export const wagmiConfig = getDefaultConfig({
  appName: 'Luckyscan',
  projectId: 'YOUR_PROJECT_ID', // 开发阶段使用默认值，生产环境需要从 WalletConnect Cloud 获取
  chains: [mainnet, polygon, optimism, arbitrum, base],
  ssr: false, // 如果使用服务端渲染，设置为 true
});
