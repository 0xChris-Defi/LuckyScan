import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "./db";
import { friendLinks } from "../drizzle/schema";
import { eq, asc, desc } from "drizzle-orm";

/**
 * 页脚配置相关路由
 * 处理友情链接的CRUD操作和页脚配置管理
 */
export const footerRouter = router({
  /**
   * 获取所有友情链接（公开接口）
   * 只返回已启用的链接，按sortOrder排序
   */
  getFriendLinks: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db)
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "数据库连接失败",
      });

    const links = await db
      .select()
      .from(friendLinks)
      .where(eq(friendLinks.isEnabled, true))
      .orderBy(asc(friendLinks.sortOrder), asc(friendLinks.id));

    return links;
  }),

  /**
   * 获取所有友情链接（管理员专用，包括未启用的）
   */
  getAllFriendLinks: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
    }

    const db = await getDb();
    if (!db)
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "数据库连接失败",
      });

    const links = await db
      .select()
      .from(friendLinks)
      .orderBy(asc(friendLinks.sortOrder), asc(friendLinks.id));

    return links;
  }),

  /**
   * 添加友情链接
   */
  addFriendLink: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1, "链接名称不能为空").max(100),
        url: z.string().url("请输入有效的URL"),
        description: z.string().max(255).optional(),
        sortOrder: z.number().int().default(0),
        isEnabled: z.boolean().default(true),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "数据库连接失败",
        });

      const result = await db.insert(friendLinks).values({
        name: input.name,
        url: input.url,
        description: input.description || null,
        sortOrder: input.sortOrder,
        isEnabled: input.isEnabled,
      });

      return { success: true, id: Number((result as any).insertId) };
    }),

  /**
   * 更新友情链接
   */
  updateFriendLink: protectedProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        name: z.string().min(1, "链接名称不能为空").max(100).optional(),
        url: z.string().url("请输入有效的URL").optional(),
        description: z.string().max(255).optional(),
        sortOrder: z.number().int().optional(),
        isEnabled: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "数据库连接失败",
        });

      const { id, ...updates } = input;

      // 检查链接是否存在
      const existing = await db
        .select()
        .from(friendLinks)
        .where(eq(friendLinks.id, id))
        .limit(1);

      if (existing.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "链接不存在" });
      }

      await db.update(friendLinks).set(updates).where(eq(friendLinks.id, id));

      return { success: true };
    }),

  /**
   * 删除友情链接
   */
  deleteFriendLink: protectedProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "数据库连接失败",
        });

      await db.delete(friendLinks).where(eq(friendLinks.id, input.id));

      return { success: true };
    }),

  /**
   * 批量更新友情链接排序
   */
  updateFriendLinksOrder: protectedProcedure
    .input(
      z.object({
        orders: z.array(
          z.object({
            id: z.number().int().positive(),
            sortOrder: z.number().int(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "需要管理员权限" });
      }

      const db = await getDb();
      if (!db)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "数据库连接失败",
        });

      // 批量更新排序
      for (const { id, sortOrder } of input.orders) {
        await db
          .update(friendLinks)
          .set({ sortOrder })
          .where(eq(friendLinks.id, id));
      }

      return { success: true };
    }),
});
