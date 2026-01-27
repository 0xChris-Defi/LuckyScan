# Admin后台Telegram Webhook URL配置功能方案

## 📋 需求分析

**核心需求：**
在Admin后台的Telegram模块中，允许管理员手动配置和更新Webhook URL，而不是依赖环境变量或自动检测。

**使用场景：**
1. 切换开发/测试/生产环境时快速更新webhook
2. 域名变更时无需重启服务器
3. 多环境部署时灵活切换webhook目标
4. 排查webhook问题时手动修复

---

## 🎯 功能设计

### 1. 数据库Schema

在现有的`webhook_status`表中添加字段：

```sql
ALTER TABLE webhook_status ADD COLUMN configured_url VARCHAR(500);
ALTER TABLE webhook_status ADD COLUMN configured_at TIMESTAMP;
ALTER TABLE webhook_status ADD COLUMN configured_by VARCHAR(255);
```

**字段说明：**
- `configured_url`: 管理员配置的webhook URL（优先级高于PUBLIC_DOMAIN）
- `configured_at`: 配置时间
- `configured_by`: 配置者（管理员用户名/ID）

---

### 2. 后端API接口

#### 2.1 获取当前Webhook配置
```typescript
// GET /api/admin/telegram/webhook-config
admin.getWebhookConfig.query(async () => {
  return {
    currentUrl: string,           // 当前生效的webhook URL
    configuredUrl: string | null, // 管理员配置的URL
    envUrl: string,               // 环境变量PUBLIC_DOMAIN
    telegramUrl: string,          // Telegram服务器记录的URL
    isManualConfig: boolean,      // 是否使用手动配置
    lastConfiguredAt: Date | null,
    lastConfiguredBy: string | null
  };
});
```

#### 2.2 更新Webhook URL
```typescript
// POST /api/admin/telegram/update-webhook
admin.updateWebhook.mutation(async ({ input }) => {
  const { url, useEnvUrl } = input;
  
  // 1. 验证URL格式（必须HTTPS，必须包含/api/telegram/webhook）
  // 2. 调用Telegram API设置webhook
  // 3. 更新数据库记录
  // 4. 记录操作日志
  
  return {
    success: boolean,
    message: string,
    newUrl: string
  };
});
```

#### 2.3 测试Webhook连接
```typescript
// POST /api/admin/telegram/test-webhook
admin.testWebhook.mutation(async ({ input }) => {
  const { url } = input;
  
  // 1. 向指定URL发送测试请求
  // 2. 检查响应状态
  // 3. 返回测试结果
  
  return {
    success: boolean,
    responseTime: number,
    statusCode: number,
    error: string | null
  };
});
```

---

### 3. 前端UI设计

#### 3.1 页面布局

在现有的`WebhookMonitor`组件中添加配置区域：

```
┌─────────────────────────────────────────────────────────┐
│ Telegram Webhook 配置                                    │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ 当前Webhook URL                                          │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ https://luckyscan.ai/api/telegram/webhook           │ │
│ └─────────────────────────────────────────────────────┘ │
│ 来源: 手动配置 | 最后更新: 2024-01-24 18:30            │
│                                                          │
│ 配置方式                                                 │
│ ○ 使用环境变量 (PUBLIC_DOMAIN)                         │
│   https://3000-xxx.sg1.manus.computer                   │
│                                                          │
│ ● 手动配置                                               │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ https://luckyscan.ai                                 │ │
│ └─────────────────────────────────────────────────────┘ │
│ 提示: 必须使用HTTPS,路径会自动添加/api/telegram/webhook │
│                                                          │
│ [测试连接] [保存并更新]                                  │
│                                                          │
├─────────────────────────────────────────────────────────┤
│ Telegram服务器状态                                       │
│ • 记录的URL: https://luckyscan.ai/api/telegram/webhook │
│ • IP地址: 104.18.26.246                                 │
│ • 待处理消息: 0                                          │
│ • 最大连接数: 40                                         │
│ • 最后错误: 无                                           │
│                                                          │
│ [刷新状态] [查看详细信息]                                │
└─────────────────────────────────────────────────────────┘
```

#### 3.2 交互流程

1. **切换配置方式**
   - 选择"使用环境变量"：禁用输入框，显示当前环境变量值
   - 选择"手动配置"：启用输入框，允许输入自定义URL

