const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const UserShop = sequelize.define('UserShop', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'User',
        key: 'id'
      }
    },
    shopId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Shop',
        key: 'id'
      }
    },
    permissions: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {
        view: true,
        edit: false,
        add: false,
        delete: false
      },
      comment: 'JSON object with permission flags'
    },
    assignedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    assignedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'User',
        key: 'id'
      },
      comment: 'User who assigned this shop to the user'
    }
  }, {
    tableName: 'user_shops',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'shop_id']
      }
    ]
  });

  UserShop.associate = (models) => {
    UserShop.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'User'
    });
    
    UserShop.belongsTo(models.Shop, {
      foreignKey: 'shopId',
      as: 'Shop'
    });
    
    UserShop.belongsTo(models.User, {
      foreignKey: 'assignedBy',
      as: 'AssignedBy'
    });
  };

  return UserShop;
};
