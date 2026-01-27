import { z } from "zod";
import { TRPCError } from '@trpc/server';
import { eq, sql, desc, and } from "drizzle-orm";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import { systemConfig, adminLogs, webhookStatus, webhookLogs, botRestartHistory, InsertSystemConfig, InsertAdminLog } from "../drizzle/schema";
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

      // 查找现有配置
      const [existing] = await db
        .select()
        .from(systemConfig)
        .where(eq(systemConfig.configKey, input.key));

      const oldValue = existing?.configValue;

      if (existing) {
        // 更新现有配置
        await db
          .update(systemConfig)
          .set({
            configValue: input.value,
            configType: input.type,
            description: input.description || existing.description,
            updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
            updatedAt: new Date(),
          })
          .where(eq(systemConfig.configKey, input.key));
      } else {
        // 创建新配置
        await db.insert(systemConfig).values({
          configKey: input.key,
          configValue: input.value,
          configType: input.type,
          description: input.description || '',
          updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
        });
      }

      // 记录操作日志
      await db.insert(adminLogs).values({
        adminUser: ctx.user.displayName || ctx.user.email || ctx.user.name || 'admin',
        action: existing ? 'UPDATE' : 'CREATE',
        targetConfig: input.key,
        oldValue: oldValue,
        newValue: input.value,
      });

      return { success: true, action: existing ? 'updated' : 'created' };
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
        // 查找现有配置
        const [existing] = await db
          .select()
          .from(systemConfig)
          .where(eq(systemConfig.configKey, config.key));

        const oldValue = existing?.configValue;

        if (existing) {
          // 更新现有配置
          await db
            .update(systemConfig)
            .set({
              configValue: config.value,
              configType: config.type,
              description: config.description || existing.description,
              updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
              updatedAt: new Date(),
            })
            .where(eq(systemConfig.configKey, config.key));
        } else {
          // 创建新配置
          await db.insert(systemConfig).values({
            configKey: config.key,
            configValue: config.value,
            configType: config.type,
            description: config.description || '',
            updatedBy: ctx.user.displayName || ctx.user.email || 'admin',
          });
        }

        // 记录操作日志
        await db.insert(adminLogs).values({
          adminUser: ctx.user.displayName || ctx.user.email || ctx.user.name || 'admin',
          action: existing ? 'UPDATE' : 'CREATE',
          targetConfig: config.key,
          oldValue: oldValue,
          newValue: config.value,
        });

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

      // 查找现有配置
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
        adminUser: ctx.user.displayName || ctx.user.email || ctx.user.name || 'admin',
        action: 'DELETE',
        targetConfig: input.key,
        oldValue: existing.configValue,
      });

      return { success: true };
    }),

  /**
   * 获取操作日志
   */
  getAdminLogs: adminProcedure
    .input(z.object({
      limit: z.number().min(1).max(1000).default(100),
      offset: z.number().min(0).default(0),
      action: z.enum(['ALL', 'CREATE', 'UPDATE', 'DELETE', 'APPLY_TEMPLATE']).optional(),
      targetConfig: z.string().optional(),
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
      const conditions = [];
      if (input.action && input.action !== 'ALL') {
        conditions.push(eq(adminLogs.action, input.action));
      }
      if (input.targetConfig) {
        conditions.push(eq(adminLogs.targetConfig, input.targetConfig));
      }

      // 查询日志 (使用安全的and()函数)
      const logs = await db
        .select()
        .from(adminLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(adminLogs.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      // 查询总数
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(adminLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined);

      return {
        logs,
        total: count,
        hasMore: input.offset + input.limit < count,
      };
    }),

  /**
   * 分析配置影响
   */
  analyzeConfigImpact: adminProcedure
    .input(z.object({
      configKey: z.string(),
      newValue: z.string(),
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
      const [currentConfig] = await db
        .select()
        .from(systemConfig)
        .where(eq(systemConfig.configKey, input.configKey));

      if (!currentConfig) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Config not found',
        });
      }

      // 分析影响
      const impact = analyzeConfigImpact(
        input.configKey,
        currentConfig.configValue,
        input.newValue
      );

      // 估算分数影响
      const scoreImpact = estimateScoreImpact(
        input.configKey,
        parseFloat(currentConfig.configValue),
        parseFloat(input.newValue)
      );

      return {
        impact,
        scoreImpact,
      };
    }),

  /**
   * 初始化默认配置
   */
  initializeDefaultConfigs: adminProcedure
    .mutation(async ({ ctx }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }

      // 定义默认配置
      const defaultConfigs: InsertSystemConfig[] = [
        // 六爻算法参数
        {
          configKey: 'algorithm.liuyao.base_score',
          configValue: '50',
          configType: 'number',
          description: '六爻基础分',
        },
        {
          configKey: 'algorithm.liuyao.shiyao_bonus',
          configValue: '20',
          configType: 'number',
          description: '世爻持财爻加分',
        },
        {
          configKey: 'algorithm.liuyao.yingyao_penalty',
          configValue: '-15',
          configType: 'number',
          description: '应爻持官鬼减分',
        },
        {
          configKey: 'algorithm.liuyao.dongyao_bonus',
          configValue: '15',
          configType: 'number',
          description: '动爻吉利加分',
        },
        {
          configKey: 'algorithm.liuyao.dongyao_penalty',
          configValue: '-15',
          configType: 'number',
          description: '动爻凶险减分',
        },

        // 梅花易数算法参数
        {
          configKey: 'algorithm.meihua.base_score',
          configValue: '50',
          configType: 'number',
          description: '梅花易数基础分',
        },
        {
          configKey: 'algorithm.meihua.auspicious_bonus',
          configValue: '20',
          configType: 'number',
          description: '吉卦加分',
        },
        {
          configKey: 'algorithm.meihua.inauspicious_penalty',
          configValue: '-20',
          configType: 'number',
          description: '凶卦减分',
        },
        {
          configKey: 'algorithm.meihua.tiyu_harmony_bonus',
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
          adminUser: ctx.user.displayName || ctx.user.email || ctx.user.name || 'admin',
          action: existing ? 'UPDATE' : 'CREATE',
          targetConfig: key,
          oldValue: oldValue,
          newValue: value,
        });

        results.push({ key, success: true });
      }

      // 记录模板应用日志
      await db.insert(adminLogs).values({
        adminUser: ctx.user.displayName || ctx.user.email || ctx.user.name || 'admin',
        action: 'APPLY_TEMPLATE',
        targetConfig: `template:${template.id}`,
        newValue: template.name,
      });

      return {
        success: true,
        template: template.name,
        results,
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
      
      // 获取Telegram Bot状态
      try {
        const { bot, botRunning } = await import('./telegram/bot');
        const webhookInfo = botRunning ? await bot.telegram.getWebhookInfo() : null;
        
        const dbStatus = status[0] || null;
        
        const isWebhookActive = dbStatus?.isActive || false;
        const isBotRunning = botRunning || false;
        
        return {
          // 将dbStatus中的关键字段提升到顶层，方便前端使用
          isActive: isWebhookActive,
          webhookUrl: dbStatus?.webhookUrl || null,
          lastCheckAt: dbStatus?.lastCheckAt || null,
          lastSuccessAt: dbStatus?.lastSuccessAt || null,
          lastErrorAt: dbStatus?.lastErrorAt || null,
          errorCount: dbStatus?.errorCount || 0,
          lastErrorMessage: dbStatus?.lastErrorMessage || null,
          
          // 前端需要的状态字段
          webhookStatus: isWebhookActive ? '正常运行' : '已掉线',
          botStatus: isBotRunning ? '运行中' : '已停止',
          
          // 保留完整的dbStatus对象以便需要时使用
          dbStatus,
          
          // Telegram服务器返回的实时状态
          botRunning: isBotRunning,
          telegramWebhookUrl: webhookInfo?.url || null,
          pendingUpdates: webhookInfo?.pending_update_count || 0,
          lastError: webhookInfo?.last_error_message || null,
          lastErrorDate: webhookInfo?.last_error_date ? new Date(webhookInfo.last_error_date * 1000) : null,
        };
      } catch (error) {
        const dbStatus = status[0] || null;
        const isWebhookActive = dbStatus?.isActive || false;
        
        return {
          // 将dbStatus中的关键字段提升到顶层
          isActive: isWebhookActive,
          webhookUrl: dbStatus?.webhookUrl || null,
          lastCheckAt: dbStatus?.lastCheckAt || null,
          lastSuccessAt: dbStatus?.lastSuccessAt || null,
          lastErrorAt: dbStatus?.lastErrorAt || null,
          errorCount: dbStatus?.errorCount || 0,
          lastErrorMessage: dbStatus?.lastErrorMessage || null,
          
          // 前端需要的状态字段
          webhookStatus: isWebhookActive ? '正常运行' : '已掉线',
          botStatus: '已停止', // 错误情况下Bot一定是停止的
          
          // 保留完整的dbStatus对象
          dbStatus,
          
          // Bot状态（错误情况）
          botRunning: false,
          telegramWebhookUrl: null,
          pendingUpdates: 0,
          lastError: error instanceof Error ? error.message : String(error),
          lastErrorDate: null,
        };
      }
    }),

  /**
   * 重启Webhook
   */
  restartWebhook: adminProcedure
    .mutation(async ({ ctx }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      
      // 获取webhook URL（优先使用数据库配置）
      let webhookBaseUrl = process.env.PUBLIC_DOMAIN;
      
      const [status] = await db.select()
        .from(webhookStatus)
        .where(eq(webhookStatus.service, 'telegram'))
        .limit(1);
      
      if (status?.configuredUrl) {
        webhookBaseUrl = status.configuredUrl;
      }
      
      if (!webhookBaseUrl) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'No webhook URL configured',
        });
      }
      
      const webhookUrl = `${webhookBaseUrl}/api/telegram/webhook`;
      
      // 动态导入bot模块避免循环依赖
      const { stopBot, startBot } = await import('./telegram/bot');
      
      // 停止现有Bot
      await stopBot();
      
      // 等待2秒
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // 重新启动
      let success = true;
      let errorMessage = null;
      
      try {
        await startBot(webhookUrl);
      } catch (error: any) {
        success = false;
        errorMessage = error.message;
        throw error;
      } finally {
        // 记录重启历史
        await db.insert(botRestartHistory).values({
          service: 'telegram',
          reason: 'manual_restart',
          operator: ctx.user.displayName || ctx.user.email || 'admin',
          success,
          errorMessage,
        });
        
        // 记录日志
        await db.insert(adminLogs).values({
          adminUser: ctx.user.displayName || ctx.user.email || ctx.user.name || 'admin',
          action: 'restart_webhook',
          targetConfig: 'telegram_webhook',
          newValue: webhookUrl,
        });
      }
      
      return { success: true, message: 'Webhook重启成功', webhookUrl };
    }),

  /**
   * 手动启动Bot（新增接口）
   */
  startBot: adminProcedure
    .mutation(async ({ ctx }) => {
      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }
      
      // 检查Bot是否已经在运行
      const { botRunning } = await import('./telegram/bot');
      if (botRunning) {
        return { success: true, message: 'Bot已经在运行', alreadyRunning: true };
      }
      
      // 获取webhook URL（优先使用数据库配置）
      let webhookBaseUrl = process.env.PUBLIC_DOMAIN;
      
      const [status] = await db.select()
        .from(webhookStatus)
        .where(eq(webhookStatus.service, 'telegram'))
        .limit(1);
      
      if (status?.configuredUrl) {
        webhookBaseUrl = status.configuredUrl;
      }
      
      if (!webhookBaseUrl) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'No webhook URL configured. Please configure webhook URL first.',
        });
      }
      
      const webhookUrl = `${webhookBaseUrl}/api/telegram/webhook`;
      
      // 启动Bot
      const { startBot } = await import('./telegram/bot');
      let success = true;
      let errorMessage = null;
      
      try {
        await startBot(webhookUrl);
      } catch (error: any) {
        success = false;
        errorMessage = error.message;
        throw error;
      } finally {
        // 记录重启历史
        await db.insert(botRestartHistory).values({
          service: 'telegram',
          reason: 'manual',
          operator: ctx.user.displayName || ctx.user.email || 'admin',
          success,
          errorMessage,
        });
        
        // 记录日志
        await db.insert(adminLogs).values({
          adminUser: ctx.user.displayName || ctx.user.email || ctx.user.name || 'admin',
          action: 'start_bot',
          targetConfig: 'telegram_webhook',
          newValue: webhookUrl,
        });
      }
      
      return { success: true, message: 'Bot启动成功', webhookUrl };
    }),

  /**
   * 检查Bot状态（新增接口）
   */
  checkBotStatus: adminProcedure
    .query(async () => {
      try {
        const { bot, isBotRunning } = await import('./telegram/bot');
        
        if (!isBotRunning()) {
          return {
            running: false,
            error: 'Bot未启动',
          };
        }
        
        const webhookInfo = await bot.telegram.getWebhookInfo();
        return {
          running: true,
          webhookUrl: webhookInfo.url,
          pendingUpdates: webhookInfo.pending_update_count,
          lastError: webhookInfo.last_error_message,
          lastErrorDate: webhookInfo.last_error_date ? new Date(webhookInfo.last_error_date * 1000) : null,
        };
      } catch (error) {
        return {
          running: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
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
      const logs = await db
        .select()
        .from(webhookLogs)
        .where(sql`${conditions.join(' AND ')}`)
        .orderBy(desc(webhookLogs.createdAt))
        .limit(input.limit)
        .offset(input.offset);
      
      // 查询总数
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(webhookLogs)
        .where(sql`${conditions.join(' AND ')}`);
      
      return {
        logs,
        total: count,
        hasMore: input.offset + input.limit < count,
      };
    }),

  /**
   * 获取Webhook性能统计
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
      const timeRangeMap = {
        '1h': 60 * 60 * 1000,
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000,
      };
      const startTime = new Date(now.getTime() - timeRangeMap[input.timeRange]);
      
      // 查询统计数据
      const stats = await db
        .select({
          totalRequests: sql<number>`count(*)`,
          successRequests: sql<number>`sum(case when status = 'success' then 1 else 0 end)`,
          errorRequests: sql<number>`sum(case when status = 'error' then 1 else 0 end)`,
          avgResponseTime: sql<number>`avg(response_time)`,
          p50ResponseTime: sql<number>`percentile_cont(0.5) within group (order by response_time)`,
          p95ResponseTime: sql<number>`percentile_cont(0.95) within group (order by response_time)`,
          p99ResponseTime: sql<number>`percentile_cont(0.99) within group (order by response_time)`,
        })
        .from(webhookLogs)
        .where(sql`service = 'telegram' AND created_at >= ${startTime}`);
      
      return stats[0] || {
        totalRequests: 0,
        successRequests: 0,
        errorRequests: 0,
        avgResponseTime: 0,
        p50ResponseTime: 0,
        p95ResponseTime: 0,
        p99ResponseTime: 0,
      };
    }),

  /**
   * 获取Webhook趋势数据
   */
  getWebhookTrend: adminProcedure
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
      
      // 计算时间范围和      // 使用白名单映射，避免 SQL 注入风险
      const timeRangeMap: Record<string, { ms: number; interval: string }> = {
        '1h': { ms: 60 * 60 * 1000, interval: 'minute' },
        '24h': { ms: 24 * 60 * 60 * 1000, interval: 'hour' },
        '7d': { ms: 7 * 24 * 60 * 60 * 1000, interval: 'hour' },
        '30d': { ms: 30 * 24 * 60 * 60 * 1000, interval: 'day' },
      };
      const config = timeRangeMap[input.timeRange];
      if (!config) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid time range' });
      }
      const now = new Date();
      const startTime = new Date(now.getTime() - config.ms);
      const safeInterval = config.interval; // 已验证的安全值
      
      // 查询趋势数据（按时间聚合）- 使用安全的参数化查询
      const trend = await db
        .select({
          time: sql<string>`date_trunc(${safeInterval}, created_at)`,
          requests: sql<number>`count(*)`,
          avgResponseTime: sql<number>`avg(response_time)`,
          p95ResponseTime: sql<number>`percentile_cont(0.95) within group (order by response_time)`,
        })
        .from(webhookLogs)
        .where(sql`service = 'telegram' AND created_at >= ${startTime}`)
        .groupBy(sql`date_trunc(${safeInterval}, created_at)`)
        .orderBy(sql`date_trunc(${safeInterval}, created_at)`);
      
      return trend;
    }),

  // 获取Telegram Webhook配置
  getWebhookConfig: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }

      // 获取数据库配置
      const [dbConfig] = await db.select()
        .from(webhookStatus)
        .where(eq(webhookStatus.service, 'telegram'))
        .limit(1);

      // 获取Telegram服务器状态
      let telegramStatus = null;
      try {
        const { bot } = await import('./telegram/bot');
        const webhookInfo = await bot.telegram.getWebhookInfo();
        telegramStatus = {
          url: webhookInfo.url,
          pendingUpdateCount: webhookInfo.pending_update_count,
          lastErrorDate: webhookInfo.last_error_date ? new Date(webhookInfo.last_error_date * 1000) : null,
          lastErrorMessage: webhookInfo.last_error_message,
        };
      } catch (error) {
        console.error('[getWebhookConfig] Failed to get Telegram webhook info:', error);
      }

      return {
        envUrl: process.env.PUBLIC_DOMAIN || null,
        configuredUrl: dbConfig?.configuredUrl || null,
        configMode: dbConfig?.configuredUrl ? 'manual' : 'env',
        configLocked: dbConfig?.configLocked || false,
        configuredAt: dbConfig?.configuredAt || null,
        configuredBy: dbConfig?.configuredBy || null,
        telegramStatus,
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
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }

      try {
        // 确定要使用的URL
        let configuredUrl: string | null = null;
        let fullWebhookUrl: string;

        if (input.useEnvUrl) {
          // 使用环境变量
          const envUrl = process.env.PUBLIC_DOMAIN;
          if (!envUrl) {
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: 'PUBLIC_DOMAIN environment variable is not set',
            });
          }
          fullWebhookUrl = `${envUrl}/api/telegram/webhook`;
        } else {
          // 使用手动配置的URL
          if (!input.url) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: 'URL is required when not using environment variable',
            });
          }
          configuredUrl = input.url;
          fullWebhookUrl = `${input.url}/api/telegram/webhook`;
        }

        // 更新Telegram webhook
        const { bot } = await import('./telegram/bot');
        await bot.telegram.setWebhook(fullWebhookUrl, {
          drop_pending_updates: false,
        });

        // 更新数据库配置
        const [existing] = await db.select()
          .from(webhookStatus)
          .where(eq(webhookStatus.service, 'telegram'))
          .limit(1);

        // 检查URL是否变化
        const urlChanged = existing?.configuredUrl !== configuredUrl;
        if (urlChanged && existing?.configuredUrl) {
          // URL发生变化，发送告警
          try {
            const { notifyOwner } = await import('./_core/notification');
            await notifyOwner({
              title: '⚠️ Telegram Webhook URL已变更',
              content: `管理员 ${ctx.user.name || ctx.user.openId} 修改了Webhook URL\n\n旧URL: ${existing.configuredUrl}\n新URL: ${configuredUrl || '使用环境变量'}\n\n时间: ${new Date().toLocaleString('zh-CN')}`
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
              isActive: true,
              lastSuccessAt: new Date(),
              errorCount: 0,
              lastErrorMessage: null,
              lastErrorAt: null,
              updatedAt: new Date(),
            })
            .where(eq(webhookStatus.service, 'telegram'));
        } else {
          await db.insert(webhookStatus).values({
            service: 'telegram',
            configuredUrl,
            configuredAt: new Date(),
            configuredBy: ctx.user.name || ctx.user.openId,
            webhookUrl: fullWebhookUrl,
            isActive: true,
            lastSuccessAt: new Date(),
            lastCheckAt: new Date(),
          });
        }

        // 记录操作日志
        await db.insert(adminLogs).values({
          adminUser: ctx.user.name || ctx.user.openId,
          action: 'UPDATE',
          targetConfig: 'telegram_webhook_url',
          oldValue: existing?.configuredUrl,
          newValue: configuredUrl || 'env',
        });

        return {
          success: true,
          message: 'Webhook URL更新成功',
          webhookUrl: fullWebhookUrl,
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

      try {
        const fullWebhookUrl = `${input.url}/api/telegram/webhook`;
        
        // 简单的连接测试：检查URL格式是否正确
        if (!input.url.startsWith('https://')) {
          throw new Error('Webhook URL must use HTTPS');
        }
        
        // 记录开始时间
        const startTime = Date.now();
        
        // 测试连接（调用Telegram API的getWebhookInfo）
        const { bot } = await import('./telegram/bot');
        const webhookInfo = await bot.telegram.getWebhookInfo();
        
        // 计算响应时间
        const responseTime = Date.now() - startTime;
        
        return {
          success: true,
          message: '连接测试成功',
          currentUrl: webhookInfo.url,
          testUrl: fullWebhookUrl,
          responseTime,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Connection test failed',
        });
      }
    }),

  // 锁定/解锁Webhook配置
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
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }

      const [existing] = await db.select()
        .from(webhookStatus)
        .where(eq(webhookStatus.service, 'telegram'))
        .limit(1);

      if (!existing) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Webhook configuration not found',
        });
      }

      await db.update(webhookStatus)
        .set({
          configLocked: input.locked,
          updatedAt: new Date(),
        })
        .where(eq(webhookStatus.service, 'telegram'));

      // 记录操作日志
      await db.insert(adminLogs).values({
        adminUser: ctx.user.name || ctx.user.openId,
        action: 'UPDATE',
        targetConfig: 'telegram_webhook_lock',
        oldValue: existing.configLocked ? 'true' : 'false',
        newValue: input.locked ? 'true' : 'false',
      });

      return {
        success: true,
        message: input.locked ? '配置已锁定' : '配置已解锁',
      };
    }),

  // 获取Bot性能指标
  getBotPerformance: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }

      try {
        // 获取今日的开始时间（UTC 00:00:00）
        const todayStart = new Date();
        todayStart.setUTCHours(0, 0, 0, 0);

        // 查询今日的webhook日志
        const todayLogs = await db.select()
          .from(webhookLogs)
          .where(sql`${webhookLogs.service} = 'telegram' AND ${webhookLogs.createdAt} >= ${todayStart}`);

        // 计算性能指标
        const totalMessages = todayLogs.length;
        const successMessages = todayLogs.filter(log => log.status === 'success').length;
        const successRate = totalMessages > 0 ? (successMessages / totalMessages * 100).toFixed(1) : '0.0';

        // 计算平均响应时间（只计算成功的请求）
        const responseTimes = todayLogs
          .filter(log => log.status === 'success' && log.responseTime)
          .map(log => log.responseTime!);
        const avgResponseTime = responseTimes.length > 0
          ? Math.round(responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length)
          : 0;

        return {
          todayMessages: totalMessages,
          successRate: parseFloat(successRate),
          avgResponseTime,
        };
      } catch (error: any) {
        console.error('[getBotPerformance] Failed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to get bot performance',
        });
      }
    }),

  // 获取Bot重启历史记录
  getBotRestartHistory: protectedProcedure
    .query(async ({ ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
      }

      const db = await getDb();
      if (!db) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database not available',
        });
      }

      try {
        // 查询最近10条重启记录
        const history = await db.select()
          .from(botRestartHistory)
          .where(eq(botRestartHistory.service, 'telegram'))
          .orderBy(desc(botRestartHistory.createdAt))
          .limit(10);

        return history;
      } catch (error: any) {
        console.error('[getBotRestartHistory] Failed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to get bot restart history',
        });
      }
    }),

  /**
   * 获取自动重启配置
   */
  getAutoRestartConfig: adminProcedure
    .query(async () => {
      const { loadAutoRestartConfig, getAutoRestartStatus } = await import('./telegram/autoRestart');
      
      const config = await loadAutoRestartConfig();
      const status = await getAutoRestartStatus();

      return {
        enabled: config.enabled,
        checkInterval: config.checkInterval,
        maxRetries: config.maxRetries,
        errorThreshold: config.errorThreshold,
        status: {
          lastRestartAt: status.lastRestartAt,
          restartCount: status.restartCount,
          consecutiveFailures: status.consecutiveFailures,
        },
      };
    }),

  /**
   * 更新自动重启配置
   */
  updateAutoRestartConfig: adminProcedure
    .input(z.object({
      enabled: z.boolean().optional(),
      checkInterval: z.number().min(30).max(300).optional(),
      maxRetries: z.number().min(1).max(5).optional(),
      errorThreshold: z.number().min(1).max(10).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { saveAutoRestartConfig } = await import('./telegram/autoRestart');

      try {
        await saveAutoRestartConfig(input);

        // 记录管理员操作
        const db = await getDb();
        if (db) {
          await db.insert(adminLogs).values({
            adminUser: ctx.user.displayName || ctx.user.name || ctx.user.email || ctx.user.openId || 'admin',
            action: 'UPDATE',
            targetConfig: 'telegram_auto_restart',
            oldValue: null,
            newValue: JSON.stringify(input),
          });
        }

        return {
          success: true,
          message: '配置已更新',
        };
      } catch (error: any) {
        console.error('[updateAutoRestartConfig] Failed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to update config',
        });
      }
    }),

  /**
   * 手动触发测试重启
   */
  testAutoRestart: adminProcedure
    .mutation(async ({ ctx }) => {
      const { testAutoRestart } = await import('./telegram/autoRestart');

      try {
        const result = await testAutoRestart();

        // 记录管理员操作
        const db = await getDb();
        if (db) {
          await db.insert(adminLogs).values({
            adminUser: ctx.user.displayName || ctx.user.name || ctx.user.email || ctx.user.openId || 'admin',
            action: 'TEST',
            targetConfig: 'telegram_auto_restart',
            oldValue: null,
            newValue: result.message,
          });
        }

        return result;
      } catch (error: any) {
        console.error('[testAutoRestart] Failed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || 'Failed to test auto restart',
        });
      }
    }),
});
