const sequelize = require('../config/database');
const models = require('../models');
const { User, Company } = models;

async function cleanDatabase(preserveCompanies = true) {
  try {
    console.log('🧹 Starting database cleanup...');
    console.log(`📋 Mode: ${preserveCompanies ? 'Preserve Users & Companies' : 'Preserve Users Only'}`);
    
    // Disable foreign key checks temporarily
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    
    // Define tables to preserve
    const preserveTables = ['User', 'SequelizeMeta'];
    if (preserveCompanies) {
      preserveTables.push('Company');
    }
    
    // Get all table names except preserved ones
    const preserveList = preserveTables.map(table => `'${table}'`).join(', ');
    const tables = await sequelize.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'tiktok_shops_db' AND table_name NOT IN (${preserveList})`,
      { type: sequelize.QueryTypes.SELECT }
    );
    
    console.log(`📋 Found ${tables.length} tables to clean:`);
    tables.forEach(table => console.log(`  - ${table.table_name}`));
    
    // Clean each table
    for (const table of tables) {
      const tableName = table.table_name;
      try {
        // Truncate the table (faster than DELETE)
        await sequelize.query(`TRUNCATE TABLE \`${tableName}\``);
        console.log(`✅ Cleaned table: ${tableName}`);
      } catch (error) {
        console.log(`⚠️  Could not truncate ${tableName}, trying DELETE: ${error.message}`);
        try {
          // Fallback to DELETE if TRUNCATE fails
          await sequelize.query(`DELETE FROM \`${tableName}\``);
          console.log(`✅ Cleaned table: ${tableName} (using DELETE)`);
        } catch (deleteError) {
          console.log(`❌ Failed to clean ${tableName}: ${deleteError.message}`);
        }
      }
    }
    
    // Re-enable foreign key checks
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
    
    // Verify what's left
    const userCount = await User.count();
    const companyCount = preserveCompanies ? await Company.count() : 0;
    
    console.log('\n📊 Database cleanup completed!');
    console.log(`👥 Users preserved: ${userCount}`);
    if (preserveCompanies) {
      console.log(`🏢 Companies preserved: ${companyCount}`);
    }
    
    // Show sample of preserved data
    if (userCount > 0) {
      const sampleUsers = await User.findAll({
        attributes: ['id', 'username', 'email', 'role'],
        limit: 3
      });
      console.log('\n👤 Sample preserved users:');
      sampleUsers.forEach(user => {
        console.log(`  - ${user.username} (${user.email}) - ${user.role}`);
      });
    }
    
    if (preserveCompanies && companyCount > 0) {
      const sampleCompanies = await Company.findAll({
        attributes: ['id', 'name', 'country'],
        limit: 3
      });
      console.log('\n🏢 Sample preserved companies:');
      sampleCompanies.forEach(company => {
        console.log(`  - ${company.name} (${company.country})`);
      });
    }
    
    console.log('\n✨ Database is now clean and ready for fresh data!');
    
  } catch (error) {
    console.error('❌ Database cleanup failed:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Parse command line arguments
function parseArguments() {
  const args = process.argv.slice(2);
  const preserveCompanies = !args.includes('--users-only');
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
🧹 Database Cleanup Script

Usage:
  npm run clean-db                    # Preserve users and companies (default)
  npm run clean-db --users-only       # Preserve only users
  npm run clean-db --help             # Show this help

Options:
  --users-only    Only preserve users, delete companies too
  --help, -h      Show this help message

Examples:
  npm run clean-db                    # Clean everything except users & companies
  npm run clean-db --users-only       # Clean everything except users only
    `);
    process.exit(0);
  }
  
  return preserveCompanies;
}

// Run the cleanup
if (require.main === module) {
  const preserveCompanies = parseArguments();
  cleanDatabase(preserveCompanies);
}

module.exports = cleanDatabase;
