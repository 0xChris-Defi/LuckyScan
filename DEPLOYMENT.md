# 部署指南

本文档详细说明如何将 LuckyScan 部署到生产环境。

## 📋 前置要求

### 必需服务

- **Node.js**: 22.x 或更高版本
- **数据库**: MySQL 8.0+ 或 TiDB（推荐）
- **域名**: 用于生产环境访问
- **SSL证书**: 用于HTTPS（推荐使用 Let's Encrypt）

### 推荐服务

- **CDN**: Cloudflare 或其他CDN服务
- **监控**: Sentry、Datadog 等
- **日志**: ELK Stack、Loki 等

## 🚀 部署方式

### 方式一：使用 Manus 平台部署（推荐）

Manus 提供一键部署和托管服务，支持自定义域名。

1. **在 Manus 管理界面点击 "Publish" 按钮**
2. **配置自定义域名**（在 Settings → Domains）
3. **完成！** 自动处理构建、部署、SSL证书

**优势**:
- 零配置部署
- 自动SSL证书
- 内置CDN加速
- 环境变量管理
- 数据库托管

### 方式二：Docker 部署

#### 1. 创建 Dockerfile

```dockerfile
FROM node:22-alpine AS builder

WORKDIR /app

# 安装 pnpm
RUN npm install -g pnpm

# 复制依赖文件
COPY package.json pnpm-lock.yaml ./

# 安装依赖
RUN pnpm install --frozen-lockfile

# 复制源代码
COPY . .

# 构建项目
RUN pnpm build

# 生产镜像
FROM node:22-alpine

WORKDIR /app

# 安装 pnpm
RUN npm install -g pnpm

# 复制依赖文件
COPY package.json pnpm-lock.yaml ./

# 只安装生产依赖
RUN pnpm install --prod --frozen-lockfile

# 复制构建产物
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/client/dist ./client/dist

# 暴露端口
EXPOSE 3000

# 启动应用
CMD ["node", "dist/index.js"]
```

#### 2. 创建 docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - SESSION_SECRET=${SESSION_SECRET}
      - JWT_SECRET=${JWT_SECRET}
      - PUBLIC_DOMAIN=${PUBLIC_DOMAIN}
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=${MYSQL_ROOT_PASSWORD}
      - MYSQL_DATABASE=luckyscan
    volumes:
      - db_data:/var/lib/mysql
    restart: unless-stopped

volumes:
  db_data:
```

#### 3. 启动服务

```bash
# 构建镜像
docker-compose build

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f app
```

### 方式三：传统服务器部署

#### 1. 准备服务器

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# 安装 pnpm
npm install -g pnpm

# 安装 PM2（进程管理器）
npm install -g pm2
```

#### 2. 克隆代码

```bash
# 克隆仓库
git clone https://github.com/yourusername/luckyscan.git
cd luckyscan

# 安装依赖
pnpm install --frozen-lockfile
```

#### 3. 配置环境变量

```bash
# 创建 .env 文件
cp .env.example .env

# 编辑配置
nano .env
```

必填配置：
```env
DATABASE_URL=mysql://user:password@localhost:3306/luckyscan
SESSION_SECRET=your-random-secret-key
JWT_SECRET=your-jwt-secret-key
PUBLIC_DOMAIN=https://yourdomain.com
NODE_ENV=production
```

#### 4. 初始化数据库

```bash
pnpm db:push
```

#### 5. 构建项目

```bash
pnpm build
```

#### 6. 使用 PM2 启动

```bash
# 启动应用
pm2 start dist/index.js --name luckyscan

# 设置开机自启
pm2 startup
pm2 save

# 查看状态
pm2 status

# 查看日志
pm2 logs luckyscan
```

#### 7. 配置 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # 重定向到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    # SSL 证书
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # SSL 配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # 反向代理
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://localhost:3000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

启用配置：

```bash
# 测试配置
sudo nginx -t

# 重启 Nginx
sudo systemctl restart nginx
```

#### 8. 配置 SSL 证书（Let's Encrypt）

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d yourdomain.com

# 自动续期
sudo certbot renew --dry-run
```

## 🔧 环境变量配置

### 必需配置

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `DATABASE_URL` | 数据库连接字符串 | `mysql://user:pass@host:3306/db` |
| `SESSION_SECRET` | Session加密密钥 | 随机字符串（32+字符） |
| `JWT_SECRET` | JWT签名密钥 | 随机字符串（32+字符） |
| `NODE_ENV` | 运行环境 | `production` |

