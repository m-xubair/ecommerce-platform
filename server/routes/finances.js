const express = require('express');
const { auth } = require('../middleware/auth');
const { Sale, SaleItem, Expense } = require('../models');
const moment = require('moment');

const router = express.Router();

// Get financial overview
router.get('/overview', auth, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    let startDate, endDate;

    if (period === 'month') {
      startDate = moment().startOf('month');
      endDate = moment().endOf('month');
    } else if (period === 'quarter') {
      startDate = moment().startOf('quarter');
      endDate = moment().endOf('quarter');
    } else if (period === 'year') {
      startDate = moment().startOf('year');
      endDate = moment().endOf('year');
    } else {
      startDate = moment().subtract(30, 'days');
      endDate = moment();
    }

    // Get sales data
    const sales = await Sale.findAll({
      where: {
        orderDate: {
          [require('sequelize').Op.between]: [startDate.toDate(), endDate.toDate()]
        },
        status: {
          [require('sequelize').Op.notIn]: ['cancelled', 'refunded']
        }
      },
      include: [{ model: SaleItem, as: 'SaleItems' }]
    });

    // Calculate revenue and costs
    let totalRevenue = 0;
    let totalCost = 0;
    let totalProfit = 0;

    sales.forEach(sale => {
      totalRevenue += parseFloat(sale.total);
      sale.SaleItems.forEach(item => {
        totalCost += parseFloat(item.costPrice) * item.quantity;
        totalProfit += parseFloat(item.profit);
      });
    });

    // Get expenses
    const expenses = await Expense.findAll({
      where: {
        date: {
          [require('sequelize').Op.between]: [startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD')]
        },
        isApproved: true
      }
    });

    const totalExpenses = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    const netProfit = totalProfit - totalExpenses;

    // Calculate margins
    const grossMargin = totalRevenue > 0 ? (totalProfit / totalRevenue * 100).toFixed(2) : 0;
    const netMargin = totalRevenue > 0 ? (netProfit / totalRevenue * 100).toFixed(2) : 0;

    res.json({
      period: {
        start: startDate.format('YYYY-MM-DD'),
        end: endDate.format('YYYY-MM-DD')
      },
      revenue: {
        total: totalRevenue,
        currency: 'USD'
      },
      costs: {
        total: totalCost,
        currency: 'USD'
      },
      profit: {
        gross: totalProfit,
        net: netProfit,
        currency: 'USD'
      },
      expenses: {
        total: totalExpenses,
        count: expenses.length,
        currency: 'USD'
      },
      margins: {
        gross: parseFloat(grossMargin),
        net: parseFloat(netMargin)
      },
      orders: {
        total: sales.length,
        average: sales.length > 0 ? (totalRevenue / sales.length).toFixed(2) : 0
      }
    });
  } catch (error) {
    console.error('Financial overview error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get profit/loss statement
router.get('/profit-loss', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const start = moment(startDate).startOf('day');
    const end = moment(endDate).endOf('day');

    // Get sales data
    const sales = await Sale.findAll({
      where: {
        orderDate: {
          [require('sequelize').Op.between]: [start.toDate(), end.toDate()]
        },
        status: {
          [require('sequelize').Op.notIn]: ['cancelled', 'refunded']
        }
      },
      include: [{ model: SaleItem, as: 'SaleItems' }]
    });

    // Get expenses by category
    const expenses = await Expense.findAll({
      where: {
        date: {
          [require('sequelize').Op.between]: [start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD')]
        },
        isApproved: true
      }
    });

    // Calculate revenue by shop
    const revenueByShop = {};
    let totalRevenue = 0;
    let totalCost = 0;
    let totalProfit = 0;

    sales.forEach(sale => {
      const shopName = sale.Shop ? sale.Shop.name : 'Unknown';
      if (!revenueByShop[shopName]) {
        revenueByShop[shopName] = { revenue: 0, cost: 0, profit: 0 };
      }

      revenueByShop[shopName].revenue += parseFloat(sale.total);
      totalRevenue += parseFloat(sale.total);

      sale.SaleItems.forEach(item => {
        const itemCost = parseFloat(item.costPrice) * item.quantity;
        const itemProfit = parseFloat(item.profit);
        
        revenueByShop[shopName].cost += itemCost;
        revenueByShop[shopName].profit += itemProfit;
        
        totalCost += itemCost;
        totalProfit += itemProfit;
      });
    });

    // Group expenses by category
    const expensesByCategory = {};
    let totalExpenses = 0;

    expenses.forEach(expense => {
      if (!expensesByCategory[expense.category]) {
        expensesByCategory[expense.category] = 0;
      }
      expensesByCategory[expense.category] += parseFloat(expense.amount);
      totalExpenses += parseFloat(expense.amount);
    });

    const netProfit = totalProfit - totalExpenses;

    res.json({
      period: {
        start: start.format('YYYY-MM-DD'),
        end: end.format('YYYY-MM-DD')
      },
      summary: {
        revenue: totalRevenue,
        cost: totalCost,
        grossProfit: totalProfit,
        expenses: totalExpenses,
        netProfit: netProfit
      },
      revenueByShop,
      expensesByCategory,
      details: {
        totalOrders: sales.length,
        totalExpenseItems: expenses.length
      }
    });
  } catch (error) {
    console.error('Profit/loss error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
