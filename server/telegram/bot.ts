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
const SOLANA_CA_REGEX = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;
// EVM CA地址正则（0x开头的42个16进制字符）
const EVM_CA_REGEX = /\b0x[a-fA-F0-9]{40}\b/g;

// 检测地址类型并返回链名称
function detectChainType(address: string): 'solana' | 'ethereum' | null {
  if (/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return 'ethereum';
  }
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
    return 'solana';
  }
  return null;
}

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
    '🔹 Solana：7EYnhQoR9YM3N7UoZKRSJF...\n' +
    '🔹 EVM：0xf3d5b4c34ed623478cc...\n\n' +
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
    '• 支持Solana和EVM链（以太坊、BSC等）\n' +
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

// 处理文本消息（自动识别CA地址）
bot.on(message('text'), async (ctx) => {
  const userId = ctx.from.id;
  const text = ctx.message.text;
  
  // 频率限制检查
  if (!checkRateLimit(userId)) {
    await ctx.reply('⚠️ 请求过于频繁，请稍后再试（每分钟最多3次）');
    return;
  }
  
  // 提取CA地址（同时支持Solana和EVM）
  const solanaMatches = text.match(SOLANA_CA_REGEX);
  const evmMatches = text.match(EVM_CA_REGEX);
  
  let ca: string;
  let chainType: 'solana' | 'ethereum';
  
  if (evmMatches && evmMatches.length > 0) {
    ca = evmMatches[0];
    chainType = 'ethereum';
  } else if (solanaMatches && solanaMatches.length > 0) {
    ca = solanaMatches[0];
    chainType = 'solana';
  } else {
    await ctx.reply(
      '❌ 未识别到有效的合约地址（CA）\n\n' +
      '请发送完整的代币合约地址。\n\n' +
      '🔹 Solana示例：7EYnhQoR9YM3N7UoZKRSJF...\n' +
      '🔹 EVM示例：0xf3d5b4c34ed623478cc...'
    );
    return;
  }
  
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
      // 使用缓存的报告，增加查询次数
      const { incrementQueryCount } = await import('../db');
      await incrementQueryCount(ca);
      
      // 重新查询获取更新后的queryCount
      const updatedReport = await db
        .select()
        .from(divinationCache)
        .where(eq(divinationCache.contractAddress, ca))
        .limit(1);
      
      reportData = updatedReport[0];
      console.log(`[Telegram Bot] Using cached report for ${ca}, queryCount: ${reportData.queryCount}`);
    } else {
      // 生成新报告
      console.log(`[Telegram Bot] Generating new report for ${ca} on ${chainType}`);
      const newReport = await generateDivinationReport(ca, chainType);
      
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
      reportData.tokenName || 'Unknown Token',
      chainType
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

// Bot运行状态
let botRunning = false;
let webhookCheckInterval: NodeJS.Timeout | null = null;

// 检查Webhook状态并自动重连
async function checkAndRepairWebhook(expectedUrl: string) {
  try {
    const webhookInfo = await bot.telegram.getWebhookInfo();
    
    if (webhookInfo.url !== expectedUrl) {
      console.warn('[Telegram Bot] Webhook URL mismatch, repairing...');
      console.warn('[Telegram Bot] Expected:', expectedUrl);
      console.warn('[Telegram Bot] Current:', webhookInfo.url || '(not set)');
      
      await bot.telegram.setWebhook(expectedUrl, {
        drop_pending_updates: false, // 保留待处理的消息
      });
      
      console.log('[Telegram Bot] Webhook repaired successfully');
    }
    
    if (webhookInfo.last_error_date) {
      const errorDate = new Date(webhookInfo.last_error_date * 1000);
      console.warn('[Telegram Bot] Last webhook error:', {
        date: errorDate.toISOString(),
        message: webhookInfo.last_error_message,
      });
    }
  } catch (error) {
    console.error('[Telegram Bot] Failed to check webhook:', error);
  }
}

// 启动Bot（Webhook模式）
export async function startBot(webhookUrl: string) {
  if (botRunning) {
    console.warn('[Telegram Bot] Bot is already running, skipping setup');
    return;
  }
  
  try {
    console.log('[Telegram Bot] Setting up webhook...');
    console.log('[Telegram Bot] Webhook URL:', webhookUrl);
    
    // 设置Webhook
    await bot.telegram.setWebhook(webhookUrl, {
      drop_pending_updates: true, // 清除旧的未处理消息
    });
    
    // 验证Webhook设置
    const webhookInfo = await bot.telegram.getWebhookInfo();
    console.log('[Telegram Bot] Webhook info:', {
      url: webhookInfo.url,
      has_custom_certificate: webhookInfo.has_custom_certificate,
      pending_update_count: webhookInfo.pending_update_count,
      last_error_date: webhookInfo.last_error_date,
      last_error_message: webhookInfo.last_error_message,
    });
    
    botRunning = true;
    console.log('✅ [Telegram Bot] Webhook setup completed successfully');
    console.log('[Telegram Bot] Bot username:', bot.botInfo?.username || 'unknown');
    
    // 开发环境下启动健康检查（每5分钟）
    if (process.env.NODE_ENV !== 'production') {
      webhookCheckInterval = setInterval(() => {
        checkAndRepairWebhook(webhookUrl);
      }, 5 * 60 * 1000); // 5分钟
      console.log('[Telegram Bot] Webhook health check enabled (every 5 minutes)');
    }
    
  } catch (error) {
    botRunning = false;
    console.error('❌ [Telegram Bot] Failed to setup webhook:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined
    });
    throw error;
  }
}

// 停止Bot
export async function stopBot() {
  if (!botRunning) {
    return;
  }
  
  try {
    // 清理定时器
    if (webhookCheckInterval) {
      clearInterval(webhookCheckInterval);
      webhookCheckInterval = null;
    }
    
    // 在开发环境中不删除Webhook，避免频繁重启导致消息丢失
    // 在生产环境中才删除Webhook
    if (process.env.NODE_ENV === 'production') {
      console.log('[Telegram Bot] Removing webhook...');
      await bot.telegram.deleteWebhook({ drop_pending_updates: true });
      console.log('[Telegram Bot] Webhook removed successfully');
    } else {
      console.log('[Telegram Bot] Development mode: keeping webhook active');
    }
    botRunning = false;
  } catch (error) {
    console.error('[Telegram Bot] Failed to stop bot:', error);
  }
}

// 优雅关闭
process.once('SIGINT', () => {
  console.log('[Telegram Bot] Received SIGINT, cleaning up...');
  stopBot().then(() => process.exit(0));
});

process.once('SIGTERM', () => {
  console.log('[Telegram Bot] Received SIGTERM, cleaning up...');
  stopBot().then(() => process.exit(0));
});
