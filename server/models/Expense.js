const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Expense = sequelize.define('Expense', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    },
    currency: {
      type: DataTypes.ENUM('USD', 'PKR', 'EUR', 'GBP'),
      allowNull: false,
      defaultValue: 'USD'
    },
    category: {
      type: DataTypes.ENUM('office_rent', 'utilities', 'internet', 'phone', 'marketing', 'advertising', 'inventory', 'shipping', 'packaging', 'employee_salary', 'employee_benefits', 'travel', 'meals', 'equipment', 'software', 'legal', 'accounting', 'taxes', 'insurance', 'other'),
      allowNull: false
    },
    country: {
      type: DataTypes.ENUM('US', 'Pakistan'),
      allowNull: false
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    paymentMethod: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'payment_method'
    },
    receiptNumber: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'receipt_number'
    },
    receiptFile: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: 'receipt_file'
    },
    isReimbursable: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_reimbursable'
    },
    isApproved: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_approved'
    },
    approvedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'User',
        key: 'id'
      },
      field: 'approved_by'
    },
    approvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'approved_at'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: []
    }
  }, {
    tableName: 'Expense',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  Expense.associate = (models) => {
    Expense.belongsTo(models.User, {
      foreignKey: 'approvedBy',
      as: 'Approver'
    });
    // Allocations to shops (one expense can be split across multiple shops)
    Expense.hasMany(models.ExpenseShop, {
      foreignKey: 'expenseId',
      as: 'ShopAllocations',
      onDelete: 'CASCADE'
    });
    Expense.belongsToMany(models.Shop, {
      through: models.ExpenseShop,
      foreignKey: 'expenseId',
      otherKey: 'shopId',
      as: 'AllocatedShops'
    });
  };

  return Expense;
};
