import "dotenv/config";
console.log('✨✨✨✨✨ [MODULE LOADED] server/_core/index.ts 模块被加载了！');
import express from "express";
import { createServer } from "http";
import net from "net";
import session from "express-session";
import passport from "passport";
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import csrf from 'csurf';
import helmet from "helmet";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import oauthRouter from "../oauthRouter";
import { corsMiddleware } from "./cors";
// bot模块将在loadBotTokenFromDatabase()之后动态导入，以确保使用正确的Token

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
  // 从数据库加载 Bot Token
  try {
    // 导入数据库模块
    const { getDb } = await import('../db');
    const { systemConfig } = await import('../../drizzle/schema');
    const { eq } = await import('drizzle-orm');
    
    // 获取数据库连接
    const db = await getDb();
    if (!db) {
      console.log('[Bot Token] 数据库未初始化，使用环境变量');
      return;
    }
    
    // 查询数据库中的Bot Token
    const result = await db.select().from(systemConfig).where(eq(systemConfig.configKey, 'telegram.bot_token')).limit(1);
    
    if (result.length > 0 && result[0].configValue) {
      // 覆盖环境变量
      process.env.TELEGRAM_BOT_TOKEN = result[0].configValue;
      console.log('[Bot Token] ✅ 使用数据库中配置的 Bot Token');
      // 安全性：不输出 token 内容
    } else {
      console.log('[Bot Token] 数据库中未配置 Token，使用环境变量');
    }
  } catch (error) {
    console.error('[Bot Token] 读取数据库 Token 失败:', error);
    console.log('[Bot Token] 回退到环境变量');
  }
}

