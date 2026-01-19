# LuckyScan 钱包登录用户系统设计文档

## 一、系统概述

### 1.1 设计目标
- **简化架构**：只使用RainbowKit，移除Solana钱包支持，专注EVM链
- **安全可靠**：基于签名验证的无密码登录，防重放攻击
- **用户友好**：一键连接钱包即可登录，无需额外操作
- **数据完整**：保留现有用户数据和历史记录，平滑迁移

### 1.2 技术栈
- **前端钱包连接**：RainbowKit + wagmi + viem
- **后端认证**：tRPC + JWT session cookie
- **签名验证**：EIP-191 (personal_sign)
- **数据库**：现有MySQL/TiDB schema

---

## 二、当前系统问题分析

### 2.1 架构复杂度问题
```
当前系统问题：
❌ 同时支持EVM和Solana，代码分散
❌ useWalletAuth hook逻辑复杂，难以维护
❌ 多个对话框嵌套（WalletConnectButton → 选择链类型 → RainbowKit/Solana Adapter）
❌ 用户状态管理分散在多个组件
```

### 2.2 用户体验问题
```
当前用户流程：
1. 点击"连接钱包" → 弹出对话框
2. 选择"EVM"或"Solana" → 弹出第二个对话框
3. 选择具体钱包（MetaMask/Phantom等）
4. 连接钱包
5. 自动触发签名请求
6. 签名成功后登录

问题：
❌ 步骤过多，用户容易迷失
❌ 对话框层级混乱
❌ Solana支持未完整实现，但占用UI空间
```

### 2.3 代码维护问题
```
需要清理的文件：
- client/src/lib/solana.ts （Solana配置）
- client/src/hooks/useWalletAuth.ts （复杂的双链逻辑）
- client/src/components/WalletConnectButton.tsx （嵌套对话框）
- server/walletAuthRouter.ts （支持双链的路由）
- server/db.ts 中的 Solana 相关函数
```

---

## 三、新系统架构设计

### 3.1 核心原则
1. **单一职责**：每个组件只做一件事
2. **渐进增强**：先连接钱包，再签名登录
3. **状态集中**：用户状态统一管理
4. **错误友好**：每一步都有清晰的错误提示

### 3.2 技术架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        前端 (React)                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  RainbowKit Provider (wagmi + viem)                  │  │
│  │  - 管理钱包连接状态                                    │  │
│  │  - 提供 useAccount, useSignMessage hooks             │  │
│  └──────────────────────────────────────────────────────┘  │
│                          ↓                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  ConnectButton (RainbowKit 内置)                     │  │
│  │  - 未连接：显示 "Connect Wallet"                      │  │
│  │  - 已连接未登录：显示地址 + "Sign In" 按钮             │  │
│  │  - 已登录：显示用户菜单                                │  │
│  └──────────────────────────────────────────────────────┘  │
│                          ↓                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  useWalletLogin hook (简化版)                        │  │
│  │  1. 监听钱包连接状态变化                               │  │
│  │  2. 连接后自动请求签名                                 │  │
│  │  3. 调用后端 walletLogin API                          │  │
│  │  4. 登录成功后刷新页面                                 │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                              ↓ tRPC
┌─────────────────────────────────────────────────────────────┐
│                      后端 (Express + tRPC)                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  walletAuth Router (简化版)                          │  │
│  │  - getNonce(address): 生成签名nonce                   │  │
│  │  - login(address, signature): 验证签名并登录           │  │
│  └──────────────────────────────────────────────────────┘  │
│                          ↓                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  签名验证逻辑                                          │  │
│  │  1. 验证签名格式 (EIP-191)                            │  │
│  │  2. 恢复签名者地址                                     │  │
│  │  3. 比对地址是否匹配                                   │  │
│  │  4. 检查nonce有效期 (5分钟)                           │  │
│  └──────────────────────────────────────────────────────┘  │
│                          ↓                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  用户数据库操作                                        │  │
│  │  - 查询用户 (by wallet address)                       │  │
│  │  - 创建用户 (首次登录)                                 │  │
│  │  - 更新最后登录时间                                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                          ↓                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Session 管理                                         │  │
│  │  - 生成 JWT token                                     │  │
│  │  - 设置 HTTP-only cookie                              │  │
│  │  - 有效期: 30天                                        │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                      数据库 (MySQL/TiDB)                     │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  users 表 (简化schema)                                       │
│  - id: 主键                                                  │
│  - wallet_address: 钱包地址 (唯一索引)                       │
│  - chain_type: 固定为 'evm'                                 │
│  - name: 显示名称 (默认为地址缩写)                           │
│  - created_at: 创建时间                                      │
│  - last_login_at: 最后登录时间                               │
│                                                              │
│  wallet_nonces 表 (临时nonce存储)                            │
│  - wallet_address: 钱包地址                                  │
│  - nonce: 随机字符串                                         │
│  - expires_at: 过期时间 (5分钟后)                            │
│  - created_at: 创建时间                                      │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 四、数据库Schema设计

