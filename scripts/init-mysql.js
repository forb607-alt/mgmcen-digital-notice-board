require('dotenv').config();
const { initDatabase, getStorageMode } = require('../src/db');

(async () => {
  try {
    process.env.STORAGE_MODE = 'mysql';
    await initDatabase();
    console.log(`MySQL database initialized and seeded successfully! Mode: ${getStorageMode()}`);
    process.exit(0);
  } catch (err) {
    console.error('Failed to initialize MySQL database:', err.message);
    console.error('Make sure MySQL Server 8.0 is running and .env credentials (DB_USER, DB_PASSWORD, DB_PORT) are correct.');
    process.exit(1);
  }
})();
