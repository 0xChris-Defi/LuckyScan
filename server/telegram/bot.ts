import { Telegraf } from 'telegraf';
import { message } from 'telegraf/filters';
import { generateReportScreenshot } from './screenshot';
import { generateTokenSummary } from './summary';
import { generateDivinationReport } from './divination';
import { validateContractAddress, getValidationErrorMessage } from '../../shared/addressValidator';
import { generateTarotReading, formatTarotMessage } from '../divination/tarotReading';
import { checkDivinationLimit, recordDivination, formatRemainingTime } from '../divination/rateLimiter';
import { getDb } from '../db';
import { divinationCache } from '../../drizzle/schema';
import { eq, desc, sql, gte } from 'drizzle-orm';
import { webhookStatus, webhookLogs, InsertWebhookLog } from '../../drizzle/schema';
import { notifyOwner } from '../_core/notification';
import { recordUserInteraction, recordGroupInteraction } from './userStats';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

console.log('🤖 [Bot Init] 当前使用的 Bot Token:', BOT_TOKEN?.substring(0, 20) + '...');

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

// 用户统计记录中间件（在webhook日志之前）
bot.use(async (ctx, next) => {
  // 先执行后续处理，然后根据是否响应来决定互动类型
  // 暂时先记录为普通消息，在具体处理函数中再记录有效互动
  await next();
  
  // 记录群组互动
  if (ctx.chat && (ctx.chat.type === 'group' || ctx.chat.type === 'supergroup' || ctx.chat.type === 'channel')) {
    await recordGroupInteraction(ctx);
  }
});

// Webhook日志记录中间件
bot.use(async (ctx, next) => {
  const startTime = Date.now();
  let status: 'success' | 'error' = 'success';
  let errorMessage: string | undefined;
  
  try {
    await next();
  } catch (error) {
    status = 'error';
    errorMessage = error instanceof Error ? error.message : String(error);
    throw error; // 继续抛出错误
  } finally {
    const responseTime = Date.now() - startTime;
    
    // 异步记录日志，不阻塞消息处理
    (async () => {
      try {
        const db = await getDb();
        if (!db) return;
        
        // 获取消息类型
        let messageType: string | undefined;
        if (ctx.message) messageType = 'message';
        else if (ctx.callbackQuery) messageType = 'callback_query';
        else if (ctx.inlineQuery) messageType = 'inline_query';
        else if (ctx.chosenInlineResult) messageType = 'chosen_inline_result';
        
        // 获取用户ID和群组ID
        const userId = ctx.from?.id?.toString();
        const chatId = ctx.chat?.id?.toString();
        
        const logEntry: InsertWebhookLog = {
          service: 'telegram',
          messageType,
          userId,
          chatId,
          status,
          errorMessage,
          responseTime,
        };
        
        await db.insert(webhookLogs).values(logEntry);
        
        // 自动清理：保留最近1000条日志
        await db.execute(sql`
          DELETE FROM webhook_logs 
          WHERE id NOT IN (
            SELECT id FROM webhook_logs 
            WHERE service = 'telegram' 
            ORDER BY created_at DESC 
            LIMIT 1000
          ) AND service = 'telegram'
        `);
      } catch (logError) {
        // 日志记录失败不影响主流程
        console.error('[Telegram Bot] Failed to log webhook request:', logError);
      }
    })();
  }
});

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
bot.command('start', async (ctx) => {
  // 记录为有效互动（Bot响应了命令）
  if (ctx.from) {
    await recordUserInteraction(ctx, 'effective');
  }
  const firstName = ctx.from.first_name || '朋友';
  ctx.reply(
    `✨ 欢迎使用 LuckyScan，${firstName}！\n\n` +
    '🔮 我能为您做什么？\n' +
    '• 📊 分析任意加密货币代币的运势\n' +
    '• 🎴 结合四种占卜方法生成综合评分\n' +
    '• 📈 提供详细的卦象解读和投资建议\n' +
    '• 🖼️ 生成精美的占卜报告截图\n\n' +
    '💡 使用方法：\n' +
    '直接发送代币的 CA 地址（合约地址）即可！\n\n' +
    '支持链：\n' +
    '• Solana（Base58格式）\n' +
    '• Ethereum / BSC / Polygon（0x格式）\n\n' +
    '⚡ 命令列表：\n' +
    '/start - 🚀 开始使用\n' +
    '/help - ❓ 查看使用帮助\n' +
    '/example - 📝 查看示例CA地址\n' +
    '/stats - 📊 查看我的查询统计\n' +
    '/about - ℹ️ 关于 LuckyScan\n\n' +
    '⚠️ 免责声明：\n' +
    '本 Bot 的分析仅供参考，不构成任何投资建议。请理性投资，风险自负。'
  );
});

