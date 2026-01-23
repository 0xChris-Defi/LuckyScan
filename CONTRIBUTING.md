# 贡献指南

感谢您对 LuckyScan 项目的关注！我们欢迎所有形式的贡献，包括但不限于：

- 🐛 报告 Bug
- 💡 提出新功能建议
- 📝 改进文档
- 🔧 提交代码修复或新功能
- 🌍 翻译文档

## 🚀 开始贡献

### 1. Fork 并克隆仓库

```bash
# Fork 仓库到你的 GitHub 账号
# 然后克隆你的 Fork
git clone https://github.com/YOUR_USERNAME/luckyscan.git
cd luckyscan

# 添加上游仓库
git remote add upstream https://github.com/ORIGINAL_OWNER/luckyscan.git
```

### 2. 创建分支

```bash
# 从 main 分支创建新分支
git checkout -b feature/your-feature-name

# 或者修复 Bug
git checkout -b fix/bug-description
```

### 3. 安装依赖

```bash
pnpm install
```

### 4. 配置开发环境

复制 `.env.example` 为 `.env` 并填入必要的配置：

```bash
cp .env.example .env
```

最少需要配置：
- `DATABASE_URL`: 本地数据库连接
- `SESSION_SECRET`: 随机字符串
- `JWT_SECRET`: 随机字符串

### 5. 运行开发服务器

```bash
pnpm dev
```

访问 http://localhost:3000

## 📝 代码规范

### TypeScript

- 使用 TypeScript 编写所有代码
- 避免使用 `any` 类型，尽量使用具体类型
- 为函数和复杂对象添加类型注解

### 代码风格

- 使用 Prettier 进行代码格式化
- 提交前运行 `pnpm format`
- 遵循项目现有的代码风格

### 命名规范

- **文件名**: 使用 PascalCase（组件）或 camelCase（工具函数）
- **组件名**: PascalCase，例如 `TokenCard.tsx`
- **函数名**: camelCase，例如 `calculateScore()`
- **常量名**: UPPER_SNAKE_CASE，例如 `MAX_QUERY_COUNT`
- **接口/类型**: PascalCase，例如 `DivinationResult`

### 目录结构

```
client/src/
├── pages/          # 页面组件
├── components/     # 可复用UI组件
├── hooks/          # 自定义Hooks
└── lib/            # 工具库

server/
├── _core/          # 核心框架（不要修改）
├── divination/     # 占卜算法
├── telegram/       # Telegram Bot
├── db.ts           # 数据库查询
└── routers.ts      # tRPC路由
```

## 🧪 测试

### 运行测试

```bash
# 运行所有测试
pnpm test

# 监听模式
pnpm test --watch
```

### 编写测试

- 为新功能编写单元测试
- 测试文件命名: `*.test.ts`
- 使用 Vitest 作为测试框架

示例：

```typescript
import { describe, it, expect } from 'vitest';
import { calculateScore } from './scoring';

describe('calculateScore', () => {
  it('should return correct score for valid input', () => {
    const result = calculateScore({ /* ... */ });
    expect(result).toBe(75);
  });
});
```

## 📋 提交规范

### Commit Message 格式

使用语义化提交信息：

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Type 类型**:
- `feat`: 新功能
- `fix`: Bug 修复
- `docs`: 文档更新
- `style`: 代码格式调整（不影响功能）
- `refactor`: 代码重构
- `test`: 测试相关
- `chore`: 构建工具或辅助工具的变动

**示例**:

```
feat(divination): add new tarot card interpretation

- Add 22 major arcana cards
- Implement reverse position logic
- Update scoring algorithm

Closes #123
```

### 提交前检查清单

- [ ] 代码已格式化（`pnpm format`）
- [ ] 所有测试通过（`pnpm test`）
- [ ] TypeScript 编译无错误
- [ ] 已更新相关文档
- [ ] Commit message 符合规范

## 🔄 Pull Request 流程

### 1. 同步上游代码

```bash
git fetch upstream
git rebase upstream/main
```

### 2. 推送到你的 Fork

```bash
git push origin feature/your-feature-name
```

### 3. 创建 Pull Request

- 访问 GitHub 仓库页面
- 点击 "New Pull Request"
- 选择你的分支
- 填写 PR 描述

### PR 描述模板

```markdown
## 🎯 变更类型
- [ ] 新功能
- [ ] Bug 修复
- [ ] 文档更新
- [ ] 代码重构
- [ ] 性能优化

## 📝 变更说明
简要描述你的更改...

## 🔗 相关 Issue
Closes #123

## 📸 截图（如果适用）
添加截图展示UI变更...

## ✅ 测试
- [ ] 已添加单元测试
- [ ] 已测试所有受影响的功能
- [ ] 已在移动端测试（如果适用）

## 📋 检查清单
- [ ] 代码已格式化
- [ ] 所有测试通过
- [ ] 文档已更新
- [ ] Commit message 符合规范
```

### 4. Code Review

- 项目维护者会审查你的代码
- 根据反馈进行修改
- 修改后推送到同一分支，PR 会自动更新

### 5. 合并

- 审查通过后，维护者会合并你的 PR
- 你的贡献将出现在下一个版本中

## 🐛 报告 Bug

### Bug Report 模板

在 GitHub Issues 中使用以下模板：

```markdown
## 🐛 Bug 描述
简要描述遇到的问题...

## 🔄 复现步骤
1. 访问 '...'
2. 点击 '...'
3. 滚动到 '...'
4. 看到错误

## ✅ 期望行为
描述你期望发生什么...

## 📸 截图
如果适用，添加截图帮助解释问题...

## 🖥️ 环境信息
- OS: [e.g. macOS 13.0]
- Browser: [e.g. Chrome 120]
- Node.js: [e.g. 22.0.0]
- 版本: [e.g. v1.0.0]

## 📋 额外信息
添加其他相关信息...
```

## 💡 功能建议

### Feature Request 模板

```markdown
## 🚀 功能描述
简要描述你想要的功能...

## 🎯 使用场景
描述这个功能解决什么问题...

## 💭 实现思路
如果有想法，描述如何实现...

## 📸 参考示例
如果有类似功能的参考，提供链接或截图...
```

## 🌍 翻译贡献

我们欢迎将文档翻译成其他语言：

1. 复制 `README.md` 为 `README_XX.md`（XX 为语言代码）
2. 翻译内容
3. 在主 README 中添加语言链接
4. 提交 PR

## 📞 联系方式

如有任何问题，欢迎通过以下方式联系：

- GitHub Issues: 提交问题或建议
- Twitter: [@luckyscan_ai](https://x.com/luckyscan_ai)
- Telegram: [LuckyScan Bot](https://t.me/LuckyScan_TG_bot)

## 🙏 致谢

感谢所有为 LuckyScan 做出贡献的开发者！

你的贡献将被记录在 [Contributors](https://github.com/ORIGINAL_OWNER/luckyscan/graphs/contributors) 页面。

---

**再次感谢你的贡献！** ❤️
