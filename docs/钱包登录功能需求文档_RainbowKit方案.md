# Luckyscan 钱包登录功能需求文档（RainbowKit方案）

## 一、方案选型

### 1.1 RainbowKit简介

**RainbowKit** 是由Rainbow团队开发的React钱包连接库，提供开箱即用的钱包连接UI和完整的钱包管理功能。

**核心优势：**
- ✅ **开箱即用**：几行代码即可集成完整的钱包连接功能
- ✅ **支持众多钱包**：MetaMask、WalletConnect、Coinbase Wallet、Trust Wallet等300+钱包
- ✅ **精美UI**：提供精心设计的连接弹窗和按钮组件，支持深色模式
- ✅ **高度可定制**：可自定义主题、颜色、钱包列表等
- ✅ **行业标准**：基于wagmi和viem，支持EIP-1193、EIP-6963等标准
- ✅ **移动端友好**：通过WalletConnect支持移动端钱包扫码连接
- ✅ **ENS支持**：自动解析ENS域名，显示用户余额

**限制：**
- ❌ **仅支持EVM链**：不支持Solana、Bitcoin等非EVM链
- ⚠️ **需要额外方案处理Solana**：需要单独集成Solana钱包适配器

### 1.2 最终方案

**混合方案：RainbowKit（EVM） + Solana Wallet Adapter（Solana）**

- **EVM链钱包**：使用RainbowKit（快速、美观、功能完整）
- **Solana链钱包**：使用@solana/wallet-adapter（官方推荐方案）

---

## 二、功能设计

### 2.1 登录入口设计

**首页/登录页面：**
```
┌─────────────────────────────────┐
│      Luckyscan 登录              │
├─────────────────────────────────┤
│                                 │
│  [🔐 Manus账号登录]              │
│                                 │
│  ──────── 或 ────────            │
│                                 │
│  [🌈 EVM钱包登录]                │
│  (MetaMask, WalletConnect等)    │
│                                 │
│  [☀️ Solana钱包登录]             │
│  (Phantom, Solflare等)          │
│                                 │
└─────────────────────────────────┘
```

### 2.2 EVM钱包登录流程（RainbowKit）

```
用户点击"EVM钱包登录"
  → RainbowKit弹窗显示钱包列表
  → 用户选择钱包（MetaMask/WalletConnect等）
  → 钱包弹出连接请求
  → 用户授权连接
  → RainbowKit自动获取钱包地址
  → 后端生成nonce
  → 钱包弹出签名请求
  → 用户签名
  → 后端验证签名
  → 登录成功，创建/绑定用户账号
```

### 2.3 Solana钱包登录流程

```
用户点击"Solana钱包登录"
  → 显示Solana钱包选择弹窗
  → 用户选择钱包（Phantom/Solflare等）
  → 钱包弹出连接请求
  → 用户授权连接
  → 获取钱包地址
  → 后端生成nonce
  → 钱包弹出签名请求
  → 用户签名
  → 后端验证签名
  → 登录成功，创建/绑定用户账号
```

---

## 三、技术实现方案

### 3.1 前端技术栈

**EVM链（RainbowKit方案）：**
```json
{
  "@rainbow-me/rainbowkit": "^2.2.10",
  "wagmi": "^2.x",
  "viem": "^2.x",
  "@tanstack/react-query": "^5.x"
}
```

**Solana链：**
```json
{
  "@solana/wallet-adapter-react": "^0.15.x",
  "@solana/wallet-adapter-react-ui": "^0.9.x",
  "@solana/wallet-adapter-wallets": "^0.19.x",
  "@solana/web3.js": "^1.95.x"
}
```

### 3.2 RainbowKit配置示例

**1. 安装依赖**
```bash
pnpm add @rainbow-me/rainbowkit wagmi viem @tanstack/react-query
```

**2. 配置RainbowKit Provider**
```typescript
// client/src/providers/RainbowKitProvider.tsx
import '@rainbow-me/rainbowkit/styles.css';
import { getDefaultConfig, RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { WagmiProvider } from 'wagmi';
import { mainnet, polygon, optimism, arbitrum, base } from 'wagmi/chains';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';

const config = getDefaultConfig({
  appName: 'Luckyscan',
  projectId: 'YOUR_WALLETCONNECT_PROJECT_ID', // 从WalletConnect获取
  chains: [mainnet, polygon, optimism, arbitrum, base],
  ssr: false,
});

const queryClient = new QueryClient();

export function RainbowProvider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

**3. 使用ConnectButton组件**
```typescript
// client/src/components/WalletConnect.tsx
import { ConnectButton } from '@rainbow-me/rainbowkit';

export function WalletConnect() {
  return <ConnectButton />;
}
```

**4. 获取钱包信息并登录**
```typescript
import { useAccount, useSignMessage } from 'wagmi';
import { trpc } from '@/lib/trpc';

