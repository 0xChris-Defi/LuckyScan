# OAuth集成配置指南

本文档说明如何为LuckyScan配置Google和X (Twitter) OAuth登录功能。

## 功能概述

LuckyScan现已支持三种登录方式：
1. **钱包登录** - 使用MetaMask等EVM钱包（已实现）
2. **Google OAuth** - 使用Google账号登录（需配置）
3. **X (Twitter) OAuth** - 使用X账号登录（需配置）

## 前置要求

在配置OAuth之前，您需要：
- 拥有Google Cloud Platform账号
- 拥有X (Twitter) Developer账号
- 访问Manus项目的环境变量设置

---

## 一、配置Google OAuth

### 1.1 创建Google Cloud项目

1. 访问 [Google Cloud Console](https://console.cloud.google.com/)
2. 点击"选择项目" → "新建项目"
3. 输入项目名称（如"LuckyScan"）并创建

### 1.2 启用Google+ API

1. 在左侧菜单选择"API和服务" → "启用的API和服务"
2. 点击"+ 启用API和服务"
3. 搜索"Google+ API"并启用

### 1.3 创建OAuth 2.0凭据

1. 在左侧菜单选择"API和服务" → "凭据"
2. 点击"创建凭据" → "OAuth 客户端ID"
3. 如果首次创建，需要先配置"OAuth同意屏幕"：
   - 用户类型：外部
   - 应用名称：LuckyScan
   - 用户支持电子邮件：您的邮箱
   - 开发者联系信息：您的邮箱
   - 范围：添加 `email` 和 `profile`
4. 返回"凭据"页面，创建OAuth客户端ID：
   - 应用类型：Web应用
   - 名称：LuckyScan Web
   - 已授权的重定向URI：
     ```
     https://yourdomain.com/auth/google/callback
     ```
     （将`yourdomain.com`替换为您的实际域名）

### 1.4 获取凭据

创建完成后，您会看到：
- **客户端ID** (类似 `123456789-abc.apps.googleusercontent.com`)
- **客户端密钥** (类似 `GOCSPX-abc123xyz`)

保存这两个值，稍后需要添加到环境变量中。

---

## 二、配置X (Twitter) OAuth

### 2.1 创建Twitter Developer账号

1. 访问 [Twitter Developer Portal](https://developer.twitter.com/)
2. 使用您的X账号登录
3. 申请开发者访问权限（需要填写应用用途说明）

### 2.2 创建应用

1. 在Developer Portal中，点击"Projects & Apps" → "Create App"
2. 输入应用名称（如"LuckyScan"）
3. 记录生成的API Key和API Secret

### 2.3 配置OAuth 1.0a

1. 在应用设置中，找到"User authentication settings"
2. 点击"Set up"
3. 配置如下：
   - App permissions: Read
   - Type of App: Web App
   - Callback URI / Redirect URL:
     ```
     https://yourdomain.com/auth/twitter/callback
     ```
   - Website URL: `https://yourdomain.com`

### 2.4 获取凭据

在"Keys and tokens"页面，您会看到：
- **API Key (Consumer Key)**
- **API Secret Key (Consumer Secret)**

保存这两个值。

---

## 三、配置环境变量

### 3.1 在Manus项目中添加环境变量

访问Manus项目的"Settings" → "Secrets"，添加以下环境变量：

```env
# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_CALLBACK_URL=https://yourdomain.com/auth/google/callback

# X (Twitter) OAuth
TWITTER_CONSUMER_KEY=your_twitter_api_key_here
TWITTER_CONSUMER_SECRET=your_twitter_api_secret_here
TWITTER_CALLBACK_URL=https://yourdomain.com/auth/twitter/callback

# Session密钥（用于加密session数据）
SESSION_SECRET=your_random_secret_string_at_least_32_characters
```

### 3.2 生成SESSION_SECRET

您可以使用以下命令生成随机密钥：

```bash
# Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# OpenSSL
openssl rand -hex 32
```

### 3.3 替换回调URL

**重要**：将上述配置中的 `https://yourdomain.com` 替换为您的实际域名：
- 开发环境：`http://localhost:3000`
- 生产环境：`https://your-manus-domain.manus.space` 或您的自定义域名

---

## 四、测试OAuth登录

### 4.1 重启服务器

添加环境变量后，重启开发服务器以应用配置。

### 4.2 测试Google登录

1. 访问LuckyScan首页
2. 点击"Google"按钮
3. 在弹出的Google授权页面登录
4. 授权后应自动跳转回首页并显示已登录状态

### 4.3 测试X登录

1. 访问LuckyScan首页
2. 点击"X"按钮
3. 在弹出的X授权页面登录
4. 授权后应自动跳转回首页并显示已登录状态

---

## 五、常见问题

### Q1: 点击登录按钮后显示"OAuth not configured"

**原因**：环境变量未正确配置。

**解决方案**：
1. 检查Manus项目的环境变量是否已添加
2. 确认变量名称拼写正确（区分大小写）
3. 重启开发服务器

### Q2: Google登录后显示"redirect_uri_mismatch"错误

**原因**：回调URL不匹配。

**解决方案**：
1. 检查Google Cloud Console中配置的重定向URI
2. 确保与`GOOGLE_CALLBACK_URL`环境变量完全一致
3. 注意协议（http vs https）和端口号

### Q3: Twitter登录失败，显示"Callback URL not approved"

**原因**：Twitter应用配置中未添加回调URL。

**解决方案**：
1. 访问Twitter Developer Portal
2. 在应用设置的"User authentication settings"中添加回调URL
3. 确保URL与`TWITTER_CALLBACK_URL`环境变量一致

### Q4: 登录成功但用户信息未保存

**原因**：数据库连接问题或schema未同步。

**解决方案**：
1. 运行 `pnpm db:push` 确保数据库schema已更新
2. 检查数据库连接是否正常
3. 查看服务器日志中的错误信息

---

## 六、安全建议

1. **保护密钥**：
   - 永远不要将Client Secret或API Secret提交到Git仓库
   - 使用环境变量管理敏感信息

2. **限制回调URL**：
   - 只添加您实际使用的域名作为回调URL
   - 避免使用通配符

3. **定期轮换密钥**：
   - 建议每6个月更换一次OAuth密钥
   - 如果怀疑密钥泄露，立即重新生成

4. **监控使用情况**：
   - 定期检查Google Cloud Console和Twitter Developer Portal的使用统计
   - 留意异常的API调用量

---

## 七、技术架构

### 数据库表结构

```sql
CREATE TABLE oauth_accounts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  provider ENUM('google', 'twitter') NOT NULL,
  provider_id VARCHAR(255) NOT NULL,
  email VARCHAR(320),
  name VARCHAR(255),
  avatar_url TEXT,
  access_token TEXT,
  refresh_token TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_provider_account (provider, provider_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### 登录流程

```
用户点击"Google"按钮
  ↓
前端重定向到 /auth/google
  ↓
Passport.js重定向到Google授权页面
  ↓
用户在Google页面授权
  ↓
Google回调 /auth/google/callback
  ↓
Passport.js验证并获取用户信息
  ↓
查找或创建用户记录
  ↓
创建session并设置cookie
  ↓
重定向回首页（已登录状态）
```

---

## 八、支持

如有问题，请：
1. 查看服务器日志（`pnpm dev`输出）
2. 检查浏览器控制台错误
3. 参考Passport.js官方文档
4. 联系技术支持

---

**文档版本**：1.0  
**最后更新**：2026-01-20