async function startServer() {
  console.log('🚀🚀🚀 [DEBUG] startServer 函数被调用了！');
  // 在启动服务器之前，从数据库读取Bot Token并设置到环境变量
  console.log('👉 [DEBUG] 准备调用 loadBotTokenFromDatabase()...');
  await loadBotTokenFromDatabase();
  console.log('✅ [DEBUG] loadBotTokenFromDatabase() 执行完毕！');
  console.log('🤖 [DEBUG] Bot Token已更新，将在需要时动态导入bot模块');
  
  const app = express();
  const server = createServer(app);
  
  // CORS 配置
  app.use(corsMiddleware);
  
  // Security headers with helmet
  app.use(helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "https://api.dexscreener.com"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    } : false,
    crossOriginEmbedderPolicy: false, // Allow embedding for OAuth
    frameguard: { action: 'deny' },
    hsts: {
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true,
    },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));
  
  // Global API rate limiting for security
  const globalLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 50, // 降低全局限制
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/', globalLimiter);
  
  // 登录端点严格限流
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 attempts
    skipSuccessfulRequests: true,
    message: 'Too many login attempts, please try again later.',
  });
  app.use('/auth/google', authLimiter);
  app.use('/auth/twitter', authLimiter);
  
  // Cookie parser 用于 CSRF 保护
  app.use(cookieParser());
  
  // CSRF 保护（仅在生产环境启用）
  const csrfProtection = csrf({ cookie: true });
  if (process.env.NODE_ENV === 'production') {
    // 为敏感操作添加 CSRF 保护
    app.get('/api/csrf-token', csrfProtection, (req, res) => {
      res.json({ csrfToken: req.csrfToken() });
    });
    // tRPC 路由需要 CSRF token
    app.use('/api/trpc', (req, res, next) => {
      if (req.method === 'POST') {
        csrfProtection(req, res, next);
      } else {
        next();
      }
    });
  }
  
  // Configure body parser with reasonable size limits
  app.use(express.json({ limit: "10mb" })); // Reduced from 50mb for security
  app.use(express.urlencoded({ limit: "10mb", extended: true }));
  
  // Session configuration for Passport.js OAuth
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "luckyscan-oauth-secret-change-in-production",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: 'strict', // CSRF protection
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
  
  // Debug endpoint to check Bot Token
  app.get('/api/debug/bot-token', async (req, res) => {
    try {
      const { bot } = await import('../telegram/bot');
      const tokenPrefix = bot.token?.substring(0, 20) || 'undefined';
      res.json({
        success: true,
        tokenPrefix: tokenPrefix + '...',
        envTokenPrefix: process.env.TELEGRAM_BOT_TOKEN?.substring(0, 20) + '...',
        isProductionBot: tokenPrefix.startsWith('8504366524')
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  
  // Telegram Webhook
  app.post('/api/telegram/webhook', async (req, res) => {
    try {
      console.log('[Telegram Webhook] Received update:', JSON.stringify(req.body).substring(0, 200));
      
      // 动态导入bot实例
      console.log('[Telegram Webhook] Importing bot module...');
      const { bot } = await import('../telegram/bot');
      console.log('[Telegram Webhook] Bot module imported successfully');
      
      console.log('[Telegram Webhook] Calling bot.handleUpdate...');
      await bot.handleUpdate(req.body);
      console.log('[Telegram Webhook] bot.handleUpdate completed successfully');
      
      res.status(200).send('OK');
    } catch (error) {
      console.error('[Telegram Webhook] Error handling update:');
      console.error('[Telegram Webhook] Error message:', error instanceof Error ? error.message : String(error));
      console.error('[Telegram Webhook] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      res.status(500).send('Internal Server Error');
    }
  });
  
  // OG Image API (using node-canvas with cache)
  app.get("/api/og/:ca", async (req, res) => {
    try {
      const { ca } = req.params;
      
      if (!ca) {
        return res.status(400).json({ error: "缺少 CA 参数" });
      }
      
      // 导入数据库模块
      const { getDb } = await import("../db");
      const { ogImageCache } = await import("../../drizzle/schema");
      const { eq, lt } = await import("drizzle-orm");
      const db = await getDb();
      
      // 1. 检查缓存
      const cached = await db
        .select()
        .from(ogImageCache)
        .where(eq(ogImageCache.contractAddress, ca))
        .limit(1);
      
      // 如果缓存存在且未过期，直接返回
      if (cached.length > 0) {
        const cache = cached[0];
        const now = new Date();
        
        if (cache.expiresAt > now) {
          console.log(`[OG Image] Cache hit for ${ca}`);
          const imageBuffer = Buffer.from(cache.imageBuffer, "base64");
          
          res.setHeader("Content-Type", "image/png");
          res.setHeader("Cache-Control", "public, max-age=86400"); // 24小时
          res.setHeader("X-Cache", "HIT");
          return res.send(imageBuffer);
        } else {
          // 缓存已过期，删除旧缓存
          console.log(`[OG Image] Cache expired for ${ca}, deleting...`);
          await db.delete(ogImageCache).where(eq(ogImageCache.contractAddress, ca));
        }
      }
      
      // 2. 生成新图片
      console.log(`[OG Image] Cache miss for ${ca}, generating...`);
      const { generateOGImage } = await import("../ogImageCanvas.js");
      const imageBuffer = await generateOGImage(ca);
      
      // 3. 存储到缓存
      const imageBase64 = imageBuffer.toString("base64");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时后过期
      
      await db.insert(ogImageCache).values({
        contractAddress: ca,
        imageBuffer: imageBase64,
        imageSize: imageBuffer.length,
        expiresAt,
      }).onDuplicateKeyUpdate({
        set: {
          imageBuffer: imageBase64,
          imageSize: imageBuffer.length,
          expiresAt,
          createdAt: new Date(),
        },
      });
      
      console.log(`[OG Image] Cached for ${ca}, size: ${imageBuffer.length} bytes`);
      
      // 4. 返回图片
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Cache-Control", "public, max-age=86400"); // 24小时
      res.setHeader("X-Cache", "MISS");
      res.send(imageBuffer);
    } catch (error) {
      console.error("[OG Image] Generation failed:", error);
      res.status(500).json({ error: "生成图片失败" });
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
        // 动态导入startBot函数
        const { startBot: startBotFunc } = await import('../telegram/bot');
        await startBotFunc(webhookUrl);
        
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
      // 检查数据库中是否配置了webhook URL
      const webhookBaseUrl = await getWebhookBaseUrl();
      
      if (webhookBaseUrl) {
        console.log('[Server] Webhook URL configured in database, starting Bot...');
        setTimeout(async () => {
          await startBotWithRetry(5, 3000);
        }, 2000); // 延迟2秒启动
      } else {
        console.warn('[Server] No webhook URL configured in database.');
        console.warn('[Server] To start Bot, configure webhook URL in Admin panel.');
      }
    } else {
      console.warn('[Server] TELEGRAM_BOT_TOKEN not set, Telegram Bot will not start');
    }
  });
}

startServer().catch(console.error);
