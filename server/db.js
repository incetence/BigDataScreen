const mysql = require('mysql2/promise');

function createPool(options = {}) {
  return mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: options.withoutDatabase ? undefined : (process.env.MYSQL_DATABASE || 'datacenter_screen'),
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true,
  });
}

module.exports = { createPool };
