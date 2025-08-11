const express = require('express');
const { auth, requireManager } = require('../middleware/auth');
const { Sale, SaleItem, Shop, Product } = require('../models');
const router = express.Router();

// TikTok Shop Integration
router.post('/tiktok/webhook', async (req, res) => {
  try {
    const { event_type, data } = req.body;
    
    if (event_type === 'order_created') {
      await processTikTokOrder(data);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('TikTok webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Amazon Integration
router.post('/amazon/webhook', async (req, res) => {
  try {
    const { event_type, data } = req.body;
    
    if (event_type === 'order_created') {
      await processAmazonOrder(data);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Amazon webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// eBay Integration
router.post('/ebay/webhook', async (req, res) => {
  try {
    const { event_type, data } = req.body;
    
    if (event_type === 'order_created') {
      await processEbayOrder(data);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('eBay webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Etsy Integration
router.post('/etsy/webhook', async (req, res) => {
  try {
    const { event_type, data } = req.body;
    
    if (event_type === 'order_created') {
      await processEtsyOrder(data);
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Etsy webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Manual Import Endpoint
router.post('/import/:platform', [
  auth,
  requireManager
], async (req, res) => {
  try {
    const { platform } = req.params;
    const { orders } = req.body;
    
    let processedCount = 0;
    let errors = [];
    
    for (const orderData of orders) {
      try {
        switch (platform) {
          case 'tiktok':
            await processTikTokOrder(orderData);
            break;
          case 'amazon':
            await processAmazonOrder(orderData);
            break;
          case 'ebay':
            await processEbayOrder(orderData);
            break;
          case 'etsy':
            await processEtsyOrder(orderData);
            break;
          default:
            throw new Error(`Unsupported platform: ${platform}`);
        }
        processedCount++;
      } catch (error) {
        errors.push({
          orderId: orderData.order_id || orderData.orderId,
          error: error.message
        });
      }
    }
    
    res.json({
      success: true,
      processed: processedCount,
      errors: errors
    });
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({ error: 'Import failed' });
  }
});

// Helper Functions
async function processTikTokOrder(data) {
  const {
    order_id,
    shop_id,
    customer_name,
    customer_email,
    order_date,
    total_amount,
    currency,
    items,
    shipping_address,
    tracking_number
  } = data;
  
  // Find the TikTok shop
  const shop = await Shop.findOne({
    where: {
      platform: 'tiktok',
      shopId: shop_id
    }
  });
  
  if (!shop) {
    throw new Error(`TikTok shop not found: ${shop_id}`);
  }
  
  // Create the sale
  const sale = await Sale.create({
    orderId: order_id,
    shopId: shop.id,
    customerName: customer_name,
    customerEmail: customer_email,
    orderDate: new Date(order_date),
    status: 'pending',
    subtotal: total_amount,
    tax: 0,
    shipping: 0,
    discount: 0,
    total: total_amount,
    currency: currency || 'USD',
    paymentMethod: 'online',
    paymentStatus: 'pending',
    shippingAddress: shipping_address,
    trackingNumber: tracking_number || '',
    platformOrderId: order_id
  });
  
  // Process items
  if (items && items.length > 0) {
    const saleItems = [];
    
    for (const item of items) {
      // Try to find product by SKU or platform product ID
      let product = await Product.findOne({
        where: { sku: item.sku }
      });
      
      if (!product) {
        // Create placeholder product if not found
        product = await Product.create({
          sku: item.sku,
          name: item.product_name || `Unknown Product (${item.sku})`,
          description: 'Auto-created from platform order',
          category: 'Imported',
          brand: 'Unknown',
          costPrice: 0,
          sellingPrice: item.unit_price,
          currency: currency || 'USD',
          isActive: true
        });
      }
      
      saleItems.push({
        saleId: sale.id,
        productId: product.id,
        sku: item.sku,
        productName: item.product_name || product.name,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        costPrice: product.costPrice,
        totalPrice: item.quantity * item.unit_price,
        profit: (item.quantity * item.unit_price) - (item.quantity * product.costPrice),
        currency: currency || 'USD',
        platformProductId: item.platform_product_id || ''
      });
    }
    
    await SaleItem.bulkCreate(saleItems);
  }
}

async function processAmazonOrder(data) {
  const {
    order_id,
    shop_id,
    customer_name,
    customer_email,
    order_date,
    total_amount,
    currency,
    items,
    shipping_address,
    tracking_number
  } = data;
  
  // Find the Amazon shop
  const shop = await Shop.findOne({
    where: {
      platform: 'amazon',
      shopId: shop_id
    }
  });
  
  if (!shop) {
    throw new Error(`Amazon shop not found: ${shop_id}`);
  }
  
  // Create the sale (similar to TikTok but with Amazon-specific logic)
  const sale = await Sale.create({
    orderId: order_id,
    shopId: shop.id,
    customerName: customer_name,
    customerEmail: customer_email,
    orderDate: new Date(order_date),
    status: 'pending',
    subtotal: total_amount,
    tax: 0,
    shipping: 0,
    discount: 0,
    total: total_amount,
    currency: currency || 'USD',
    paymentMethod: 'online',
    paymentStatus: 'pending',
    shippingAddress: shipping_address,
    trackingNumber: tracking_number || '',
    platformOrderId: order_id
  });
  
  // Process items (similar to TikTok)
  if (items && items.length > 0) {
    const saleItems = [];
    
    for (const item of items) {
      let product = await Product.findOne({
        where: { sku: item.sku }
      });
      
      if (!product) {
        product = await Product.create({
          sku: item.sku,
          name: item.product_name || `Unknown Product (${item.sku})`,
          description: 'Auto-created from Amazon order',
          category: 'Imported',
          brand: 'Unknown',
          costPrice: 0,
          sellingPrice: item.unit_price,
          currency: currency || 'USD',
          isActive: true
        });
      }
      
      saleItems.push({
        saleId: sale.id,
        productId: product.id,
        sku: item.sku,
        productName: item.product_name || product.name,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        costPrice: product.costPrice,
        totalPrice: item.quantity * item.unit_price,
        profit: (item.quantity * item.unit_price) - (item.quantity * product.costPrice),
        currency: currency || 'USD',
        platformProductId: item.platform_product_id || ''
      });
    }
    
    await SaleItem.bulkCreate(saleItems);
  }
}

async function processEbayOrder(data) {
  // Similar implementation for eBay
  await processTikTokOrder(data); // Reuse logic for now
}

async function processEtsyOrder(data) {
  // Similar implementation for Etsy
  await processTikTokOrder(data); // Reuse logic for now
}

// Get integration status
router.get('/status', auth, async (req, res) => {
  try {
    const shops = await Shop.findAll({
      attributes: ['id', 'platform', 'shopName', 'status']
    });
    
    const status = {
      tiktok: shops.filter(s => s.platform === 'tiktok'),
      amazon: shops.filter(s => s.platform === 'amazon'),
      ebay: shops.filter(s => s.platform === 'ebay'),
      etsy: shops.filter(s => s.platform === 'etsy')
    };
    
    res.json(status);
  } catch (error) {
    console.error('Get integration status error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Test webhook endpoint
router.post('/test/:platform', auth, async (req, res) => {
  try {
    const { platform } = req.params;
    const testData = req.body;
    
    switch (platform) {
      case 'tiktok':
        await processTikTokOrder(testData);
        break;
      case 'amazon':
        await processAmazonOrder(testData);
        break;
      case 'ebay':
        await processEbayOrder(testData);
        break;
      case 'etsy':
        await processEtsyOrder(testData);
        break;
      default:
        return res.status(400).json({ error: 'Unsupported platform' });
    }
    
    res.json({ success: true, message: 'Test order processed successfully' });
  } catch (error) {
    console.error('Test webhook error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
