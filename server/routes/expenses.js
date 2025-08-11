const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, requireManager } = require('../middleware/auth');
const { Expense, User, ExpenseShop, Shop } = require('../models');

const router = express.Router();

// Get all expenses
router.get('/', auth, async (req, res) => {
  try {
    const { category, country, isApproved, startDate, endDate, page = 1, limit = 20 } = req.query;
    const where = {};

    if (category) where.category = category;
    if (country) where.country = country;
    if (isApproved !== undefined) where.isApproved = isApproved === 'true';
    if (startDate && endDate) {
      where.date = {
        [require('sequelize').Op.between]: [startDate, endDate]
      };
    }

    const offset = (page - 1) * limit;

    const expenses = await Expense.findAndCountAll({
      where,
      include: [
        { model: User, as: 'Approver', attributes: ['firstName', 'lastName'] },
        { model: ExpenseShop, as: 'ShopAllocations', include: [{ model: Shop, as: 'Shop', attributes: ['id','shopName','platform'] }] }
      ],
      order: [['date', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      expenses: expenses.rows,
      total: expenses.count,
      page: parseInt(page),
      totalPages: Math.ceil(expenses.count / limit)
    });
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get expense by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const expense = await Expense.findByPk(req.params.id, {
      include: [{ model: User, as: 'Approver', attributes: ['firstName', 'lastName'] }]
    });

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json(expense);
  } catch (error) {
    console.error('Get expense error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new expense
router.post('/', [
  auth,
  body('title').notEmpty().trim(),
  body('amount').isFloat({ min: 0 }),
  body('category').isIn([
    'office_rent', 'utilities', 'internet', 'phone', 'marketing', 'advertising',
    'inventory', 'shipping', 'packaging', 'employee_salary', 'employee_benefits',
    'travel', 'meals', 'equipment', 'software', 'legal', 'accounting', 'taxes',
    'insurance', 'other'
  ]),
  body('country').isIn(['US', 'Pakistan']),
  body('date').isDate()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title, description, amount, currency, category, country, date,
      paymentMethod, receiptNumber, isReimbursable, notes, tags
    } = req.body;

    const expense = await Expense.create({
      title,
      description,
      amount,
      currency: currency || 'USD',
      category,
      country,
      date,
      paymentMethod,
      receiptNumber,
      isReimbursable: isReimbursable || false,
      notes,
      tags: tags || []
    });

    // Optional allocations: expects allocations: [{ shopId, allocationPercent or allocationAmount }]
    if (Array.isArray(req.body.allocations) && req.body.allocations.length > 0) {
      const allocations = req.body.allocations.map(a => ({
        expenseId: expense.id,
        shopId: a.shopId,
        allocationPercent: a.allocationPercent ?? null,
        allocationAmount: a.allocationAmount ?? null
      }));
      await ExpenseShop.bulkCreate(allocations);
    }

    res.status(201).json({
      message: 'Expense created successfully',
      expense
    });
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update expense
router.put('/:id', [
  auth,
  body('title').optional().notEmpty().trim(),
  body('amount').optional().isFloat({ min: 0 }),
  body('category').optional().isIn([
    'office_rent', 'utilities', 'internet', 'phone', 'marketing', 'advertising',
    'inventory', 'shipping', 'packaging', 'employee_salary', 'employee_benefits',
    'travel', 'meals', 'equipment', 'software', 'legal', 'accounting', 'taxes',
    'insurance', 'other'
  ])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const expense = await Expense.findByPk(req.params.id);
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const updateData = {};
    const allowedFields = [
      'title', 'description', 'amount', 'currency', 'category', 'country', 'date',
      'paymentMethod', 'receiptNumber', 'receiptFile', 'isReimbursable', 'notes', 'tags'
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    await expense.update(updateData);

    // Update allocations if provided
    if (Array.isArray(req.body.allocations)) {
      // Replace strategy: delete existing then add provided
      await ExpenseShop.destroy({ where: { expenseId: expense.id } });
      if (req.body.allocations.length > 0) {
        const allocations = req.body.allocations.map(a => ({
          expenseId: expense.id,
          shopId: a.shopId,
          allocationPercent: a.allocationPercent ?? null,
          allocationAmount: a.allocationAmount ?? null
        }));
        await ExpenseShop.bulkCreate(allocations);
      }
    }

    const updated = await Expense.findByPk(expense.id, {
      include: [
        { model: User, as: 'Approver', attributes: ['firstName', 'lastName'] },
        { model: ExpenseShop, as: 'ShopAllocations', include: [{ model: Shop, as: 'Shop', attributes: ['id','shopName','platform'] }] }
      ]
    });
    res.json({ message: 'Expense updated successfully', expense: updated });
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Approve/Reject expense
router.put('/:id/approve', [
  auth,
  requireManager,
  body('isApproved').isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const expense = await Expense.findByPk(req.params.id);
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    await expense.update({
      isApproved: req.body.isApproved,
      approvedBy: req.user.id,
      approvedAt: new Date()
    });

    res.json({
      message: `Expense ${req.body.isApproved ? 'approved' : 'rejected'} successfully`,
      expense
    });
  } catch (error) {
    console.error('Approve expense error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get expense summary by category
router.get('/summary/category', auth, async (req, res) => {
  try {
    const { startDate, endDate, country } = req.query;
    const where = { isApproved: true };

    if (startDate && endDate) {
      where.date = {
        [require('sequelize').Op.between]: [startDate, endDate]
      };
    }
    if (country) where.country = country;

    const expenses = await Expense.findAll({ where });

    const summary = {};
    let total = 0;

    expenses.forEach(expense => {
      if (!summary[expense.category]) {
        summary[expense.category] = 0;
      }
      summary[expense.category] += parseFloat(expense.amount);
      total += parseFloat(expense.amount);
    });

    res.json({
      summary,
      total,
      period: { startDate, endDate, country }
    });
  } catch (error) {
    console.error('Expense summary error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
