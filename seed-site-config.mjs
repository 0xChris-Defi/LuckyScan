/**
 * 网站配置数据初始化脚本
 * 用于初始化 site_config 表的默认数据
 */
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./drizzle/schema.js";
import dotenv from "dotenv";

dotenv.config();

const defaultConfigs = [
  {
    configKey: "site.title",
    configValue: "LuckyScan",
    configType: "string",
    description: "网站标题",
  },
  {
    configKey: "site.description",
    configValue: "融合古今智慧，分析加密未来",
    configType: "string",
    description: "网站描述",
  },
  {
    configKey: "site.logo",
    configValue: "",
    configType: "url",
    description: "网站Logo URL",
  },
  {
    configKey: "site.favicon",
    configValue: "",
    configType: "url",
    description: "网站Favicon URL",
  },
  {
    configKey: "site.contact_email",
    configValue: "contact@luckyscan.com",
    configType: "string",
    description: "联系邮箱",
  },
  {
    configKey: "site.social_twitter",
    configValue: "https://x.com/luckyscan_ai",
    configType: "url",
    description: "Twitter链接",
  },
  {
    configKey: "site.social_telegram",
    configValue: "https://t.me/luckyscan_tg_bot",
    configType: "url",
    description: "Telegram链接",
  },
  {
    configKey: "site.social_discord",
    configValue: "https://discord.gg/luckyscan",
    configType: "url",
    description: "Discord链接",
  },
  {
    configKey: "site.social_github",
    configValue: "",
    configType: "url",
    description: "GitHub链接",
  },
  {
    configKey: "site.social_medium",
    configValue: "",
    configType: "url",
    description: "Medium链接",
  },
  {
    configKey: "site.social_youtube",
    configValue: "",
    configType: "url",
    description: "YouTube链接",
  },
  {
    configKey: "site.footer_copyright",
    configValue: "© 2024 LuckyScan · Powered by Manus AI",
    configType: "string",
    description: "页脚版权信息",
  },
  {
    configKey: "site.footer_beian",
    configValue: "",
    configType: "string",
    description: "页脚备案号",
  },
  {
    configKey: "site.footer_beian_url",
    configValue: "",
    configType: "url",
    description: "页脚备案号链接",
  },
];

async function seed() {
  console.log("开始初始化网站配置数据...");

  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  const db = drizzle(connection, { schema, mode: "default" });

  try {
    // 检查是否已有数据
    const existing = await db.select().from(schema.siteConfig).limit(1);
    
    if (existing.length > 0) {
      console.log("⚠️  site_config 表已有数据，跳过初始化");
      console.log("如需重新初始化，请先清空表数据");
      return;
    }

    // 插入默认配置
    for (const config of defaultConfigs) {
      await db.insert(schema.siteConfig).values({
        configKey: config.configKey,
        configValue: config.configValue,
        configType: config.configType,
        description: config.description,
        updatedBy: "system",
      });
      console.log(`✓ 插入配置: ${config.configKey}`);
    }

    console.log(`\n✅ 成功初始化 ${defaultConfigs.length} 条网站配置数据`);
  } catch (error) {
    console.error("❌ 初始化失败:", error);
    throw error;
  } finally {
    await connection.end();
  }
}

seed()
  .then(() => {
    console.log("\n初始化完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n初始化失败:", error);
    process.exit(1);
  });
