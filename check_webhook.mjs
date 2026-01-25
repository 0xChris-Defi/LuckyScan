import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './drizzle/schema.ts';

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection, { schema, mode: 'default' });

console.log('=== Webhook Status ===');
const status = await db.select().from(schema.webhookStatus);
console.log(JSON.stringify(status, null, 2));

console.log('\n=== Recent Webhook Logs (last 5) ===');
const logs = await db.select().from(schema.webhookLogs).limit(5).orderBy(schema.webhookLogs.createdAt);
console.log(JSON.stringify(logs, null, 2));

console.log('\n=== Bot Restart History (last 5) ===');
const history = await db.select().from(schema.botRestartHistory).limit(5).orderBy(schema.botRestartHistory.createdAt);
console.log(JSON.stringify(history, null, 2));

await connection.end();
