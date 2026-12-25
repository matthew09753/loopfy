import { initDatabase, persistDbNow, queryAll, DB_PATH } from './db.js';

await initDatabase({ forceSeed: process.argv.includes('--reset') });
persistDbNow();

const tables = queryAll(
  "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
);
console.log(`Database Sonora siap di: ${DB_PATH}`);
for (const t of tables) {
  const cnt = queryAll(`SELECT COUNT(*) AS c FROM "${t.name}"`)[0]?.c ?? 0;
  console.log(`  - ${t.name}: ${cnt} baris`);
}