// 帮助命令
bot.command('help', async (ctx) => {
  // 记录为有效互动
  if (ctx.from) {
    await recordUserInteraction(ctx, 'effective');
  }
  ctx.reply(
    '📖 详细使用帮助\n\n' +
    '🔍 如何使用？\n' +
    '1️⃣ 直接发送代币的 CA 地址（合约地址）\n' +
    '2️⃣ Bot 会自动识别并开始分析\n' +
    '3️⃣ 等待 20-30 秒生成报告\n' +
    '4️⃣ 收到包含占卜结果的高清截图\n\n' +
    '🎯 占卜方法：\n' +
    '• 🔮 六爷（权重 35%）\n' +
    '• 🌸 梅花易数（权重 25%）\n' +
    '• 🎴 塔罗牌（权重 20%）\n' +
    '• 🎲 占星骰子（权重 20%）\n\n' +
    '🏆 评价等级：\n' +
    '• 80-100：大吉 🌟\n' +
    '• 60-80：吉 ✨\n' +
    '• 40-60：中平 🔆\n' +
    '• 20-40：凶 ⚠️\n' +
    '• 0-20：大凶 ❌\n\n' +
    '⚡ 频率限制：\n' +
    '每分钟最多分析 3 个代币，请合理安排查询。\n\n' +
    '🔗 支持的区块链：\n' +
    '• Solana（Base58 格式，32-44 位）\n' +
    '• Ethereum / BSC / Polygon（0x 开头，42 位）\n\n' +
    '❓ 需要示例？请使用 /example 命令'
  );
});

// 示例命令
bot.command('example', async (ctx) => {
  // 记录为有效互动
  if (ctx.from) {
    await recordUserInteraction(ctx, 'effective');
  }
  ctx.reply(
    '📝 示例 CA 地址\n\n' +
    '🔹 Solana 链示例：\n' +
    '`Cm6fNnMk7NfzStP9CZpsQA2v3jjzbcYGAxdJySmHpump`\n' +
    '`DqmabHLJSi8PUUhyVqECgbjJKPvt1VnYEdHv44Zzpump`\n\n' +
    '🔹 EVM 链示例（Ethereum/BSC/Polygon）：\n' +
    '`0xe86a63653d798d916b37c04b919b0d2cc62a4444`\n' +
    '`0xf3d5b4c34ed623478cc5141861776e6cf7ae3a1e`\n\n' +
    '💡 小提示：\n' +
    '直接点击上方地址复制，然后发送给我即可开始分析！',
    { parse_mode: 'Markdown' }
  );
});

// 统计命令
bot.command('stats', async (ctx) => {
  // 记录为有效互动
  if (ctx.from) {
    await recordUserInteraction(ctx, 'effective');
  }
  const userId = ctx.from.id;
  try {
    const db = await getDb();
    if (!db) {
      ctx.reply('⚠️ 数据库连接不可用，请稍后再试。');
      return;
    }
    
    // 查询所有缓存记录，按创建时间降序
    const allQueries = await db.select({
      tokenSymbol: divinationCache.tokenSymbol,
      tokenName: divinationCache.tokenName,
      finalScore: divinationCache.finalScore,
      rating: divinationCache.rating,
      queryCount: divinationCache.queryCount,
      createdAt: divinationCache.createdAt,
    })
    .from(divinationCache)
    .orderBy(desc(divinationCache.createdAt))
    .limit(100);
    
    // 统计总查询次数（所有代币的queryCount之和）
    const totalQueries = allQueries.reduce((sum, q) => sum + (q.queryCount || 0), 0);
    
    // 统计最近查询的代币（最多5个）
    const recentTokens = allQueries
      .slice(0, 5)
      .map((q) => {
        const symbol = q.tokenSymbol || q.tokenName || 'Unknown';
        const score = q.finalScore ?? 0;
        const rating = q.rating || '未评级';
        return `• ${symbol} (${score}分 - ${rating})`;
      })
      .join('\n');
    
    ctx.reply(
      `📊 您的查询统计\n\n` +
      `🔢 总查询次数：${totalQueries} 次\n\n` +
      `🕒 最近查询：\n${recentTokens || '还没有查询记录'}\n\n` +
      `💡 小提示：\n` +
      `您可以在网页版查看完整的历史记录和收藏列表！`
    );
  } catch (error) {
    console.error('[Telegram Bot] Failed to fetch user stats:', error);
    ctx.reply(
      '⚠️ 获取统计数据失败，请稍后再试。'
    );
  }
});

// 关于命令
bot.command('about', async (ctx) => {
  // 记录为有效互动
  if (ctx.from) {
    await recordUserInteraction(ctx, 'effective');
  }
  ctx.reply(
    '✨ LuckyScan - 加密货币玄学分析平台\n\n' +
    '🔮 关于我们：\n' +
    '结合六爷、梅花易数、塔罗牌、占星骰子等传统占卜方法与现代数据分析，为您的加密投资提供多维度的玄学视角。\n\n' +
    '🏆 核心功能：\n' +
    '• 四种占卜方法加权评分\n' +
    '• 智能识别 Solana & EVM 链\n' +
    '• 高清占卜报告截图\n' +
    '• 历史查询记录与收藏\n\n' +
    '🌐 网页版：https://luckyscan.ai\n\n' +
    '⚠️ 免责声明：\n' +
    '本平台的分析仅供参考，不构成任何投资建议。占卜结果基于传统方法和算法，不代表真实的市场走势。使用本平台进行的任何投资决策所产生的后果，用户需自行承担。\n\n' +
    '🚀 Powered by https://x.com/Chris_Defi'
  );
});

