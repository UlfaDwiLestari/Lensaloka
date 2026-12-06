const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_fotografer_spot_foto',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true
});

async function testDatabaseConnection() {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log(
      `[DB] Connected to MySQL (${process.env.DB_NAME || 'db_fotografer_spot_foto'}) at ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306}`
    );
  } catch (error) {
    console.error('[DB] Failed to connect to MySQL:', error.message);
    process.exit(1);
  }
}

module.exports = {
  pool,
  testDatabaseConnection
};
