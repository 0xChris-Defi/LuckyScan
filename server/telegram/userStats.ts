import { getDb } from '../db';
import { telegramUsers, telegramGroups } from '../../drizzle/schema';
import { eq, sql } from 'drizzle-orm';
import type { Context } from 'telegraf';

export type InteractionType = 'message' | 'effective' | 'query';

/**
 * 记录或更新Telegram用户统计数据
 * 在每次用户与Bot互动时调用
 * @param ctx Telegraf context
 * @param type 互动类型
 *   - 'message': 普通消息（只增加interactionCount）
 *   - 'effective': 有效互动（增加interactionCount和effectiveInteractionCount）
 *   - 'query': CA查询（增加所有计数器）
 */
export async function recordUserInteraction(ctx: Context, type: InteractionType = 'message') {
  try {
    const db = await getDb();
    if (!db) {
      console.error('[User Stats] Database not available');
      return;
    }

    // 获取用户信息
    const from = ctx.from;
    if (!from) return;

    const telegramId = from.id.toString();
    const username = from.username;
    const firstName = from.first_name;
    const lastName = from.last_name;
    const isBot = from.is_bot || false;
    const languageCode = from.language_code;

    // 检查用户是否已存在
    const existingUser = await db
      .select()
      .from(telegramUsers)
      .where(eq(telegramUsers.telegramId, telegramId))
      .limit(1);

    const now = new Date();

    if (existingUser.length > 0) {
      // 用户已存在，根据互动类型更新不同的计数器
      const updateData: any = {
        username,
        firstName,
        lastName,
        languageCode,
        lastInteractionAt: now,
        interactionCount: sql`${telegramUsers.interactionCount} + 1`,
        updatedAt: now,
      };

      // 根据互动类型增加相应计数器
      if (type === 'effective' || type === 'query') {
        updateData.effectiveInteractionCount = sql`${telegramUsers.effectiveInteractionCount} + 1`;
      }
      if (type === 'query') {
        updateData.queryCount = sql`${telegramUsers.queryCount} + 1`;
      }

      await db
        .update(telegramUsers)
        .set(updateData)
        .where(eq(telegramUsers.telegramId, telegramId));
    } else {
      // 新用户，插入记录
      await db.insert(telegramUsers).values({
        telegramId,
        username,
        firstName,
        lastName,
        isBot,
        languageCode,
        firstInteractionAt: now,
        lastInteractionAt: now,
        interactionCount: 1,
        effectiveInteractionCount: (type === 'effective' || type === 'query') ? 1 : 0,
        queryCount: type === 'query' ? 1 : 0,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (error) {
    console.error('[User Stats] Failed to record user interaction:', error);
  }
}

/**
 * 记录或更新Telegram群组统计数据
 * 在Bot加入群组或群组中有互动时调用
 */
export async function recordGroupInteraction(ctx: Context) {
  try {
    const db = await getDb();
    if (!db) {
      console.error('[Group Stats] Database not available');
      return;
    }

    const chat = ctx.chat;
    if (!chat || (chat.type !== 'group' && chat.type !== 'supergroup' && chat.type !== 'channel')) {
      return;
    }

    const telegramGroupId = chat.id.toString();
    const title = 'title' in chat ? chat.title : undefined;
    const groupType = chat.type;
    const username = 'username' in chat ? chat.username : undefined;

    // 检查群组是否已存在
    const existingGroup = await db
      .select()
      .from(telegramGroups)
      .where(eq(telegramGroups.telegramGroupId, telegramGroupId))
      .limit(1);

    const now = new Date();

    if (existingGroup.length > 0) {
      // 群组已存在，更新最后活跃时间
      await db
        .update(telegramGroups)
        .set({
          title,
          username,
          lastActiveAt: now,
          isActive: true,
          updatedAt: now,
        })
        .where(eq(telegramGroups.telegramGroupId, telegramGroupId));
    } else {
      // 新群组，插入记录
      await db.insert(telegramGroups).values({
        telegramGroupId,
        title,
        groupType,
        username,
        memberCount: 0, // 无法直接获取成员数，需要通过Bot API单独查询
        joinedAt: now,
        lastActiveAt: now,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
    }
  } catch (error) {
    console.error('[Group Stats] Failed to record group interaction:', error);
  }
}
