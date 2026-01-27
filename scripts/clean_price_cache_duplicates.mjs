/**
 * 清理price_cache表中的重复地址（大小写不同）
 * 保留最新的记录，删除旧记录
 */

import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../drizzle/schema.js";
import { sql } from "drizzle-orm";

// 数据库连接配置
const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection, { schema, mode: "default" });

console.log("[清理脚本] 开始清理price_cache表中的重复地址...\n");

// 1. 查找所有重复地址（大小写不同）
const duplicates = await db.execute(sql`
  SELECT 
    LOWER(contractAddress) as lowercase_address,
    GROUP_CONCAT(id ORDER BY updatedAt DESC) as id_list,
    COUNT(*) as count
  FROM price_cache 
  GROUP BY LOWER(contractAddress)
  HAVING COUNT(*) > 1
`);

console.log(`找到 ${duplicates[0].length} 个重复地址组\n`);

let totalDeleted = 0;

// 2. 对每个重复地址组，保留最新的记录，删除其他记录
for (const row of duplicates[0]) {
  const lowercaseAddress = row.lowercase_address;
  const idList = row.id_list.split(','); // 已按updatedAt DESC排序
  const keepId = idList[0]; // 保留最新的记录
  const deleteIds = idList.slice(1); // 删除其他记录
  
  console.log(`处理地址: ${lowercaseAddress}`);
  console.log(`  保留记录ID: ${keepId} (最新)`);
  console.log(`  删除记录ID: ${deleteIds.join(', ')}`);
  
  // 删除旧记录
  if (deleteIds.length > 0) {
    await db.execute(sql`
      DELETE FROM price_cache 
      WHERE id IN (${sql.raw(deleteIds.join(','))})
    `);
    totalDeleted += deleteIds.length;
  }
  
  // 将保留的记录的contractAddress更新为小写
  await db.execute(sql`
    UPDATE price_cache 
    SET contractAddress = LOWER(contractAddress)
    WHERE id = ${keepId}
  `);
  
  console.log(`  ✅ 完成\n`);
}

console.log(`\n[清理脚本] 完成！共删除 ${totalDeleted} 条重复记录`);

// 3. 验证：检查是否还有重复
const remainingDuplicates = await db.execute(sql`
  SELECT 
    LOWER(contractAddress) as lowercase_address,
    COUNT(*) as count
  FROM price_cache 
  GROUP BY LOWER(contractAddress)
  HAVING COUNT(*) > 1
`);

if (remainingDuplicates[0].length === 0) {
  console.log("✅ 验证通过：没有剩余的重复地址");
} else {
  console.log(`⚠️ 警告：仍有 ${remainingDuplicates[0].length} 个重复地址`);
}

await connection.end();