2. **测试连接**
   - 点击"测试连接"按钮
   - 显示Loading状态
   - 返回测试结果（成功/失败、响应时间）

3. **保存并更新**
   - 验证URL格式（前端+后端双重验证）
   - 调用Telegram API更新webhook
   - 显示成功/失败提示
   - 刷新页面显示最新状态

4. **错误处理**
   - URL格式错误：红色提示，禁止提交
   - Telegram API失败：显示错误信息，提供重试按钮
   - 网络超时：显示超时提示，建议检查服务器

---

### 4. 核心逻辑优化

#### 4.1 Webhook URL优先级

```typescript
function getEffectiveWebhookUrl(): string {
  // 1. 优先使用数据库中的configured_url
  const configuredUrl = await getConfiguredUrl();
  if (configuredUrl) {
    return configuredUrl + '/api/telegram/webhook';
  }
  
  // 2. 其次使用环境变量PUBLIC_DOMAIN
  if (process.env.PUBLIC_DOMAIN) {
    return process.env.PUBLIC_DOMAIN + '/api/telegram/webhook';
  }
  
  // 3. 最后抛出错误
  throw new Error('No webhook URL configured');
}
```

#### 4.2 自动同步机制

```typescript
// 健康检查时自动同步
async function healthCheck() {
  const effectiveUrl = getEffectiveWebhookUrl();
  const telegramUrl = await getTelegramWebhookInfo();
  
  if (effectiveUrl !== telegramUrl.url) {
    console.warn('[Webhook] URL mismatch detected, repairing...');
    await setTelegramWebhook(effectiveUrl);
  }
}
```

---

## 🚀 实施步骤

### Phase 1: 数据库Schema更新
- [ ] 在`webhook_status`表添加`configured_url`、`configured_at`、`configured_by`字段
- [ ] 运行`pnpm db:push`应用变更

### Phase 2: 后端API实现
- [ ] 实现`getWebhookConfig`接口
- [ ] 实现`updateWebhook`接口（包含URL验证和Telegram API调用）
- [ ] 实现`testWebhook`接口
- [ ] 更新`getEffectiveWebhookUrl()`逻辑

### Phase 3: 前端UI实现
- [ ] 在`WebhookMonitor.tsx`中添加配置区域
- [ ] 实现单选按钮切换逻辑
- [ ] 实现URL输入框和验证
- [ ] 实现"测试连接"功能
- [ ] 实现"保存并更新"功能
- [ ] 添加Telegram服务器状态显示

### Phase 4: 测试和文档
- [ ] 测试URL验证逻辑
- [ ] 测试配置切换功能
- [ ] 测试webhook更新流程
- [ ] 更新用户文档

---

## 💡 额外优化建议

### 1. URL预设模板
提供常用URL模板快速选择：
- 开发环境：`https://3000-xxx.sg1.manus.computer`
- 测试环境：`https://test.luckyscan.ai`
- 生产环境：`https://luckyscan.ai`

### 2. 变更历史记录
在数据库中记录所有webhook URL变更历史：
```sql
CREATE TABLE webhook_config_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  old_url VARCHAR(500),
  new_url VARCHAR(500),
  changed_by VARCHAR(255),
  changed_at TIMESTAMP,
  reason TEXT
);
```

### 3. 批量操作
支持一键切换所有Telegram相关配置（webhook、bot token等）

---

## ⚠️ 注意事项

1. **安全性**：仅admin角色可访问配置页面
2. **验证**：严格验证URL格式（必须HTTPS，必须可访问）
3. **日志**：记录所有配置变更操作到`adminLogs`表
4. **回滚**：提供"恢复到环境变量"的快速回滚功能
5. **提示**：清晰提示当前使用的配置来源（手动/环境变量）

---

## 📊 预期效果

| 指标 | 优化前 | 优化后 |
|------|--------|--------|
| 配置变更时间 | 需要重启服务器（~30秒） | 即时生效（<5秒） |
| 操作复杂度 | 需要SSH登录修改环境变量 | Admin面板点击操作 |
| 错误率 | 手动操作易出错 | UI验证降低错误 |
| 可追溯性 | 无记录 | 完整变更历史 |

---

**总结：** 这个方案提供了灵活、安全、易用的Webhook URL配置功能，大大简化了运维工作，提升了系统的可维护性。
