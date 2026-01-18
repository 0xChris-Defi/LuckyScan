import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { verifyMessage } from "viem";
import * as nacl from "tweetnacl";
import bs58 from "bs58";
import {
  getUserByWallet,
  createUserFromWallet,
  bindWalletToUser,
  unbindWallet,
  getUserWallets,
  updateWalletLoginTime,
} from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// 简单的内存nonce存储（生产环境应使用Redis）
const nonceStore = new Map<string, { nonce: string; timestamp: number }>();

  // 清理过期nonce（5分钟）
setInterval(() => {
  const now = Date.now();
  const entries = Array.from(nonceStore.entries());
  for (const [key, value] of entries) {
    if (now - value.timestamp > 5 * 60 * 1000) {
      nonceStore.delete(key);
    }
  }
}, 60 * 1000);

/**
 * 生成随机nonce
 */
function generateNonce(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

/**
 * 验证Solana签名
 */
function verifySolanaSignature(publicKey: string, message: string, signature: string): boolean {
  try {
    const messageBytes = new TextEncoder().encode(message);
    const signatureBytes = bs58.decode(signature);
    const publicKeyBytes = bs58.decode(publicKey);
    
    return nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
  } catch (error) {
    console.error("[Solana Signature Verification Error]", error);
    return false;
  }
}

export const walletAuthRouter = router({
  /**
   * 获取登录nonce
   */
  getWalletNonce: publicProcedure
    .input(z.object({
      walletAddress: z.string(),
      chainType: z.enum(['evm', 'solana']),
    }))
    .mutation(async ({ input }) => {
      const nonce = generateNonce();
      const message = `Sign this message to login to Luckyscan:\n\nNonce: ${nonce}\nTimestamp: ${Date.now()}`;
      
      // 存储nonce
      nonceStore.set(`${input.chainType}:${input.walletAddress}`, {
        nonce,
        timestamp: Date.now(),
      });
      
      return { nonce, message };
    }),

  /**
   * 钱包登录
   */
  walletLogin: publicProcedure
    .input(z.object({
      walletAddress: z.string(),
      chainType: z.enum(['evm', 'solana']),
      signature: z.string(),
      message: z.string(),
      walletType: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // 1. 获取nonce
      const key = `${input.chainType}:${input.walletAddress}`;
      const stored = nonceStore.get(key);
      
      if (!stored) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Nonce expired or not found',
        });
      }

      // 2. 验证签名
      let isValid = false;

      if (input.chainType === 'evm') {
        // EVM签名验证
        try {
          const recoveredAddress = await verifyMessage({
            address: input.walletAddress as `0x${string}`,
            message: input.message,
            signature: input.signature as `0x${string}`,
          });
          isValid = recoveredAddress;
        } catch (error) {
          console.error("[EVM Signature Verification Error]", error);
          isValid = false;
        }
      } else {
        // Solana签名验证
        isValid = verifySolanaSignature(input.walletAddress, input.message, input.signature);
      }

      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid signature',
        });
      }

      // 3. 删除已使用的nonce
      nonceStore.delete(key);

      // 4. 查找或创建用户
      let user = await getUserByWallet(input.walletAddress, input.chainType);
      if (!user) {
        user = await createUserFromWallet({
          walletAddress: input.walletAddress,
          chainType: input.chainType,
          walletType: input.walletType,
        });
      } else {
        // 更新最后登录时间
        await updateWalletLoginTime(input.walletAddress, input.chainType);
      }

      // 5. 创建会话token
      const sessionToken = await sdk.createSessionToken(`wallet_${input.chainType}_${input.walletAddress}`, {
        name: user.name || "",
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      return {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    }),

  /**
   * 绑定钱包到当前用户
   */
  bindWallet: protectedProcedure
    .input(z.object({
      walletAddress: z.string(),
      chainType: z.enum(['evm', 'solana']),
      signature: z.string(),
      message: z.string(),
      walletType: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // 1. 验证签名（与登录相同）
      const key = `${input.chainType}:${input.walletAddress}`;
      const stored = nonceStore.get(key);
      
      if (!stored) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Nonce expired or not found',
        });
      }

      let isValid = false;

      if (input.chainType === 'evm') {
        try {
          const recoveredAddress = await verifyMessage({
            address: input.walletAddress as `0x${string}`,
            message: input.message,
            signature: input.signature as `0x${string}`,
          });
          isValid = recoveredAddress;
        } catch (error) {
          console.error("[EVM Signature Verification Error]", error);
          isValid = false;
        }
      } else {
        isValid = verifySolanaSignature(input.walletAddress, input.message, input.signature);
      }

      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid signature',
        });
      }

      nonceStore.delete(key);

      // 2. 绑定钱包
      await bindWalletToUser(ctx.user.id, {
        walletAddress: input.walletAddress,
        chainType: input.chainType,
        walletType: input.walletType,
      });

      return { success: true };
    }),

  /**
   * 解绑钱包
   */
  unbindWallet: protectedProcedure
    .input(z.object({
      walletAddress: z.string(),
      chainType: z.enum(['evm', 'solana']),
    }))
    .mutation(async ({ input, ctx }) => {
      await unbindWallet(ctx.user.id, input.walletAddress, input.chainType);
      return { success: true };
    }),

  /**
   * 获取当前用户绑定的所有钱包
   */
  getUserWallets: protectedProcedure
    .query(async ({ ctx }) => {
      const wallets = await getUserWallets(ctx.user.id);
      return wallets;
    }),
});
