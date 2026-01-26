/**
 * 队列监控API路由
 * 提供队列统计、任务列表、任务详情等接口
 */

import { router, adminProcedure } from './_core/trpc';
import { z } from 'zod';
import { getDb } from './db';
import { analysisQueue } from '../drizzle/schema';
import { eq, and, gte, lte, desc, asc, sql, count } from 'drizzle-orm';

export const queueMonitorRouter = router({
  /**
   * 获取队列统计数据
   */
  getQueueStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new Error('Database connection not available');
    }

    // 获取各状态的任务数量
    const stats = await db
      .select({
        status: analysisQueue.status,
        count: sql<number>`COUNT(*)`
      })
      .from(analysisQueue)
      .groupBy(analysisQueue.status);

    // 转换为对象格式
    const statusCounts = {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
    };

    stats.forEach((stat) => {
      if (stat.status in statusCounts) {
        statusCounts[stat.status as keyof typeof statusCounts] = Number(stat.count);
      }
    });

    // 计算性能指标
    const completedTasks = await db
      .select({
        startedAt: analysisQueue.startedAt,
        completedAt: analysisQueue.completedAt,
      })
      .from(analysisQueue)
      .where(eq(analysisQueue.status, 'completed'))
      .limit(100); // 最近100个完成的任务

    let totalProcessingTime = 0;
    let validTaskCount = 0;

    completedTasks.forEach((task) => {
      if (task.startedAt && task.completedAt) {
        const processingTime = task.completedAt.getTime() - task.startedAt.getTime();
        totalProcessingTime += processingTime;
        validTaskCount++;
      }
    });

    const averageProcessingTime = validTaskCount > 0 
      ? Math.round(totalProcessingTime / validTaskCount / 1000) // 转换为秒
      : 0;

    // 计算成功率和失败率
    const totalTasks = statusCounts.completed + statusCounts.failed;
    const successRate = totalTasks > 0 
      ? Math.round((statusCounts.completed / totalTasks) * 100)
      : 0;
    const failureRate = totalTasks > 0 
      ? Math.round((statusCounts.failed / totalTasks) * 100)
      : 0;

    return {
      statusCounts,
      performance: {
        averageProcessingTime, // 秒
        successRate, // 百分比
        failureRate, // 百分比
        totalProcessed: totalTasks,
      },
    };
  }),

  /**
   * 获取任务列表（支持筛选和分页）
   */
  getTaskList: adminProcedure
    .input(
      z.object({
        status: z.enum(['all', 'pending', 'processing', 'completed', 'failed']).optional().default('all'),
        page: z.number().min(1).optional().default(1),
        pageSize: z.number().min(1).max(100).optional().default(20),
        sortBy: z.enum(['createdAt', 'startedAt', 'completedAt']).optional().default('createdAt'),
        sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new Error('Database connection not available');
      }

      const { status, page, pageSize, sortBy, sortOrder } = input;
      const offset = (page - 1) * pageSize;

      // 构建查询条件
      let whereCondition = undefined;
      if (status !== 'all') {
        whereCondition = eq(analysisQueue.status, status);
      }

      // 构建排序
      const orderByColumn = analysisQueue[sortBy];
      const orderByFn = sortOrder === 'asc' ? asc : desc;

      // 查询任务列表
      const tasks = await db
        .select()
        .from(analysisQueue)
        .where(whereCondition)
        .orderBy(orderByFn(orderByColumn))
        .limit(pageSize)
        .offset(offset);

      // 查询总数
      const totalResult = await db
        .select({ count: count() })
        .from(analysisQueue)
        .where(whereCondition);

      const total = Number(totalResult[0]?.count || 0);
      const totalPages = Math.ceil(total / pageSize);

      return {
        tasks,
        pagination: {
          page,
          pageSize,
          total,
          totalPages,
        },
      };
    }),

  /**
   * 获取任务详情
   */
  getTaskDetail: adminProcedure
    .input(z.object({ taskId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new Error('Database connection not available');
      }

      const task = await db
        .select()
        .from(analysisQueue)
        .where(eq(analysisQueue.id, input.taskId))
        .limit(1);

      if (task.length === 0) {
        throw new Error('Task not found');
      }

      return task[0];
    }),

  /**
   * 重试失败任务
   */
  retryTask: adminProcedure
    .input(z.object({ taskId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new Error('Database connection not available');
      }

      // 检查任务是否存在且状态为failed
      const task = await db
        .select()
        .from(analysisQueue)
        .where(eq(analysisQueue.id, input.taskId))
        .limit(1);

      if (task.length === 0) {
        throw new Error('Task not found');
      }

      if (task[0].status !== 'failed') {
        throw new Error('Only failed tasks can be retried');
      }

      // 重置任务状态为pending
      await db
        .update(analysisQueue)
        .set({
          status: 'pending',
          startedAt: null,
          completedAt: null,
          errorMessage: null,
        })
        .where(eq(analysisQueue.id, input.taskId));

      return { success: true, message: 'Task queued for retry' };
    }),

  /**
   * 批量重试失败任务
   */
  retryAllFailed: adminProcedure.mutation(async () => {
    const db = await getDb();
    if (!db) {
      throw new Error('Database connection not available');
    }

    // 重置所有failed任务为pending
    const result = await db
      .update(analysisQueue)
      .set({
        status: 'pending',
        startedAt: null,
        completedAt: null,
        errorMessage: null,
      })
      .where(eq(analysisQueue.status, 'failed'));

    return { 
      success: true, 
      message: `Queued all failed tasks for retry`,
    };
  }),

  /**
   * 清理旧任务（7天前的completed任务）
   */
  cleanupOldTasks: adminProcedure.mutation(async () => {
    const db = await getDb();
    if (!db) {
      throw new Error('Database connection not available');
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const result = await db
      .delete(analysisQueue)
      .where(
        and(
          eq(analysisQueue.status, 'completed'),
          // @ts-ignore - Drizzle ORM类型问题
          lte(analysisQueue.completedAt, sevenDaysAgo)
        )
      );

    return { 
      success: true, 
      message: 'Old completed tasks cleaned up',
    };
  }),

  /**
   * 删除指定任务
   */
  deleteTask: adminProcedure
    .input(z.object({ taskId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new Error('Database connection not available');
      }

      await db
        .delete(analysisQueue)
        .where(eq(analysisQueue.id, input.taskId));

      return { success: true, message: 'Task deleted' };
    }),
});
