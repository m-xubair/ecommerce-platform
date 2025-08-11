const sequelize = require('../config/database');
const { User, Shop, UserShop } = require('../models');

async function seedUserShops() {
  try {
    console.log('🌱 Seeding user-shop assignments...');

    // Get existing users and shops
    const users = await User.findAll({
      attributes: ['id', 'username', 'role']
    });

    const shops = await Shop.findAll({
      attributes: ['id', 'shopName', 'platform']
    });

    if (users.length === 0) {
      console.log('❌ No users found. Please run seed script first.');
      return;
    }

    if (shops.length === 0) {
      console.log('❌ No shops found. Please run seed script first.');
      return;
    }

    console.log(`👥 Found ${users.length} users`);
    console.log(`🏪 Found ${shops.length} shops`);

    // Clear existing assignments
    await UserShop.destroy({ where: {} });
    console.log('🧹 Cleared existing user-shop assignments');

    const assignments = [];

    // Assign shops based on user roles
    users.forEach(user => {
      let userShops = [];
      
      switch (user.role) {
        case 'super_admin':
          // Super admin gets access to all shops with full permissions
          userShops = shops.map(shop => ({
            userId: user.id,
            shopId: shop.id,
            permissions: {
              view: true,
              edit: true,
              add: true,
              delete: true
            },
            assignedBy: user.id
          }));
          break;
          
        case 'admin':
          // Admin gets access to first 3 shops with full permissions
          userShops = shops.slice(0, 3).map(shop => ({
            userId: user.id,
            shopId: shop.id,
            permissions: {
              view: true,
              edit: true,
              add: true,
              delete: true
            },
            assignedBy: user.id
          }));
          break;
          
        case 'manager':
          // Manager gets access to first 2 shops with edit permissions
          userShops = shops.slice(0, 2).map(shop => ({
            userId: user.id,
            shopId: shop.id,
            permissions: {
              view: true,
              edit: true,
              add: true,
              delete: false
            },
            assignedBy: user.id
          }));
          break;
          
        case 'employee':
          // Employee gets access to first shop with view permissions only
          if (shops.length > 0) {
            userShops = [{
              userId: user.id,
              shopId: shops[0].id,
              permissions: {
                view: true,
                edit: false,
                add: false,
                delete: false
              },
              assignedBy: user.id
            }];
          }
          break;
      }
      
      assignments.push(...userShops);
    });

    // Create assignments
    if (assignments.length > 0) {
      await UserShop.bulkCreate(assignments);
      console.log(`✅ Created ${assignments.length} user-shop assignments`);
    }

    // Display summary
    console.log('\n📊 User-Shop Assignment Summary:');
    for (const user of users) {
      const userAssignments = assignments.filter(a => a.userId === user.id);
      console.log(`\n👤 ${user.username} (${user.role}):`);
      
      if (userAssignments.length === 0) {
        console.log('   ❌ No shops assigned');
      } else {
        userAssignments.forEach(assignment => {
          const shop = shops.find(s => s.id === assignment.shopId);
          const perms = assignment.permissions;
          console.log(`   ✅ ${shop.shopName} (${shop.platform})`);
          console.log(`      Permissions: View:${perms.view ? '✅' : '❌'} Edit:${perms.edit ? '✅' : '❌'} Add:${perms.add ? '✅' : '❌'} Delete:${perms.delete ? '✅' : '❌'}`);
        });
      }
    }

    console.log('\n✨ User-shop assignments seeded successfully!');

  } catch (error) {
    console.error('❌ Error seeding user-shop assignments:', error);
  } finally {
    await sequelize.close();
  }
}

// Run the seeding
if (require.main === module) {
  seedUserShops();
}

module.exports = seedUserShops;