// 热门代币排行榜命令的辅助函数
async function getTopTokens(timeRange: 'day' | 'week' | 'month' | 'all') {
  const db = await getDb();
  if (!db) return null;
  
  // 计算时间范围
  let timeFilter;
  const now = new Date();
  
  switch (timeRange) {
    case 'day':
      timeFilter = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case 'week':
      timeFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'month':
      timeFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case 'all':
    default:
      timeFilter = null;
      break;
  }
  
  // 构建查询
  let query = db.select({
    tokenSymbol: divinationCache.tokenSymbol,
    tokenName: divinationCache.tokenName,
    finalScore: divinationCache.finalScore,
    rating: divinationCache.rating,
    queryCount: divinationCache.queryCount,
  })
  .from(divinationCache);
  
  // 添加时间过滤
  if (timeFilter) {
    query = query.where(gte(divinationCache.createdAt, timeFilter)) as any;
  }
  
  const topTokens = await query
    .orderBy(desc(divinationCache.queryCount))
    .limit(10);
  
  return topTokens;
}

function formatTopTokensMessage(tokens: any[], timeRange: 'day' | 'week' | 'month' | 'all') {
  const rankEmojis = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
  
  const tokenList = tokens
    .map((token, index) => {
      const symbol = token.tokenSymbol || token.tokenName || 'Unknown';
      const score = token.finalScore ?? 0;
      const rating = token.rating || '未评级';
      const count = token.queryCount || 0;
      return `${rankEmojis[index]} ${symbol}\n   📊 ${score}分 (${rating}) | 🔥 ${count}次查询`;
    })
    .join('\n\n');
  
  // 根据时间范围生成标题
  const titles = {
    day: '🏆 热门代币排行榜（日榜）',
    week: '🏆 热门代币排行榜（周榜）',
    month: '🏆 热门代币排行榜（月榜）',
    all: '🏆 热门代币排行榜（总榜）',
  };
  
  const timeRangeText = {
    day: '最近24小时',
    week: '最近7天',
    month: '最近30天',
    all: '全部时间',
  };
  
  return (
    `${titles[timeRange]}\n\n` +
    tokenList +
    `\n\n💡 数据范围：${timeRangeText[timeRange]}`
  );
}

function getTopTokensKeyboard(currentRange: 'day' | 'week' | 'month' | 'all') {
  return {
    inline_keyboard: [
      [
        { text: currentRange === 'day' ? '✅ 日榜' : '📅 日榜', callback_data: 'top_day' },
        { text: currentRange === 'week' ? '✅ 周榜' : '📅 周榜', callback_data: 'top_week' },
      ],
      [
        { text: currentRange === 'month' ? '✅ 月榜' : '📅 月榜', callback_data: 'top_month' },
        { text: currentRange === 'all' ? '✅ 总榜' : '📅 总榜', callback_data: 'top_all' },
      ],
    ],
  };
}

bot.command('top', async (ctx) => {
  // 记录为有效互动
  if (ctx.from) {
    await recordUserInteraction(ctx, 'effective');
  }
  try {
    const topTokens = await getTopTokens('all');
    
    if (!topTokens) {
      ctx.reply('⚠️ 数据库连接不可用，请稍后再试。');
      return;
    }
    
    if (topTokens.length === 0) {
      ctx.reply('📊 暂无热门代币数据，快来查询第一个代币吧！');
      return;
    }
    
    const message = formatTopTokensMessage(topTokens, 'all');
    const keyboard = getTopTokensKeyboard('all');
    
    ctx.reply(message, { reply_markup: keyboard });
  } catch (error) {
    console.error('[Telegram Bot] Failed to fetch top tokens:', error);
    ctx.reply('⚠️ 获取排行榜失败，请稍后再试。');
  }
});

// 处理排行榜时间范围切换
bot.on('callback_query', async (ctx) => {
  // 检查是否是DataCallbackQuery类型
  if (!('data' in ctx.callbackQuery)) {
    return;
  }
  
  const data = ctx.callbackQuery.data;
  
  if (!data || !data.startsWith('top_')) {
    return;
  }
  
  const timeRange = data.replace('top_', '') as 'day' | 'week' | 'month' | 'all';
  
  try {
    const topTokens = await getTopTokens(timeRange);
    
    if (!topTokens) {
      await ctx.answerCbQuery('⚠️ 数据库连接不可用');
      return;
    }
    
    if (topTokens.length === 0) {
      await ctx.answerCbQuery(`📊 该时间范围内暂无数据`);
      return;
    }
    
    const message = formatTopTokensMessage(topTokens, timeRange);
    const keyboard = getTopTokensKeyboard(timeRange);
    
    // 编辑原消息
    await ctx.editMessageText(message, { reply_markup: keyboard });
    await ctx.answerCbQuery();
  } catch (error) {
    console.error('[Telegram Bot] Failed to update top tokens:', error);
    await ctx.answerCbQuery('⚠️ 获取排行榜失败');
  }
});

