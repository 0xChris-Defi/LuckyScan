import { z } from "zod";
import { protectedProcedure, router } from "./_core/trpc";
import { getUserWallets, bindWallet, unbindWallet } from "./walletDb";
import { TRPCError } from "@trpc/server";
import { randomBytes } from "crypto";
import { verifyMessage } from "viem";
import { getDb } from "./db";
import { walletNonces } from "../drizzle/schema";
import { eq, and, gt } from "drizzle-orm";

/**
 * 钱包绑定路由 - 用于账号设置页面绑定额外钱包
 */
export const walletBindingRouter = router({
  /**
   * 获取用户已绑定的所有钱包
   */
  getWallets: protectedProcedure.query(async ({ ctx }) => {
    const wallets = await getUserWallets(ctx.user.id);
    return wallets;
  }),

  /**
   * 获取nonce用于绑定钱包签名验证
   */
  getBindNonce: protectedProcedure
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

      return {
        nonce,
        message: `Bind wallet to LuckyScan account\n\nSign this message to prove you own this wallet address.\n\nNonce: ${nonce}\nAddress: ${address}`,
      };
    }),

  /**
   * 绑定钱包（需要签名验证）
   */
  bindWallet: protectedProcedure
    .input(
      z.object({
        address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid EVM address"),
        signature: z.string(),
        message: z.string(),
        walletType: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { address, signature, message, walletType } = input;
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

      // 2. 验证签名
      let isValid = false;
      try {
        isValid = await verifyMessage({
          address: address as `0x${string}`,
          message,
          signature: signature as `0x${string}`,
        });
      } catch (error) {
        console.error("[WalletBinding] Signature verification failed:", error);
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid signature",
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

      // 4. 绑定钱包
      try {
        const wallet = await bindWallet(ctx.user.id, "evm", lowerAddress, walletType);
        return {
          success: true,
          wallet,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error.message || "Failed to bind wallet",
        });
      }
    }),

  /**
   * 解绑钱包
   */
  unbindWallet: protectedProcedure
    .input(
      z.object({
        walletId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        await unbindWallet(ctx.user.id, input.walletId);
        return {
          success: true,
        };
      } catch (error: any) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error.message || "Failed to unbind wallet",
        });
      }
    }),
});
