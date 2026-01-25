# Telegram Webhook改进措施测试计划

## 测试目标

验证以下改进措施是否有效解决webhook掉线问题：
1. 启动重试机制和降级策略
2. Bot状态检查和一键启动功能
3. 自动启动检查和状态监控

## 测试环境

- **环境**：开发环境（Manus沙箱）
- **域名**：动态变化的开发域名
- **数据库**：已配置的MySQL/TiDB
- **Telegram Bot Token**：已配置

## 测试场景

### 场景1：正常启动测试

**目的**：验证服务器正常启动时Bot能够成功启动

**步骤**：
1. 确保数据库中有配置的webhook URL
2. 重启开发服务器
3. 观察启动日志

**预期结果**：
- ✅ Bot在2秒延迟后开始启动
- ✅ 启动重试机制最多尝试5次
- ✅ 成功设置webhook
- ✅ 健康检查定时器启动
- ✅ 自动启动检查定时器启动
- ✅ 日志显示"Bot started successfully"

**验证方法**：
```bash
# 查看服务器日志
tail -f ~/.pm2/logs/luckyscan-web-out.log
# 或在开发环境查看控制台输出
```

### 场景2：数据库连接失败测试

**目的**：验证数据库连接失败时的降级策略

**步骤**：
1. 临时断开数据库连接（或修改数据库URL）
2. 重启开发服务器
3. 观察启动日志

**预期结果**：
- ✅ 数据库查询失败，输出警告日志
- ✅ 降级到使用环境变量 `PUBLIC_DOMAIN`
- ✅ Bot仍然能够启动（如果环境变量存在）
- ✅ 启动失败时发送告警通知

**验证方法**：
```bash
# 查看日志中的警告信息
grep "Failed to query database" ~/.pm2/logs/luckyscan-web-out.log
```

### 场景3：环境变量缺失测试

**目的**：验证环境变量和数据库配置都不可用时的行为

**步骤**：
1. 清空数据库中的webhook配置
2. 删除或注释掉 `PUBLIC_DOMAIN` 环境变量
3. 重启开发服务器
4. 观察启动日志

**预期结果**：
- ✅ 启动重试5次后失败
- ✅ 输出错误日志："No webhook URL available"
- ✅ 发送告警通知给管理员
- ✅ Bot未启动，但服务器继续运行

**验证方法**：
```bash
# 检查是否收到告警通知
# 查看日志中的错误信息
grep "Failed to start Telegram Bot after all retries" ~/.pm2/logs/luckyscan-web-out.log
```

### 场景4：Bot状态检查API测试

**目的**：验证新增的Bot状态检查接口

**步骤**：
1. 确保Bot已启动
2. 调用 `trpc.admin.checkBotStatus.useQuery()`
3. 停止Bot
4. 再次调用状态检查接口

**预期结果**：
- ✅ Bot运行时返回：`{ running: true, webhookUrl, pendingUpdates, ... }`
- ✅ Bot停止时返回：`{ running: false, error: 'Bot未启动' }`

**验证方法**：
```typescript
// 在Admin后台或浏览器控制台测试
const { data } = trpc.admin.checkBotStatus.useQuery();
console.log(data);
```

### 场景5：一键启动Bot测试

**目的**：验证手动启动Bot功能

**步骤**：
1. 停止Bot（如果正在运行）
2. 在Admin后台点击"启动Bot"按钮
3. 或调用 `trpc.admin.startBot.useMutation()`
4. 观察启动结果

**预期结果**：
- ✅ Bot成功启动
- ✅ 返回成功消息和webhook URL
- ✅ 记录操作日志到数据库
- ✅ 如果Bot已在运行，返回"Bot已经在运行"

**验证方法**：
```typescript
// 在Admin后台测试
const { mutate } = trpc.admin.startBot.useMutation();
mutate();
```

### 场景6：自动启动检查测试

**目的**：验证Bot停止后能够自动重启

**步骤**：
1. 启动Bot
2. 手动停止Bot（调用 `stopBot()`）
3. 等待5分钟
4. 观察是否自动重启

**预期结果**：
- ✅ 5分钟后检测到Bot未运行
- ✅ 自动尝试启动Bot
- ✅ 启动成功后发送通知
- ✅ 日志显示"Bot started successfully via startup check"

**验证方法**：
```bash
# 查看日志
grep "Bot started successfully via startup check" ~/.pm2/logs/luckyscan-web-out.log
```

### 场景7：健康检查和自动修复测试

**目的**：验证webhook URL不匹配时的自动修复

**步骤**：
1. 启动Bot
2. 手动修改Telegram服务器上的webhook URL（通过Telegram API）
3. 等待1分钟（健康检查间隔）
4. 观察是否自动修复

**预期结果**：
- ✅ 检测到URL不匹配
- ✅ 输出警告日志
- ✅ 自动修复webhook URL（如果未锁定）
- ✅ 修复成功后更新数据库状态

**验证方法**：
```bash
# 查看日志
grep "Webhook URL mismatch detected" ~/.pm2/logs/luckyscan-web-out.log
```

### 场景8：重启Webhook测试