// 内联模式处理器
bot.on('inline_query', async (ctx) => {
  const query = ctx.inlineQuery.query.trim().toLowerCase();
  const username = ctx.from.username || ctx.from.first_name || 'User';
  const userId = ctx.from.id;
  
  // 识别塔罗占卜关键词
  if (query === '' || query === 'tarot' || query === '塔罗' || query === '占卜' || query === 'fortune') {
    // 检查频率限制
    const { allowed, remainingTime } = checkDivinationLimit(userId);
    
    if (!allowed) {
      const timeText = formatRemainingTime(remainingTime!);
      await ctx.answerInlineQuery([
        {
          type: 'article' as const,
          id: 'rate_limit',
          title: '⚠️ 占卜次数已用完',
          description: `请${timeText}后再试`,
          input_message_content: {
            message_text: `⚠️ 占卜次数已用完\n\n为防止滥用，每位用户每小时最多可进行5次占卜。\n\n请${timeText}后再试，或者尝试分析代币CA地址。`,
          },
        }
      ], {
        cache_time: 10, // 限制提示缓存10秒
      });
      return;
    }
    
    // 记录占卜
    recordDivination(userId);
    
    // 生成塔罗占卜结果
    const reading = generateTarotReading(username);
    const messageText = formatTarotMessage(reading);
    
    await ctx.answerInlineQuery([
      {
        type: 'article' as const,
        id: `tarot_${Date.now()}`,
        title: '🔮 抽塔罗牌占卜',
        description: '点击获取今日运势',
        input_message_content: {
          message_text: messageText,
        },
        reply_markup: {
          inline_keyboard: [[
            { text: '🔮 立即占卜', switch_inline_query_current_chat: 'tarot' },
            { text: '📤 转发', switch_inline_query: 'tarot' }
          ]]
        }
      },
      {
        type: 'article' as const,
        id: 'ca_help',
        title: '🪙 分析代币CA地址',
        description: '输入代币合约地址进行占卜分析',
        input_message_content: {
          message_text: '请输入代币的CA地址进行占卜分析\n\n支持链：\n• Solana（32-44位Base58字符）\n• Ethereum/BSC/Polygon（0x开头的40位16进制字符）',
        },
      }
    ], {
      cache_time: 0, // 不缓存结果，每次都是新的占卜
    });
    return;
  }
  
  // 识别CA地址
  const solanaMatches = query.match(SOLANA_CA_REGEX);
  const evmMatches = query.match(EVM_CA_REGEX);
  
  const results: any[] = [];
  
  // 处理Solana地址
  if (solanaMatches && solanaMatches.length > 0) {
    for (const ca of solanaMatches.slice(0, 3)) { // 最多返回3个结果
      results.push({
        type: 'article' as const,
        id: `solana-${ca}`,
        title: `🔮 分析 Solana 代币`,
        description: ca,
        input_message_content: {
          message_text: `正在为您分析 Solana 代币...\n\nCA: ${ca}\n\n请稍候，占卜报告生成中...`,
        },
      });
    }
  }
  
  // 处理EVM地址
  if (evmMatches && evmMatches.length > 0) {
    for (const ca of evmMatches.slice(0, 3)) {
      results.push({
        type: 'article' as const,
        id: `evm-${ca}`,
        title: `🔮 分析 EVM 链代币`,
        description: ca,
        input_message_content: {
          message_text: `正在为您分析 EVM 链代币...\n\nCA: ${ca}\n\n请稍候，占卜报告生成中...`,
        },
      });
    }
  }
  
  // 如果没有识别到CA地址，返回错误提示
  if (results.length === 0) {
    results.push({
      type: 'article' as const,
      id: 'invalid',
      title: '❌ 未识别到有效的CA地址',
      description: '请输入正确的Solana或EVM链代币合约地址',
      input_message_content: {
        message_text: '❌ 未识别到有效的CA地址\n\n请输入正确的代币合约地址：\n• Solana: 32-44位Base58字符\n• EVM链: 0x开头的40位16进制字符',
      },
    });
  }
  
  await ctx.answerInlineQuery(results, {
    cache_time: 0, // 不缓存结果
  });
});

