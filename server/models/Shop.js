const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Shop = sequelize.define('Shop', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    companyId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Company',
        key: 'id'
      }
    },
    platform: {
      type: DataTypes.ENUM('amazon', 'tiktok', 'ebay', 'etsy'),
      allowNull: false
    },
    shopName: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    shopId: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    country: {
      type: DataTypes.ENUM('US', 'Pakistan', 'UK', 'Canada', 'Australia', 'Germany', 'France', 'Other'),
      allowNull: false,
      defaultValue: 'US'
    },
    currency: {
      type: DataTypes.ENUM('USD', 'PKR', 'EUR', 'GBP', 'CAD', 'AUD'),
      allowNull: false,
      defaultValue: 'USD'
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'suspended', 'pending_verification'),
      allowNull: false,
      defaultValue: 'active'
    },
    apiKey: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    apiSecret: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    accessToken: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    refreshToken: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    tokenExpiry: {
      type: DataTypes.DATE,
      allowNull: true
    },
    settings: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {}
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'Shop',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['company_id', 'platform', 'shop_id']
      }
    ]
  });

  Shop.associate = (models) => {
    Shop.belongsTo(models.Company, {
      foreignKey: 'companyId',
      as: 'Company'
    });
    Shop.hasMany(models.Sale, {
      foreignKey: 'shopId',
      as: 'Sales'
    });
    Shop.hasMany(models.Inventory, {
      foreignKey: 'shopId',
      as: 'Inventories'
    });
    // Expense allocations
    Shop.hasMany(models.ExpenseShop, {
      foreignKey: 'shopId',
      as: 'ExpenseAllocations'
    });
    Shop.belongsToMany(models.Expense, {
      through: models.ExpenseShop,
      foreignKey: 'shopId',
      otherKey: 'expenseId',
      as: 'AllocatedExpenses'
    });
    
    // User assignments for permissions
    Shop.hasMany(models.UserShop, {
      foreignKey: 'shopId',
      as: 'UserShops'
    });
    
    // Many-to-many relationship with users through UserShop
    Shop.belongsToMany(models.User, {
      through: models.UserShop,
      foreignKey: 'shopId',
      otherKey: 'userId',
      as: 'AssignedUsers'
    });
  };

  return Shop;
};
