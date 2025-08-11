const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupDatabase() {
  let connection;
  
  try {
    console.log('Connecting to MySQL...');
    
    // Connect without specifying database
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306
    });

    console.log('Creating database...');
    
    // Create database if it doesn't exist
    const dbName = process.env.DB_NAME || 'tiktok_shops_db';
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` 
       CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );

    console.log(`Database '${dbName}' created successfully!`);
    
    // Test connection to the new database
    await connection.query(`USE \`${dbName}\``);
    console.log(`Successfully connected to database '${dbName}'`);

    console.log('Database setup completed successfully!');
  } catch (error) {
    console.error('Database setup error:', error);
    console.error('Please check your MySQL connection settings in server/.env');
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run setup if this file is executed directly
if (require.main === module) {
  setupDatabase()
    .then(() => {
      console.log('Database setup completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database setup failed:', error);
      process.exit(1);
    });
}

module.exports = setupDatabase;
