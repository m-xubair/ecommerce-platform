const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, requireManager } = require('../middleware/auth');
const { Product } = require('../models');

const router = express.Router();

// Get all products
router.get('/', auth, async (req, res) => {
  try {
    const { category, brand } = req.query;
    const where = { isActive: true };

    if (category) where.category = category;
    if (brand) where.brand = brand;

    const products = await Product.findAll({
      where,
      order: [['name', 'ASC']]
    });

    res.json(products);
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get product by ID with inventory
router.get('/product/:id', auth, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{
        model: Inventory,
        as: 'Inventories',
        include: [{ model: Shop, as: 'Shop' }]
      }]
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new product
router.post('/product', [
  auth,
  requireManager,
  body('sku').notEmpty().trim(),
  body('name').notEmpty().trim(),
  body('costPrice').isFloat({ min: 0 }),
  body('sellingPrice').isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { sku, name, description, category, brand, costPrice, sellingPrice, currency, minStockLevel, maxStockLevel } = req.body;

    // Check if SKU already exists
    const existingProduct = await Product.findOne({ where: { sku } });
    if (existingProduct) {
      return res.status(400).json({ error: 'SKU already exists' });
    }

    const product = await Product.create({
      sku,
      name,
      description,
      category,
      brand,
      costPrice,
      sellingPrice,
      currency: currency || 'USD',
      minStockLevel: minStockLevel || 10,
      maxStockLevel: maxStockLevel || 1000
    });

    res.status(201).json({
      message: 'Product created successfully',
      product: product
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update product
router.put('/product/:id', [
  auth,
  requireManager,
  body('sku').notEmpty().trim(),
  body('name').notEmpty().trim(),
  body('costPrice').isFloat({ min: 0 }),
  body('sellingPrice').isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const { sku, name, description, category, brand, costPrice, sellingPrice, currency, minStockLevel, maxStockLevel } = req.body;

    // Check if SKU already exists for another product
    const existingProduct = await Product.findOne({ 
      where: { 
        sku,
        id: { [require('sequelize').Op.ne]: req.params.id }
      }
    });
    if (existingProduct) {
      return res.status(400).json({ error: 'SKU already exists' });
    }

    await product.update({
      sku,
      name,
      description,
      category,
      brand,
      costPrice,
      sellingPrice,
      currency: currency || 'USD',
      minStockLevel: minStockLevel || 10,
      maxStockLevel: maxStockLevel || 1000
    });

    res.json({
      message: 'Product updated successfully',
      product: product
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update inventory
router.put('/inventory/:productId/:shopId', [
  auth,
  requireManager,
  body('quantity').isInt({ min: 0 }),
  body('reservedQuantity').optional().isInt({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { productId, shopId } = req.params;
    const { quantity, reservedQuantity, location, notes } = req.body;

    let inventory = await Inventory.findOne({
      where: { productId, shopId }
    });

    if (!inventory) {
      inventory = await Inventory.create({
        productId,
        shopId,
        quantity: 0,
        reservedQuantity: 0,
        availableQuantity: 0
      });
    }

    const updateData = {
      quantity: quantity || inventory.quantity,
      reservedQuantity: reservedQuantity !== undefined ? reservedQuantity : inventory.reservedQuantity,
      lastUpdated: new Date()
    };

    if (location !== undefined) updateData.location = location;
    if (notes !== undefined) updateData.notes = notes;

    // Calculate available quantity
    updateData.availableQuantity = updateData.quantity - updateData.reservedQuantity;

    await inventory.update(updateData);

    res.json({
      message: 'Inventory updated successfully',
      inventory
    });
  } catch (error) {
    console.error('Update inventory error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get low stock alerts
router.get('/low-stock', auth, async (req, res) => {
  try {
    const lowStockItems = await Inventory.findAll({
      where: {
        availableQuantity: {
          [require('sequelize').Op.lte]: 10
        }
      },
      include: [
        { model: Product, as: 'Product' },
        { model: Shop, as: 'Shop' }
      ],
      order: [['availableQuantity', 'ASC']]
    });

    res.json(lowStockItems);
  } catch (error) {
    console.error('Get low stock error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