export function useWalletLogin() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const walletLoginMutation = trpc.auth.walletLogin.useMutation();

  const login = async () => {
    if (!address) return;

    // 1. 获取nonce
    const { nonce, message } = await trpc.auth.getWalletNonce.query({
      walletAddress: address,
      chainType: 'evm',
    });

    // 2. 请求用户签名
    const signature = await signMessageAsync({ message });

    // 3. 提交签名验证
    await walletLoginMutation.mutateAsync({
      walletAddress: address,
      chainType: 'evm',
      signature,
      walletType: 'metamask', // 可以从wagmi获取
    });
  };

  return { login, address, isConnected };
}
```

### 3.3 Solana钱包配置示例

**1. 安装依赖**
```bash
pnpm add @solana/wallet-adapter-react @solana/wallet-adapter-react-ui @solana/wallet-adapter-wallets @solana/web3.js
```

**2. 配置Solana Wallet Provider**
```typescript
// client/src/providers/SolanaWalletProvider.tsx
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
} from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from '@solana/web3.js';
import { useMemo } from 'react';

require('@solana/wallet-adapter-react-ui/styles.css');

export function SolanaProvider({ children }: { children: React.ReactNode }) {
  const network = WalletAdapterNetwork.Mainnet;
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);

  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          {children}
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
```

**3. 使用Solana钱包连接**
```typescript
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';

export function SolanaWalletConnect() {
  const { publicKey, signMessage } = useWallet();

  const login = async () => {
    if (!publicKey || !signMessage) return;

    // 获取nonce并签名...
  };

  return <WalletMultiButton />;
}
```

---

## 四、后端API设计

### 4.1 获取登录nonce

```typescript
// server/authRouter.ts
getWalletNonce: publicProcedure
  .input(z.object({
    walletAddress: z.string(),
    chainType: z.enum(['evm', 'solana']),
  }))
  .query(async ({ input }) => {
    const nonce = generateRandomNonce();
    const message = `Sign this message to login to Luckyscan: ${nonce}`;
    
    // 存储nonce到Redis，5分钟过期
    await redis.setex(`nonce:${input.walletAddress}`, 300, nonce);
    
    return { nonce, message };
  }),
```

### 4.2 钱包登录验证

```typescript
walletLogin: publicProcedure
  .input(z.object({
    walletAddress: z.string(),
    chainType: z.enum(['evm', 'solana']),
    signature: z.string(),
    walletType: z.string(),
  }))
  .mutation(async ({ input, ctx }) => {
    // 1. 获取nonce
    const nonce = await redis.get(`nonce:${input.walletAddress}`);
    if (!nonce) throw new Error('Nonce expired');

    // 2. 验证签名
    const message = `Sign this message to login to Luckyscan: ${nonce}`;
    let isValid = false;

    if (input.chainType === 'evm') {
      // EVM签名验证
      const recoveredAddress = verifyMessage({ message, signature: input.signature });
      isValid = recoveredAddress.toLowerCase() === input.walletAddress.toLowerCase();
    } else {
      // Solana签名验证
      isValid = await verifySolanaSignature(input.walletAddress, message, input.signature);
    }

    if (!isValid) throw new Error('Invalid signature');

    // 3. 删除已使用的nonce
    await redis.del(`nonce:${input.walletAddress}`);

    // 4. 查找或创建用户
    let user = await getUserByWallet(input.walletAddress, input.chainType);
    if (!user) {
      user = await createUserFromWallet({
        walletAddress: input.walletAddress,
        chainType: input.chainType,
        walletType: input.walletType,
      });
    }

    // 5. 创建JWT会话
    const token = createJWT({ userId: user.id });
    setAuthCookie(ctx.res, token);

    return { success: true, user };
  }),
```

---

## 五、数据库设计

### 5.1 wallet_accounts表

```sql
CREATE TABLE wallet_accounts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  chain_type ENUM('evm', 'solana') NOT NULL,
  wallet_address VARCHAR(255) NOT NULL,
  wallet_type VARCHAR(50),  -- metamask, phantom, walletconnect等
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP,
  UNIQUE KEY unique_wallet (chain_type, wallet_address),
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id)
);
```

### 5.2 user表修改

添加字段：
```sql
ALTER TABLE user ADD COLUMN wallet_address VARCHAR(255);
ALTER TABLE user ADD COLUMN chain_type ENUM('evm', 'solana');
```

---

## 六、UI/UX设计

### 6.1 RainbowKit默认UI

RainbowKit提供精美的默认UI：
- **ConnectButton**：显示"Connect Wallet"或已连接的钱包地址
- **钱包选择弹窗**：自动显示已安装的钱包，支持WalletConnect扫码
- **账号弹窗**：显示余额、ENS、复制地址、断开连接等功能
- **深色模式**：自动适配系统主题

### 6.2 自定义主题

```typescript
import { darkTheme, lightTheme } from '@rainbow-me/rainbowkit';

<RainbowKitProvider
  theme={darkTheme({
    accentColor: '#7b3ff2', // Luckyscan紫色
    accentColorForeground: 'white',
    borderRadius: 'medium',
  })}
>
  {children}
