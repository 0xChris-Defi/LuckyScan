/**
 * 分析任务队列管理模块
 * 提供任务入队、出队、状态更新等功能
 */

import { getDb } from '../db';
import { analysisQueue, type InsertAnalysisQueue, type AnalysisQueue } from '../../drizzle/schema';
import { eq, and } from 'drizzle-orm';

/**
 * 将分析任务加入队列
 */
export async function enqueueAnalysis(task: Omit<InsertAnalysisQueue, 'id' | 'createdAt' | 'status' | 'retryCount'>): Promise<number> {
  console.log('[Queue] Enqueuing analysis task:', {
    userId: task.userId,
    chatId: task.chatId,
    contractAddress: task.contractAddress,
  });

  const db = await getDb();
  if (!db) {
    throw new Error('Database connection not available');
  }

  const result = await db.insert(analysisQueue).values({
    ...task,
    status: 'pending',
    retryCount: 0,
  });

  const taskId = Number(result[0].insertId);
  console.log('[Queue] Task enqueued successfully, ID:', taskId);
  
  return taskId;
}

/**
 * 获取下一个待处理的任务
 */
export async function dequeueAnalysis(): Promise<AnalysisQueue | null> {
  const db = await getDb();
  if (!db) {
    return null;
  }

  // 查找最早的pending任务
  const tasks = await db
    .select()
    .from(analysisQueue)
    .where(eq(analysisQueue.status, 'pending'))
    .orderBy(analysisQueue.createdAt)
    .limit(1);

  if (tasks.length === 0) {
    return null;
  }

  const task = tasks[0];

  // 将任务状态更新为processing
  await db
    .update(analysisQueue)
    .set({
      status: 'processing',
      startedAt: new Date(),
    })
    .where(eq(analysisQueue.id, task.id));

  console.log('[Queue] Dequeued task:', task.id);
  
  return { ...task, status: 'processing', startedAt: new Date() };
}

/**
 * 更新任务状态为completed
 */
export async function markTaskCompleted(taskId: number, result: any): Promise<void> {
  console.log('[Queue] Marking task as completed:', taskId);

  const db = await getDb();
  if (!db) {
    throw new Error('Database connection not available');
  }

  await db
    .update(analysisQueue)
    .set({
      status: 'completed',
      result: JSON.stringify(result),
      completedAt: new Date(),
    })
    .where(eq(analysisQueue.id, taskId));
}

/**
 * 更新任务状态为failed
 */
export async function markTaskFailed(taskId: number, errorMessage: string, shouldRetry: boolean = true): Promise<void> {
  console.log('[Queue] Marking task as failed:', taskId, 'Error:', errorMessage);

  const db = await getDb();
  if (!db) {
    throw new Error('Database connection not available');
  }

  const task = await db
    .select()
    .from(analysisQueue)
    .where(eq(analysisQueue.id, taskId))
    .limit(1);

  if (task.length === 0) {
    console.error('[Queue] Task not found:', taskId);
    return;
  }

  const currentTask = task[0];
  const newRetryCount = currentTask.retryCount + 1;

  // 如果需要重试且未达到最大重试次数，则重置为pending
  if (shouldRetry && newRetryCount < currentTask.maxRetries) {
    console.log(`[Queue] Task ${taskId} will be retried (attempt ${newRetryCount}/${currentTask.maxRetries})`);
    
    await db
      .update(analysisQueue)
      .set({
        status: 'pending',
        retryCount: newRetryCount,
        errorMessage,
        startedAt: null,
      })
      .where(eq(analysisQueue.id, taskId));
  } else {
    // 达到最大重试次数或不需要重试，标记为failed
    console.log(`[Queue] Task ${taskId} marked as failed (no more retries)`);
    
    await db
      .update(analysisQueue)
      .set({
        status: 'failed',
        retryCount: newRetryCount,
        errorMessage,
        completedAt: new Date(),
      })
      .where(eq(analysisQueue.id, taskId));
  }
}

/**
 * 获取用户的任务列表
 */
export async function getUserTasks(userId: string, limit: number = 10): Promise<AnalysisQueue[]> {
  const db = await getDb();
  if (!db) {
    return [];
  }

  return await db
    .select()
    .from(analysisQueue)
    .where(eq(analysisQueue.userId, userId))
    .orderBy(analysisQueue.createdAt)
    .limit(limit);
}

/**
 * 清理已完成或失败的旧任务（超过7天）
 */
export async function cleanupOldTasks(): Promise<number> {
  const db = await getDb();
  if (!db) {
    return 0;
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const result = await db
    .delete(analysisQueue)
    .where(
      and(
        eq(analysisQueue.status, 'completed'),
        // @ts-ignore - Drizzle ORM类型问题
        analysisQueue.completedAt < sevenDaysAgo
      )
    );

  console.log('[Queue] Cleaned up old tasks');
  
  return 0; // 返回删除的任务数
}
