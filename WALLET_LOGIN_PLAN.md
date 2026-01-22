# 钱包登录功能开发方案

## 问题诊断

### 已实现的部分 ✅
1. **后端API完整** (`server/walletAuth.ts`)
   - `getNonce`: 获取签名用的随机nonce
   - `login`: 验证签名并创建session
   - `logout`: 清除session
   
2. **数据库结构完整**
   - `users` 表：包含 `walletAddress` 字段
   - `walletNonces` 表：存储临时nonce防重放攻击
   - `walletAccounts` 表：支持多钱包绑定
   
3. **前端基础设施**
   - RainbowKit + wagmi 已配置
   - `LoginDialog` 组件已创建
   - tRPC客户端已配置

### 缺失的关键部分 ❌
**前端没有调用钱包登录API！**

当前 `LoginDialog.tsx` 只是连接钱包（通过RainbowKit），但没有：
1. 获取nonce
2. 请求钱包签名
3. 调用后端验证签名并创建session
4. 将钱包地址与用户账户绑定

## 完整的钱包登录流程

```
用户点击"连接钱包" 
  ↓
RainbowKit连接钱包（获取address）
  ↓
前端调用 trpc.walletAuth.getNonce.mutate({ address })
  ↓
后端生成nonce并返回签名消息
  ↓
前端调用 signMessage(message) 请求用户签名
  ↓
前端调用 trpc.walletAuth.login.mutate({ address, signature, message })
  ↓
后端验证签名 → 创建/更新用户 → 设置session cookie
  ↓
前端刷新用户状态（trpc.auth.me）
  ↓
✅ 登录成功
```

## 开发计划

### 第一步：创建钱包登录Hook
**文件**: `client/src/hooks/useWalletLogin.ts`

**功能**:
- 封装完整的钱包登录流程
- 处理nonce获取、签名请求、登录验证
- 提供loading状态和错误处理
- 登录成功后刷新用户状态

**关键API**:
```typescript
const { loginWithWallet, isLoggingIn, error } = useWalletLogin();
await loginWithWallet(address, signMessageAsync);
```

### 第二步：修改LoginDialog组件
**文件**: `client/src/components/LoginDialog.tsx`

**改动**:
1. 引入 `useWalletLogin` hook
2. 在钱包连接成功后自动触发登录流程
3. 显示登录状态（签名中、验证中）
4. 处理错误提示（签名失败、验证失败）
5. 登录成功后关闭弹窗并刷新页面

### 第三步：更新用户状态显示
**文件**: `client/src/pages/Home.tsx`

**改动**:
1. 使用 `useAuth()` 获取当前用户状态
2. 显示钱包地址（如果是钱包登录）
3. 提供登出按钮
4. 区分OAuth登录和钱包登录的UI展示

### 第四步：测试完整流程

**测试场景**:
1. ✅ 新用户首次钱包登录（自动创建账户）
2. ✅ 老用户钱包登录（更新lastLoginAt）
3. ✅ 签名验证失败处理
4. ✅ Nonce过期处理
5. ✅ 登出功能
6. ✅ 刷新页面后session保持
7. ✅ 多设备登录

## 技术细节

### 签名消息格式
```
Welcome to LuckyScan!

Sign this message to prove you own this wallet address.

Nonce: [64位随机hex]
Address: [用户钱包地址]
```

### Session管理
- Cookie名称: `manus-session`
- 有效期: 1年
- 存储内容: JWT token（包含userId）
- 验证方式: 每次请求通过tRPC context验证

### 安全措施
1. **防重放攻击**: Nonce一次性使用，验证后立即删除
2. **时效性**: Nonce 5分钟有效期
3. **签名验证**: 使用viem的verifyMessage验证EVM签名
4. **地址规范化**: 统一转换为小写存储

## 后续优化（可选）

1. **多链支持**: 当前只支持EVM，可扩展Solana签名验证
2. **多钱包绑定**: 允许用户绑定多个钱包地址
3. **钱包切换检测**: 检测用户切换钱包地址并提示重新登录
4. **记住登录状态**: 使用localStorage记住用户偏好的登录方式
5. **社交账号绑定**: 允许钱包用户绑定Google/Twitter账号

## 预计工作量

- **开发时间**: 2-3小时
- **测试时间**: 1小时
- **总计**: 3-4小时

## 依赖检查

所有必需的依赖已安装：
- ✅ `viem` (签名验证)
- ✅ `@rainbow-me/rainbowkit` (钱包连接UI)
- ✅ `wagmi` (钱包交互)
- ✅ `@trpc/client` (API调用)

无需安装额外依赖。
