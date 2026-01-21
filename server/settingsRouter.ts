import { z } from "zod";
import { protectedProcedure, router } from "./_core/trpc";
import { getUserSettings, updateUserSettings } from "./settingsDb";

/**
 * 用户设置相关的tRPC路由
 */
export const settingsRouter = router({
  /**
   * 获取用户设置
   */
  getSettings: protectedProcedure.query(async ({ ctx }) => {
    const settings = await getUserSettings(ctx.user.id);
    
    // 将tinyint转换为boolean
    return {
      ...settings,
      notifyDivination: settings.notifyDivination === 1,
      notifyHotTokens: settings.notifyHotTokens === 1,
      notifySystem: settings.notifySystem === 1,
      publicHistory: settings.publicHistory === 1,
      allowAnalytics: settings.allowAnalytics === 1,
    };
  }),

  /**
   * 更新用户设置
   */
  updateSettings: protectedProcedure
    .input(
      z.object({
        nickname: z.string().max(100).optional(),
        notifyDivination: z.boolean().optional(),
        notifyHotTokens: z.boolean().optional(),
        notifySystem: z.boolean().optional(),
        publicHistory: z.boolean().optional(),
        allowAnalytics: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // 将boolean转换为tinyint
      const updates: any = {};
      if (input.nickname !== undefined) updates.nickname = input.nickname;
      if (input.notifyDivination !== undefined) updates.notifyDivination = input.notifyDivination ? 1 : 0;
      if (input.notifyHotTokens !== undefined) updates.notifyHotTokens = input.notifyHotTokens ? 1 : 0;
      if (input.notifySystem !== undefined) updates.notifySystem = input.notifySystem ? 1 : 0;
      if (input.publicHistory !== undefined) updates.publicHistory = input.publicHistory ? 1 : 0;
      if (input.allowAnalytics !== undefined) updates.allowAnalytics = input.allowAnalytics ? 1 : 0;

      const settings = await updateUserSettings(ctx.user.id, updates);

      // 将tinyint转换为boolean
      return {
        ...settings,
        notifyDivination: settings.notifyDivination === 1,
        notifyHotTokens: settings.notifyHotTokens === 1,
        notifySystem: settings.notifySystem === 1,
        publicHistory: settings.publicHistory === 1,
        allowAnalytics: settings.allowAnalytics === 1,
      };
    }),
});
