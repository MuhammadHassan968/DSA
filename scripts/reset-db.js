import 'dotenv/config';
import mysql from 'mysql2/promise';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function resetDb() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true
    });

    try {
        const schemaPath = path.join(__dirname, '../sql/schema.sql');
        const schemaSql = await fs.readFile(schemaPath, 'utf8');

        console.log('Resetting database...');
        await connection.query(`DROP DATABASE IF EXISTS ${process.env.DB_NAME || 'smartcart'}`);

        // Handle DELIMITER syntax from schema.sql
        let sql = schemaSql;
        sql = sql.replace(/DELIMITER \$\$/g, '');
        sql = sql.replace(/DELIMITER ;/g, '');
        sql = sql.replace(/\$\$/g, ';');

        await connection.query(sql);
        console.log('Database reset successfully.');

    } catch (err) {
        console.error('Failed to reset database:', err);
        process.exit(1);
    } finally {
        await connection.end();
    }
}

resetDb();