</RainbowKitProvider>
```

### 6.3 自定义钱包列表

```typescript
import { connectorsForWallets } from '@rainbow-me/rainbowkit';
import {
  metaMaskWallet,
  walletConnectWallet,
  coinbaseWallet,
  trustWallet,
} from '@rainbow-me/rainbowkit/wallets';

const connectors = connectorsForWallets(
  [
    {
      groupName: 'Popular',
      wallets: [
        metaMaskWallet,
        walletConnectWallet,
        coinbaseWallet,
        trustWallet,
      ],
    },
  ],
  { appName: 'Luckyscan', projectId: 'YOUR_PROJECT_ID' }
);
```

---

## 七、实施计划

### 阶段一：基础架构（2-3小时）
- [ ] 安装RainbowKit和Solana Wallet Adapter依赖
- [ ] 配置RainbowKit Provider和Solana Provider
- [ ] 数据库设计和迁移
- [ ] 获取WalletConnect Project ID

### 阶段二：后端API实现（3-4小时）
- [ ] 实现getWalletNonce接口
- [ ] 实现walletLogin接口（EVM签名验证）
- [ ] 实现walletLogin接口（Solana签名验证）
- [ ] 实现钱包绑定/解绑接口
- [ ] Redis nonce管理

### 阶段三：EVM钱包集成（2-3小时）
- [ ] 集成RainbowKit ConnectButton
- [ ] 实现钱包连接后的自动登录流程
- [ ] 自定义RainbowKit主题匹配Luckyscan风格
- [ ] 处理钱包切换和断开连接

### 阶段四：Solana钱包集成（2-3小时）
- [ ] 集成Solana Wallet Adapter
- [ ] 实现Solana钱包登录流程
- [ ] 统一EVM和Solana的登录UI

### 阶段五：用户体验优化（2-3小时）
- [ ] 添加钱包管理页面（设置页面）
- [ ] 显示已绑定钱包列表
- [ ] 实现钱包绑定/解绑功能
- [ ] 错误处理和用户提示优化

### 阶段六：测试和部署（2-3小时）
- [ ] 单元测试
- [ ] 集成测试（MetaMask、Phantom）
- [ ] 移动端测试（WalletConnect）
- [ ] 文档编写

**预计总工时：13-19小时**

---

## 八、成本分析

### 8.1 开发成本

**使用RainbowKit vs 手动集成：**

| 项目 | 手动集成 | RainbowKit方案 | 节省 |
|------|---------|---------------|------|
| EVM钱包UI开发 | 6-8小时 | 1小时 | 5-7小时 |
| 钱包连接逻辑 | 4-5小时 | 1小时 | 3-4小时 |
| 移动端适配 | 3-4小时 | 0.5小时 | 2.5-3.5小时 |
| 主题定制 | 2-3小时 | 0.5小时 | 1.5-2.5小时 |
| **总计** | **15-20小时** | **3小时** | **12-17小时** |

**结论：使用RainbowKit可节省约60-70%的开发时间**

### 8.2 外部服务成本

**WalletConnect Cloud（免费版）：**
- 每月10,000次连接请求
- 对于中小型项目完全免费
- 超出后按需付费：$0.50/1000次请求

---

## 九、安全性考虑

### 9.1 RainbowKit安全特性
- ✅ 基于行业标准（EIP-1193、EIP-6963）
- ✅ 不存储私钥，所有签名在钱包中完成
- ✅ 支持硬件钱包（Ledger、Trezor）
- ✅ 自动处理钱包切换和断开连接

### 9.2 后端安全措施
- ✅ Nonce防重放攻击（5分钟过期）
- ✅ 签名验证确保身份真实性
- ✅ JWT会话管理
- ✅ Redis黑名单防止nonce重用

---

## 十、优势总结

### 10.1 使用RainbowKit的优势

1. **开发效率提升60-70%**：开箱即用的UI和逻辑
2. **用户体验优秀**：精美的UI设计，支持深色模式
3. **维护成本低**：RainbowKit团队持续维护和更新
4. **社区支持强**：大量文档、示例和社区资源
5. **兼容性好**：支持300+钱包，自动适配新钱包
6. **移动端友好**：WalletConnect无缝支持移动端钱包

### 10.2 混合方案的必要性

- **RainbowKit仅支持EVM链**，无法覆盖Solana用户
- **Solana Wallet Adapter是官方推荐方案**，成熟稳定
- **混合方案覆盖最广**：EVM + Solana = 95%+的加密货币用户

---

## 十一、参考资料

- [RainbowKit官方文档](https://rainbowkit.com/docs/introduction)
- [RainbowKit GitHub](https://github.com/rainbow-me/rainbowkit)
- [Wagmi文档](https://wagmi.sh/)
- [Solana Wallet Adapter文档](https://github.com/solana-labs/wallet-adapter)
- [WalletConnect文档](https://docs.walletconnect.com/)
- [EIP-4361: Sign-In with Ethereum](https://eips.ethereum.org/EIPS/eip-4361)
