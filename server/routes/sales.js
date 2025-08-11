const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, requireManager } = require('../middleware/auth');
const { filterByAccessibleShops, requireShopAccess } = require('../middleware/permissions');
const { Sale, SaleItem, Shop, Product } = require('../models');

const router = express.Router();

// Get all sales
router.get('/', [auth, filterByAccessibleShops()], async (req, res) => {
  try {
    const { shopId, status, startDate, endDate, page = 1, limit = 20 } = req.query;
    const where = {};

    // Filter by accessible shops if not super admin
    if (req.accessibleShopIds) {
      where.shopId = { [require('sequelize').Op.in]: req.accessibleShopIds };
    }

    if (shopId) where.shopId = shopId;
    if (status) where.status = status;
    if (startDate && endDate) {
      where.orderDate = {
        [require('sequelize').Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const offset = (page - 1) * limit;

    const sales = await Sale.findAndCountAll({
      where,
      include: [
        { model: Shop, as: 'Shop' },
        { model: SaleItem, as: 'SaleItems' }
      ],
      order: [['orderDate', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      sales: sales.rows,
      total: sales.count,
      page: parseInt(page),
      totalPages: Math.ceil(sales.count / limit)
    });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get sale by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const sale = await Sale.findByPk(req.params.id, {
      include: [
        { model: Shop, as: 'Shop' },
        { model: SaleItem, as: 'SaleItems' }
      ]
    });

    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    res.json(sale);
  } catch (error) {
    console.error('Get sale error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new sale
router.post('/', [
  auth,
  requireManager,
  requireShopAccess('add'),
  body('orderId').notEmpty().trim(),
  body('shopId').isInt(),
  body('total').isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      orderId, shopId, customerName, customerEmail, subtotal, tax, shipping, discount, total,
      currency, paymentMethod, shippingAddress, items
    } = req.body;

    // Check if order already exists
    const existingSale = await Sale.findOne({ where: { orderId } });
    if (existingSale) {
      return res.status(400).json({ error: 'Order ID already exists' });
    }

    const sale = await Sale.create({
      orderId,
      shopId,
      customerName,
      customerEmail,
      orderDate: req.body.orderDate || new Date(),
      status: req.body.status || 'pending',
      subtotal: subtotal || 0,
      tax: tax || 0,
      shipping: shipping || 0,
      discount: discount || 0,
      total,
      currency: currency || 'USD',
      paymentMethod: paymentMethod || 'online',
      paymentStatus: req.body.paymentStatus || 'pending',
      shippingAddress,
      trackingNumber: req.body.trackingNumber || '',
      notes: req.body.notes || '',
      platformOrderId: req.body.platformOrderId || ''
    });

    // Create sale items
    if (items && items.length > 0) {
      const saleItems = items.map(item => ({
        saleId: sale.id,
        productId: item.productId,
        sku: item.sku,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        costPrice: item.costPrice,
        totalPrice: item.totalPrice || (item.quantity * item.unitPrice),
        profit: item.profit || ((item.quantity * item.unitPrice) - (item.quantity * item.costPrice)),
        currency: currency || 'USD',
        platformProductId: item.platformProductId || ''
      }));

      await SaleItem.bulkCreate(saleItems);
    }

    const createdSale = await Sale.findByPk(sale.id, {
      include: [
        { model: Shop, as: 'Shop' },
        { model: SaleItem, as: 'SaleItems' }
      ]
    });

    res.status(201).json({
      message: 'Sale created successfully',
      sale: createdSale
    });
  } catch (error) {
    console.error('Create sale error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update sale
router.put('/:id', [
  auth,
  requireManager,
  requireShopAccess('edit'),
  body('orderId').notEmpty().trim(),
  body('shopId').isInt(),
  body('total').isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const sale = await Sale.findByPk(req.params.id);
    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    const {
      orderId, shopId, customerName, customerEmail, orderDate, status, subtotal, tax, shipping, discount, total,
      currency, paymentMethod, paymentStatus, shippingAddress, trackingNumber, notes, platformOrderId, items
    } = req.body;

    // Check if order ID already exists (excluding current sale)
    if (orderId !== sale.orderId) {
      const existingSale = await Sale.findOne({ where: { orderId } });
      if (existingSale) {
        return res.status(400).json({ error: 'Order ID already exists' });
      }
    }

    // Update sale
    await sale.update({
      orderId,
      shopId,
      customerName,
      customerEmail,
      orderDate: orderDate || sale.orderDate,
      status: status || sale.status,
      subtotal: subtotal || 0,
      tax: tax || 0,
      shipping: shipping || 0,
      discount: discount || 0,
      total,
      currency: currency || 'USD',
      paymentMethod: paymentMethod || 'online',
      paymentStatus: paymentStatus || sale.paymentStatus,
      shippingAddress,
      trackingNumber: trackingNumber || '',
      notes: notes || '',
      platformOrderId: platformOrderId || ''
    });

    // Update sale items if provided
    if (items && items.length > 0) {
      // Delete existing sale items
      await SaleItem.destroy({ where: { saleId: sale.id } });

      // Create new sale items
      const saleItems = items.map(item => ({
        saleId: sale.id,
        productId: item.productId,
        sku: item.sku,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        costPrice: item.costPrice,
        totalPrice: item.totalPrice || (item.quantity * item.unitPrice),
        profit: item.profit || ((item.quantity * item.unitPrice) - (item.quantity * item.costPrice)),
        currency: currency || 'USD',
        platformProductId: item.platformProductId || ''
      }));

      await SaleItem.bulkCreate(saleItems);
    }

    const updatedSale = await Sale.findByPk(sale.id, {
      include: [
        { model: Shop, as: 'Shop' },
        { model: SaleItem, as: 'SaleItems' }
      ]
    });

    res.json({
      message: 'Sale updated successfully',
      sale: updatedSale
    });
  } catch (error) {
    console.error('Update sale error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update sale status
router.put('/:id/status', [
  auth,
  requireManager,
  body('status').isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const sale = await Sale.findByPk(req.params.id);
    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    await sale.update({ status: req.body.status });

    res.json({
      message: 'Sale status updated successfully',
      sale
    });
  } catch (error) {
    console.error('Update sale status error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