### 4.1 用户表 (users)

```sql
-- 简化后的用户表
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  wallet_address VARCHAR(255) NOT NULL UNIQUE,  -- EVM地址 (0x...)
  chain_type VARCHAR(20) DEFAULT 'evm',         -- 固定为 'evm'
  name VARCHAR(255),                             -- 显示名称
  avatar_url TEXT,                               -- 头像URL (可选)
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_wallet_address (wallet_address),
  INDEX idx_last_login (last_login_at)
);
```

### 4.2 Nonce临时表 (wallet_nonces)

```sql
-- 用于防重放攻击的临时nonce存储
CREATE TABLE wallet_nonces (
  id INT PRIMARY KEY AUTO_INCREMENT,
  wallet_address VARCHAR(255) NOT NULL,
  nonce VARCHAR(64) NOT NULL,                    -- 随机UUID
  expires_at TIMESTAMP NOT NULL,                 -- 5分钟后过期
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_wallet_nonce (wallet_address, nonce),
  INDEX idx_expires (expires_at)
);

-- 定期清理过期nonce (可选，通过cron job)
DELETE FROM wallet_nonces WHERE expires_at < NOW();
```

### 4.3 数据迁移策略

```sql
-- 保留现有用户数据，只清理Solana相关
-- 1. 删除 chain_type = 'solana' 的用户 (如果有)
DELETE FROM users WHERE chain_type = 'solana';

-- 2. 删除 wallet_wallets 表 (多钱包绑定功能)
DROP TABLE IF EXISTS wallet_wallets;

-- 3. 保留所有 chain_type = 'evm' 的用户
-- 4. 保留 divination_reports 等业务表，无需修改
```

---

## 五、API接口设计

### 5.1 获取签名Nonce

```typescript
// tRPC Procedure
walletAuth.getNonce
  Input: { address: string }  // EVM地址
  Output: { nonce: string }   // 随机UUID

流程：
1. 验证address格式 (0x开头，42字符)
2. 生成随机nonce (UUID v4)
3. 存入 wallet_nonces 表，expires_at = now() + 5分钟
4. 返回nonce给前端

错误处理：
- 地址格式错误 → 400 Bad Request
- 数据库错误 → 500 Internal Server Error
```

### 5.2 钱包签名登录

```typescript
// tRPC Procedure
walletAuth.login
  Input: {
    address: string,      // EVM地址
    signature: string,    // 签名结果 (hex string)
    message: string       // 原始签名消息
  }
  Output: {
    success: boolean,
    user: {
      id: number,
      wallet_address: string,
      name: string
    }
  }

流程：
1. 从 wallet_nonces 表查询nonce
2. 验证nonce未过期
3. 使用 viem 的 verifyMessage 验证签名
4. 恢复签名者地址，比对是否与 address 匹配
5. 查询或创建用户记录
6. 更新 last_login_at
7. 生成JWT token，设置cookie
8. 删除已使用的nonce
9. 返回用户信息

错误处理：
- 签名验证失败 → 401 Unauthorized "Invalid signature"
- Nonce过期 → 401 Unauthorized "Nonce expired, please try again"
- Nonce不存在 → 401 Unauthorized "Invalid nonce"
- 数据库错误 → 500 Internal Server Error
```

### 5.3 登出

```typescript
// tRPC Procedure (复用现有)
auth.logout
  Input: 无
  Output: { success: boolean }

流程：
1. 清除session cookie
2. 返回成功
```

### 5.4 获取当前用户

```typescript
// tRPC Procedure (复用现有)
auth.me
  Input: 无
  Output: {
    id: number,
    wallet_address: string,
    name: string,
    created_at: string
  } | null

流程：
1. 从cookie中验证JWT token
2. 查询用户信息
3. 返回用户数据
```

---

## 六、前端实现细节

### 6.1 RainbowKit配置

```typescript
// client/src/lib/wagmi.ts (简化版)
import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { mainnet, polygon, optimism, arbitrum, base } from 'wagmi/chains';

export const wagmiConfig = getDefaultConfig({
  appName: 'LuckyScan',
  projectId: 'YOUR_WALLETCONNECT_PROJECT_ID', // 从 WalletConnect Cloud 获取
  chains: [mainnet, polygon, optimism, arbitrum, base],
  ssr: false,
});
```

