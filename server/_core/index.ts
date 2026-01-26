import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import session from "express-session";
import passport from "passport";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import oauthRouter from "../oauthRouter";
import { startBot, bot } from "../telegram/bot";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

// 从数据库读取Bot Token并设置到环境变量
async function loadBotTokenFromDatabase() {
  try {
    const { getDb } = await import('../db');
    const { systemConfig } = await import('../../drizzle/schema');
    const { eq } = await import('drizzle-orm');
    
    const db = await getDb();
    if (!db) {
      console.log('[Bot Token] 数据库未初始化，使用环境变量');
      return;
    }
    
    const result = await db.select().from(systemConfig).where(eq(systemConfig.configKey, 'telegram.bot_token')).limit(1);
    
    if (result.length > 0 && result[0].configValue) {
      // 覆盖环境变量
      process.env.TELEGRAM_BOT_TOKEN = result[0].configValue;
      console.log('[Bot Token] 使用数据库中配置的 Bot Token');
    } else {
      console.log('[Bot Token] 数据库中未配置 Token，使用环境变量');
    }
  } catch (error) {
    console.error('[Bot Token] 读取数据库 Token 失败:', error);
    console.log('[Bot Token] 回退到环境变量');
  }
}

async function startServer() {
  // 在启动服务器之前，从数据库读取Bot Token并设置到环境变量
  await loadBotTokenFromDatabase();
  
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  
  // Session configuration for Passport.js OAuth
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "luckyscan-oauth-secret-change-in-production",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      },
    })
  );
  
  // Initialize Passport.js
  app.use(passport.initialize());
  app.use(passport.session());
  
  // OAuth routes (Google, Twitter)
  app.use("/auth", oauthRouter);
  
  // Manus OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);
  
  // Telegram Webhook
  app.post('/api/telegram/webhook', async (req, res) => {
    try {
      // 使用telegraf的secretPathComponent来验证请求（可选）
      await bot.handleUpdate(req.body);
      res.status(200).send('OK');
    } catch (error) {
      console.error('[Telegram Webhook] Error handling update:', error);
      res.status(500).send('Internal Server Error');
    }
  });
  
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  // 获取Webhook URL（带降级策略）
  async function getWebhookBaseUrl(): Promise<string | null> {
    try {
      // 优先级1：数据库配置的URL
      const { getDb } = await import('../db');
      const db = await getDb();
      
      if (db) {
        const { webhookStatus } = await import('../../drizzle/schema');
        const { eq } = await import('drizzle-orm');
        
        const [status] = await db.select()
          .from(webhookStatus)
          .where(eq(webhookStatus.service, 'telegram'))
          .limit(1);
        
        if (status?.configuredUrl) {
          console.log('[Server] Using configured webhook URL from database:', status.configuredUrl);
          return status.configuredUrl;
        }
      }
    } catch (dbError) {
      console.warn('[Server] Failed to query database for webhook URL:', dbError);
    }
    
    // 优先级2：环境变量 PUBLIC_DOMAIN
    if (process.env.PUBLIC_DOMAIN) {
      console.log('[Server] Using PUBLIC_DOMAIN environment variable:', process.env.PUBLIC_DOMAIN);
      return process.env.PUBLIC_DOMAIN;
    }
    
    console.error('[Server] No webhook URL available (neither configured_url nor PUBLIC_DOMAIN is set)');
    return null;
  }

  // 启动Bot的重试逻辑
  async function startBotWithRetry(maxRetries = 5, retryDelay = 3000): Promise<boolean> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[Server] Attempting to start Telegram Bot (attempt ${attempt}/${maxRetries})...`);
        
        // 获取Webhook URL（带降级策略）
        const webhookBaseUrl = await getWebhookBaseUrl();
        
        if (!webhookBaseUrl) {
          throw new Error('No webhook URL available');
        }
        
        const webhookUrl = `${webhookBaseUrl}/api/telegram/webhook`;
        await startBot(webhookUrl);
        
        console.log('✅ [Server] Telegram Bot started successfully');
        return true;
      } catch (error) {
        console.error(`❌ [Server] Failed to start Telegram Bot (attempt ${attempt}/${maxRetries}):`, {
          error: error instanceof Error ? error.message : String(error),
        });
        
        if (attempt < maxRetries) {
          console.log(`[Server] Retrying in ${retryDelay}ms...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
      }
    }
    
    // 所有重试都失败，发送告警
    console.error('❌ [Server] Failed to start Telegram Bot after all retries');
    try {
      const { notifyOwner } = await import('./notification');
      await notifyOwner({
        title: '🚨 Telegram Bot启动失败',
        content: `服务器重启后，Bot启动失败（尝试${maxRetries}次）\n\n请在Admin后台检查webhook配置并手动重启`
      });
    } catch (notifyError) {
      console.error('[Server] Failed to send notification:', notifyError);
    }
    
    return false;
  }

  server.listen(port, async () => {
    console.log(`Server running on http://localhost:${port}/`);
    
    // 启动Telegram Bot（带重试）
    if (process.env.TELEGRAM_BOT_TOKEN) {
      // 检查是否为生产环境（通过NODE_ENV或PUBLIC_DOMAIN判断）
      const isProduction = process.env.NODE_ENV === 'production' || 
                          (process.env.PUBLIC_DOMAIN && !process.env.PUBLIC_DOMAIN.includes('manus.computer'));
      
      if (!isProduction) {
        console.warn('[Server] Development environment detected. Telegram Bot auto-start is DISABLED to prevent overwriting production webhook.');
        console.warn('[Server] To start Bot in development, manually configure webhook URL in Admin panel.');
      } else {
        // 只在生产环境启动Bot
        setTimeout(async () => {
          await startBotWithRetry(5, 3000);
        }, 2000); // 延蠅2秒启动
      }
    } else {
      console.warn('[Server] TELEGRAM_BOT_TOKEN not set, Telegram Bot will not start');
    }
  });
}

startServer().catch(console.error);
