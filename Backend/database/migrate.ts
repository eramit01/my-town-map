import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigrations(): Promise<void> {
  const connection = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`,
    );
    await connection.query(`USE \`${env.DB_NAME}\`;`);

    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = await fs.readFile(schemaPath, 'utf-8');
    await connection.query(schemaSql);

    const migrationsDir = path.join(__dirname, 'migrations');
    let migrationFiles: string[] = [];
    try {
      const entries = await fs.readdir(migrationsDir);
      migrationFiles = entries.filter((f) => f.endsWith('.sql')).sort();
    } catch {
      // No migrations directory yet — schema.sql alone is fine.
    }

    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      'SELECT name FROM schema_migrations',
    );
    const applied = new Set(rows.map((row) => String(row.name)));

    for (const file of migrationFiles) {
      if (applied.has(file)) {
        continue;
      }
      const sql = await fs.readFile(path.join(migrationsDir, file), 'utf-8');
      await connection.beginTransaction();
      try {
        await connection.query(sql);
        await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
        await connection.commit();
        console.warn(`[db:migrate] Applied migration: ${file}`);
      } catch (err) {
        await connection.rollback();
        throw err;
      }
    }

    console.warn(`[db:migrate] Database "${env.DB_NAME}" is up to date.`);
  } finally {
    await connection.end();
  }
}

runMigrations().catch((err: unknown) => {
  console.error('[db:migrate] Migration failed:', err);
  process.exit(1);
});
