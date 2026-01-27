import { bot } from './bot';
import { getDb } from '../db';
import { webhookStatus, botRestartHistory } from '../../drizzle/schema';
import { eq } from 'drizzle-orm';
import { notifyOwner } from '../_core/notification';

/**
 * 自动重启配置
 */
export interface AutoRestartConfig {
  enabled: boolean;
  checkInterval: number; // 秒
  maxRetries: number;
  errorThreshold: number;
}

/**
 * 自动重启状态
 */
export interface AutoRestartStatus {
  lastRestartAt: Date | null;
  restartCount: number;
  consecutiveFailures: number;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: AutoRestartConfig = {
  enabled: false,
  checkInterval: 60, // 60秒
  maxRetries: 3,
  errorThreshold: 3,
};

let healthCheckInterval: NodeJS.Timeout | null = null;
let currentConfig: AutoRestartConfig = { ...DEFAULT_CONFIG };

/**
 * 从数据库加载配置
 */
export async function loadAutoRestartConfig(): Promise<AutoRestartConfig> {
  try {
    const db = await getDb();
    if (!db) {
      console.warn('[AutoRestart] Database not available, using default config');
      return { ...DEFAULT_CONFIG };
    }

    const [status] = await db
      .select()
      .from(webhookStatus)
      .where(eq(webhookStatus.service, 'telegram'))
      .limit(1);

    if (!status) {
      console.warn('[AutoRestart] No webhook status found, using default config');
      return { ...DEFAULT_CONFIG };
    }

    // 从数据库读取配置
    const config: AutoRestartConfig = {
      enabled: status.autoRestartEnabled || false,
      checkInterval: DEFAULT_CONFIG.checkInterval,
      maxRetries: DEFAULT_CONFIG.maxRetries,
      errorThreshold: DEFAULT_CONFIG.errorThreshold,
    };

    console.log('[AutoRestart] Config loaded:', config);
    return config;
  } catch (error) {
    console.error('[AutoRestart] Failed to load config:', error);
    return { ...DEFAULT_CONFIG };
  }
}

/**
 * 保存配置到数据库
 */
export async function saveAutoRestartConfig(config: Partial<AutoRestartConfig>): Promise<void> {
  try {
    const db = await getDb();
    if (!db) {
      throw new Error('Database not available');
    }

    const updates: any = {};
    if (config.enabled !== undefined) {
      updates.autoRestartEnabled = config.enabled;
    }

    await db
      .update(webhookStatus)
      .set(updates)
      .where(eq(webhookStatus.service, 'telegram'));

    console.log('[AutoRestart] Config saved:', config);

    // 重新加载配置并重启健康检查
    currentConfig = await loadAutoRestartConfig();
    await restartHealthCheck();
  } catch (error) {
    console.error('[AutoRestart] Failed to save config:', error);
    throw error;
  }
}

/**
 * 获取当前状态
 */
export async function getAutoRestartStatus(): Promise<AutoRestartStatus> {
  try {
    const db = await getDb();
    if (!db) {
      return {
        lastRestartAt: null,
        restartCount: 0,
        consecutiveFailures: 0,
      };
    }

    const [status] = await db
      .select()
      .from(webhookStatus)
      .where(eq(webhookStatus.service, 'telegram'))
      .limit(1);

    if (!status) {
      return {
        lastRestartAt: null,
        restartCount: 0,
        consecutiveFailures: 0,
      };
    }

    return {
      lastRestartAt: status.lastAutoRestartAt,
      restartCount: status.autoRestartCount || 0,
      consecutiveFailures: status.consecutiveFailures || 0,
    };
  } catch (error) {
    console.error('[AutoRestart] Failed to get status:', error);
    return {
      lastRestartAt: null,
      restartCount: 0,
      consecutiveFailures: 0,
    };
  }
}

/**
 * 检查是否需要重启
 */
async function checkIfNeedsRestart(): Promise<{ needsRestart: boolean; reason?: string }> {
  try {
    const db = await getDb();
    if (!db) {
      return { needsRestart: false };
    }

    // 获取 Telegram webhook 信息
    const webhookInfo = await bot.telegram.getWebhookInfo();

    // 获取数据库状态
    const [dbStatus] = await db
      .select()
      .from(webhookStatus)
      .where(eq(webhookStatus.service, 'telegram'))
      .limit(1);

    if (!dbStatus) {
      return { needsRestart: false };
    }

    // 获取期望的 webhook URL
    const expectedUrl = dbStatus.configuredUrl
      ? `${dbStatus.configuredUrl}/api/telegram/webhook`
      : process.env.PUBLIC_DOMAIN
      ? `${process.env.PUBLIC_DOMAIN}/api/telegram/webhook`
      : null;

    if (!expectedUrl) {
      console.warn('[AutoRestart] No expected URL configured');
      return { needsRestart: false };
    }

    // 检查条件1: URL 不匹配
    if (webhookInfo.url !== expectedUrl) {
      return {
        needsRestart: true,
        reason: `URL mismatch: expected ${expectedUrl}, got ${webhookInfo.url || '(empty)'}`,
      };
    }

    // 检查条件2: 有错误消息
    if (webhookInfo.last_error_message) {
      return {
        needsRestart: true,
        reason: `Telegram error: ${webhookInfo.last_error_message}`,
      };
    }

    // 检查条件3: 消息积压过多（超过 10 条）
    if (webhookInfo.pending_update_count > 10) {
      return {
        needsRestart: true,
        reason: `Too many pending updates: ${webhookInfo.pending_update_count}`,
      };
    }

    // 检查条件4: 连续失败次数超过阈值
    const consecutiveFailures = dbStatus.consecutiveFailures || 0;
    if (consecutiveFailures >= currentConfig.errorThreshold) {
      return {
        needsRestart: true,
        reason: `Consecutive failures threshold reached: ${consecutiveFailures}`,
      };
    }

    return { needsRestart: false };
  } catch (error) {
    console.error('[AutoRestart] Failed to check restart condition:', error);
    return { needsRestart: false };
  }
}

/**
 * 执行重启（带重试）
 */
async function restartWebhookWithRetry(reason: string): Promise<boolean> {
  const maxRetries = currentConfig.maxRetries;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[AutoRestart] Attempt ${attempt}/${maxRetries} to restart webhook`);

      const db = await getDb();
      if (!db) {
        throw new Error('Database not available');
      }

      // 获取期望的 webhook URL
      const [dbStatus] = await db
        .select()
        .from(webhookStatus)
        .where(eq(webhookStatus.service, 'telegram'))
        .limit(1);

      const expectedUrl = dbStatus?.configuredUrl
        ? `${dbStatus.configuredUrl}/api/telegram/webhook`
        : process.env.PUBLIC_DOMAIN
        ? `${process.env.PUBLIC_DOMAIN}/api/telegram/webhook`
        : null;

      if (!expectedUrl) {
        throw new Error('No webhook URL configured');
      }

      // 设置 webhook
      await bot.telegram.setWebhook(expectedUrl, {
        drop_pending_updates: false,
      });

      // 验证设置成功
      const webhookInfo = await bot.telegram.getWebhookInfo();
      if (webhookInfo.url !== expectedUrl) {
        throw new Error(`Webhook URL verification failed: expected ${expectedUrl}, got ${webhookInfo.url}`);
      }

      // 更新数据库状态
      await db
        .update(webhookStatus)
        .set({
          lastAutoRestartAt: new Date(),
          autoRestartCount: (dbStatus?.autoRestartCount || 0) + 1,
          consecutiveFailures: 0, // 重置连续失败次数
          isActive: true,
          lastSuccessAt: new Date(),
        })
        .where(eq(webhookStatus.service, 'telegram'));

      // 记录重启历史
      await db.insert(botRestartHistory).values({
        service: 'telegram',
        reason: `auto_restart: ${reason}`,
        operator: 'system',
        success: true,
        errorMessage: null,
      });

      console.log(`[AutoRestart] Webhook restarted successfully on attempt ${attempt}`);
      return true;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`[AutoRestart] Attempt ${attempt} failed:`, lastError.message);

      // 指数退避
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
        console.log(`[AutoRestart] Waiting ${delay}ms before retry...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  // 所有重试都失败了
  try {
    const db = await getDb();
    if (db) {
      // 记录失败历史
      await db.insert(botRestartHistory).values({
        service: 'telegram',
        reason: `auto_restart: ${reason}`,
        operator: 'system',
        success: false,
        errorMessage: lastError?.message || 'Unknown error',
      });

      // 增加连续失败次数
      const [dbStatus] = await db
        .select()
        .from(webhookStatus)
        .where(eq(webhookStatus.service, 'telegram'))
        .limit(1);

      await db
        .update(webhookStatus)
        .set({
          consecutiveFailures: (dbStatus?.consecutiveFailures || 0) + 1,
        })
        .where(eq(webhookStatus.service, 'telegram'));
    }

    // 通知管理员
    await notifyOwner({
      title: '⚠️ Telegram Webhook 自动重启失败',
      content: `已尝试 ${maxRetries} 次重启，均失败。\n\n原因：${reason}\n\n最后错误：${lastError?.message || 'Unknown'}\n\n请手动检查 Webhook 配置。`,
    });
  } catch (notifyError) {
    console.error('[AutoRestart] Failed to send failure notification:', notifyError);
  }

  return false;
}

/**
 * 健康检查主循环
 */
async function performHealthCheck() {
  try {
    if (!currentConfig.enabled) {
      return;
    }

    console.log('[AutoRestart] Performing health check...');

    const { needsRestart, reason } = await checkIfNeedsRestart();

    if (needsRestart && reason) {
      console.warn('[AutoRestart] Restart needed:', reason);
      const success = await restartWebhookWithRetry(reason);

      if (success) {
        console.log('[AutoRestart] Webhook restarted successfully');
      } else {
        console.error('[AutoRestart] Webhook restart failed after all retries');
      }
    } else {
      console.log('[AutoRestart] Health check passed, no restart needed');

      // 重置连续失败次数（如果健康检查通过）
      try {
        const db = await getDb();
        if (db) {
          const [dbStatus] = await db
            .select()
            .from(webhookStatus)
            .where(eq(webhookStatus.service, 'telegram'))
            .limit(1);

          if (dbStatus && dbStatus.consecutiveFailures > 0) {
            await db
              .update(webhookStatus)
              .set({ consecutiveFailures: 0 })
              .where(eq(webhookStatus.service, 'telegram'));
            console.log('[AutoRestart] Reset consecutive failures counter');
          }
        }
      } catch (error) {
        console.error('[AutoRestart] Failed to reset consecutive failures:', error);
      }
    }
  } catch (error) {
    console.error('[AutoRestart] Health check failed:', error);
  }
}

/**
 * 启动健康检查
 */
export async function startHealthCheck() {
  try {
    // 加载配置
    currentConfig = await loadAutoRestartConfig();

    if (!currentConfig.enabled) {
      console.log('[AutoRestart] Auto-restart is disabled');
      return;
    }

    // 停止现有的定时器
    if (healthCheckInterval) {
      clearInterval(healthCheckInterval);
    }

    // 启动新的定时器
    const intervalMs = currentConfig.checkInterval * 1000;
    healthCheckInterval = setInterval(performHealthCheck, intervalMs);

    console.log(`[AutoRestart] Health check started (interval: ${currentConfig.checkInterval}s)`);

    // 立即执行一次健康检查（延迟 5 秒）
    setTimeout(performHealthCheck, 5000);
  } catch (error) {
    console.error('[AutoRestart] Failed to start health check:', error);
  }
}

/**
 * 停止健康检查
 */
export function stopHealthCheck() {
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval);
    healthCheckInterval = null;
    console.log('[AutoRestart] Health check stopped');
  }
}

/**
 * 重启健康检查（重新加载配置）
 */
export async function restartHealthCheck() {
  stopHealthCheck();
  await startHealthCheck();
}

/**
 * 手动触发测试重启
 */
export async function testAutoRestart(): Promise<{ success: boolean; message: string }> {
  try {
    console.log('[AutoRestart] Manual test restart triggered');

    const { needsRestart, reason } = await checkIfNeedsRestart();

    if (!needsRestart) {
      return {
        success: true,
        message: 'Webhook is healthy, no restart needed',
      };
    }

    const success = await restartWebhookWithRetry(reason || 'manual test');

    if (success) {
      return {
        success: true,
        message: `Webhook restarted successfully. Reason: ${reason}`,
      };
    } else {
      return {
        success: false,
        message: `Webhook restart failed after ${currentConfig.maxRetries} attempts. Reason: ${reason}`,
      };
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('[AutoRestart] Test restart failed:', errorMsg);
    return {
      success: false,
      message: `Test restart failed: ${errorMsg}`,
    };
  }
}
