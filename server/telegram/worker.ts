/**
 * 后台Worker - 处理分析任务队列
 * 轮询队列并处理pending状态的任务
 */

import { dequeueAnalysis, markTaskCompleted, markTaskFailed } from './queue';
import { generateDivinationReport } from './divination';
import { getTokenInfo } from '../data/dexscreener';
import { bot } from './bot';

// Worker运行状态
let isRunning = false;
let workerInterval: NodeJS.Timeout | null = null;

/**
 * 处理单个分析任务
 */
async function processTask(task: any): Promise<void> {
  console.log(`[Worker] Processing task ${task.id}:`, {
    contractAddress: task.contractAddress,
    chainType: task.chainType,
  });

  try {
    // 1. 获取代币信息
    console.log(`[Worker] Fetching token info for ${task.contractAddress}...`);
    const tokenInfo = await getTokenInfo(task.contractAddress, task.chainType);
    
    if (!tokenInfo) {
      throw new Error('无法获取代币信息，请检查合约地址是否正确');
    }

    // 2. 生成占卜报告
    console.log(`[Worker] Generating divination report...`);
    const report = await generateDivinationReport(
      task.contractAddress,
      tokenInfo.symbol,
      tokenInfo.name
    );

    // 3. 标记任务完成
    await markTaskCompleted(task.id, report);

    // 4. 发送结果给用户
    console.log(`[Worker] Sending result to user ${task.userId}...`);
    await bot.sendAnalysisResult(
      task.chatId,
      task.messageId,
      task.contractAddress,
      tokenInfo,
      report
    );

    console.log(`[Worker] Task ${task.id} completed successfully`);
  } catch (error) {
    console.error(`[Worker] Error processing task ${task.id}:`, error);
    
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    // 标记任务失败（会自动重试）
    await markTaskFailed(task.id, errorMessage, true);

    // 如果任务已经重试多次失败，通知用户
    if (task.retryCount >= task.maxRetries - 1) {
      try {
        await bot.sendErrorMessage(
          task.chatId,
          task.messageId,
          `❌ 分析失败：${errorMessage}\n\n请稍后重试或联系管理员。`
        );
      } catch (sendError) {
        console.error(`[Worker] Failed to send error message:`, sendError);
      }
    }
  }
}

/**
 * Worker主循环
 */
async function workerLoop(): Promise<void> {
  if (!isRunning) {
    return;
  }

  try {
    // 获取下一个待处理任务
    const task = await dequeueAnalysis();

    if (task) {
      // 处理任务
      await processTask(task);
    } else {
      // 没有任务，等待一段时间
      // console.log('[Worker] No tasks in queue, waiting...');
    }
  } catch (error) {
    console.error('[Worker] Error in worker loop:', error);
  }
}

/**
 * 启动Worker
 */
export function startWorker(intervalMs: number = 2000): void {
  if (isRunning) {
    console.log('[Worker] Worker is already running');
    return;
  }

  console.log(`[Worker] Starting worker with interval ${intervalMs}ms`);
  isRunning = true;

  // 立即执行一次
  workerLoop();

  // 设置定时器
  workerInterval = setInterval(workerLoop, intervalMs);

  console.log('[Worker] Worker started successfully');
}

/**
 * 停止Worker
 */
export function stopWorker(): void {
  if (!isRunning) {
    console.log('[Worker] Worker is not running');
    return;
  }

  console.log('[Worker] Stopping worker...');
  isRunning = false;

  if (workerInterval) {
    clearInterval(workerInterval);
    workerInterval = null;
  }

  console.log('[Worker] Worker stopped');
}

/**
 * 获取Worker状态
 */
export function getWorkerStatus(): { isRunning: boolean } {
  return { isRunning };
}
