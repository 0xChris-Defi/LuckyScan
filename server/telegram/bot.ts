import { Telegraf } from 'telegraf';
import { message } from 'telegraf/filters';
import { generateReportScreenshot } from './screenshot';
import { generateTokenSummary } from './summary';
import { generateDivinationReport } from './divination';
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
      // 生成新报告
      console.log(`[Telegram Bot] Generating new report for ${ca}`);
      const newReport = await generateDivinationReport(ca);
      
      // 重新查询数据库获取完整的reportData
      const freshReport = await db
        .select()
        .from(divinationCache)
        .where(eq(divinationCache.contractAddress, ca))
        .limit(1);
      
      if (freshReport.length === 0) {
        throw new Error('生成报告后未能从数据库中获取');
      }
      
      reportData = freshReport[0];
      console.log(`[Telegram Bot] New report generated successfully for ${ca}`);
    }
    
    // 生成文字摘要
    const summary = await generateTokenSummary(
      ca,
      reportData.tokenSymbol || 'Unknown',
      reportData.tokenName || 'Unknown Token'
    );
    
    // 生成截图
    const screenshot = await generateReportScreenshot(ca);
    
    // 删除"分析中"提示
    await ctx.telegram.deleteMessage(ctx.chat.id, loadingMsg.message_id);
    
    // 以文档形式发送高清PNG（避免Telegram压缩），并附带文字摘要
    await ctx.replyWithDocument(
      { 
        source: screenshot,
        filename: `LuckyScan-${reportData.tokenSymbol || ca.slice(0, 6)}-${Date.now()}.png`
      },
      {
        caption: summary,
        parse_mode: 'Markdown', // 启用Markdown解析以支持加粗文本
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
let botInstance: Telegraf | null = null;

// 启动Bot
export async function startBot() {
  if (botRunning) {
    console.warn('[Telegram Bot] Bot is already running, skipping launch');
    return;
  }
  
  try {
    console.log('[Telegram Bot] Starting bot launch sequence...');
    
    // 先停止所有旧实例（如果存在）
    if (botInstance) {
      console.log('[Telegram Bot] Stopping old bot instance...');
      try {
        await botInstance.stop();
        console.log('[Telegram Bot] Old instance stopped');
      } catch (err) {
        console.warn('[Telegram Bot] Failed to stop old instance:', err);
      }
    }
    
    // 删除任何旧的webhook，确保使用polling模式
    console.log('[Telegram Bot] Deleting old webhook...');
    try {
      await bot.telegram.deleteWebhook({ drop_pending_updates: true });
      console.log('[Telegram Bot] Webhook deleted successfully');
    } catch (err) {
      console.warn('[Telegram Bot] Failed to delete webhook:', err);
    }
    
    // 启动新实例（添加30秒超时）
    console.log('[Telegram Bot] Launching new bot instance with dropPendingUpdates...');
    const launchPromise = bot.launch({
      dropPendingUpdates: true, // 清除旧的未处理消息，避免409冲突
    });
    
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Bot launch timeout after 30 seconds')), 30000);
    });
    
    await Promise.race([launchPromise, timeoutPromise]);
    
    botRunning = true;
    botInstance = bot;
    console.log('✅ [Telegram Bot] Bot started successfully and listening for messages');
    console.log('[Telegram Bot] Bot username:', bot.botInfo?.username || 'unknown');
    
  } catch (error) {
    botRunning = false;
    console.error('❌ [Telegram Bot] Failed to launch:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined
    });
    
    // 如果是409冲突，提供更详细的说明
    if (error instanceof Error && error.message.includes('409')) {
      console.error('[Telegram Bot] 409 Conflict detected - another bot instance may be running');
      console.error('[Telegram Bot] Please check for other running processes or wait 30 seconds');
    }
    
    throw error;
  }
  
  // 优雅退出
  process.once('SIGINT', () => {
    console.log('[Telegram Bot] Received SIGINT, stopping bot...');
    botRunning = false;
    bot.stop('SIGINT');
  });
  process.once('SIGTERM', () => {
    console.log('[Telegram Bot] Received SIGTERM, stopping bot...');
    botRunning = false;
    bot.stop('SIGTERM');
  });
}
