import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';
import * as dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

async function cleanDuplicateAddresses() {
  const connection = await mysql.createConnection(DATABASE_URL);
  const db = drizzle(connection);

  console.log('[清理重复记录] 开始...');

  // 1. 查找所有重复的contractAddress（忽略大小写）
  const duplicates = await connection.query(`
    SELECT LOWER(contractAddress) as lower_ca, COUNT(*) as cnt
    FROM divination_cache
    GROUP BY LOWER(contractAddress)
    HAVING cnt > 1
  `);

  const duplicateAddresses = duplicates[0];
  console.log(`[清理重复记录] 发现 ${duplicateAddresses.length} 个重复地址`);

  for (const dup of duplicateAddresses) {
    const lowerCA = dup.lower_ca;
    console.log(`\n[处理] ${lowerCA}`);

    // 2. 获取该地址的所有记录（按queryCount降序）
    const records = await connection.query(`
      SELECT id, contractAddress, queryCount, createdAt
      FROM divination_cache
      WHERE LOWER(contractAddress) = ?
      ORDER BY queryCount DESC, createdAt ASC
    `, [lowerCA]);

    const allRecords = records[0];
    if (allRecords.length <= 1) continue;

    // 3. 保留queryCount最高的记录，合并其他记录的queryCount
    const keepRecord = allRecords[0];
    const deleteRecords = allRecords.slice(1);

    const totalQueryCount = allRecords.reduce((sum, r) => sum + (r.queryCount || 0), 0);
    
    console.log(`  保留记录 ID=${keepRecord.id}, queryCount=${keepRecord.queryCount}`);
    console.log(`  删除 ${deleteRecords.length} 条记录，合并后 queryCount=${totalQueryCount}`);

    // 4. 先删除其他记录
    for (const delRecord of deleteRecords) {
      console.log(`  删除记录 ID=${delRecord.id}, queryCount=${delRecord.queryCount}`);
      await connection.query(`
        DELETE FROM divination_cache WHERE id = ?
      `, [delRecord.id]);
    }

    // 5. 然后更新保留记录的queryCount和contractAddress（转小写）
    await connection.query(`
      UPDATE divination_cache
      SET queryCount = ?, contractAddress = ?
      WHERE id = ?
    `, [totalQueryCount, lowerCA, keepRecord.id]);
  }

  // 6. 将所有剩余记录的contractAddress转换为小写
  console.log('\n[清理重复记录] 统一所有地址为小写...');
  await connection.query(`
    UPDATE divination_cache
    SET contractAddress = LOWER(contractAddress)
    WHERE contractAddress != LOWER(contractAddress)
  `);

  await connection.end();
  console.log('[清理重复记录] 完成！');
}

cleanDuplicateAddresses().catch(console.error);
