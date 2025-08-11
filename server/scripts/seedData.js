
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { User, Company, Shop, Product, Inventory, Sale, SaleItem, Expense } = require('../models');

async function seedData() {
  try {
    console.log('Starting data seeding...');

    // Create companies
    const companies = await Company.bulkCreate([
      {
        name: 'TikTok Shops Inc.',
        legalName: 'TikTok Shops Incorporated',
        taxId: 'TAX-123456789',
        country: 'US',
        address: '123 E-commerce St, New York, NY 10001',
        phone: '+1-555-0123',
        email: 'contact@tiktokshops.com',
        website: 'https://tiktokshops.com',
        status: 'active',
        notes: 'Main e-commerce company'
      },
      {
        name: 'Pakistan Ventures Ltd.',
        legalName: 'Pakistan Ventures Limited',
        taxId: 'PK-TAX-987654321',
        country: 'Pakistan',
        address: '456 Business Ave, Karachi, Pakistan',
        phone: '+92-21-1234567',
        email: 'info@pakistanventures.pk',
        website: 'https://pakistanventures.pk',
        status: 'active',
        notes: 'Pakistan operations'
      }
    ]);

    console.log('Companies created:', companies.length);

    // Create users with hashed passwords
    const users = await User.bulkCreate([
      {
        companyId: companies[0].id,
        username: 'admin',
        email: 'admin@tiktokshops.com',
        password: await bcrypt.hash('admin123', 10),
        firstName: 'Admin',
        lastName: 'User',
        role: 'super_admin',
        isActive: true
      },
      {
        companyId: companies[0].id,
        username: 'manager1',
        email: 'manager@tiktokshops.com',
        password: await bcrypt.hash('manager123', 10),
        firstName: 'John',
        lastName: 'Manager',
        role: 'manager',
        isActive: true
      },
      {
        companyId: companies[0].id,
        username: 'employee1',
        email: 'employee@tiktokshops.com',
        password: await bcrypt.hash('employee123', 10),
        firstName: 'Jane',
        lastName: 'Employee',
        role: 'employee',
        isActive: true
      },
      {
        companyId: companies[1].id,
        username: 'pkadmin',
        email: 'admin@pakistanventures.pk',
        password: await bcrypt.hash('admin123', 10),
        firstName: 'Ahmed',
        lastName: 'Khan',
        role: 'admin',
        isActive: true
      }
    ]);

    console.log('Users created:', users.length);

    // Create shops
    const shops = await Shop.bulkCreate([
      // TikTok Shops Inc. - Multiple TikTok accounts allowed
      {
        companyId: companies[0].id,
        platform: 'tiktok',
        shopName: 'TikTok Shop US',
        shopId: 'TT_US_001',
        country: 'US',
        currency: 'USD',
        status: 'active',
        notes: 'Main US TikTok shop'
      },
      {
        companyId: companies[0].id,
        platform: 'tiktok',
        shopName: 'TikTok Shop US 2',
        shopId: 'TT_US_002',
        country: 'US',
        currency: 'USD',
        status: 'active',
        notes: 'Second US TikTok shop'
      },
      {
        companyId: companies[0].id,
        platform: 'amazon',
        shopName: 'Amazon US Store',
        shopId: 'AMZ_US_001',
        country: 'US',
        currency: 'USD',
        status: 'active',
        notes: 'Main Amazon US store'
      },
      {
        companyId: companies[0].id,
        platform: 'ebay',
        shopName: 'eBay US Store',
        shopId: 'EBAY_US_001',
        country: 'US',
        currency: 'USD',
        status: 'active',
        notes: 'Main eBay US store'
      },
      {
        companyId: companies[0].id,
        platform: 'etsy',
        shopName: 'Etsy US Store',
        shopId: 'ETSY_US_001',
        country: 'US',
        currency: 'USD',
        status: 'active',
        notes: 'Main Etsy US store'
      },
      // Pakistan Ventures Ltd.
      {
        companyId: companies[1].id,
        platform: 'tiktok',
        shopName: 'TikTok Shop Pakistan',
        shopId: 'TT_PK_001',
        country: 'Pakistan',
        currency: 'PKR',
        status: 'active',
        notes: 'Main Pakistan TikTok shop'
      },
      {
        companyId: companies[1].id,
        platform: 'amazon',
        shopName: 'Amazon UK Store',
        shopId: 'AMZ_UK_001',
        country: 'UK',
        currency: 'GBP',
        status: 'active',
        notes: 'Main Amazon UK store'
      }
    ]);

    console.log('Shops created:', shops.length);

    // Create products
    const products = await Product.bulkCreate([
      {
        sku: 'SKU-12345-A',
        name: 'Wireless Bluetooth Headphones',
        description: 'High-quality wireless headphones with noise cancellation',
        category: 'Electronics',
        brand: 'TechBrand',
        costPrice: 25.00,
        sellingPrice: 49.99,
        currency: 'USD',
        minStockLevel: 10,
        maxStockLevel: 500
      },
      {
        sku: 'SKU-12345-B',
        name: 'Smartphone Case',
        description: 'Durable protective case for smartphones',
        category: 'Accessories',
        brand: 'CasePro',
        costPrice: 5.00,
        sellingPrice: 19.99,
        currency: 'USD',
        minStockLevel: 20,
        maxStockLevel: 1000
      },
      {
        sku: 'SKU-12345-C',
        name: 'Fitness Tracker',
        description: 'Advanced fitness tracking device with heart rate monitor',
        category: 'Wearables',
        brand: 'FitTech',
        costPrice: 35.00,
        sellingPrice: 79.99,
        currency: 'USD',
        minStockLevel: 15,
        maxStockLevel: 300
      },
      {
        sku: 'SKU-12345-D',
        name: 'Portable Charger',
        description: '10000mAh portable power bank',
        category: 'Electronics',
        brand: 'PowerMax',
        costPrice: 12.00,
        sellingPrice: 29.99,
        currency: 'USD',
        minStockLevel: 25,
        maxStockLevel: 800
      },
      {
        sku: 'SKU-12345-E',
        name: 'LED Desk Lamp',
        description: 'Adjustable LED desk lamp with touch controls',
        category: 'Home & Garden',
        brand: 'LightPro',
        costPrice: 18.00,
        sellingPrice: 39.99,
        currency: 'USD',
        minStockLevel: 12,
        maxStockLevel: 400
      }
    ]);

    console.log('Products created:', products.length);

    // Create inventory for each product across shops
    const inventoryData = [];
    products.forEach(product => {
      shops.forEach(shop => {
        inventoryData.push({
          productId: product.id,
          shopId: shop.id,
          quantity: Math.floor(Math.random() * 100) + 20,
          reservedQuantity: Math.floor(Math.random() * 10),
          availableQuantity: 0, // Will be calculated
          location: `Warehouse ${String.fromCharCode(65 + Math.floor(Math.random() * 3))}`,
          notes: `Stock for ${shop.shopName}`,
          lastUpdated: new Date()
        });
      });
    });

    // Calculate available quantity
    inventoryData.forEach(inv => {
      inv.availableQuantity = inv.quantity - inv.reservedQuantity;
    });

    const inventories = await Inventory.bulkCreate(inventoryData);
    console.log('Inventory created:', inventories.length);

    // Create sales
    const sales = [];
    for (let i = 0; i < 50; i++) {
      const shop = shops[Math.floor(Math.random() * shops.length)];
      const product = products[Math.floor(Math.random() * products.length)];
      const quantity = Math.floor(Math.random() * 3) + 1;
      const unitPrice = parseFloat(product.sellingPrice);
      const totalPrice = unitPrice * quantity;
      const costPrice = parseFloat(product.costPrice) * quantity;
      const profit = totalPrice - costPrice;

      const sale = await Sale.create({
        orderId: `ORDER-${Date.now()}-${i}`,
        shopId: shop.id,
        customerId: `CUST-${Math.floor(Math.random() * 1000)}`,
        customerName: `Customer ${i + 1}`,
        customerEmail: `customer${i + 1}@example.com`,
        orderDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        status: ['pending', 'processing', 'shipped', 'delivered'][Math.floor(Math.random() * 4)],
        subtotal: totalPrice,
        tax: totalPrice * 0.08,
        shipping: 5.99,
        discount: 0,
        total: totalPrice + (totalPrice * 0.08) + 5.99,
        currency: 'USD',
        paymentMethod: 'credit_card',
        paymentStatus: 'paid'
      });

      await SaleItem.create({
        saleId: sale.id,
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        quantity: quantity,
        unitPrice: unitPrice,
        costPrice: parseFloat(product.costPrice),
        totalPrice: totalPrice,
        profit: profit,
        currency: 'USD'
      });

      sales.push(sale);
    }

    console.log('Sales created:', sales.length);

    // Create expenses
    const expenses = await Expense.bulkCreate([
      {
        title: 'Office Rent - January',
        description: 'Monthly office rent payment',
        amount: 2500.00,
        currency: 'USD',
        category: 'office_rent',
        country: 'US',
        date: new Date('2025-01-15'),
        paymentMethod: 'bank_transfer',
        receiptNumber: 'RENT-001',
        isReimbursable: false,
        isApproved: true,
        approvedBy: users[0].id,
        approvedAt: new Date('2025-01-16'),
        notes: 'Monthly office rent'
      },
      {
        title: 'Internet Service',
        description: 'Monthly internet service payment',
        amount: 89.99,
        currency: 'USD',
        category: 'internet',
        country: 'US',
        date: new Date('2025-01-20'),
        paymentMethod: 'credit_card',
        receiptNumber: 'INT-001',
        isReimbursable: false,
        isApproved: true,
        approvedBy: users[0].id,
        approvedAt: new Date('2025-01-21'),
        notes: 'High-speed internet for office'
      },
      {
        title: 'Marketing Campaign',
        description: 'Facebook and Google ads campaign',
        amount: 500.00,
        currency: 'USD',
        category: 'advertising',
        country: 'US',
        date: new Date('2025-01-25'),
        paymentMethod: 'credit_card',
        receiptNumber: 'ADV-001',
        isReimbursable: false,
        isApproved: true,
        approvedBy: users[0].id,
        approvedAt: new Date('2025-01-26'),
        notes: 'Q1 marketing campaign'
      },
      {
        title: 'Employee Salary - John Manager',
        description: 'Monthly salary payment',
        amount: 3500.00,
        currency: 'USD',
        category: 'employee_salary',
        country: 'US',
        date: new Date('2025-01-31'),
        paymentMethod: 'bank_transfer',
        receiptNumber: 'SAL-001',
        isReimbursable: false,
        isApproved: true,
        approvedBy: users[0].id,
        approvedAt: new Date('2025-02-01'),
        notes: 'January salary'
      },
      {
        title: 'Office Supplies',
        description: 'Printer paper, pens, and other office supplies',
        amount: 150.00,
        currency: 'USD',
        category: 'equipment',
        country: 'US',
        date: new Date('2025-01-10'),
        paymentMethod: 'credit_card',
        receiptNumber: 'SUP-001',
        isReimbursable: false,
        isApproved: true,
        approvedBy: users[0].id,
        approvedAt: new Date('2025-01-11'),
        notes: 'Monthly office supplies'
      },
      {
        title: 'Pakistan Office Rent',
        description: 'Monthly office rent for Pakistan location',
        amount: 150000.00,
        currency: 'PKR',
        category: 'office_rent',
        country: 'Pakistan',
        date: new Date('2025-01-15'),
        paymentMethod: 'bank_transfer',
        receiptNumber: 'PK-RENT-001',
        isReimbursable: false,
        isApproved: true,
        approvedBy: users[3].id,
        approvedAt: new Date('2025-01-16'),
        notes: 'Pakistan office rent'
      },
      {
        title: 'Travel Expenses',
        description: 'Business trip to trade show',
        amount: 800.00,
        currency: 'USD',
        category: 'travel',
        country: 'US',
        date: new Date('2025-01-18'),
        paymentMethod: 'credit_card',
        receiptNumber: 'TRAV-001',
        isReimbursable: true,
        isApproved: false,
        notes: 'Trade show attendance'
      },
      {
        title: 'Software License',
        description: 'Annual software license renewal',
        amount: 1200.00,
        currency: 'USD',
        category: 'software',
        country: 'US',
        date: new Date('2025-01-22'),
        paymentMethod: 'credit_card',
        receiptNumber: 'SW-001',
        isReimbursable: false,
        isApproved: false,
        notes: 'Annual software renewal'
      }
    ]);

    console.log('Expenses created:', expenses.length);

    console.log('Data seeding completed successfully!');
    console.log('\nSample Data Summary:');
    console.log(`- Companies: ${companies.length}`);
    console.log(`- Users: ${users.length}`);
    console.log(`- Shops: ${shops.length}`);
    console.log(`- Products: ${products.length}`);
    console.log(`- Inventory Records: ${inventories.length}`);
    console.log(`- Sales: ${sales.length}`);
    console.log(`- Expenses: ${expenses.length}`);

    console.log('\nLogin Credentials:');
    console.log('Super Admin: admin@tiktokshops.com / admin123');
    console.log('Manager: manager@tiktokshops.com / manager123');
    console.log('Employee: employee@tiktokshops.com / employee123');
    console.log('Pakistan Admin: admin@pakistanventures.pk / admin123');

  } catch (error) {
    console.error('Seeding failed:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  const sequelize = require('../config/database');
  
  sequelize.authenticate()
    .then(() => {
      console.log('Database connected successfully');
      return sequelize.sync({ force: true }); // Force recreate all tables
    })
    .then(() => {
      return seedData();
    })
    .then(() => {
      console.log('Seeding completed successfully');
      process.exit(0);
    })
    .catch(err => {
      console.error('Seeding failed:', err);
      process.exit(1);
    });
}

module.exports = seedData;
