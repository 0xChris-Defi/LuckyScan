import { Telegraf } from 'telegraf';
import { message } from 'telegraf/filters';
import { generateReportScreenshot } from './screenshot';
import { getDb } from '../db';
import { divinationCache } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!BOT_TOKEN) {
  throw new Error('TELEGRAM_BOT_TOKEN is not set');
}

// Solana CA地址正则（32-44个Base58字符）
const CA_REGEX = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;

// 创建Bot实例
export const bot = new Telegraf(BOT_TOKEN);

// 请求频率限制（简单实现，生产环境建议使用Redis）
const userRequestTimes = new Map<number, number[]>();

function checkRateLimit(userId: number): boolean {
  const now = Date.now();
  const userTimes = userRequestTimes.get(userId) || [];
  
  // 清除1分钟前的记录
  const recentTimes = userTimes.filter(time => now - time < 60000);
  
  // 限制每分钟3次
  if (recentTimes.length >= 3) {
    return false;
  }
  
  recentTimes.push(now);
  userRequestTimes.set(userId, recentTimes);
  return true;
}

// 启动命令
bot.command('start', (ctx) => {
  ctx.reply(
    '🔮 欢迎使用 LuckyScan Bot！\n\n' +
    '我可以帮你分析加密货币的玄学运势。\n\n' +
    '📝 使用方法：\n' +
    '直接发送代币的合约地址（CA），我会自动识别并返回分析报告。\n\n' +
    '💡 示例：\n' +
    '7EYnhQoR9YM3N7UoZKRSJF...\n\n' +
    '⚡ 命令列表：\n' +
    '/start - 查看帮助\n' +
    '/help - 查看帮助\n' +
    '/about - 关于我们'
  );
});

// 帮助命令
bot.command('help', (ctx) => {
  ctx.reply(
    '📖 使用帮助\n\n' +
    '1️⃣ 直接发送代币合约地址（CA）\n' +
    '2️⃣ 等待几秒钟\n' +
    '3️⃣ 收到玄学分析报告图片\n\n' +
    '⚠️ 注意事项：\n' +
    '• 每分钟最多分析3个代币\n' +
    '• 支持Solana链上的代币\n' +
    '• 分析结果仅供参考，不构成投资建议'
  );
});

// 关于命令
bot.command('about', (ctx) => {
  ctx.reply(
    '✨ LuckyScan - 加密货币玄学分析平台\n\n' +
    '结合六爻、梅花、塔罗、骰子等传统占卜方法与现代数据分析，\n' +
    '为您的加密投资提供多维度的玄学视角。\n\n' +
    '🌐 官网：https://luckyscan.com\n' +
    '🐦 Twitter：https://twitter.com/luckyscan\n' +
    '📱 Telegram：https://t.me/luckyscan'
  );
});

// 处理文本消息
bot.on(message('text'), async (ctx) => {
  const text = ctx.message.text;
  const userId = ctx.from.id;
  
  // 检查频率限制
  if (!checkRateLimit(userId)) {
    await ctx.reply('⚠️ 请求过于频繁，请稍后再试（每分钟最多3次）');
    return;
  }
  
  // 匹配CA地址
  const caMatches = text.match(CA_REGEX);
  
  if (!caMatches || caMatches.length === 0) {
    // 没有匹配到CA地址，不回复（避免干扰正常聊天）
    return;
  }
  
  const ca = caMatches[0];
  
  try {
    // 发送"分析中"提示
    const loadingMsg = await ctx.reply('🔮 正在分析中，请稍候...');
    
    // 检查数据库中是否已有报告
    const db = await getDb();
    if (!db) {
      await ctx.reply('⚠️ 数据库连接失败，请稍后重试');
      await ctx.telegram.deleteMessage(ctx.chat.id, loadingMsg.message_id);
      return;
    }
    
    const existingReport = await db
      .select()
      .from(divinationCache)
      .where(eq(divinationCache.contractAddress, ca))
      .limit(1);
    
    let reportData;
    
    if (existingReport.length > 0) {
      // 使用缓存的报告
      reportData = existingReport[0];
      console.log(`[Telegram Bot] Using cached report for ${ca}`);
    } else {
      // 生成新报告（这里需要调用现有的生成逻辑）
      // 由于tRPC不能直接在这里调用，我们需要直接调用数据库逻辑
      await ctx.reply('⚠️ 该代币暂无分析报告，请先在网站上生成报告：https://luckyscan.com');
      await ctx.telegram.deleteMessage(ctx.chat.id, loadingMsg.message_id);
      return;
    }
    
    // 生成截图
    const screenshot = await generateReportScreenshot(ca);
    
    // 删除"分析中"提示
    await ctx.telegram.deleteMessage(ctx.chat.id, loadingMsg.message_id);
    
    // 以文档形式发送高清PNG（避免Telegram压缩）
    await ctx.replyWithDocument(
      { 
        source: screenshot,
        filename: `LuckyScan-${reportData.tokenName || ca.slice(0, 6)}-${Date.now()}.png`
      },
      {
        caption:
          `✨ ${reportData.tokenName || '代币'} 玄学分析报告\n\n` +
          `📊 综合评分：${reportData.finalScore}/100\n` +
          `🎯 评级：${reportData.rating}\n\n` +
          `🔗 查看详情：https://luckyscan.com/report/${ca}\n\n` +
          `💼 高清PNG格式，点击下载原图\n` +
          `⚠️ 免责声明：分析结果仅供参考，不构成投资建议`,
      }
    );
    
    console.log(`[Telegram Bot] Sent report for ${ca} to user ${userId}`);
  } catch (error) {
    console.error('[Telegram Bot] Error details:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      ca,
      userId
    });
    await ctx.reply('❌ 分析失败，请稍后重试');
  }
});

// 错误处理
bot.catch((err, ctx) => {
  console.error(`[Telegram Bot] Error for ${ctx.updateType}:`, err);
});

// Bot运行状态
let botRunning = false;

// 启动Bot
export function startBot() {
  if (botRunning) {
    console.warn('[Telegram Bot] Bot is already running, skipping launch');
    return;
  }
  
  bot.launch({
    dropPendingUpdates: true, // 清除旧的未处理消息，避免409冲突
  })
    .then(() => {
      botRunning = true;
      console.log('✅ Telegram Bot started successfully');
    })
    .catch((error) => {
      console.error('[Telegram Bot] Failed to launch:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      botRunning = false;
    });
  
  // 优雅退出
  process.once('SIGINT', () => {
    botRunning = false;
    bot.stop('SIGINT');
  });
  process.once('SIGTERM', () => {
    botRunning = false;
    bot.stop('SIGTERM');
  });
}
