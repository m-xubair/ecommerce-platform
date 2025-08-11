const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ExpenseShop = sequelize.define('ExpenseShop', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    expenseId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Expense',
        key: 'id'
      },
      field: 'expense_id'
    },
    shopId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Shop',
        key: 'id'
      },
      field: 'shop_id'
    },
    allocationPercent: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      field: 'allocation_percent',
      comment: 'Percentage of expense allocated to this shop (0-100)'
    },
    allocationAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      field: 'allocation_amount',
      comment: 'Absolute amount allocated to this shop (same currency as expense)'
    }
  }, {
    tableName: 'expense_shops',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { unique: true, fields: ['expense_id', 'shop_id'] }
    ]
  });

  ExpenseShop.associate = (models) => {
    ExpenseShop.belongsTo(models.Expense, { foreignKey: 'expenseId', as: 'Expense' });
    ExpenseShop.belongsTo(models.Shop, { foreignKey: 'shopId', as: 'Shop' });
  };

  return ExpenseShop;
};


