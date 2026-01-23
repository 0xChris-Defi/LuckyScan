import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { randomBytes } from "crypto";
import { verifyMessage } from "viem";
import { SiweMessage } from "siwe";
import { getDb } from "./db";
import { walletNonces, users } from "../drizzle/schema";
import { eq, and, gt } from "drizzle-orm";
import { sdk } from "./_core/sdk";
import { getSessionCookieOptions } from "./_core/cookies";
import { COOKIE_NAME } from "@shared/const";

/**
 * 钱包认证路由 - 简化版（只支持EVM链）
 * 
 * 流程：
 * 1. 前端调用 getNonce 获取随机nonce
 * 2. 前端使用钱包签名消息（包含nonce）
 * 3. 前端调用 login 验证签名并创建session
 * 4. 前端调用 logout 清除session
 */

export const walletAuthRouter = router({
  /**
   * 获取nonce用于签名验证
   */
  getNonce: publicProcedure
    .input(
      z.object({
        address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid EVM address"),
      })
    )
    .mutation(async ({ input }) => {
      const { address } = input;
      const nonce = randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5分钟有效期

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

      // 删除该地址的旧nonce
      await db.delete(walletNonces).where(eq(walletNonces.walletAddress, address.toLowerCase()));

      // 插入新nonce
      await db.insert(walletNonces).values({
        walletAddress: address.toLowerCase(),
        nonce,
        expiresAt,
      });

      // 返回nonce，前端使用SIWE标准格式生成消息
      return {
        nonce,
      };
    }),

  /**
   * 验证签名并登录
   */
  login: publicProcedure
    .input(
      z.object({
        address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid EVM address"),
        signature: z.string(),
        message: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { address, signature, message } = input;
      const lowerAddress = address.toLowerCase();

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

      // 1. 验证nonce是否存在且未过期
      const [nonceRecord] = await db
        .select()
        .from(walletNonces)
        .where(
          and(
            eq(walletNonces.walletAddress, lowerAddress),
            gt(walletNonces.expiresAt, new Date())
          )
        )
        .limit(1);

      if (!nonceRecord) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid or expired nonce. Please request a new one.",
        });
      }

      // 2. 使用SIWE验证签名
      let isValid = false;
      try {
        // 解析SIWE消息
        const siweMessage = new SiweMessage(message);
        
        // 验证地址匹配
        if (siweMessage.address.toLowerCase() !== lowerAddress) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Address mismatch",
          });
        }
        
        // 验证nonce匹配
        if (siweMessage.nonce !== nonceRecord.nonce) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Nonce mismatch",
          });
        }
        
        // 验证签名
        const verificationResult = await siweMessage.verify({ signature });
        isValid = verificationResult.success;
      } catch (error) {
        console.error("[WalletAuth] SIWE verification failed:", error);
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error instanceof Error ? error.message : "Invalid signature",
        });
      }

      if (!isValid) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid signature",
        });
      }

      // 3. 删除已使用的nonce（防止重放攻击）
      await db.delete(walletNonces).where(eq(walletNonces.walletAddress, lowerAddress));

      // 4. 查找或创建用户
      let [user] = await db
        .select()
        .from(users)
        .where(eq(users.walletAddress, lowerAddress))
        .limit(1);

      if (!user) {
        // 创建新用户，为钱包用户生成虚拟openId
        const virtualOpenId = `wallet:${lowerAddress}`;
        const [insertResult] = await db.insert(users).values({
          openId: virtualOpenId,
          walletAddress: lowerAddress,
          displayName: `${address.slice(0, 6)}...${address.slice(-4)}`,
          loginMethod: 'wallet',
          role: 'user',
        });
        const userId = Number(insertResult.insertId);
        [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      } else {
        // 如果老用户没有openId，补充一个
        if (!user.openId) {
          const virtualOpenId = `wallet:${lowerAddress}`;
          await db.update(users)
            .set({ 
              openId: virtualOpenId,
              lastLoginAt: new Date() 
            })
            .where(eq(users.id, user.id));
          user.openId = virtualOpenId;
        } else {
          // 更新最后登录时间
          await db.update(users)
            .set({ lastLoginAt: new Date() })
            .where(eq(users.id, user.id));
        }
      }

      // 5. 创建session JWT token（使用openId而不是user.id）
      if (!user.openId) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "User openId is missing",
        });
      }
      
      const sessionToken = await sdk.createSessionToken(user.openId, {
        name: user.displayName || "",
      });

      // 6. 设置session cookie
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, {
        ...cookieOptions,
        maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year in milliseconds
      });

      return {
        success: true,
        user: {
          id: user.id,
          walletAddress: user.walletAddress,
          displayName: user.displayName,
          role: user.role,
        },
      };
    }),

  /**
   * 登出
   */
  logout: protectedProcedure.mutation(async ({ ctx }) => {
    // 清除session cookie
    ctx.res.clearCookie(COOKIE_NAME, {
      ...getSessionCookieOptions(ctx.req),
    });
    return { success: true };
  }),
});