### 6.2 钱包登录Hook

```typescript
// client/src/hooks/useWalletLogin.ts (全新设计)
import { useAccount, useSignMessage } from 'wagmi';
import { useEffect, useState } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

export function useWalletLogin() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const getNonceMutation = trpc.walletAuth.getNonce.useMutation();
  const loginMutation = trpc.walletAuth.login.useMutation();
  const { data: currentUser } = trpc.auth.me.useQuery();

  // 当钱包连接且用户未登录时，自动触发登录
  useEffect(() => {
    if (isConnected && address && !currentUser && !isLoggingIn) {
      handleLogin();
    }
  }, [isConnected, address, currentUser]);

  const handleLogin = async () => {
    if (!address) return;
    
    setIsLoggingIn(true);
    try {
      // 1. 获取nonce
      const { nonce } = await getNonceMutation.mutateAsync({ address });
      
      // 2. 构造签名消息
      const message = `Welcome to LuckyScan!\n\nSign this message to log in.\n\nWallet: ${address}\nNonce: ${nonce}`;
      
      // 3. 请求用户签名
      toast.info('Please sign the message in your wallet');
      const signature = await signMessageAsync({ message });
      
      // 4. 调用登录API
      await loginMutation.mutateAsync({
        address,
        signature,
        message,
      });
      
      // 5. 登录成功，刷新页面
      toast.success('Login successful!');
      window.location.reload();
      
    } catch (error: any) {
      console.error('Login failed:', error);
      if (error.message?.includes('User rejected')) {
        toast.error('Signature rejected');
      } else {
        toast.error('Login failed: ' + error.message);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  return {
    isLoggingIn,
    handleLogin,
  };
}
```

### 6.3 导航栏组件

```typescript
// client/src/components/Navbar.tsx (全新设计)
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAuth } from '@/_core/hooks/useAuth';
import { useWalletLogin } from '@/hooks/useWalletLogin';
import { useLocation } from 'wouter';

export function Navbar() {
  const { user, logout } = useAuth();
  const { isLoggingIn } = useWalletLogin();
  const [, setLocation] = useLocation();

  return (
    <nav className="border-b border-border/50 backdrop-blur-sm sticky top-0">
      <div className="container py-4 flex items-center justify-between">
        <div className="text-2xl font-bold">✨ LuckyScan</div>
        
        <div className="flex items-center gap-4">
          <ConnectButton.Custom>
            {({ account, chain, openConnectModal, mounted }) => {
              const connected = mounted && account && chain;

              if (!connected) {
                return (
                  <button onClick={openConnectModal} className="btn-primary">
                    Connect Wallet
                  </button>
                );
              }

              if (isLoggingIn) {
                return <div className="text-sm">Signing in...</div>;
              }

              if (user) {
                return (
                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      {account.displayName}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => setLocation('/history')}>
                        History
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={logout}>
                        Logout
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                );
              }

              return null;
            }}
          </ConnectButton.Custom>
        </div>
      </div>
    </nav>
  );
}
```

---

## 七、安全性设计

### 7.1 防重放攻击
```
措施：
✅ Nonce一次性使用，验证后立即删除
✅ Nonce有效期5分钟
✅ 签名消息包含钱包地址和nonce
✅ 定期清理过期nonce (cron job)
```

### 7.2 签名验证
```
措施：
✅ 使用 viem 的 verifyMessage 标准库
✅ 验证签名者地址与声称地址一致
✅ 签名消息格式固定，防止伪造
```

### 7.3 Session管理
```
措施：
✅ JWT token存储在HTTP-only cookie中
✅ Cookie设置 SameSite=Strict 防CSRF
✅ Token有效期30天，可配置
✅ 登出时清除cookie
```

---

## 八、用户体验优化

### 8.1 登录流程
```
优化后的流程：
1. 点击 "Connect Wallet" → RainbowKit对话框
2. 选择钱包（MetaMask/WalletConnect等）
3. 钱包连接成功
4. 自动弹出签名请求 (toast提示)
5. 用户签名
6. 登录成功，页面刷新
7. 显示用户菜单

优势：
✅ 只需2次用户操作（选择钱包 + 签名）
✅ 无需手动点击"登录"按钮
✅ 每一步都有清晰的提示
✅ 错误处理友好（签名拒绝、网络错误等）
```

