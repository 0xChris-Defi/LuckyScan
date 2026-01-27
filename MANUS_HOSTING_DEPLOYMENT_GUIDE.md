# Luckyscan Telegram Bot - Manus Hosting部署方案

## 概述

本文档提供将Luckyscan Telegram Bot部署到Manus内置Hosting的完整方案，实现使用生产域名 `luckyscan.ai` 的稳定webhook配置。

---

## 为什么需要部署到Manus Hosting？

### 当前开发环境的问题

**开发环境特点**：
- 使用临时域名（如 `https://3000-xxx.sg1.manus.computer`）
- 域名会随沙箱重启而变化
- 每次域名变化都需要手动更新webhook配置
- 不适合生产环境长期使用

**实际遇到的问题**：
1. 沙箱重启后，域名从 `3000-ijs7rqgwwy5216ynmp6fg` 变为 `3000-igkfouber49g5jv8hu7yf`
2. Webhook配置使用旧域名，Telegram服务器访问时收到 **502 Bad Gateway**
3. Bot无法接收消息，用户体验差
4. 需要频繁手动更新webhook配置

### Manus Hosting的优势

**稳定性**：
- ✅ 固定的生产域名（`luckyscan.ai`）
- ✅ 域名不会变化，webhook配置一次即可
- ✅ 无需手动维护webhook URL

**专业性**：
- ✅ 使用自己的域名，更专业
- ✅ 支持自定义SSL证书
- ✅ 全球CDN加速

**便捷性**：
- ✅ 一键部署，无需配置服务器
- ✅ 自动扩容，无需担心性能
- ✅ 内置监控和日志

---

## 部署前准备

### 1. 确认项目状态

#### 检查项目是否可以部署
```bash
cd /home/ubuntu/luckyscan_web
pnpm build
```

如果构建成功，说明项目可以部署。

#### 检查环境变量
确保以下环境变量已配置（Manus会自动注入）：
- `DATABASE_URL` - 数据库连接字符串
- `TELEGRAM_BOT_TOKEN` - Telegram Bot Token
- `JWT_SECRET` - JWT密钥
- `VITE_APP_ID` - Manus OAuth应用ID
- 其他自定义环境变量

### 2. 域名准备

#### 如果使用 `luckyscan.ai`
确认您拥有该域名的管理权限，能够修改DNS记录。

#### 如果使用Manus提供的域名
Manus会自动分配一个 `xxx.manus.space` 域名，无需额外配置。

---

## 部署步骤

### 第1步：保存当前检查点

在Manus UI中：
1. 确保所有代码已保存
2. 点击"保存检查点"按钮
3. 输入检查点描述（如"准备部署到生产环境"）
4. 等待检查点保存完成

**为什么需要检查点？**
- Manus Hosting部署基于检查点
- 检查点是项目的快照，包含所有代码和配置
- 可以随时回滚到之前的检查点

### 第2步：发布项目

在Manus UI中：
1. 点击右上角的"发布"（Publish）按钮
2. 选择要发布的检查点（通常是最新的）
3. 等待发布完成

**发布过程**：
- Manus会自动构建项目（运行 `pnpm build`）
- 部署到生产服务器
- 分配或绑定域名
- 启动服务

### 第3步：配置域名

#### 选项A：使用Manus提供的域名

发布完成后，Manus会自动分配一个域名，如：
```
https://luckyscan-abc123.manus.space
```

这个域名可以直接使用，无需额外配置。

#### 选项B：绑定自定义域名 `luckyscan.ai`

**在Manus UI中**：

1. **进入域名设置**：
   - 点击项目设置
   - 选择"域名"（Domains）标签
   - 点击"添加自定义域名"

2. **输入域名**：
   ```
   luckyscan.ai
   ```

3. **获取DNS配置信息**：
   Manus会提供DNS配置信息，类似：
   ```
   类型: CNAME
   名称: @（或留空）
   值: xxx.manus.computer
   ```

4. **配置DNS记录**：
   - 登录您的域名注册商（如Cloudflare、阿里云、GoDaddy等）
   - 添加或修改DNS记录：
     - **类型**：CNAME
     - **名称**：@ 或 留空（表示根域名）
     - **目标**：Manus提供的值（如 `xxx.manus.computer`）
     - **TTL**：自动或300秒

5. **等待DNS生效**：
   - DNS生效时间：5分钟 - 48小时（通常10-30分钟）
   - 可以使用 `dig` 或 `nslookup` 命令检查：
     ```bash
     dig luckyscan.ai
     nslookup luckyscan.ai
     ```

6. **验证域名**：
   - 在Manus UI中点击"验证域名"
   - 如果DNS已生效，验证会成功
   - Manus会自动配置SSL证书（Let's Encrypt）

**DNS配置示例（Cloudflare）**：

| 类型 | 名称 | 目标 | 代理状态 | TTL |
|------|------|------|----------|-----|
| CNAME | @ | xxx.manus.computer | DNS only（灰色云朵） | 自动 |

