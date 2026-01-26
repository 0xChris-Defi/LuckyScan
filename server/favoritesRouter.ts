import { z } from "zod";
import { protectedProcedure, router } from "./_core/trpc";
import {
  addFavorite,
  removeFavorite,
  getUserFavorites,
  checkFavorite,
  getDivinationCache,
} from "./db";

export const favoritesRouter = router({
  /**
   * 添加收藏
   */
  add: protectedProcedure
    .input(
      z.object({
        contractAddress: z.string(),
        tokenName: z.string().optional(),
        tokenSymbol: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await addFavorite({
        userId: ctx.user.id,
        contractAddress: input.contractAddress,
        tokenName: input.tokenName,
        tokenSymbol: input.tokenSymbol,
      });

      return { success: true };
    }),

  /**
   * 取消收藏
   */
  remove: protectedProcedure
    .input(
      z.object({
        contractAddress: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await removeFavorite(ctx.user.id, input.contractAddress);

      return { success: true };
    }),

  /**
   * 获取收藏列表（包含最新的占卜数据）
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    const favorites = await getUserFavorites(ctx.user.id);

    // 为每个收藏的代币获取最新的占卜数据
    const favoritesWithData = await Promise.all(
      favorites.map(async (favorite) => {
        const divinationData = await getDivinationCache(favorite.contractAddress);

        return {
          ...favorite,
          divinationData: divinationData
            ? {
                finalScore: divinationData.finalScore,
                rating: divinationData.rating,
                queryCount: divinationData.queryCount,
                reportData: divinationData.reportData, // 添加reportData字段
              }
            : null,
        };
      })
    );

    return favoritesWithData;
  }),

  /**
   * 检查是否已收藏
   */
  check: protectedProcedure
    .input(
      z.object({
        contractAddress: z.string(),
      })
    )
    .query(async ({ ctx, input }) => {
      const isFavorited = await checkFavorite(ctx.user.id, input.contractAddress);

      return { isFavorited };
    }),
});