### 8.2 Loading状态
```
状态提示：
- 连接钱包中：RainbowKit内置loading
- 请求签名：Toast "Please sign the message in your wallet"
- 登录中：导航栏显示 "Signing in..."
- 登录成功：Toast "Login successful!" + 页面刷新
```

### 8.3 错误处理
```
常见错误及提示：
- 用户拒绝签名 → "Signature rejected"
- Nonce过期 → "Session expired, please try again"
- 网络错误 → "Network error, please check your connection"
- 签名验证失败 → "Invalid signature, please try again"
```

---

## 九、开发计划

### 9.1 Phase 1: 清理现有代码
```
删除文件：
- client/src/lib/solana.ts
- client/src/hooks/useWalletAuth.ts
- client/src/components/WalletConnectButton.tsx

修改文件：
- server/walletAuthRouter.ts → 简化为只支持EVM
- server/db.ts → 移除Solana相关函数
- drizzle/schema.ts → 简化用户表schema
```

### 9.2 Phase 2: 实现新后端API
```
创建文件：
- server/walletAuth.ts (新的简化版路由)

实现功能：
- getNonce(address)
- login(address, signature, message)
- 签名验证逻辑 (viem)
```

### 9.3 Phase 3: 实现新前端组件
```
创建文件：
- client/src/hooks/useWalletLogin.ts
- client/src/components/Navbar.tsx

修改文件：
- client/src/pages/Home.tsx → 使用新Navbar
- client/src/lib/wagmi.ts → 简化配置
```

### 9.4 Phase 4: 数据库迁移
```
执行SQL：
- 创建 wallet_nonces 表
- 清理 Solana 用户数据
- 删除 wallet_wallets 表 (多钱包绑定)
```

### 9.5 Phase 5: 测试验证
```
测试场景：
- 首次连接钱包 → 自动签名 → 创建用户
- 老用户连接钱包 → 自动签名 → 登录成功
- 用户拒绝签名 → 显示错误提示
- Nonce过期 → 重新获取nonce
- 登出 → 清除session
- 页面刷新 → session保持
```

---

## 十、风险评估与回滚计划

### 10.1 潜在风险
```
1. 数据丢失风险
   - 风险：删除Solana用户数据可能误删EVM用户
   - 缓解：迁移前备份数据库
   
2. 用户体验风险
   - 风险：老用户可能不理解新的登录流程
   - 缓解：添加引导提示，说明钱包登录流程
   
3. 兼容性风险
   - 风险：RainbowKit可能与某些钱包不兼容
   - 缓解：测试主流钱包（MetaMask, WalletConnect, Coinbase Wallet）
```

### 10.2 回滚计划
```
如果新系统出现严重问题：
1. 恢复数据库备份
2. 回滚到上一个检查点 (git revert)
3. 重新部署旧版本
4. 通知用户系统维护

回滚触发条件：
- 登录成功率 < 80%
- 出现数据丢失
- 关键bug无法在24小时内修复
```

---

## 十一、用户功能模块设计

### 11.1 功能架构

```
用户登录后的功能入口：

┌─────────────────────────────┐
│  👤 0x1234...5678           │  ← 用户菜单按钮
├─────────────────────────────┤
│  📊 我的占卜                 │  → /history
│  ⭐ 收藏夹                   │  → /favorites
│  👤 个人设置                 │  → /settings
│  🚺 登出                     │
└─────────────────────────────┘
```

### 11.2 功能详细设计

#### 11.2.1 我的占卜 (/history)

**功能描述**：
- 显示用户所有历史占卜记录
- 支持按时间、评分、代币名称筛选
- 点击查看完整报告
- 支持删除记录

**数据库表**：
```sql
-- 已存在，无需修改
CREATE TABLE divination_reports (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT,
  token_address VARCHAR(255),
  token_symbol VARCHAR(50),
  report_data JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_created (user_id, created_at)
);
```

**API接口**：
```typescript
// 已存在，无需修改
reports.getUserReports
  Input: { limit?: number, offset?: number }
  Output: { reports: Report[], total: number }

reports.deleteReport
  Input: { reportId: number }
  Output: { success: boolean }
```

#### 11.2.2 收藏夹 (/favorites) - **新增**

**功能描述**：
- 收藏感兴趣的代币报告
- 快速访问常关注的代币
- 支持添加备注
- 显示收藏时间和最新价格

**数据库表**：
```sql
-- 需要创建
CREATE TABLE favorites (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  token_address VARCHAR(255) NOT NULL,
  token_symbol VARCHAR(50),
  token_name VARCHAR(255),
  note TEXT,                              -- 用户备注
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_token (user_id, token_address),
  INDEX idx_user_created (user_id, created_at)
);
```

