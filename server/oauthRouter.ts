import { Router } from "express";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as TwitterStrategy } from "passport-twitter";
import { eq, and } from "drizzle-orm";
import { getDb } from "./db";
import { users, oauthAccounts } from "../drizzle/schema";

const router = Router();

// ==================== Passport 配置 ====================

// 序列化用户到session
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

// 从session反序列化用户
passport.deserializeUser(async (id: number, done) => {
  try {
    const db = await getDb();
    if (!db) {
      return done(new Error("Database not available"));
    }
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    done(null, result[0] || null);
  } catch (error) {
    done(error);
  }
});

// ==================== Google OAuth 策略 ====================

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || "/auth/google/callback",
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const db = await getDb();
          if (!db) {
            return done(new Error("Database not available"));
          }

          // 查找是否已存在此OAuth账号
          const existingOAuth = await db
            .select()
            .from(oauthAccounts)
            .where(
              and(
                eq(oauthAccounts.provider, "google"),
                eq(oauthAccounts.providerId, profile.id)
              )
            )
            .limit(1);

          let userId: number;

          if (existingOAuth.length > 0) {
            // 已存在，更新token
            userId = existingOAuth[0].userId;
            await db
              .update(oauthAccounts)
              .set({
                accessToken,
                refreshToken,
                email: profile.emails?.[0]?.value,
                name: profile.displayName,
                avatarUrl: profile.photos?.[0]?.value,
                updatedAt: new Date(),
              })
              .where(eq(oauthAccounts.id, existingOAuth[0].id));
          } else {
            // 不存在，创建新用户和OAuth绑定
            const [insertResult] = await db.insert(users).values({
              email: profile.emails?.[0]?.value,
              name: profile.displayName,
              displayName: profile.displayName,
              loginMethod: "google",
              role: "user",
              lastSignedIn: new Date(),
            });

            userId = Number(insertResult.insertId);

            await db.insert(oauthAccounts).values({
              userId,
              provider: "google",
              providerId: profile.id,
              email: profile.emails?.[0]?.value,
              name: profile.displayName,
              avatarUrl: profile.photos?.[0]?.value,
              accessToken,
              refreshToken,
            });
          }

          // 获取完整用户信息
          const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
          done(null, user[0]);
        } catch (error) {
          console.error("[OAuth] Google authentication error:", error);
          done(error as Error);
        }
      }
    )
  );
} else {
  console.warn("[OAuth] Google OAuth not configured (missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET)");
}

// ==================== X (Twitter) OAuth 策略 ====================

if (process.env.TWITTER_CONSUMER_KEY && process.env.TWITTER_CONSUMER_SECRET) {
  passport.use(
    new TwitterStrategy(
      {
        consumerKey: process.env.TWITTER_CONSUMER_KEY,
        consumerSecret: process.env.TWITTER_CONSUMER_SECRET,
        callbackURL: process.env.TWITTER_CALLBACK_URL || "/auth/twitter/callback",
        includeEmail: true,
      },
      async (token, tokenSecret, profile, done) => {
        try {
          const db = await getDb();
          if (!db) {
            return done(new Error("Database not available"));
          }

          // 查找是否已存在此OAuth账号
          const existingOAuth = await db
            .select()
            .from(oauthAccounts)
            .where(
              and(
                eq(oauthAccounts.provider, "twitter"),
                eq(oauthAccounts.providerId, profile.id)
              )
            )
            .limit(1);

          let userId: number;

          if (existingOAuth.length > 0) {
            // 已存在，更新token
            userId = existingOAuth[0].userId;
            await db
              .update(oauthAccounts)
              .set({
                accessToken: token,
                email: profile.emails?.[0]?.value,
                name: profile.displayName,
                avatarUrl: profile.photos?.[0]?.value,
                updatedAt: new Date(),
              })
              .where(eq(oauthAccounts.id, existingOAuth[0].id));
          } else {
            // 不存在，创建新用户和OAuth绑定
            const [insertResult] = await db.insert(users).values({
              email: profile.emails?.[0]?.value,
              name: profile.displayName,
              displayName: profile.displayName || profile.username,
              loginMethod: "twitter",
              role: "user",
              lastSignedIn: new Date(),
            });

            userId = Number(insertResult.insertId);

            await db.insert(oauthAccounts).values({
              userId,
              provider: "twitter",
              providerId: profile.id,
              email: profile.emails?.[0]?.value,
              name: profile.displayName,
              avatarUrl: profile.photos?.[0]?.value,
              accessToken: token,
            });
          }

          // 获取完整用户信息
          const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
          done(null, user[0]);
        } catch (error) {
          console.error("[OAuth] Twitter authentication error:", error);
          done(error as Error);
        }
      }
    )
  );
} else {
  console.warn("[OAuth] Twitter OAuth not configured (missing TWITTER_CONSUMER_KEY or TWITTER_CONSUMER_SECRET)");
}

// ==================== 路由定义 ====================

// Google OAuth 登录
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);

// Google OAuth 回调
router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/?error=google_auth_failed",
  }),
  (req, res) => {
    // 重新生成 session ID 防止会话固定攻击
    req.session.regenerate((err) => {
      if (err) {
        console.error("[OAuth] Session regeneration failed:", err);
        return res.redirect("/?error=session_error");
      }
      // 保存用户信息到新会话
      req.session.passport = { user: (req.user as any).id };
      req.session.save((err) => {
        if (err) {
          console.error("[OAuth] Session save failed:", err);
        }
        res.redirect("/?login=success");
      });
    });
  }
);

// X (Twitter) OAuth 登录
router.get("/twitter", passport.authenticate("twitter"));

// X (Twitter) OAuth 回调
router.get(
  "/twitter/callback",
  passport.authenticate("twitter", {
    failureRedirect: "/?error=twitter_auth_failed",
  }),
  (req, res) => {
    // 重新生成 session ID 防止会话固定攻击
    req.session.regenerate((err) => {
      if (err) {
        console.error("[OAuth] Session regeneration failed:", err);
        return res.redirect("/?error=session_error");
      }
      // 保存用户信息到新会话
      req.session.passport = { user: (req.user as any).id };
      req.session.save((err) => {
        if (err) {
          console.error("[OAuth] Session save failed:", err);
        }
        res.redirect("/?login=success");
      });
    });
  }
);

// 登出
router.post("/logout", (req, res) => {
  req.logout((err) => {
    if (err) {
      console.error("[OAuth] Logout error:", err);
      return res.status(500).json({ error: "Logout failed" });
    }
    res.json({ success: true });
  });
});

// 获取当前用户
router.get("/me", (req, res) => {
  if (req.isAuthenticated()) {
    res.json({ user: req.user });
  } else {
    res.json({ user: null });
  }
});

export default router;
