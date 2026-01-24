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

async function startServer() {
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

  server.listen(port, async () => {
    console.log(`Server running on http://localhost:${port}/`);
    
    // 启动Telegram Bot（Webhook模式）
    if (process.env.TELEGRAM_BOT_TOKEN) {
      try {
        console.log('[Server] Setting up Telegram Bot webhook...');
        
        // 优先使用数据库中的configured_url，其次使用PUBLIC_DOMAIN
        const { getDb } = await import('../db');
        const db = await getDb();
        let webhookBaseUrl = process.env.PUBLIC_DOMAIN;
        
        if (db) {
          const { webhookStatus } = await import('../../drizzle/schema');
          const { eq } = await import('drizzle-orm');
          const [status] = await db.select()
            .from(webhookStatus)
            .where(eq(webhookStatus.service, 'telegram'))
            .limit(1);
          
          if (status?.configuredUrl) {
            webhookBaseUrl = status.configuredUrl;
            console.log('[Server] Using configured webhook URL from database:', webhookBaseUrl);
          } else {
            console.log('[Server] Using PUBLIC_DOMAIN environment variable:', webhookBaseUrl);
          }
        }
        
        if (!webhookBaseUrl) {
          console.error('[Server] No webhook URL available (neither configured_url nor PUBLIC_DOMAIN is set)');
          console.error('[Server] Telegram Bot will not work without a public HTTPS URL');
          return;
        }
        
        const webhookUrl = `${webhookBaseUrl}/api/telegram/webhook`;
        await startBot(webhookUrl);
        console.log('[Server] Telegram Bot webhook setup completed successfully');
      } catch (error) {
        console.error('[Server] Failed to setup Telegram Bot webhook:', {
          error: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined
        });
      }
    } else {
      console.warn('[Server] TELEGRAM_BOT_TOKEN not set, Telegram Bot will not start');
    }
  });
}

startServer().catch(console.error);
