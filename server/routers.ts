import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { getDb } from "./db";
import { oauthAccounts } from "../drizzle/schema";
import { divinationRouter } from "./divinationRouter";
import { historyRouter } from "./historyRouter";
import { favoritesRouter } from "./favoritesRouter";
import { walletAuthRouter } from "./walletAuth";
import { adminRouter } from "./adminRouter";
import { siteRouter } from "./siteRouter";
import { uploadRouter } from "./uploadRouter";
import { footerRouter } from "./footerRouter";
import { tgBotRouter } from "./tgBotRouter";
import { dashboardRouter } from './dashboardRouter';
import { queueMonitorRouter } from './queueMonitorRouter';

import { getOKXTokenData } from './_core/okx';


export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  divination: divinationRouter,
  history: historyRouter,
  favorites: favoritesRouter,
  walletAuth: walletAuthRouter,
  admin: adminRouter,
  site: siteRouter,
  upload: uploadRouter,
  footer: footerRouter,
  tgBot: tgBotRouter,
  dashboard: dashboardRouter,
  queueMonitor: queueMonitorRouter,

  
  token: router({
    // 获取代币链上数据（持币地址数、市值等）
    getOnchainData: publicProcedure
      .input(z.object({ contractAddress: z.string() }))
      .query(async ({ input }) => {
        try {
          const data = await getOKXTokenData(input.contractAddress);
          return {
            success: true,
            data,
          };
        } catch (error) {
          console.error('Failed to fetch token data from OKX:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      }),
  }),

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    
    // 获取当前用户绑定的OAuth账号
    getOAuthAccounts: protectedProcedure.query(async ({ ctx }) => {
      const db = await getDb();
      if (!db) return [];
      
      const accounts = await db
        .select({
          provider: oauthAccounts.provider,
          email: oauthAccounts.email,
          name: oauthAccounts.name,
          avatarUrl: oauthAccounts.avatarUrl,
        })
        .from(oauthAccounts)
        .where(eq(oauthAccounts.userId, ctx.user.id));
      
      return accounts;
    }),
    
    // 解绑OAuth账号
    unbindOAuth: protectedProcedure
      .input(
        z.object({
          provider: z.enum(["google", "twitter"]),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) {
          throw new Error("Database not available");
        }
        
        await db
          .delete(oauthAccounts)
          .where(
            and(
              eq(oauthAccounts.userId, ctx.user.id),
              eq(oauthAccounts.provider, input.provider)
            )
          );
        
        return { success: true };
      }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
