import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { Context } from "./_core/trpc";

describe("Upload Router", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    // 创建测试caller（公开接口，无需认证）
    const ctx: Context = {
      user: null,
      req: {} as any,
      res: {} as any,
    };
    caller = appRouter.createCaller(ctx);
  });

  describe("uploadImage", () => {
    it("should upload a valid PNG image", async () => {
      // 创建一个简单的1x1像素PNG图片的base64数据
      const pngDataUrl =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

      const result = await caller.upload.uploadImage({
        dataUrl: pngDataUrl,
        filename: "test.png",
        type: "logo",
      });

      expect(result).toHaveProperty("url");
      expect(result).toHaveProperty("fileKey");
      expect(result).toHaveProperty("mimeType", "image/png");
      expect(result).toHaveProperty("size");
      expect(result.url).toMatch(/^https?:\/\//);
      expect(result.fileKey).toContain("site-config/logo/");
    });

    it("should upload a valid JPEG image", async () => {
      // 创建一个简单的1x1像素JPEG图片的base64数据
      const jpegDataUrl =
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA//2Q==";

      const result = await caller.upload.uploadImage({
        dataUrl: jpegDataUrl,
        filename: "test.jpg",
        type: "favicon",
      });

      expect(result).toHaveProperty("url");
      expect(result).toHaveProperty("mimeType", "image/jpeg");
      expect(result.fileKey).toContain("site-config/favicon/");
    });

    it("should reject invalid data URL format", async () => {
      await expect(
        caller.upload.uploadImage({
          dataUrl: "invalid-data-url",
          filename: "test.png",
          type: "logo",
        })
      ).rejects.toThrow("无效的图片数据格式");
    });

    it("should reject unsupported MIME type", async () => {
      // 尝试上传一个文本文件
      const textDataUrl = "data:text/plain;base64,SGVsbG8gV29ybGQ=";

      await expect(
        caller.upload.uploadImage({
          dataUrl: textDataUrl,
          filename: "test.txt",
          type: "logo",
        })
      ).rejects.toThrow("不支持的图片格式");
    });

    it("should reject file larger than 5MB", async () => {
      // 创建一个超过5MB的base64字符串（约6.7MB的base64数据）
      const largeData = "A".repeat(7 * 1024 * 1024);
      const largeDataUrl = `data:image/png;base64,${largeData}`;

      await expect(
        caller.upload.uploadImage({
          dataUrl: largeDataUrl,
          filename: "large.png",
          type: "logo",
        })
      ).rejects.toThrow("文件大小不能超过5MB");
    });

    it("should generate unique file keys with random suffix", async () => {
      const pngDataUrl =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

      const result1 = await caller.upload.uploadImage({
        dataUrl: pngDataUrl,
        filename: "test.png",
        type: "logo",
      });

      const result2 = await caller.upload.uploadImage({
        dataUrl: pngDataUrl,
        filename: "test.png",
        type: "logo",
      });

      // 两次上传相同文件应该生成不同的fileKey（因为有随机后缀）
      expect(result1.fileKey).not.toBe(result2.fileKey);
    });
  });

  describe("deleteImage", () => {
    it("should return success for delete request", async () => {
      const result = await caller.upload.deleteImage({
        url: "https://example.com/test.png",
      });

      expect(result).toEqual({ success: true });
    });
  });
});
