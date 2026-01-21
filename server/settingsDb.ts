import { getDb } from "./db";
import { userSettings, type InsertUserSettings, type UserSettings } from "../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * 获取用户设置
 * 如果不存在则创建默认设置
 */
export async function getUserSettings(userId: number): Promise<UserSettings> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const [settings] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  if (settings) {
    return settings;
  }

  // 创建默认设置
  const [newSettings] = await db
    .insert(userSettings)
    .values({
      userId,
      notifyDivination: 1,
      notifyHotTokens: 1,
      notifySystem: 1,
      publicHistory: 0,
      allowAnalytics: 1,
    })
    .$returningId();

  const [created] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.id, newSettings.id))
    .limit(1);

  return created!;
}

/**
 * 更新用户设置
 */
export async function updateUserSettings(
  userId: number,
  updates: Partial<Omit<InsertUserSettings, "userId" | "id" | "createdAt" | "updatedAt">>
): Promise<UserSettings> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // 确保设置存在
  await getUserSettings(userId);

  // 更新设置
  await db
    .update(userSettings)
    .set(updates)
    .where(eq(userSettings.userId, userId));

  // 返回更新后的设置
  const [updated] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return updated!;
}
