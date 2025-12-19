import dotenv from 'dotenv';
dotenv.config();
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function init() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true
    });

    try {
        console.log('Connected to MySQL.');
        const dbName = process.env.DB_NAME || 'smartcart';
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbName}`);
        await connection.query(`USE ${dbName}`);
        console.log(`Database '${dbName}' created/selected.`);

        const schemaPath = path.join(__dirname, '../sql/schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        console.log('Running schema.sql...');

        let sql = schemaSql;
        sql = sql.replace(/DELIMITER \$\$/g, '');
        sql = sql.replace(/DELIMITER ;/g, '');
        sql = sql.replace(/\$\$/g, ';');

        await connection.query(sql);
        console.log('Database and tables created successfully.');
    } catch (err) {
        console.error('Error initializing database:', err);
    } finally {
        await connection.end();
    }
}

init();