**注意事项**：
- 如果使用Cloudflare，请确保"代理状态"设置为"DNS only"（灰色云朵），而不是"Proxied"（橙色云朵）
- 如果域名之前有A记录指向其他IP，需要删除或修改为CNAME记录
- 子域名（如 `bot.luckyscan.ai`）也可以绑定，配置方式相同

### 第4步：配置Webhook URL

域名配置完成后，需要更新Telegram Bot的webhook URL。

#### 方法1：通过Admin后台更新（推荐）

1. **访问生产环境的Admin后台**：
   ```
   https://luckyscan.ai/admin/webhook
   ```

2. **登录管理员账号**：
   - 使用您的Telegram账号登录
   - 确保您的账号有管理员权限

3. **更新Webhook配置**：
   - 点击"显示配置"
   - 选择"手动配置 URL"
   - 输入生产域名：
     ```
     https://luckyscan.ai
     ```
   - 点击"测试连接"验证可达性
   - 点击"保存并更新"

4. **验证配置**：
   - 检查"Telegram服务器当前URL"是否已更新
   - 查看webhook状态是否正常
   - 在Telegram中发送 `/start` 测试Bot响应

#### 方法2：通过环境变量更新

如果您希望webhook URL自动使用生产域名，可以配置环境变量：

1. **在Manus UI中设置环境变量**：
   - 进入项目设置
   - 选择"环境变量"（Environment Variables）标签
   - 添加或修改：
     ```
     PUBLIC_DOMAIN=https://luckyscan.ai
     ```

2. **重启服务**：
   - 保存环境变量后，Manus会自动重启服务
   - 或手动点击"重启"按钮

3. **在Admin后台切换配置模式**：
   - 访问 `https://luckyscan.ai/admin/webhook`
   - 选择"使用环境变量 (PUBLIC_DOMAIN)"
   - 点击"保存并更新"

---

## 部署后验证

### 1. 检查服务状态

#### 访问网站首页
```
https://luckyscan.ai
```

应该能够正常访问，看到Luckyscan的首页。

#### 检查API健康状态
```bash
curl https://luckyscan.ai/api/health
```

应该返回类似：
```json
{
  "status": "ok",
  "timestamp": "2026-01-24T19:30:00.000Z"
}
```

### 2. 检查Webhook状态

#### 访问Admin后台
```
https://luckyscan.ai/admin/webhook
```

检查：
- **运行状态**：应该显示"正常运行"
- **Webhook URL**：应该是 `https://luckyscan.ai/api/telegram/webhook`
- **最后检查**：应该有最近的时间戳
- **最后成功**：应该有最近的时间戳
- **错误信息**：应该没有错误或错误已清除

### 3. 测试Bot功能

#### 发送命令测试
在Telegram中向Bot发送：
```
/start
```

应该收到Bot的欢迎消息。

#### 测试查询功能
发送一个代币地址（CA）：
```
$SOL
```

应该收到代币的占卜分析报告。

#### 检查Webhook日志
访问 `https://luckyscan.ai/admin/webhook-logs`，应该能看到：
- 最新的webhook请求记录
- 状态为"成功"
- 响应时间正常（通常< 100ms）

### 4. 检查数据库连接

#### 访问查询记录
```
https://luckyscan.ai/admin/query-logs
```

应该能看到用户的查询记录，说明数据库连接正常。

#### 检查统计数据
```
https://luckyscan.ai/admin/stats
```

应该能看到Bot的统计数据（查询次数、用户数等）。

---

## 常见问题

### Q1: 部署后访问域名显示404

**可能原因**：
1. DNS记录未生效
2. 域名配置错误
3. 服务未启动

**解决方法**：
1. 检查DNS记录是否正确：
   ```bash
   dig luckyscan.ai
   ```
2. 在Manus UI中检查服务状态
3. 查看部署日志，确认是否有错误

### Q2: Webhook仍然显示502错误

**可能原因**：
1. Webhook URL未更新
2. 域名未正确指向Manus服务器
3. SSL证书未配置

**解决方法**：
1. 在Admin后台手动更新webhook URL
2. 检查DNS CNAME记录是否正确
3. 在Manus UI中检查SSL证书状态

### Q3: Bot响应很慢

**可能原因**：
1. 数据库查询慢
2. 外部API调用超时
3. 服务器资源不足

**解决方法**：
1. 检查数据库索引
2. 优化API调用逻辑
3. 在Manus UI中升级服务器配置

### Q4: 环境变量未生效

**可能原因**：
1. 环境变量配置错误
2. 服务未重启
3. 代码中未正确读取环境变量

**解决方法**：
1. 检查环境变量名称和值
2. 手动重启服务
3. 查看服务器日志确认环境变量值

### Q5: 如何回滚到之前的版本？

**方法**：
1. 在Manus UI中找到之前的检查点
2. 点击"回滚"（Rollback）按钮
3. 确认回滚操作
4. 等待服务重启

---

## 监控和维护

### 1. 设置告警

#### Webhook告警
在Admin后台配置webhook告警规则：
- 连续失败次数 > 10次
- 错误率 > 10%
- 响应时间 > 5秒

触发时自动发送Telegram通知给管理员。

