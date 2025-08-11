const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, requireAdmin, requireManager } = require('../middleware/auth');
const { Company, Shop, User } = require('../models');

const router = express.Router();

// Get all companies
router.get('/', auth, async (req, res) => {
  try {
    const companies = await Company.findAll({
      include: [
        {
          model: Shop,
          as: 'Shops',
          attributes: ['id', 'platform', 'shopName', 'country', 'status']
        },
        {
          model: User,
          as: 'Users',
          attributes: ['id', 'firstName', 'lastName', 'email', 'role']
        }
      ],
      order: [['name', 'ASC']]
    });

    res.json({
      companies: companies.map(company => ({
        ...company.toJSON(),
        shopCount: company.Shops.length,
        userCount: company.Users.length
      }))
    });
  } catch (error) {
    console.error('Get companies error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get company by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const company = await Company.findByPk(req.params.id, {
      include: [
        {
          model: Shop,
          as: 'Shops',
          include: [{ model: Company, as: 'Company', attributes: ['name'] }]
        },
        {
          model: User,
          as: 'Users',
          attributes: ['id', 'firstName', 'lastName', 'email', 'role', 'isActive']
        }
      ]
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    res.json(company);
  } catch (error) {
    console.error('Get company error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new company
router.post('/', [
  auth,
  requireAdmin,
  body('name').notEmpty().trim().isLength({ min: 2, max: 255 }),
  body('country').isIn(['US', 'Pakistan', 'UK', 'Canada', 'Australia', 'Germany', 'France', 'Other'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, legalName, taxId, country, address, phone, email, website, notes } = req.body;

    // Check if company name already exists
    const existingCompany = await Company.findOne({ where: { name } });
    if (existingCompany) {
      return res.status(400).json({ error: 'Company name already exists' });
    }

    const company = await Company.create({
      name,
      legalName,
      taxId,
      country,
      address,
      phone,
      email,
      website,
      notes
    });

    res.status(201).json({
      message: 'Company created successfully',
      company
    });
  } catch (error) {
    console.error('Create company error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update company
router.put('/:id', [
  auth,
  requireAdmin,
  body('name').notEmpty().trim().isLength({ min: 2, max: 255 }),
  body('country').isIn(['US', 'Pakistan', 'UK', 'Canada', 'Australia', 'Germany', 'France', 'Other'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const company = await Company.findByPk(req.params.id);
    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    const { name, legalName, taxId, country, address, phone, email, website, notes, status } = req.body;

    // Check if company name already exists for another company
    const existingCompany = await Company.findOne({ 
      where: { 
        name,
        id: { [require('sequelize').Op.ne]: req.params.id }
      }
    });
    if (existingCompany) {
      return res.status(400).json({ error: 'Company name already exists' });
    }

    await company.update({
      name,
      legalName,
      taxId,
      country,
      address,
      phone,
      email,
      website,
      notes,
      status
    });

    res.json({
      message: 'Company updated successfully',
      company
    });
  } catch (error) {
    console.error('Update company error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete company
router.delete('/:id', [auth, requireAdmin], async (req, res) => {
  try {
    const company = await Company.findByPk(req.params.id, {
      include: [
        { model: Shop, as: 'Shops' },
        { model: User, as: 'Users' }
      ]
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    // Check if company has shops or users
    if (company.Shops.length > 0) {
      return res.status(400).json({ error: 'Cannot delete company with existing shops' });
    }

    if (company.Users.length > 0) {
      return res.status(400).json({ error: 'Cannot delete company with existing users' });
    }

    await company.destroy();

    res.json({ message: 'Company deleted successfully' });
  } catch (error) {
    console.error('Delete company error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get company statistics
router.get('/:id/stats', auth, async (req, res) => {
  try {
    const company = await Company.findByPk(req.params.id, {
      include: [
        {
          model: Shop,
          as: 'Shops',
          include: [
            {
              model: require('../models').Sale,
              as: 'Sales',
              where: {
                status: { [require('sequelize').Op.notIn]: ['cancelled', 'refunded'] }
              },
              required: false
            }
          ]
        }
      ]
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    const stats = {
      totalShops: company.Shops.length,
      activeShops: company.Shops.filter(shop => shop.status === 'active').length,
      totalSales: company.Shops.reduce((total, shop) => total + shop.Sales.length, 0),
      totalRevenue: company.Shops.reduce((total, shop) => {
        return total + shop.Sales.reduce((shopTotal, sale) => shopTotal + parseFloat(sale.total), 0);
      }, 0)
    };

    res.json(stats);
  } catch (error) {
    console.error('Get company stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