**目的**：验证重启webhook功能

**步骤**：
1. 在Admin后台点击"重启Webhook"按钮
2. 或调用 `trpc.admin.restartWebhook.useMutation()`
3. 观察重启过程

**预期结果**：
- ✅ 停止现有Bot
- ✅ 等待2秒
- ✅ 重新启动Bot
- ✅ 记录操作日志
- ✅ 返回成功消息和webhook URL

**验证方法**：
```typescript
// 在Admin后台测试
const { mutate } = trpc.admin.restartWebhook.useMutation();
mutate();
```

### 场景9：服务器重启后自动恢复测试（关键场景）

**目的**：验证服务器重启后Bot能够自动恢复

**步骤**：
1. 在数据库中配置正确的webhook URL
2. 重启开发服务器
3. 观察启动过程
4. 测试Bot是否能够接收消息

**预期结果**：
- ✅ 服务器启动2秒后开始启动Bot
- ✅ 从数据库读取配置的webhook URL
- ✅ 成功设置webhook
- ✅ Bot能够正常接收和处理消息
- ✅ 健康检查和自动启动检查都已启用

**验证方法**：
```bash
# 1. 重启服务器
pm2 restart luckyscan-web

# 2. 查看启动日志
pm2 logs luckyscan-web --lines 50

# 3. 发送测试消息到Bot
# 在Telegram中向Bot发送消息，检查是否有响应
```

### 场景10：域名变化后的自动适配测试

**目的**：验证开发环境域名变化后的处理

**步骤**：
1. 在Admin后台配置当前的开发域名
2. 模拟沙箱重启（域名变化）
3. 观察Bot是否能够自动适配新域名

**预期结果**：
- ✅ 健康检查检测到URL不匹配
- ✅ 如果未锁定，自动修复为新域名
- ✅ 如果已锁定，发送告警通知
- ✅ 管理员可以在Admin后台手动更新URL

**验证方法**：
```bash
# 查看健康检查日志
grep "Webhook URL mismatch" ~/.pm2/logs/luckyscan-web-out.log
```

## 测试检查清单

### 启动重试机制
- [ ] 正常启动成功
- [ ] 数据库连接失败时降级到环境变量
- [ ] 所有配置都不可用时发送告警
- [ ] 重试次数不超过5次
- [ ] 重试间隔符合指数退避

### Bot状态检查
- [ ] checkBotStatus接口返回正确状态
- [ ] 运行中和停止状态都能正确识别
- [ ] 返回完整的webhook信息

### 一键启动功能
- [ ] 手动启动Bot成功
- [ ] 已运行时返回正确提示
- [ ] 记录操作日志
- [ ] 无webhook配置时返回错误

### 自动启动检查
- [ ] Bot停止后5分钟内自动重启
- [ ] 重启成功后发送通知
- [ ] 定时器正确启动和清理

### 健康检查
- [ ] 每1分钟执行一次
- [ ] 检测到URL不匹配时自动修复
- [ ] 锁定状态下不自动修复
- [ ] 手动配置模式下不自动修复

### 重启Webhook
- [ ] 重启成功
- [ ] 使用正确的URL（数据库配置优先）
- [ ] 记录操作日志

### 服务器重启恢复
- [ ] 重启后Bot自动启动
- [ ] 使用正确的webhook URL
- [ ] 健康检查和自动启动检查都启用
- [ ] Bot能够正常接收消息

### 告警通知
- [ ] 启动失败时发送告警
- [ ] 自动重启成功时发送通知
- [ ] URL不匹配时发送告警（锁定模式）

## 性能指标

| 指标 | 目标值 | 测试结果 |
|------|--------|---------|
| Bot启动成功率 | >95% | 待测试 |
| 启动时间 | <5秒 | 待测试 |
| 健康检查响应时间 | <1秒 | 待测试 |
| 自动恢复时间 | <5分钟 | 待测试 |
| 重启成功率 | 100% | 待测试 |

## 已知问题

1. **TypeScript类型错误**：adminLogs插入语句中的字段类型与schema定义不匹配
   - 影响：编译时警告，但不影响运行时功能
   - 解决方案：需要修复schema定义或调整插入语句

2. **开发环境域名变化**：沙箱重启后域名前缀会变化
   - 影响：webhook URL失效
   - 解决方案：使用数据库配置的URL + 健康检查自动修复

## 测试结论

（待完成测试后填写）

### 成功的改进
- [ ] 启动重试机制有效提高了启动成功率
- [ ] 降级策略确保了在数据库连接失败时仍能启动
- [ ] 自动启动检查能够在Bot停止后自动恢复
- [ ] 健康检查能够检测并修复webhook URL不匹配问题
- [ ] 一键启动功能为管理员提供了手动干预能力

### 需要改进的地方
- [ ] TypeScript类型错误需要修复
- [ ] 告警通知的触发条件需要优化
- [ ] 自动启动检查的间隔时间可以调整

### 建议
- [ ] 部署到生产环境使用固定域名
- [ ] 在Admin后台添加更详细的状态监控页面
- [ ] 添加webhook日志查询和分析功能