// 处理内联查询选择结果（触发实际分析）
bot.on('chosen_inline_result', async (ctx) => {
  const resultId = ctx.chosenInlineResult.result_id;
  const query = ctx.chosenInlineResult.query;
  
  // 提取CA地址
  const solanaMatches = query.match(SOLANA_CA_REGEX);
  const evmMatches = query.match(EVM_CA_REGEX);
  
  let ca = '';
  let chain = '';
  
  if (resultId.startsWith('solana-') && solanaMatches) {
    ca = solanaMatches[0];
    chain = 'solana';
  } else if (resultId.startsWith('evm-') && evmMatches) {
    ca = evmMatches[0];
    chain = 'evm';
  }
  
  if (!ca) {
    console.log('[Telegram Bot] No CA found in chosen inline result');
    return;
  }
  
  console.log(`[Telegram Bot] Inline query chosen: ${ca} on ${chain}`);
  
  // 注意：chosen_inline_result 事件无法直接回复消息给用户
  // 用户会在聊天中看到 input_message_content 的内容
  // 实际的分析需要用户在私聊中发送CA地址触发
});

// 处理文本消息（自动识别CA地址）
bot.on(message('text'), async (ctx) => {
  const userId = ctx.from.id;
  const text = ctx.message.text;
  const chatType = ctx.chat.type;
  const isPrivateChat = chatType === 'private';
  
  // 频率限制检查
  if (!checkRateLimit(userId)) {
    if (isPrivateChat) {
      await ctx.reply('⚠️ 请求过于频繁，请稍后再试（每分钟最多3次）');
    }
    return;
  }
  
  // 提取CA地址（同时支持Solana和EVM）
  // 先尝试使用正则表达式提取可能的地址
  const solanaMatches = text.match(SOLANA_CA_REGEX);
  const evmMatches = text.match(EVM_CA_REGEX);
  
  let ca: string | undefined;
  let chainType: 'solana' | 'ethereum' | undefined;
  let validationError: string | undefined;
  
  // 优先验证EVM地址
  if (evmMatches && evmMatches.length > 0) {
    const validationResult = validateContractAddress(evmMatches[0]);
    if (validationResult.isValid) {
      ca = evmMatches[0];
      chainType = 'ethereum';
    } else {
      validationError = getValidationErrorMessage(validationResult);
    }
  } 
  // 再验证Solana地址
  else if (solanaMatches && solanaMatches.length > 0) {
    const validationResult = validateContractAddress(solanaMatches[0]);
    if (validationResult.isValid) {
      ca = solanaMatches[0];
      chainType = 'solana';
    } else {
      validationError = getValidationErrorMessage(validationResult);
    }
  }
  
  // 群聊模式：只响应包含CA地址的消息
  if (!isPrivateChat) {
    if (!ca || !chainType) {
      return;
    }
  } else {
    // 私聊模式：支持占卜关键词和CA地址
    if (!ca || !chainType) {
      const lowerText = text.trim().toLowerCase();
      const tarotKeywords = ['tarot', '塔罗', '塔罗牌', '占卜', 'fortune'];
      
      if (tarotKeywords.includes(lowerText)) {
        await ctx.reply(
          '🎴 请使用内联模式进行塔罗占卜！\n\n' +
          '在任意聊天中输入：\n' +
          '`@LuckyScan_TG_bot tarot`\n\n' +
          '然后点击占卜结果即可发送。',
          {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [
                [
                  { text: '🎲 立即占卜', switch_inline_query_current_chat: 'tarot' },
                ],
              ],
            },
          }
        );
        return;
      }
      
      // 如果有验证错误，显示详细错误信息
      if (validationError) {
        await ctx.reply(
          `❌ ${validationError}\n\n` +
          '支持的地址格式：\n' +
          '• Solana: Base58编码，32-44字符\n' +
          '• Ethereum: 0x开头 + 40个十六进制字符\n\n' +
          '🔹 Solana示例：7EYnhQoR9YM3N7UoZKRSJF...\n' +
          '🔹 EVM示例：0xf3d5b4c34ed623478cc...\n\n' +
          '🎴 塔罗占卜：输入 @LuckyScan_TG_bot tarot'
        );
      } else {
        await ctx.reply(
          '❌ 未识别到有效的合约地址（CA）\n\n' +
          '请发送完整的代币合约地址。\n\n' +
          '🔹 Solana示例：7EYnhQoR9YM3N7UoZKRSJF...\n' +
          '🔹 EVM示例：0xf3d5b4c34ed623478cc...\n\n' +
          '🎴 塔罗占卜：输入 @LuckyScan_TG_bot tarot'
        );
      }
      return;
    }
  }
  
  try {
    // 记录为查询类型的互动（有效且是查询）
    if (ctx.from) {
      await recordUserInteraction(ctx, 'query');
    }
    
    // 统一转换为小写，避免大小写敏感问题
    const normalizedCA = ca.toLowerCase();
    
    // 发送“分析中”提示
    const loadingMsg = await ctx.reply('🔮 正在分析中，请稍候...');
    
    // 检查数据库中是否已有报告（使用小写地址查询）
    const db = await getDb();
    if (!db) {
      await ctx.reply('⚠️ 数据库连接失败，请稍后重试');
      await ctx.telegram.deleteMessage(ctx.chat.id, loadingMsg.message_id);
      return;
    }
    
    const existingReport = await db
      .select()
      .from(divinationCache)
      .where(eq(divinationCache.contractAddress, normalizedCA))
      .limit(1);
    
    let reportData;
    
    if (existingReport.length > 0) {
      // 使用缓存的报告，增加查询次数
      const { incrementQueryCount } = await import('../db');
      await incrementQueryCount(normalizedCA);
      
      // 重新查询获取更新后的queryCount
      const updatedReport = await db
        .select()
        .from(divinationCache)
        .where(eq(divinationCache.contractAddress, normalizedCA))
        .limit(1);
      
      reportData = updatedReport[0];
      console.log(`[Telegram Bot] Using cached report for ${normalizedCA}, queryCount: ${reportData.queryCount}`);
    } else {
      // 生成新报告（generateDivinationReport内部会转换为小写）
      console.log(`[Telegram Bot] Generating new report for ${normalizedCA} on ${chainType}`);
      const newReport = await generateDivinationReport(ca, chainType);
      
      // 重新查询数据库获取完整的reportData
      const freshReport = await db
        .select()
        .from(divinationCache)
        .where(eq(divinationCache.contractAddress, normalizedCA))
        .limit(1);
      
      if (freshReport.length === 0) {
        throw new Error('生成报告后未能从数据库中获取');
      }
      
      reportData = freshReport[0];
      console.log(`[Telegram Bot] New report generated successfully for ${normalizedCA}`);
    }
    
    // 生成文字摘要（使用小写地址）
    const summary = await generateTokenSummary(
      normalizedCA,
      reportData.tokenSymbol || 'Unknown',
      reportData.tokenName || 'Unknown Token',
      chainType
    );
    
    // 删除“分析中”提示
    await ctx.telegram.deleteMessage(ctx.chat.id, loadingMsg.message_id);
    
    // 尝试生成截图，失败时降级为发送网页链接
    try {
      const screenshot = await generateReportScreenshot(ca);
      
      // 以文档形式发送高清PNG（避免Telegram压缩），并附带文字摘要
      await ctx.replyWithDocument(
        { 
          source: screenshot,
          filename: `LuckyScan-${reportData.tokenSymbol || ca.slice(0, 6)}-${Date.now()}.png`
        },
        {
          caption: summary,
          parse_mode: 'Markdown',
        }
      );
      
      console.log(`[Telegram Bot] Sent screenshot for ${ca} to user ${userId}`);
    } catch (screenshotError) {
      console.warn('[Telegram Bot] Screenshot generation failed, falling back to web link:', {
        error: screenshotError instanceof Error ? screenshotError.message : String(screenshotError),
        ca
      });
      
      // 降级方案：发送网页链接
      const reportUrl = `${process.env.PUBLIC_DOMAIN}/report/${normalizedCA}`;
      const fallbackMessage = `${summary}\n\n🔗 查看完整报告：\n${reportUrl}`;
      
      await ctx.reply(fallbackMessage, {
        parse_mode: 'Markdown',
      });
      
      console.log(`[Telegram Bot] Sent web link for ${ca} to user ${userId}`);
    }
    
    console.log(`[Telegram Bot] Sent report for ${ca} to user ${userId}`);
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    console.error('[Telegram Bot] Error details:', {
      message: errorMsg,
      stack: errorStack,
      ca,
      userId,
      chain: chainType,
      env: process.env.NODE_ENV,
      domain: process.env.PUBLIC_DOMAIN
    });
    
    // 发送详细错误信息给用户（方便调试）
    const detailedError = `❌ 分析失败\n\n🐞 错误信息：\n${errorMsg}\n\n📍 详细信息：\n- CA: ${ca}\n- Chain: ${chainType}\n- Env: ${process.env.NODE_ENV || 'unknown'}\n- Domain: ${process.env.PUBLIC_DOMAIN || 'unknown'}\n\n请将此截图发送给开发者`;
    
    await ctx.reply(detailedError);
  }
});