**API接口**：
```typescript
favorites.add
  Input: {
    tokenAddress: string,
    tokenSymbol: string,
    tokenName: string,
    note?: string
  }
  Output: { success: boolean, favoriteId: number }

favorites.remove
  Input: { favoriteId: number }
  Output: { success: boolean }

favorites.list
  Input: { limit?: number, offset?: number }
  Output: {
    favorites: Array<{
      id: number,
      tokenAddress: string,
      tokenSymbol: string,
      tokenName: string,
      note: string | null,
      createdAt: string
    }>,
    total: number
  }

favorites.updateNote
  Input: { favoriteId: number, note: string }
  Output: { success: boolean }
```

**前端组件**：
```typescript
// client/src/pages/Favorites.tsx
- 显示收藏列表（卡片式布局）
- 每个卡片显示：代币logo、名称、符号、备注、收藏时间
- 点击卡片 → 跳转到报告页面
- 删除按钮（确认对话框）
- 编辑备注功能

// 在报告页面添加收藏按钮
// client/src/pages/Report.tsx
- 导航栏添加星标按钮
- 已收藏：显示实心星标
- 未收藏：显示空心星标
- 点击切换收藏状态
```

#### 11.2.3 个人设置 (/settings) - **新增**

**功能描述**：
- 显示用户基本信息
- 修改显示名称
- 查看账户统计数据

**页面布局**：
```
┌────────────────────────────────────────┐
│  个人设置                                    │
├────────────────────────────────────────┤
│                                          │
│  基本信息                                │
│  ┌─────────────────────────────────┐  │
│  │ 显示名称： [__________] [修改]  │  │
│  │ 钱包地址：0x1234...5678        │  │
│  │ 注册时间：2026-01-18            │  │
│  │ 最后登录：2 分钟前              │  │
│  └─────────────────────────────────┘  │
│                                          │
│  账户统计                                │
│  ┌─────────────────────────────────┐  │
│  │ 占卜次数：42                    │  │
│  │ 收藏数量：8                     │  │
│  └─────────────────────────────────┘  │
│                                          │
└────────────────────────────────────────┘
```

**API接口**：
```typescript
user.updateProfile
  Input: { name: string }
  Output: { success: boolean }

user.getStats
  Input: 无
  Output: {
    divinationCount: number,    // 占卜次数
    favoriteCount: number        // 收藏数量
  }
```

**前端组件**：
```typescript
// client/src/pages/Settings.tsx
- 基本信息卡片
  - 显示名称（可编辑）
  - 钱包地址（只读，带复制按钮）
  - 注册时间
  - 最后登录时间
  
- 账户统计卡片
  - 占卜次数
  - 收藏数量
```

### 11.3 导航结构

```
未登录状态：
┌────────────────────────────────────────┐
│  ✨ LuckyScan          [Connect Wallet]  │
└────────────────────────────────────────┘

已登录状态：
┌────────────────────────────────────────┐
│  ✨ LuckyScan          [0x1234...5678 ▼]  │
└────────────────────────────────────────┘
                           │
                           ↓
              ┌─────────────────┐
              │ 📊 我的占卜     │
              │ ⭐ 收藏夹       │
              │ 👤 个人设置     │
              │ ──────────── │
              │ 🚺 登出         │
              └─────────────────┘
```

---

## 十二、成功指标

### 11.1 技术指标
```
✅ 代码行数减少 > 40%
✅ 登录流程步骤减少 > 50% (从6步 → 3步)
✅ 单元测试覆盖率 > 80%
✅ 签名验证成功率 > 95%
```

### 11.2 用户体验指标
```
✅ 登录成功率 > 90%
✅ 平均登录时间 < 30秒
✅ 用户投诉 < 5%
✅ 钱包连接成功率 > 95%
```

---

## 十二、附录

### 12.1 参考资料
- [RainbowKit Documentation](https://www.rainbowkit.com/docs/introduction)
- [wagmi Documentation](https://wagmi.sh/)
- [viem Documentation](https://viem.sh/)
- [EIP-191: Signed Data Standard](https://eips.ethereum.org/EIPS/eip-191)

### 12.2 示例代码仓库
- [RainbowKit Examples](https://github.com/rainbow-me/rainbowkit/tree/main/examples)
- [Sign-In with Ethereum](https://docs.login.xyz/)

---

**文档版本**: v1.0  
**创建日期**: 2026-01-18  
**作者**: Manus AI  
**审核状态**: 待用户确认
