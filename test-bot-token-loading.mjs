import "dotenv/config";

console.log('=== 测试Bot Token加载功能 ===');
console.log('当前环境变量中的Token:', process.env.TELEGRAM_BOT_TOKEN?.substring(0, 20) + '...');

// 从数据库读取Bot Token并设置到环境变量
async function loadBotTokenFromDatabase() {
  console.log('🔍 [DEBUG] loadBotTokenFromDatabase 函数被调用了！');
  console.log('[Bot Token] === 开始加载Bot Token ===');
  try {
    console.log('[Bot Token] 导入数据库模块...');
    const { getDb } = await import('./server/db');
    const { systemConfig } = await import('./drizzle/schema');
    const { eq } = await import('drizzle-orm');
    
    console.log('[Bot Token] 获取数据库连接...');
    const db = await getDb();
    if (!db) {
      console.log('[Bot Token] 数据库未初始化，使用环境变量');
      return;
    }
    
    console.log('[Bot Token] 查询数据库中的Bot Token...');
    const result = await db.select().from(systemConfig).where(eq(systemConfig.configKey, 'telegram.bot_token')).limit(1);
    console.log('[Bot Token] 查询结果:', result.length, '条记录');
    
    if (result.length > 0 && result[0].configValue) {
      const oldToken = process.env.TELEGRAM_BOT_TOKEN?.substring(0, 20);
      const newToken = result[0].configValue.substring(0, 20);
      // 覆盖环境变量
      process.env.TELEGRAM_BOT_TOKEN = result[0].configValue;
      console.log('[Bot Token] ✅ 使用数据库中配置的 Bot Token');
      console.log('[Bot Token] 旧Token:', oldToken + '...');
      console.log('[Bot Token] 新Token:', newToken + '...');
    } else {
      console.log('[Bot Token] 数据库中未配置 Token，使用环境变量');
    }
  } catch (error) {
    console.error('[Bot Token] 读取数据库 Token 失败:', error);
    console.log('[Bot Token] 回退到环境变量');
  }
}

// 执行测试
await loadBotTokenFromDatabase();

console.log('\n=== 测试完成 ===');
console.log('最终环境变量中的Token:', process.env.TELEGRAM_BOT_TOKEN?.substring(0, 20) + '...');
