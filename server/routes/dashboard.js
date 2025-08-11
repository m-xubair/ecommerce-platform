const express = require('express');
const { Op } = require('sequelize');
const moment = require('moment');
const { auth } = require('../middleware/auth');
const { Shop, Sale, SaleItem, Product, Inventory, Expense } = require('../models');

const router = express.Router();

// Get dashboard overview
router.get('/', auth, async (req, res) => {
  try {
    const today = moment().startOf('day');
    const thisMonth = moment().startOf('month');
    const lastMonth = moment().subtract(1, 'month').startOf('month');

    // Today's stats
    const todaySales = await Sale.findAll({
      where: {
        orderDate: {
          [Op.gte]: today.toDate()
        },
        status: {
          [Op.notIn]: ['cancelled', 'refunded']
        }
      },
      include: [{
        model: SaleItem,
        as: 'SaleItems'
      }]
    });

    const todayRevenue = todaySales.reduce((sum, sale) => sum + parseFloat(sale.total), 0);
    const todayOrders = todaySales.length;
    const todayItems = todaySales.reduce((sum, sale) => 
      sum + sale.SaleItems.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
    );

    // This month's stats
    const thisMonthSales = await Sale.findAll({
      where: {
        orderDate: {
          [Op.gte]: thisMonth.toDate()
        },
        status: {
          [Op.notIn]: ['cancelled', 'refunded']
        }
      },
      include: [{
        model: SaleItem,
        as: 'SaleItems'
      }]
    });

    const thisMonthRevenue = thisMonthSales.reduce((sum, sale) => sum + parseFloat(sale.total), 0);
    const thisMonthOrders = thisMonthSales.length;

    // Last month's stats for comparison
    const lastMonthSales = await Sale.findAll({
      where: {
        orderDate: {
          [Op.gte]: lastMonth.toDate(),
          [Op.lt]: thisMonth.toDate()
        },
        status: {
          [Op.notIn]: ['cancelled', 'refunded']
        }
      }
    });

    const lastMonthRevenue = lastMonthSales.reduce((sum, sale) => sum + parseFloat(sale.total), 0);

    // Revenue growth percentage
    const revenueGrowth = lastMonthRevenue > 0 
      ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue * 100).toFixed(2)
      : 0;

    // Low stock alerts
    const lowStockProducts = await Inventory.findAll({
      where: {
        availableQuantity: {
          [Op.lte]: 10
        }
      },
      include: [
        { model: Product, as: 'Product' },
        { model: Shop, as: 'Shop' }
      ],
      limit: 10
    });

    // Recent sales
    const recentSales = await Sale.findAll({
      include: [
        { model: Shop, as: 'Shop' },
        { model: SaleItem, as: 'SaleItems' }
      ],
      order: [['orderDate', 'DESC']],
      limit: 10
    });

    // Shop performance
    const shopStats = await Sale.findAll({
      attributes: [
        'shopId',
        [Sale.sequelize.fn('COUNT', Sale.sequelize.col('Sale.id')), 'orderCount'],
        [Sale.sequelize.fn('SUM', Sale.sequelize.col('total')), 'totalRevenue']
      ],
      where: {
        orderDate: {
          [Op.gte]: thisMonth.toDate()
        },
        status: {
          [Op.notIn]: ['cancelled', 'refunded']
        }
      },
      include: [{ model: Shop, as: 'Shop' }],
      group: ['shopId'],
      order: [[Sale.sequelize.fn('SUM', Sale.sequelize.col('total')), 'DESC']]
    });

    // Expense summary
    const thisMonthExpenses = await Expense.findAll({
      where: {
        date: {
          [Op.gte]: thisMonth.format('YYYY-MM-DD')
        },
        isApproved: true
      }
    });

    const totalExpenses = thisMonthExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);

    res.json({
      today: {
        revenue: todayRevenue,
        orders: todayOrders,
        items: todayItems
      },
      thisMonth: {
        revenue: thisMonthRevenue,
        orders: thisMonthOrders,
        revenueGrowth: parseFloat(revenueGrowth)
      },
      lastMonth: {
        revenue: lastMonthRevenue
      },
      lowStockAlerts: lowStockProducts.map(item => ({
        id: item.id,
        productName: item.Product.name,
        sku: item.Product.sku,
        shopName: item.Shop.name,
        availableQuantity: item.availableQuantity,
        minStockLevel: item.Product.minStockLevel
      })),
      recentSales: recentSales.map(sale => ({
        id: sale.id,
        orderId: sale.orderId,
        customerName: sale.customerName,
        total: sale.total,
        currency: sale.currency,
        status: sale.status,
        orderDate: sale.orderDate,
        shopName: sale.Shop.name,
        itemCount: sale.SaleItems.length
      })),
      shopPerformance: shopStats.map(stat => ({
        shopId: stat.shopId,
        shopName: stat.Shop.name,
        orderCount: parseInt(stat.dataValues.orderCount),
        totalRevenue: parseFloat(stat.dataValues.totalRevenue || 0)
      })),
      expenses: {
        total: totalExpenses,
        count: thisMonthExpenses.length
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get sales chart data
router.get('/sales-chart', auth, async (req, res) => {
  try {
    // Simple test - just return some basic data
    const salesData = await Sale.findAll({
      attributes: [
        [Sale.sequelize.fn('COUNT', Sale.sequelize.col('id')), 'totalOrders'],
        [Sale.sequelize.fn('SUM', Sale.sequelize.col('total')), 'totalRevenue']
      ]
    });

    res.json({
      totalOrders: parseInt(salesData[0].dataValues.totalOrders),
      totalRevenue: parseFloat(salesData[0].dataValues.totalRevenue || 0)
    });
  } catch (error) {
    console.error('Sales chart error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get top products
router.get('/top-products', auth, async (req, res) => {
  try {
    // Simple test - just return basic product data
    const topProducts = await SaleItem.findAll({
      attributes: [
        'productId',
        'productName',
        [SaleItem.sequelize.fn('COUNT', SaleItem.sequelize.col('id')), 'orderCount']
      ],
      group: ['productId', 'productName'],
      order: [[SaleItem.sequelize.fn('COUNT', SaleItem.sequelize.col('id')), 'DESC']],
      limit: 5
    });

    res.json(topProducts.map(item => ({
      productId: item.productId,
      productName: item.productName,
      orderCount: parseInt(item.dataValues.orderCount)
    })));
  } catch (error) {
    console.error('Top products error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
