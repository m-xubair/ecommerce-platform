const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Company = sequelize.define('Company', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true
    },
    legalName: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    taxId: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    country: {
      type: DataTypes.ENUM('US', 'Pakistan', 'UK', 'Canada', 'Australia', 'Germany', 'France', 'Other'),
      allowNull: false,
      defaultValue: 'US'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    phone: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    website: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'suspended'),
      allowNull: false,
      defaultValue: 'active'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    settings: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {}
    }
  }, {
    tableName: 'Company',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  Company.associate = (models) => {
    Company.hasMany(models.Shop, {
      foreignKey: 'companyId',
      as: 'Shops'
    });
    Company.hasMany(models.User, {
      foreignKey: 'companyId',
      as: 'Users'
    });
  };

  return Company;
};
