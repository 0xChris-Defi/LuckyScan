/**
 * 占卜频率限制模块
 * 防止用户滥用占卜功能
 */

// 用户占卜记录：userId -> 占卜时间戳数组
const userDivinationRecords = new Map<number, number[]>();

// 配置
const MAX_DIVINATIONS_PER_HOUR = 5; // 每小时最多占卜次数
const COOLDOWN_PERIOD = 60 * 60 * 1000; // 冷却周期：1小时（毫秒）
const CLEANUP_INTERVAL = 10 * 60 * 1000; // 清理间隔：10分钟

/**
 * 检查用户是否可以进行占卜
 * @param userId Telegram用户ID
 * @returns { allowed: boolean, remainingTime?: number } 是否允许占卜，如果不允许则返回剩余冷却时间（秒）
 */
export function checkDivinationLimit(userId: number): { allowed: boolean; remainingTime?: number } {
  const now = Date.now();
  const userRecords = userDivinationRecords.get(userId) || [];

  // 过滤掉超过1小时的记录
  const recentRecords = userRecords.filter(timestamp => now - timestamp < COOLDOWN_PERIOD);

  // 如果最近1小时内的占卜次数未达到上限，允许占卜
  if (recentRecords.length < MAX_DIVINATIONS_PER_HOUR) {
    return { allowed: true };
  }

  // 计算距离最早占卜过期的剩余时间
  const oldestRecord = Math.min(...recentRecords);
  const remainingTime = Math.ceil((COOLDOWN_PERIOD - (now - oldestRecord)) / 1000); // 转换为秒

  return {
    allowed: false,
    remainingTime
  };
}

/**
 * 记录用户占卜
 * @param userId Telegram用户ID
 */
export function recordDivination(userId: number): void {
  const now = Date.now();
  const userRecords = userDivinationRecords.get(userId) || [];

  // 过滤掉超过1小时的记录，然后添加当前时间戳
  const recentRecords = userRecords.filter(timestamp => now - timestamp < COOLDOWN_PERIOD);
  recentRecords.push(now);

  userDivinationRecords.set(userId, recentRecords);
}

/**
 * 格式化剩余时间为友好的文本
 * @param seconds 剩余秒数
 * @returns 格式化的时间文本，例如 "15分钟" 或 "45秒"
 */
export function formatRemainingTime(seconds: number): string {
  if (seconds >= 60) {
    const minutes = Math.ceil(seconds / 60);
    return `${minutes}分钟`;
  }
  return `${seconds}秒`;
}

/**
 * 清理过期的占卜记录
 */
function cleanupExpiredRecords(): void {
  const now = Date.now();

  for (const [userId, records] of Array.from(userDivinationRecords.entries())) {
    const recentRecords = records.filter((timestamp: number) => now - timestamp < COOLDOWN_PERIOD);

    if (recentRecords.length === 0) {
      // 如果用户没有最近的记录，删除该用户
      userDivinationRecords.delete(userId);
    } else {
      // 更新用户记录
      userDivinationRecords.set(userId, recentRecords);
    }
  }
}

// 启动定期清理任务
setInterval(cleanupExpiredRecords, CLEANUP_INTERVAL);

console.log('[Rate Limiter] Divination rate limiter initialized');
console.log(`[Rate Limiter] Max divinations per hour: ${MAX_DIVINATIONS_PER_HOUR}`);
console.log(`[Rate Limiter] Cooldown period: ${COOLDOWN_PERIOD / 1000 / 60} minutes`);
