import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";
import { storagePut } from "./storage";
import { randomBytes } from "crypto";

/**
 * 文件上传路由
 * 处理图片上传到S3存储
 */
export const uploadRouter = router({
  /**
   * 上传图片到S3
   * 接收base64编码的图片数据，上传到S3并返回公开URL
   */
  uploadImage: publicProcedure
    .input(
      z.object({
        /** base64编码的图片数据（包含data:image/...前缀） */
        dataUrl: z.string(),
        /** 文件名（可选） */
        filename: z.string().optional(),
        /** 文件类型（如logo、favicon、avatar等） */
        type: z.enum(["logo", "favicon", "avatar", "other"]).default("other"),
      })
    )
    .mutation(async ({ input }) => {
      const { dataUrl, filename, type } = input;

      // 解析base64数据
      const matches = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!matches) {
        throw new Error("无效的图片数据格式");
      }

      const mimeType = matches[1];
      const base64Data = matches[2];
      const buffer = Buffer.from(base64Data, "base64");

      // 验证文件大小（最大5MB）
      const maxSize = 5 * 1024 * 1024;
      if (buffer.length > maxSize) {
        throw new Error("文件大小不能超过5MB");
      }

      // 验证MIME类型 (移除SVG以防止XSS攻击)
      const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
      if (!allowedTypes.includes(mimeType)) {
        throw new Error("不支持的图片格式。支持: JPEG, PNG, GIF, WebP");
      }

      // 生成文件扩展名
      const ext = mimeType.split("/")[1].replace("svg+xml", "svg");

      // 生成唯一文件名（添加随机后缀防止枚举）
      const randomSuffix = randomBytes(8).toString("hex");
      const baseFilename = filename || `${type}_${Date.now()}`;
      const fileKey = `site-config/${type}/${baseFilename}_${randomSuffix}.${ext}`;

      // 上传到S3
      const { url } = await storagePut(fileKey, buffer, mimeType);

      return {
        url,
        fileKey,
        mimeType,
        size: buffer.length,
      };
    }),

  /**
   * 删除S3中的图片（可选功能）
   * 注意：当前S3 helper没有提供删除功能，此接口暂时只返回成功
   */
  deleteImage: publicProcedure
    .input(
      z.object({
        /** 图片URL或fileKey */
        url: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      // TODO: 实现S3删除功能（需要在storage.ts中添加storageDelete函数）
      console.log("删除图片请求:", input.url);
      return { success: true };
    }),
});
