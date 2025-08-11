const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, requireAdmin, requireManager } = require('../middleware/auth');
const { Shop, Company, Sale, Inventory } = require('../models');

const router = express.Router();

// Get all shops
router.get('/', auth, async (req, res) => {
  try {
    const shops = await Shop.findAll({
      include: [
        {
          model: Company,
          as: 'Company',
          attributes: ['id', 'name', 'country']
        }
      ],
      order: [['shopName', 'ASC']]
    });

    res.json({ shops });
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get shop by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const shop = await Shop.findByPk(req.params.id, {
      include: [
        {
          model: Company,
          as: 'Company'
        }
      ]
    });

    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    res.json(shop);
  } catch (error) {
    console.error('Get shop error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new shop
router.post('/', [
  auth,
  requireManager,
  body('companyId').isInt({ min: 1 }),
  body('platform').isIn(['amazon', 'tiktok', 'ebay', 'etsy']),
  body('shopName').notEmpty().trim().isLength({ min: 2, max: 255 }),
  body('shopId').notEmpty().trim(),
  body('country').isIn(['US', 'Pakistan', 'UK', 'Canada', 'Australia', 'Germany', 'France', 'Other'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { companyId, platform, shopName, shopId, country, currency, apiKey, apiSecret, notes } = req.body;

    // Check if company exists
    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(400).json({ error: 'Company not found' });
    }

    // Check platform limits
    if (platform !== 'tiktok') {
      // For non-TikTok platforms, check if company already has a shop for this platform
      const existingShop = await Shop.findOne({
        where: {
          companyId,
          platform
        }
      });
      
      if (existingShop) {
        return res.status(400).json({ 
          error: `Company already has a ${platform} shop. Only TikTok allows multiple accounts per company.` 
        });
      }
    }

    // Check if shop ID already exists for this company and platform
    const existingShopId = await Shop.findOne({
      where: {
        companyId,
        platform,
        shopId
      }
    });
    
    if (existingShopId) {
      return res.status(400).json({ error: 'Shop ID already exists for this company and platform' });
    }

    const shop = await Shop.create({
      companyId,
      platform,
      shopName,
      shopId,
      country,
      currency: currency || 'USD',
      apiKey,
      apiSecret,
      notes
    });

    const createdShop = await Shop.findByPk(shop.id, {
      include: [
        {
          model: Company,
          as: 'Company',
          attributes: ['id', 'name', 'country']
        }
      ]
    });

    res.status(201).json({
      message: 'Shop created successfully',
      shop: createdShop
    });
  } catch (error) {
    console.error('Create shop error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update shop
router.put('/:id', [
  auth,
  requireManager,
  body('shopName').notEmpty().trim().isLength({ min: 2, max: 255 }),
  body('country').isIn(['US', 'Pakistan', 'UK', 'Canada', 'Australia', 'Germany', 'France', 'Other'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const shop = await Shop.findByPk(req.params.id);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const { shopName, country, currency, status, apiKey, apiSecret, notes } = req.body;

    await shop.update({
      shopName,
      country,
      currency,
      status,
      apiKey,
      apiSecret,
      notes
    });

    const updatedShop = await Shop.findByPk(req.params.id, {
      include: [
        {
          model: Company,
          as: 'Company',
          attributes: ['id', 'name', 'country']
        }
      ]
    });

    res.json({
      message: 'Shop updated successfully',
      shop: updatedShop
    });
  } catch (error) {
    console.error('Update shop error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete shop
router.delete('/:id', [auth, requireAdmin], async (req, res) => {
  try {
    const shop = await Shop.findByPk(req.params.id, {
      include: [
        { model: Sale, as: 'Sales' },
        { model: Inventory, as: 'Inventories' }
      ]
    });

    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    // Check if shop has sales or inventory
    if (shop.Sales.length > 0) {
      return res.status(400).json({ error: 'Cannot delete shop with existing sales' });
    }

    if (shop.Inventories.length > 0) {
      return res.status(400).json({ error: 'Cannot delete shop with existing inventory' });
    }

    await shop.destroy();

    res.json({ message: 'Shop deleted successfully' });
  } catch (error) {
    console.error('Delete shop error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get shop statistics
router.get('/:id/stats', auth, async (req, res) => {
  try {
    const shop = await Shop.findByPk(req.params.id, {
      include: [
        {
          model: Sale,
          as: 'Sales',
          where: {
            status: { [require('sequelize').Op.notIn]: ['cancelled', 'refunded'] }
          },
          required: false
        },
        {
          model: Inventory,
          as: 'Inventories',
          required: false
        }
      ]
    });

    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const stats = {
      totalSales: shop.Sales.length,
      totalRevenue: shop.Sales.reduce((total, sale) => total + parseFloat(sale.total), 0),
      totalInventory: shop.Inventories.length,
      totalStock: shop.Inventories.reduce((total, inv) => total + inv.quantity, 0)
    };

    res.json(stats);
  } catch (error) {
    console.error('Get shop stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