// Bot运行状态
let botRunning = false;
let webhookCheckInterval: NodeJS.Timeout | null = null;
let startupCheckInterval: NodeJS.Timeout | null = null;
let retryCount = 0;
const MAX_RETRY_COUNT = 5;
const BASE_RETRY_DELAY = 1000; // 1秒

// 指数退避计算
function getRetryDelay(count: number): number {
  return Math.min(BASE_RETRY_DELAY * Math.pow(2, count), 30000); // 最长30秒
}

// 带重试的Webhook修复
async function repairWebhookWithRetry(expectedUrl: string, attempt: number = 0): Promise<void> {
  try {
    await bot.telegram.setWebhook(expectedUrl, {
      drop_pending_updates: false,
    });
    
    console.log(`✅ [Telegram Bot] Webhook repaired successfully (attempt ${attempt + 1})`);
    retryCount = 0; // 重置重试计数
    
    // 更新数据库状态
    const db = await getDb();
    if (db) {
      await db.insert(webhookStatus).values({
        service: 'telegram',
        webhookUrl: expectedUrl,
        isActive: true,
        lastCheckAt: new Date(),
        lastSuccessAt: new Date(),
        errorCount: 0,
      }).onDuplicateKeyUpdate({
        set: {
          isActive: true,
          lastSuccessAt: new Date(),
          lastCheckAt: new Date(),
          errorCount: 0,
          updatedAt: new Date(),
        }
      });
    }
      
  } catch (error) {
    retryCount++;
    
    if (retryCount < MAX_RETRY_COUNT) {
      const delay = getRetryDelay(retryCount);
      console.warn(`[Telegram Bot] Repair failed (attempt ${retryCount}), retrying in ${delay}ms...`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
      return repairWebhookWithRetry(expectedUrl, retryCount);
    } else {
      console.error(`❌ [Telegram Bot] Repair failed after ${MAX_RETRY_COUNT} attempts`);
      
      // 发送告警
      try {
        await notifyOwner({
          title: '🚨 Telegram Webhook修复失败',
          content: `尝试${MAX_RETRY_COUNT}次后仍然失败\n错误信息：${error instanceof Error ? error.message : String(error)}`
        });
      } catch (notifyError) {
        console.error('[Telegram Bot] Failed to send notification:', notifyError);
      }
      
      throw error;
    }
  }
}

// 检查Webhook状态并自动重连
async function checkAndRepairWebhook(expectedUrl: string) {
  try {
    const webhookInfo = await bot.telegram.getWebhookInfo();
    const db = await getDb();
    
    // 优先使用数据库中的configured_url
    let actualExpectedUrl = expectedUrl;
    if (db) {
      const [status] = await db.select().from(webhookStatus).where(eq(webhookStatus.service, 'telegram')).limit(1);
      if (status?.configuredUrl) {
        actualExpectedUrl = status.configuredUrl + '/api/telegram/webhook';
        console.log('[Telegram Bot] Using configured URL from database:', actualExpectedUrl);
      }
    }
    
    const isActive = webhookInfo.url === actualExpectedUrl;
    const lastErrorAt = webhookInfo.last_error_date ? new Date(webhookInfo.last_error_date * 1000) : null;
    
    // 更新数据库状态
    if (db) {
      // 先查询当前状态
      const currentStatus = await db.select().from(webhookStatus).where(eq(webhookStatus.service, 'telegram')).limit(1);
      const currentErrorCount = currentStatus[0]?.errorCount || 0;
      
      // 计算新的错误计数
      let newErrorCount = currentErrorCount;
      if (lastErrorAt) {
        const hoursSinceError = (Date.now() - lastErrorAt.getTime()) / (1000 * 60 * 60);
        if (hoursSinceError < 1) {
          newErrorCount = currentErrorCount + 1;
        } else {
          newErrorCount = 0;
        }
      } else {
        newErrorCount = 0;
      }
      
      await db.insert(webhookStatus).values({
        service: 'telegram',
        webhookUrl: actualExpectedUrl,
        isActive,
        lastCheckAt: new Date(),
        lastSuccessAt: isActive ? new Date() : currentStatus[0]?.lastSuccessAt || null,
        lastErrorAt,
        errorCount: newErrorCount,
        lastErrorMessage: webhookInfo.last_error_message || null,
      }).onDuplicateKeyUpdate({
        set: {
          webhookUrl: actualExpectedUrl,
          isActive,
          lastCheckAt: new Date(),
          lastSuccessAt: isActive ? new Date() : currentStatus[0]?.lastSuccessAt || null,
          lastErrorAt,
          errorCount: newErrorCount,
          lastErrorMessage: webhookInfo.last_error_message || null,
          updatedAt: new Date(),
        }
      });
      
      // 错误次数超过3次，发送告警
      if (newErrorCount >= 3 && newErrorCount > currentErrorCount) {
        try {
          await notifyOwner({
            title: '⚠️ Telegram Webhook异常',
            content: `Webhook连续错误${newErrorCount}次\n最后错误：${webhookInfo.last_error_message || '未知'}\n错误时间：${lastErrorAt?.toISOString() || '未知'}`
          });
        } catch (notifyError) {
          console.error('[Telegram Bot] Failed to send notification:', notifyError);
        }
      }
    }
    
    // Webhook URL不匹配，检查是否需要修复
    if (!isActive) {
      console.warn('[Telegram Bot] Webhook URL mismatch detected');
      console.warn('[Telegram Bot] Expected:', actualExpectedUrl);
      console.warn('[Telegram Bot] Current:', webhookInfo.url || '(not set)');
      
      // 检查配置是否锁定
      if (db) {
        const [status] = await db.select().from(webhookStatus).where(eq(webhookStatus.service, 'telegram')).limit(1);
        
        if (status?.configLocked) {
          console.warn('[Telegram Bot] Config is locked, skipping auto-repair. Please fix manually in Admin panel.');
          // 发送告警通知
          try {
            await notifyOwner({
              title: '⚠️ Telegram Webhook URL不匹配',
              content: `配置已锁定，未自动修复\n\n期望URL: ${actualExpectedUrl}\n当前URL: ${webhookInfo.url || '(未设置)'}\n\n请在Admin后台手动修复`
            });
          } catch (notifyError) {
            console.error('[Telegram Bot] Failed to send notification:', notifyError);
          }
          return; // 锁定状态，不自动修复
        }
        
        // 如果有configured_url，也不自动修复（手动配置模式）
        if (status?.configuredUrl) {
          console.warn('[Telegram Bot] Manual config mode detected, skipping auto-repair. Please fix manually in Admin panel.');
          // 发送告警通知
          try {
            await notifyOwner({
              title: '⚠️ Telegram Webhook URL不匹配',
              content: `手动配置模式，未自动修复\n\n期望URL: ${actualExpectedUrl}\n当前URL: ${webhookInfo.url || '(未设置)'}\n\n请在Admin后台手动修复`
            });
          } catch (notifyError) {
            console.error('[Telegram Bot] Failed to send notification:', notifyError);
          }
          return; // 手动配置模式，不自动修复
        }
      }
      
      // 只有在环境变量模式且未锁定时才自动修复
      console.log('[Telegram Bot] Attempting auto-repair (env var mode)...');
      await repairWebhookWithRetry(actualExpectedUrl);
    }
    
    // 检查是否有错误
    if (webhookInfo.last_error_date) {
      const errorDate = new Date(webhookInfo.last_error_date * 1000);
      console.warn('[Telegram Bot] Last webhook error:', {
        date: errorDate.toISOString(),
        message: webhookInfo.last_error_message,
      });
    }
  } catch (error) {
    console.error('[Telegram Bot] Health check failed:', error);
    // 健康检查失败，不进行修复（避免无限循环）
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
    
    // 生产环境和开发环境都启用健康检查（1分钟间隔）
    webhookCheckInterval = setInterval(() => {
      checkAndRepairWebhook(webhookUrl);
    }, 60 * 1000); // 1分钟
    console.log('[Telegram Bot] Webhook health check enabled (every 1 minute)');
    
    // 立即执行一次健康检查
    setTimeout(() => checkAndRepairWebhook(webhookUrl), 5000); // 5秒后检查
    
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

// 定期检查Bot是否在运行，如果未运行则尝试启动
function enableStartupCheck() {
  if (startupCheckInterval) {
    return; // 已启用
  }
  
  startupCheckInterval = setInterval(async () => {
    if (!botRunning) {
      console.warn('[Telegram Bot] Bot is not running, attempting to start...');
      
      let success = false;
      let errorMessage = null;
      
      try {
        const db = await getDb();
        let webhookBaseUrl = process.env.PUBLIC_DOMAIN;
        
        if (db) {
          const [status] = await db.select()
            .from(webhookStatus)
            .where(eq(webhookStatus.service, 'telegram'))
            .limit(1);
          
          if (status?.configuredUrl) {
            webhookBaseUrl = status.configuredUrl;
          }
        }
        
        if (webhookBaseUrl) {
          const webhookUrl = `${webhookBaseUrl}/api/telegram/webhook`;
          await startBot(webhookUrl);
          success = true;
          console.log('✅ [Telegram Bot] Bot started successfully via startup check');
          
          // 记录重启历史
          if (db) {
            const { botRestartHistory } = await import('../../drizzle/schema');
            await db.insert(botRestartHistory).values({
              service: 'telegram',
              reason: 'auto_startup_check',
              operator: 'system',
              success: true,
              errorMessage: null,
            });
          }
          
          // 发送通知
          try {
            await notifyOwner({
              title: '✅ Telegram Bot自动启动成功',
              content: `Bot检测到未运行状态，已自动重启\n\nWebhook URL: ${webhookUrl}\n时间: ${new Date().toLocaleString('zh-CN')}`
            });
          } catch (notifyError) {
            console.error('[Telegram Bot] Failed to send notification:', notifyError);
          }
        } else {
          errorMessage = 'No webhook URL available';
          console.error('[Telegram Bot] No webhook URL available for startup check');
        }
      } catch (error: any) {
        success = false;
        errorMessage = error.message;
        console.error('[Telegram Bot] Failed to start bot via startup check:', error);
        
        // 记录失败的重启尝试
        try {
          const db = await getDb();
          if (db) {
            const { botRestartHistory } = await import('../../drizzle/schema');
            await db.insert(botRestartHistory).values({
              service: 'telegram',
              reason: 'auto_startup_check',
              operator: 'system',
              success: false,
              errorMessage,
            });
          }
        } catch (dbError) {
          console.error('[Telegram Bot] Failed to record restart history:', dbError);
        }
      }
    }
  }, 5 * 60 * 1000); // 每5分钟检查一次
  
  console.log('[Telegram Bot] Startup check enabled (every 5 minutes)');
}

// 导出启动检查函数
export { enableStartupCheck };

// 导出Bot运行状态的getter函数
export function isBotRunning() {
  return botRunning;
}