#### 服务器告警
在Manus UI中配置：
- CPU使用率 > 80%
- 内存使用率 > 80%
- 磁盘使用率 > 90%

### 2. 定期检查

#### 每天
- 检查webhook状态
- 查看错误日志
- 确认Bot响应正常

#### 每周
- 检查数据库大小
- 清理过期日志
- 更新依赖包

#### 每月
- 审查用户反馈
- 优化性能瓶颈
- 更新文档

### 3. 日志管理

#### 查看实时日志
在Manus UI中：
- 进入项目设置
- 选择"日志"（Logs）标签
- 查看实时日志流

#### 下载历史日志
```bash
# 在Manus UI中下载日志文件
# 或通过API获取
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://api.manus.im/projects/YOUR_PROJECT_ID/logs
```

### 4. 性能优化

#### 数据库优化
- 添加索引提高查询速度
- 定期清理过期数据
- 使用连接池

#### 缓存策略
- 缓存热门代币数据
- 使用Redis缓存查询结果
- 设置合理的过期时间

#### CDN加速
- 静态资源使用CDN
- 启用Gzip压缩
- 优化图片大小

---

## 成本估算

### Manus Hosting定价

**基础套餐**（适合小型项目）：
- 价格：$10/月
- 包含：
  - 1个自定义域名
  - 10GB存储
  - 100GB流量
  - 自动SSL证书
  - 基础监控

**标准套餐**（推荐）：
- 价格：$30/月
- 包含：
  - 5个自定义域名
  - 50GB存储
  - 500GB流量
  - 自动SSL证书
  - 高级监控和告警
  - 优先技术支持

**企业套餐**：
- 价格：联系销售
- 包含：
  - 无限自定义域名
  - 无限存储和流量
  - 专属服务器
  - SLA保证
  - 24/7技术支持

### 其他成本

**域名费用**：
- `luckyscan.ai`：约 $10-20/年（根据注册商不同）

**数据库费用**：
- Manus内置数据库：已包含在套餐中
- 外部数据库（如AWS RDS）：根据使用量计费

**第三方服务**：
- Telegram Bot API：免费
- OKX API：根据使用量计费
- 其他API：根据具体服务计费

---

## 安全建议

### 1. 环境变量安全

**不要在代码中硬编码敏感信息**：
```javascript
// ❌ 错误
const botToken = "8504366524:AAH...";

// ✅ 正确
const botToken = process.env.TELEGRAM_BOT_TOKEN;
```

**使用Manus的密钥管理**：
- 在Manus UI中配置环境变量
- 密钥会被加密存储
- 不会出现在日志中

### 2. API访问控制

**限制Admin后台访问**：
- 只允许管理员账号访问
- 使用Manus OAuth认证
- 定期审查管理员列表

**API速率限制**：
- 限制每个用户的请求频率
- 防止恶意刷量
- 使用IP白名单（如果需要）

### 3. 数据安全

**加密敏感数据**：
- 用户个人信息加密存储
- 使用HTTPS传输数据
- 定期备份数据库

**遵守隐私法规**：
- GDPR（欧盟）
- CCPA（加州）
- 其他地区的隐私法规

### 4. 定期更新

**依赖包更新**：
```bash
pnpm update
```

**安全补丁**：
- 订阅安全公告
- 及时应用补丁
- 定期扫描漏洞

---

## 总结

### 部署流程回顾

1. ✅ 保存检查点
2. ✅ 点击"发布"按钮
3. ✅ 配置域名（Manus域名或自定义域名）
4. ✅ 更新Webhook URL
5. ✅ 验证部署结果

### 关键优势

**稳定性**：
- 固定域名，webhook配置一次即可
- 无需担心域名变化

**便捷性**：
- 一键部署，无需配置服务器
- 自动扩容，无需担心性能

**专业性**：
- 使用自己的域名
- 全球CDN加速

### 下一步

1. **完成部署**：按照本文档步骤部署到Manus Hosting
2. **配置监控**：设置告警规则，及时发现问题
3. **优化性能**：根据实际使用情况优化代码和配置
4. **收集反馈**：听取用户意见，持续改进

---

## 附录

### A. 有用的命令

#### 检查DNS记录
```bash
dig luckyscan.ai
nslookup luckyscan.ai
```

#### 测试Webhook连接
```bash
curl -X POST https://luckyscan.ai/api/telegram/webhook \
  -H "Content-Type: application/json" \
  -d '{"test": true}'
```

#### 检查SSL证书
```bash
openssl s_client -connect luckyscan.ai:443 -servername luckyscan.ai
```

### B. 相关链接

- [Manus官方文档](https://docs.manus.im)
- [Telegram Bot API文档](https://core.telegram.org/bots/api)
- [Cloudflare DNS文档](https://developers.cloudflare.com/dns/)

### C. 联系支持

如果遇到问题，可以通过以下方式获取帮助：

- **Manus支持**：https://help.manus.im
- **项目文档**：查看项目README.md
- **社区论坛**：https://community.manus.im

---

**文档版本**：v1.0  
**最后更新**：2026-01-24  
**作者**：Manus AI
