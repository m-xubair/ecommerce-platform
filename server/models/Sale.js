const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Sale = sequelize.define('Sale', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    orderId: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      field: 'order_id'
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
    customerId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'customer_id'
    },
    customerName: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'customer_name'
    },
    customerEmail: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'customer_email'
    },
    orderDate: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'order_date'
    },
    status: {
      type: DataTypes.ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'),
      allowNull: false,
      defaultValue: 'pending'
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    },
    tax: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    },
    shipping: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    },
    discount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    },
    total: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    },
    currency: {
      type: DataTypes.ENUM('USD', 'PKR', 'EUR', 'GBP'),
      allowNull: false,
      defaultValue: 'USD'
    },
    paymentMethod: {
      type: DataTypes.STRING(50),
      allowNull: true,
      field: 'payment_method'
    },
    paymentStatus: {
      type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
      allowNull: false,
      defaultValue: 'pending',
      field: 'payment_status'
    },
    shippingAddress: {
      type: DataTypes.JSON,
      allowNull: true,
      field: 'shipping_address'
    },
    trackingNumber: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'tracking_number'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    platformOrderId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'platform_order_id'
    }
  }, {
    tableName: 'Sale',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  Sale.associate = (models) => {
    Sale.belongsTo(models.Shop, {
      foreignKey: 'shopId',
      as: 'Shop'
    });
    Sale.hasMany(models.SaleItem, {
      foreignKey: 'saleId',
      as: 'SaleItems'
    });
  };

  return Sale;
};
