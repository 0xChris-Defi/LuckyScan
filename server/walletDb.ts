import { getDb } from "./db";
import { walletAccounts, type InsertWalletAccount, type WalletAccount } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

/**
 * 获取用户的所有钱包
 */
export async function getUserWallets(userId: number): Promise<WalletAccount[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const wallets = await db
    .select()
    .from(walletAccounts)
    .where(eq(walletAccounts.userId, userId));

  return wallets;
}

/**
 * 绑定钱包到用户账号
 */
export async function bindWallet(
  userId: number,
  chainType: "evm" | "solana",
  walletAddress: string,
  walletType?: string
): Promise<WalletAccount> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // 检查钱包是否已被其他用户绑定
  const [existing] = await db
    .select()
    .from(walletAccounts)
    .where(
      and(
        eq(walletAccounts.chainType, chainType),
        eq(walletAccounts.walletAddress, walletAddress.toLowerCase())
      )
    )
    .limit(1);

  if (existing) {
    if (existing.userId === userId) {
      // 已经绑定到当前用户，直接返回
      return existing;
    } else {
      throw new Error("This wallet is already bound to another account");
    }
  }

  // 插入新钱包
  const [result] = await db
    .insert(walletAccounts)
    .values({
      userId,
      chainType,
      walletAddress: walletAddress.toLowerCase(),
      walletType,
    })
    .$returningId();

  const [wallet] = await db
    .select()
    .from(walletAccounts)
    .where(eq(walletAccounts.id, result.id))
    .limit(1);

  return wallet!;
}

/**
 * 解绑钱包
 */
export async function unbindWallet(
  userId: number,
  walletId: number
): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // 验证钱包属于该用户
  const [wallet] = await db
    .select()
    .from(walletAccounts)
    .where(
      and(
        eq(walletAccounts.id, walletId),
        eq(walletAccounts.userId, userId)
      )
    )
    .limit(1);

  if (!wallet) {
    throw new Error("Wallet not found or does not belong to you");
  }

  // 删除钱包
  await db
    .delete(walletAccounts)
    .where(eq(walletAccounts.id, walletId));

  return true;
}
