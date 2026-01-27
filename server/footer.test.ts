import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { Context } from "./_core/trpc";

describe("Footer Router", () => {
  let adminCaller: ReturnType<typeof appRouter.createCaller>;
  let publicCaller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    // 创建admin caller
    const adminCtx: Context = {
      user: {
        id: 1,
        openId: "test-admin",
        displayName: "Test Admin",
        name: "Admin",
        email: "admin@test.com",
        role: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
        loginMethod: "oauth",
        walletAddress: null,
        lastLoginAt: null,
      },
      req: {} as any,
      res: {} as any,
    };
    adminCaller = appRouter.createCaller(adminCtx);

    // 创建public caller
    const publicCtx: Context = {
      user: null,
      req: {} as any,
      res: {} as any,
    };
    publicCaller = appRouter.createCaller(publicCtx);
  });

  describe.sequential("Friend Links CRUD", () => {
    let createdLinkId = 0;

    it("should add a new friend link", async () => {
      const result = await adminCaller.footer.addFriendLink({
        name: "测试链接",
        url: "https://example.com",
        description: "这是一个测试链接",
        sortOrder: 10,
        isEnabled: true,
      });

      expect(result).toHaveProperty("success", true);
      expect(result).toHaveProperty("id");
      expect(typeof result.id).toBe("number");

      createdLinkId = result.id;
    });

    it("should get all friend links (admin)", async () => {
      expect(createdLinkId).toBeGreaterThan(0);
      const links = await adminCaller.footer.getAllFriendLinks();

      expect(Array.isArray(links)).toBe(true);
      expect(links.length).toBeGreaterThan(0);

      const createdLink = links.find((link) => link.id === createdLinkId);
      expect(createdLink).toBeDefined();
      expect(createdLink?.name).toBe("测试链接");
      expect(createdLink?.url).toBe("https://example.com");
    });

    it("should get only enabled friend links (public)", async () => {
      const links = await publicCaller.footer.getFriendLinks();

      expect(Array.isArray(links)).toBe(true);
      // 所有返回的链接都应该是启用状态
      links.forEach((link) => {
        expect(link.isEnabled).toBe(true);
      });
    });

    it("should update friend link", async () => {
      expect(createdLinkId).toBeGreaterThan(0);
      const result = await adminCaller.footer.updateFriendLink({
        id: createdLinkId,
        name: "更新后的链接",
        description: "更新后的描述",
      });

      expect(result).toEqual({ success: true });

      // 验证更新
      const links = await adminCaller.footer.getAllFriendLinks();
      const updatedLink = links.find((link) => link.id === createdLinkId);
      expect(updatedLink?.name).toBe("更新后的链接");
      expect(updatedLink?.description).toBe("更新后的描述");
    });

    it("should toggle friend link enabled status", async () => {
      expect(createdLinkId).toBeGreaterThan(0);
      // 禁用链接
      await adminCaller.footer.updateFriendLink({
        id: createdLinkId,
        isEnabled: false,
      });

      // 验证公开接口不返回禁用的链接
      const publicLinks = await publicCaller.footer.getFriendLinks();
      const disabledLink = publicLinks.find((link) => link.id === createdLinkId);
      expect(disabledLink).toBeUndefined();

      // 验证管理员接口仍然返回禁用的链接
      const adminLinks = await adminCaller.footer.getAllFriendLinks();
      const adminDisabledLink = adminLinks.find(
        (link) => link.id === createdLinkId
      );
      expect(adminDisabledLink).toBeDefined();
      expect(adminDisabledLink?.isEnabled).toBe(false);

      // 重新启用链接
      await adminCaller.footer.updateFriendLink({
        id: createdLinkId,
        isEnabled: true,
      });
    });

    it("should delete friend link", async () => {
      expect(createdLinkId).toBeGreaterThan(0);
      const result = await adminCaller.footer.deleteFriendLink({
        id: createdLinkId,
      });

      expect(result).toEqual({ success: true });

      // 验证删除
      const links = await adminCaller.footer.getAllFriendLinks();
      const deletedLink = links.find((link) => link.id === createdLinkId);
      expect(deletedLink).toBeUndefined();
    });

    it("should reject adding link without admin permission", async () => {
      await expect(
        publicCaller.footer.addFriendLink({
          name: "未授权链接",
          url: "https://example.com",
          sortOrder: 0,
          isEnabled: true,
        })
      ).rejects.toThrow("Please login");
    });

    it("should validate URL format", async () => {
      await expect(
        adminCaller.footer.addFriendLink({
          name: "无效URL",
          url: "not-a-valid-url",
          sortOrder: 0,
          isEnabled: true,
        })
      ).rejects.toThrow();
    });

    it("should validate required fields", async () => {
      await expect(
        adminCaller.footer.addFriendLink({
          name: "",
          url: "https://example.com",
          sortOrder: 0,
          isEnabled: true,
        })
      ).rejects.toThrow();
    });
  });


});