### 可选配置

#### Google OAuth
```env
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALLBACK_URL=https://yourdomain.com/auth/google/callback
```

#### Twitter OAuth
```env
TWITTER_CONSUMER_KEY=your-consumer-key
TWITTER_CONSUMER_SECRET=your-consumer-secret
TWITTER_CALLBACK_URL=https://yourdomain.com/auth/twitter/callback
```

#### Telegram Bot
```env
TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz
PUBLIC_DOMAIN=https://yourdomain.com
```

#### 第三方API
```env
AVE_API_KEY=your-ave-api-key
OKX_API_KEY=your-okx-api-key
OKX_SECRET_KEY=your-okx-secret-key
OKX_PASSPHRASE=your-okx-passphrase
```

## 📊 数据库配置

### MySQL 优化

```sql
-- 创建数据库
CREATE DATABASE luckyscan CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 创建用户
CREATE USER 'luckyscan'@'localhost' IDENTIFIED BY 'your-password';
GRANT ALL PRIVILEGES ON luckyscan.* TO 'luckyscan'@'localhost';
FLUSH PRIVILEGES;
```

### TiDB（推荐）

TiDB 是兼容 MySQL 的分布式数据库，提供更好的性能和扩展性。

1. 在 [TiDB Cloud](https://tidbcloud.com/) 创建集群
2. 获取连接字符串
3. 配置 `DATABASE_URL`

## 🔍 监控和日志

### PM2 监控

```bash
# 实时监控
pm2 monit

# 查看日志
pm2 logs luckyscan

# 查看错误日志
pm2 logs luckyscan --err

# 清空日志
pm2 flush
```

### 集成 Sentry

1. 在 [Sentry](https://sentry.io/) 创建项目
2. 安装 SDK:

```bash
pnpm add @sentry/node @sentry/tracing
```

3. 在 `server/_core/index.ts` 中初始化:

```typescript
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});
```

## 🚨 故障排查

### 应用无法启动

1. 检查环境变量是否正确配置
2. 检查数据库连接是否正常
3. 查看 PM2 日志: `pm2 logs luckyscan --err`

### 数据库连接失败

1. 检查 `DATABASE_URL` 格式是否正确
2. 确认数据库服务正在运行
3. 检查防火墙规则

### OAuth 登录失败

1. 确认回调URL配置正确
2. 检查 OAuth 应用的域名白名单
3. 查看浏览器控制台错误信息

### Telegram Bot 无法接收消息

1. 确认 `TELEGRAM_BOT_TOKEN` 正确
2. 确认 `PUBLIC_DOMAIN` 是公网可访问的HTTPS域名
3. 检查 Webhook 设置: 访问 `https://api.telegram.org/bot<TOKEN>/getWebhookInfo`

## 🔄 更新部署

### 使用 PM2

```bash
# 拉取最新代码
git pull origin main

# 安装依赖
pnpm install

# 构建项目
pnpm build

# 运行数据库迁移（如果有）
pnpm db:push

# 重启应用（零停机）
pm2 reload luckyscan
```

### 使用 Docker

```bash
# 拉取最新代码
git pull origin main

# 重新构建并启动
docker-compose up -d --build
```

## 🔐 安全建议

1. **使用强密码**: `SESSION_SECRET` 和 `JWT_SECRET` 应使用随机生成的长字符串
2. **启用 HTTPS**: 生产环境必须使用 HTTPS
3. **定期更新依赖**: `pnpm update`
4. **限制数据库访问**: 只允许应用服务器IP访问数据库
5. **启用防火墙**: 只开放必要的端口（80, 443）
6. **备份数据库**: 定期备份数据库数据
7. **监控日志**: 使用 Sentry 等工具监控错误

## 📞 获取帮助

如果部署过程中遇到问题：

1. 查看 [常见问题](https://github.com/yourusername/luckyscan/wiki/FAQ)
2. 提交 [GitHub Issue](https://github.com/yourusername/luckyscan/issues)
3. 联系 Twitter: [@luckyscan_ai](https://x.com/luckyscan_ai)
4. 加入 Telegram: [LuckyScan Bot](https://t.me/LuckyScan_TG_bot)

---

**祝部署顺利！** 🚀
