import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, sql, desc } from "drizzle-orm";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { systemConfig, adminLogs, webhookStatus, webhookLogs, InsertSystemConfig, InsertAdminLog } from "../drizzle/schema";
import { ALL_PRESET_TEMPLATES, getPresetTemplateById } from "../shared/presetTemplates";
import { analyzeConfigImpact, estimateScoreImpact } from "../shared/configImpactAnalysis";

/**
 * Admin专用procedure - 仅admin角色可访问
 */
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ 
      code: 'FORBIDDEN', 
      message: 'Admin access required' 
    });
  }
  return next({ ctx });
});

/**
 * Admin路由 - 后台管理系统API
 */
export const adminRouter = router({
  /**
   * 获取所有配置项
   */
  getAllConfigs: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Database not available',
      });
    }
    const configs = await db.select().from(systemConfig);
    return configs;
  }),

  /**
   * 获取单个配置项
   */
  getConfig: adminProcedure
    .input(z.object({
      key: z.string(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      const [config] = await db
        .select()
        .from(systemConfig)
        .where(eq(systemConfig.configKey, input.key));
      return config || null;
    }),

  /**
   * 批量获取配置项（按前缀）
   */
  getConfigsByPrefix: adminProcedure
    .input(z.object({
      prefix: z.string(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      const configs = await db
        .select()
        .from(systemConfig)
        .where(sql`${systemConfig.configKey} LIKE ${input.prefix + '%'}`);
      return configs;
    }),

  /**
   * 设置/更新配置项
   */
  setConfig: adminProcedure
    .input(z.object({
      key: z.string(),
      value: z.string(),
      type: z.enum(['string', 'number', 'json', 'boolean']).default('string'),
      description: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      
      // 检查配置是否已存在
      const [existing] = await db
        .select()
        .from(systemConfig)
        .where(eq(systemConfig.configKey, input.key));

      let result;
      if (existing) {
        // 更新现有配置
        result = await db
          .update(systemConfig)
          .set({
            configValue: input.value,
            configType: input.type,
            description: input.description,
            updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
          })
          .where(eq(systemConfig.configKey, input.key));

        // 记录操作日志
        await db.insert(adminLogs).values({
          adminUser: ctx.user.displayName || ctx.user.email || 'admin',
          action: 'UPDATE_CONFIG',
          targetConfig: input.key,
          oldValue: existing.configValue,
          newValue: input.value,
        });
      } else {
        // 插入新配置
        result = await db.insert(systemConfig).values({
          configKey: input.key,
          configValue: input.value,
          configType: input.type,
          description: input.description,
          updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
        });

        // 记录操作日志
        await db.insert(adminLogs).values({
          adminUser: ctx.user.displayName || ctx.user.email || 'admin',
          action: 'CREATE_CONFIG',
          targetConfig: input.key,
          oldValue: null,
          newValue: input.value,
        });
      }

      return { success: true, key: input.key };
    }),

  /**
   * 批量设置配置项
   */
  batchSetConfigs: adminProcedure
    .input(z.object({
      configs: z.array(z.object({
        key: z.string(),
        value: z.string(),
        type: z.enum(['string', 'number', 'json', 'boolean']).default('string'),
        description: z.string().optional(),
      })),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      const results = [];

      for (const config of input.configs) {
        // 检查配置是否已存在
        const [existing] = await db
          .select()
          .from(systemConfig)
          .where(eq(systemConfig.configKey, config.key));

        if (existing) {
          // 更新现有配置
          await db
            .update(systemConfig)
            .set({
              configValue: config.value,
              configType: config.type,
              description: config.description,
              updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
            })
            .where(eq(systemConfig.configKey, config.key));

          // 记录操作日志
          await db.insert(adminLogs).values({
            adminUser: ctx.user.displayName || ctx.user.email || 'admin',
            action: 'UPDATE_CONFIG',
            targetConfig: config.key,
            oldValue: existing.configValue,
            newValue: config.value,
          });
        } else {
          // 插入新配置
          await db.insert(systemConfig).values({
            configKey: config.key,
            configValue: config.value,
            configType: config.type,
            description: config.description,
            updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
          });

          // 记录操作日志
          await db.insert(adminLogs).values({
            adminUser: ctx.user.displayName || ctx.user.email || 'admin',
            action: 'CREATE_CONFIG',
            targetConfig: config.key,
            oldValue: null,
            newValue: config.value,
          });
        }

        results.push({ key: config.key, success: true });
      }

      return { success: true, results };
    }),

  /**
   * 删除配置项
   */
  deleteConfig: adminProcedure
    .input(z.object({
      key: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      
      // 获取旧值用于日志
      const [existing] = await db
        .select()
        .from(systemConfig)
        .where(eq(systemConfig.configKey, input.key));

      if (!existing) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Config not found',
        });
      }

      // 删除配置
      await db
        .delete(systemConfig)
        .where(eq(systemConfig.configKey, input.key));

      // 记录操作日志
      await db.insert(adminLogs).values({
        adminUser: ctx.user.displayName || ctx.user.email || 'admin',
        action: 'DELETE_CONFIG',
        targetConfig: input.key,
        oldValue: existing.configValue,
        newValue: null,
      });

      return { success: true, key: input.key };
    }),

  /**
   * 获取操作日志
   */
  getLogs: adminProcedure
    .input(z.object({
      limit: z.number().default(100),
      offset: z.number().default(0),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      const logs = await db
        .select()
        .from(adminLogs)
        .orderBy(sql`${adminLogs.createdAt} DESC`)
        .limit(input.limit)
        .offset(input.offset);
      return logs;
    }),

  /**
   * 初始化默认配置
   */
  initDefaultConfigs: adminProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Database not available',
      });
    }
    
    const defaultConfigs: InsertSystemConfig[] = [
      // 综合评分权重
      {
        configKey: 'scoring.weights.liuyao',
        configValue: '35',
        configType: 'number',
        description: '六爻权重（%）',
      },
      {
        configKey: 'scoring.weights.meihua',
        configValue: '25',
        configType: 'number',
        description: '梅花易数权重（%）',
      },
      {
        configKey: 'scoring.weights.tarot',
        configValue: '20',
        configType: 'number',
        description: '塔罗牌权重（%）',
      },
      {
        configKey: 'scoring.weights.dice',
        configValue: '20',
        configType: 'number',
        description: '占星骰子权重（%）',
      },

      // 评级区间
      {
        configKey: 'scoring.rating.excellent.min',
        configValue: '80',
        configType: 'number',
        description: '大吉最低分',
      },
      {
        configKey: 'scoring.rating.good.min',
        configValue: '60',
        configType: 'number',
        description: '吉最低分',
      },
      {
        configKey: 'scoring.rating.neutral.min',
        configValue: '40',
        configType: 'number',
        description: '中平最低分',
      },
      {
        configKey: 'scoring.rating.bad.min',
        configValue: '20',
        configType: 'number',
        description: '凶最低分',
      },

      // 六爻算法参数
      {
        configKey: 'algorithm.liuyao.base_score',
        configValue: '50',
        configType: 'number',
        description: '六爻基础分',
      },
      {
        configKey: 'algorithm.liuyao.no_moving_bonus',
        configValue: '10',
        configType: 'number',
        description: '0个动爻加分',
      },
      {
        configKey: 'algorithm.liuyao.one_moving_bonus',
        configValue: '15',
        configType: 'number',
        description: '1个动爻加分',
      },
      {
        configKey: 'algorithm.liuyao.many_moving_penalty',
        configValue: '-15',
        configType: 'number',
        description: '4-6个动爻减分',
      },

      // 梅花易数算法参数
      {
        configKey: 'algorithm.meihua.base_score',
        configValue: '50',
        configType: 'number',
        description: '梅花易数基础分',
      },
      {
        configKey: 'algorithm.meihua.tiyu_match_bonus',
        configValue: '20',
        configType: 'number',
        description: '体用相生加分',
      },
      {
        configKey: 'algorithm.meihua.tiyu_conflict_penalty',
        configValue: '-20',
        configType: 'number',
        description: '体用相克减分',
      },
      {
        configKey: 'algorithm.meihua.mutual_bonus',
        configValue: '10',
        configType: 'number',
        description: '互卦吉利加分',
      },

      // 塔罗牌算法参数
      {
        configKey: 'algorithm.tarot.base_score',
        configValue: '50',
        configType: 'number',
        description: '塔罗牌基础分',
      },
      {
        configKey: 'algorithm.tarot.upright_bonus',
        configValue: '15',
        configType: 'number',
        description: '正位加分（正面牌）',
      },
      {
        configKey: 'algorithm.tarot.reversed_penalty',
        configValue: '-15',
        configType: 'number',
        description: '逆位减分（正面牌）',
      },
      {
        configKey: 'algorithm.tarot.position_weight.past',
        configValue: '0.2',
        configType: 'number',
        description: '过去位置权重',
      },
      {
        configKey: 'algorithm.tarot.position_weight.present',
        configValue: '0.5',
        configType: 'number',
        description: '现在位置权重',
      },
      {
        configKey: 'algorithm.tarot.position_weight.future',
        configValue: '0.3',
        configType: 'number',
        description: '未来位置权重',
      },

      // 占星骰子算法参数
      {
        configKey: 'algorithm.dice.base_score',
        configValue: '50',
        configType: 'number',
        description: '占星骰子基础分',
      },
      {
        configKey: 'algorithm.dice.favorable_planet_bonus',
        configValue: '15',
        configType: 'number',
        description: '吉利行星加分（木星、金星）',
      },
      {
        configKey: 'algorithm.dice.unfavorable_planet_penalty',
        configValue: '-15',
        configType: 'number',
        description: '凶险行星减分（土星、火星）',
      },
      {
        configKey: 'algorithm.dice.favorable_house_bonus',
        configValue: '10',
        configType: 'number',
        description: '吉利宫位加分（2、5、8、11宫）',
      },

      // Telegram Bot配置
      {
        configKey: 'telegram.webhook_url',
        configValue: 'https://luckyscan.ai/api/telegram/webhook',
        configType: 'string',
        description: 'Telegram Bot Webhook URL',
      },
      {
        configKey: 'telegram.welcome_message',
        configValue: '👋 欢迎使用LuckyScan！\n\n输入代币CA地址开始占卜...',
        configType: 'string',
        description: 'Telegram Bot欢迎消息',
      },
    ];

    // 插入默认配置（如果不存在）
    for (const config of defaultConfigs) {
      const [existing] = await db
        .select()
        .from(systemConfig)
        .where(eq(systemConfig.configKey, config.configKey));

      if (!existing) {
        await db.insert(systemConfig).values({
          ...config,
          updatedBy: ctx.user.displayName || ctx.user.email || 'system',
        });
      }
    }

    return { success: true, count: defaultConfigs.length };
  }),

  /**
   * 获取所有预设模板
   */
  getPresetTemplates: adminProcedure.query(async () => {
    return ALL_PRESET_TEMPLATES;
  }),

  /**
   * 应用预设模板
   */
  applyPresetTemplate: adminProcedure
    .input(z.object({
      templateId: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }

      // 获取预设模板
      const template = getPresetTemplateById(input.templateId);
      if (!template) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Template not found',
        });
      }

      // 批量更新配置
      const results = [];
      for (const [key, value] of Object.entries(template.configs)) {
        // 查找现有配置
        const [existing] = await db
          .select()
          .from(systemConfig)
          .where(eq(systemConfig.configKey, key));

        const oldValue = existing?.configValue;

        if (existing) {
          // 更新现有配置
          await db
            .update(systemConfig)
            .set({
              configValue: value,
              updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
              updatedAt: new Date(),
            })
            .where(eq(systemConfig.configKey, key));
        } else {
          // 创建新配置
          await db.insert(systemConfig).values({
            configKey: key,
            configValue: value,
            configType: 'number',
            description: `Auto-created by template: ${template.name}`,
            updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
          });
        }

        // 记录操作日志
        await db.insert(adminLogs).values({
          adminUser: ctx.user.displayName || ctx.user.email || 'admin',
          action: existing ? 'UPDATE' : 'CREATE',
          targetConfig: key,
          oldValue: oldValue || null,
          newValue: value,
        });

        results.push({ key, success: true });
      }

      // 记录模板应用日志
      await db.insert(adminLogs).values({
        adminUser: ctx.user.displayName || ctx.user.email || 'admin',
        action: 'APPLY_TEMPLATE',
        targetConfig: `template:${template.id}`,
        oldValue: null,
        newValue: template.name,
      });

      return {
        success: true,
        template: template.name,
        appliedCount: results.length,
      };
    }),

  /**
   * 分析配置变更影响
   */
  analyzeConfigImpact: adminProcedure
    .input(z.object({
      newConfigs: z.record(z.string(), z.string()),
      sampleScore: z.number().optional().default(50),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }

      // 获取当前配置
      const currentConfigs = await db.select().from(systemConfig);
      const oldConfigMap: Record<string, string> = {};
      for (const config of currentConfigs) {
        oldConfigMap[config.configKey] = config.configValue;
      }

      // 分析影响
      const analysis = analyzeConfigImpact(oldConfigMap, input.newConfigs);
      
      // 预估评分影响
      const estimatedScore = estimateScoreImpact(
        oldConfigMap,
        input.newConfigs,
        input.sampleScore
      );

      return {
        ...analysis,
        sampleScore: input.sampleScore,
        estimatedScore,
        scoreDelta: estimatedScore - input.sampleScore,
      };
    }),

  /**
   * 获取Webhook状态
   */
  getWebhookStatus: adminProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      
      const status = await db.select()
        .from(webhookStatus)
        .where(eq(webhookStatus.service, 'telegram'))
        .limit(1);
      
      if (status.length === 0) {
        return {
          service: 'telegram',
          isActive: false,
          message: 'Webhook未初始化'
        };
      }
      
      const s = status[0];
      return {
        service: s.service,
        webhookUrl: s.webhookUrl,
        isActive: s.isActive,
        lastCheckAt: s.lastCheckAt,
        lastSuccessAt: s.lastSuccessAt,
        lastErrorAt: s.lastErrorAt,
        errorCount: s.errorCount,
        lastErrorMessage: s.lastErrorMessage,
      };
    }),

  /**
   * 重启Webhook
   */
  restartWebhook: adminProcedure
    .mutation(async () => {
      const publicDomain = process.env.PUBLIC_DOMAIN;
      if (!publicDomain) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'PUBLIC_DOMAIN environment variable is not set',
        });
      }
      
      const webhookUrl = `${publicDomain}/api/telegram/webhook`;
      
      // 动态导入bot模块避免循环依赖
      const { stopBot, startBot } = await import('./telegram/bot');
      
      // 停止现有Bot
      await stopBot();
      
      // 等待2秒
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // 重新启动
      await startBot(webhookUrl);
      
      // 记录日志
      const db = await getDb();
      if (db) {
        await db.insert(adminLogs).values({
          adminUser: 'system',
          action: 'restart_webhook',
          targetConfig: 'telegram_webhook',
          newValue: webhookUrl,
        });
      }
      
      return { success: true, message: 'Webhook重启成功' };
    }),

  /**
   * 获取Webhook日志
   */
  getWebhookLogs: adminProcedure
    .input(z.object({
      limit: z.number().min(1).max(1000).default(100),
      offset: z.number().min(0).default(0),
      status: z.enum(['all', 'success', 'error']).default('all'),
      messageType: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      
      // 构建where条件
      const conditions = [eq(webhookLogs.service, 'telegram')];
      
      if (input.status !== 'all') {
        conditions.push(eq(webhookLogs.status, input.status));
      }
      
      if (input.messageType) {
        conditions.push(eq(webhookLogs.messageType, input.messageType));
      }
      
      // 查询日志
      const logs = await db.select()
        .from(webhookLogs)
        .where(sql`${sql.join(conditions, sql` AND `)}`)
        .orderBy(desc(webhookLogs.createdAt))
        .limit(input.limit)
        .offset(input.offset);
      
      // 查询总数
      const totalResult = await db.select({ count: sql<number>`count(*)` })
        .from(webhookLogs)
        .where(sql`${sql.join(conditions, sql` AND `)}`);
      
      const total = totalResult[0]?.count || 0;
      
      return {
        logs,
        total,
        hasMore: input.offset + input.limit < total,
      };
    }),

  /**
   * 获取Webhook性能指标
   */
  getWebhookPerformance: adminProcedure
    .input(z.object({
      timeRange: z.enum(['1h', '24h', '7d', '30d']).default('24h'),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      
      // 计算时间范围
      const now = new Date();
      let startTime: Date;
      switch (input.timeRange) {
        case '1h':
          startTime = new Date(now.getTime() - 60 * 60 * 1000);
          break;
        case '24h':
          startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
      }
      
      // 查询基本统计数据
      const perfData = await db.select({
        avgResponseTime: sql<number>`AVG(response_time)`,
        maxResponseTime: sql<number>`MAX(response_time)`,
        minResponseTime: sql<number>`MIN(response_time)`,
        totalRequests: sql<number>`COUNT(*)`,
        successRequests: sql<number>`SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END)`,
        errorRequests: sql<number>`SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END)`,
      })
      .from(webhookLogs)
      .where(
        sql`service = 'telegram' AND created_at >= ${startTime}`
      );
      
      // 查询所有响应时间用于计算百分位数
      const responseTimes = await db.select({
        responseTime: webhookLogs.responseTime,
      })
      .from(webhookLogs)
      .where(
        sql`service = 'telegram' AND created_at >= ${startTime} AND response_time IS NOT NULL`
      )
      .orderBy(webhookLogs.responseTime);
      
      // 计算百分位数
      const times = responseTimes.map(r => r.responseTime).filter((t): t is number => t !== null);
      const p50ResponseTime = times.length > 0 ? times[Math.floor(times.length * 0.5)] : 0;
      const p95ResponseTime = times.length > 0 ? times[Math.floor(times.length * 0.95)] : 0;
      const p99ResponseTime = times.length > 0 ? times[Math.floor(times.length * 0.99)] : 0;
      
      const data = perfData[0];
      
      if (!data || !data.totalRequests) {
        return {
          avgResponseTime: 0,
          p50ResponseTime: 0,
          p95ResponseTime: 0,
          p99ResponseTime: 0,
          maxResponseTime: 0,
          minResponseTime: 0,
          totalRequests: 0,
          successRequests: 0,
          errorRequests: 0,
          successRate: 0,
          errorRate: 0,
        };
      }
      
      const successRate = (Number(data.successRequests) / Number(data.totalRequests)) * 100;
      const errorRate = (Number(data.errorRequests) / Number(data.totalRequests)) * 100;
      
      return {
        avgResponseTime: Math.round(Number(data.avgResponseTime) || 0),
        p50ResponseTime: Math.round(p50ResponseTime),
        p95ResponseTime: Math.round(p95ResponseTime),
        p99ResponseTime: Math.round(p99ResponseTime),
        maxResponseTime: Number(data.maxResponseTime) || 0,
        minResponseTime: Number(data.minResponseTime) || 0,
        totalRequests: Number(data.totalRequests),
        successRequests: Number(data.successRequests),
        errorRequests: Number(data.errorRequests),
        successRate: Math.round(successRate * 100) / 100,
        errorRate: Math.round(errorRate * 100) / 100,
      };
    }),

  // 获取Webhook趋势数据
  getWebhookTrend: protectedProcedure
    .input(z.object({
      timeRange: z.enum(['1h', '24h', '7d', '30d']),
      granularity: z.enum(['hour', 'day']).optional(),
    }))
    .query(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
      }

      const db = await getDb();
      const now = new Date();
      let startTime: Date;
      let granularity = input.granularity;

      // 根据时间范围确定起始时间和默认粒度
      switch (input.timeRange) {
        case '1h':
          startTime = new Date(now.getTime() - 60 * 60 * 1000);
          granularity = granularity || 'hour';
          break;
        case '24h':
          startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          granularity = granularity || 'hour';
          break;
        case '7d':
          startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          granularity = granularity || 'day';
          break;
        case '30d':
          startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          granularity = granularity || 'day';
          break;
      }

      // 根据粒度选择时间格式
      const timeFormat = granularity === 'hour' 
        ? sql`DATE_FORMAT(created_at, '%Y-%m-%d %H:00:00')`
        : sql`DATE_FORMAT(created_at, '%Y-%m-%d')`;

      // 查询聚合数据
      if (!db) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Database not available' });
      }
      
      const trendData = await db.select({
        timeSlot: timeFormat.as('time_slot'),
        avgResponseTime: sql<number>`AVG(response_time)`,
        p95ResponseTime: sql<number>`MAX(response_time)`,
        requestCount: sql<number>`COUNT(*)`,
        successCount: sql<number>`SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END)`,
      })
      .from(webhookLogs)
      .where(
        sql`service = 'telegram' AND created_at >= ${startTime} AND response_time IS NOT NULL`
      )
      .groupBy(timeFormat)
      .orderBy(timeFormat);

      // 格式化返回数据
      const timestamps = trendData.map(d => String(d.timeSlot));
      const avgResponseTimes = trendData.map(d => Math.round(Number(d.avgResponseTime) || 0));
      const p95ResponseTimes = trendData.map(d => Math.round(Number(d.p95ResponseTime) || 0));
      const requestCounts = trendData.map(d => Number(d.requestCount));
      const successRates = trendData.map(d => {
        const total = Number(d.requestCount);
        const success = Number(d.successCount);
        return total > 0 ? Math.round((success / total) * 100) : 0;
      });

      return {
        timestamps,
        avgResponseTimes,
        p95ResponseTimes,
        requestCounts,
        successRates,
        granularity,
      };
    }),

  // 获取Telegram Webhook配置
  getWebhookConfig: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Database not available' });
      }

      // 从数据库获取配置
      const [status] = await db.select()
        .from(webhookStatus)
        .where(eq(webhookStatus.service, 'telegram'))
        .limit(1);

      const envUrl = process.env.PUBLIC_DOMAIN || '';
      const configuredUrl = status?.configuredUrl || null;
      const isManualConfig = !!configuredUrl;
      const currentUrl = configuredUrl || envUrl;

      // 获取Telegram服务器状态
      let telegramUrl = '';
      let telegramInfo: any = {};
      try {
        const response = await fetch(
          `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/getWebhookInfo`
        );
        const data = await response.json();
        if (data.ok) {
          telegramUrl = data.result.url;
          telegramInfo = data.result;
        }
      } catch (error) {
        console.error('[getWebhookConfig] Failed to get Telegram webhook info:', error);
      }

      return {
        currentUrl,
        configuredUrl,
        envUrl,
        telegramUrl,
        telegramInfo,
        isManualConfig,
        lastConfiguredAt: status?.configuredAt || null,
        lastConfiguredBy: status?.configuredBy || null,
        configLocked: status?.configLocked || false,
      };
    }),

  // 更新Telegram Webhook URL
  updateWebhook: protectedProcedure
    .input(z.object({
      url: z.string().optional(),
      useEnvUrl: z.boolean(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Database not available' });
      }

      let targetUrl: string;
      let configuredUrl: string | null = null;

      if (input.useEnvUrl) {
        // 使用环境变量
        targetUrl = process.env.PUBLIC_DOMAIN || '';
        if (!targetUrl) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'PUBLIC_DOMAIN environment variable not set' });
        }
      } else {
        // 使用手动配置
        if (!input.url) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'URL is required for manual configuration' });
        }
        
        // 验证URL格式
        if (!input.url.startsWith('https://')) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Webhook URL must use HTTPS' });
        }
        
        targetUrl = input.url;
        configuredUrl = input.url;
      }

      // 添加webhook路径
      const fullWebhookUrl = targetUrl + '/api/telegram/webhook';

      // 调用Telegram API设置webhook
      try {
        const response = await fetch(
          `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/setWebhook`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              url: fullWebhookUrl,
              max_connections: 40,
            }),
          }
        );

        const data = await response.json();
        if (!data.ok) {
          throw new Error(data.description || 'Failed to set webhook');
        }

        // 更新数据库记录
        const [existing] = await db.select()
          .from(webhookStatus)
          .where(eq(webhookStatus.service, 'telegram'))
          .limit(1);

        // 检测URL是否变化，发送告警通知
        const oldUrl = existing?.webhookUrl || '（未设置）';
        const urlChanged = existing && existing.webhookUrl !== fullWebhookUrl;
        
        if (urlChanged) {
          try {
            const { notifyOwner } = await import('./_core/notification');
            await notifyOwner({
              title: '🔔 Telegram Webhook URL已更新',
              content: `旧URL: ${oldUrl}\n新URL: ${fullWebhookUrl}\n\n操作人: ${ctx.user.name || ctx.user.openId}\n时间: ${new Date().toLocaleString('zh-CN')}`
            });
          } catch (notifyError) {
            console.error('[updateWebhook] Failed to send notification:', notifyError);
          }
        }

        if (existing) {
          await db.update(webhookStatus)
            .set({
              configuredUrl,
              configuredAt: new Date(),
              configuredBy: ctx.user.name || ctx.user.openId,
              webhookUrl: fullWebhookUrl,
              lastCheckAt: new Date(),
              errorCount: 0,
            })
            .where(eq(webhookStatus.service, 'telegram'));
        } else {
          await db.insert(webhookStatus).values({
            service: 'telegram',
            webhookUrl: fullWebhookUrl,
            configuredUrl,
            configuredAt: new Date(),
            configuredBy: ctx.user.name || ctx.user.openId,
            lastCheckAt: new Date(),
            errorCount: 0,
          });
        }

        // 记录操作日志
        const logEntry: InsertAdminLog = {
          adminUser: ctx.user.name || ctx.user.openId || 'unknown',
          action: 'update_webhook',
          targetConfig: 'telegram_webhook',
          newValue: fullWebhookUrl,
        };
        await db.insert(adminLogs).values(logEntry);

        return {
          success: true,
          message: 'Webhook URL updated successfully',
          newUrl: fullWebhookUrl,
        };
      } catch (error: any) {
        console.error('[updateWebhook] Failed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to update webhook',
        });
      }
    }),

  // 测试Webhook连接
  testWebhook: protectedProcedure
    .input(z.object({
      url: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
      }

      // 验证URL格式
      if (!input.url.startsWith('https://')) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Webhook URL must use HTTPS' });
      }

      const fullWebhookUrl = input.url + '/api/telegram/webhook';
      const startTime = Date.now();

      try {
        // 发送测试请求
        const response = await fetch(fullWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ test: true }),
          signal: AbortSignal.timeout(5000), // 5秒超时
        });

        const responseTime = Date.now() - startTime;

        return {
          success: response.status === 200 || response.status === 404, // 404也算成功（服务器可达）
          responseTime,
          statusCode: response.status,
          error: null,
        };
      } catch (error: any) {
        const responseTime = Date.now() - startTime;
        return {
          success: false,
          responseTime,
          statusCode: 0,
          error: error.message || 'Connection failed',
        };
      }
    }),

  // 切换Webhook配置锁定状态
  toggleWebhookLock: protectedProcedure
    .input(z.object({
      locked: z.boolean(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Database not available' });
      }

      try {
        // 更新锁定状态
        await db.update(webhookStatus)
          .set({ 
            configLocked: input.locked,
            updatedAt: new Date(),
          })
          .where(eq(webhookStatus.service, 'telegram'));

        // 记录操作日志
        await db.insert(adminLogs).values({
          adminUser: ctx.user.name || ctx.user.openId || 'unknown',
          action: input.locked ? 'LOCK_WEBHOOK_CONFIG' : 'UNLOCK_WEBHOOK_CONFIG',
          targetConfig: 'telegram_webhook',
          oldValue: (!input.locked).toString(),
          newValue: input.locked.toString(),
        });

        return { success: true, locked: input.locked };
      } catch (error: any) {
        console.error('[toggleWebhookLock] Failed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to toggle webhook lock',
        });
      }
    }),
});
