const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const { 
  canManageShopAssignments, 
  getUserAssignedShops,
  getAccessibleShopIds 
} = require('../middleware/permissions');
const { User, Shop, UserShop } = require('../models');

const router = express.Router();

// Debug middleware to log all requests
router.use((req, res, next) => {
  console.log('🔍 UserShops route accessed:', req.method, req.path, 'by user:', req.user?.username || 'unknown');
  next();
});

// Validation error handler middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ Validation errors:', errors.array());
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// Get all user-shop assignments (admin only)
router.get('/', [auth, canManageShopAssignments], async (req, res) => {
  try {
    console.log('🔍 Fetching user-shop assignments for user:', req.user.username, 'role:', req.user.role);
    console.log('🔍 User object:', JSON.stringify(req.user, null, 2));
    
    // First try a simple query without includes
    const userShops = await UserShop.findAll({
      order: [['createdAt', 'DESC']]
    });

    console.log('✅ Found', userShops.length, 'user-shop assignments');
    
    // Now get the related data separately
    const userIds = [...new Set(userShops.map(us => us.userId))];
    const shopIds = [...new Set(userShops.map(us => us.shopId))];
    const assignedByIds = [...new Set(userShops.map(us => us.assignedBy).filter(id => id))];
    
    const users = await User.findAll({
      where: { id: userIds },
      attributes: ['id', 'username', 'email', 'firstName', 'lastName', 'role']
    });
    
    const shops = await Shop.findAll({
      where: { id: shopIds },
      attributes: ['id', 'shopName', 'platform', 'country', 'status']
    });
    
    const assignedByUsers = await User.findAll({
      where: { id: assignedByIds },
      attributes: ['id', 'username', 'firstName', 'lastName']
    });
    
    // Create lookup maps
    const userMap = users.reduce((map, user) => { map[user.id] = user; return map; }, {});
    const shopMap = shops.reduce((map, shop) => { map[shop.id] = shop; return map; }, {});
    const assignedByMap = assignedByUsers.reduce((map, user) => { map[user.id] = user; return map; }, {});
    
    res.json({
      userShops: userShops.map(us => ({
        id: us.id,
        userId: us.userId,
        shopId: us.shopId,
        permissions: us.permissions,
        assignedAt: us.assignedAt,
        user: userMap[us.userId],
        shop: shopMap[us.shopId],
        assignedBy: us.assignedBy ? assignedByMap[us.assignedBy] : null
      }))
    });
  } catch (error) {
    console.error('Get user-shop assignments error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get available shops for a user (shops not yet assigned)
router.get('/available-shops/:userId', auth, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    console.log('🔍 Fetching available shops for user ID:', userId, 'requested by:', req.user.username);
    
    // Check if user has permission to view this data
    const { isAdmin } = require('../middleware/permissions');
    if (!isAdmin(req.user) && req.user.id !== userId) {
      console.log('❌ Permission denied for user:', req.user.username);
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    // Get all shops
    const allShops = await Shop.findAll({
      attributes: ['id', 'shopName', 'platform', 'country', 'status']
    });
    
    // Get shops already assigned to this user
    const assignedShops = await UserShop.findAll({
      where: { userId },
      attributes: ['shopId']
    });
    
    const assignedShopIds = assignedShops.map(as => as.shopId);
    
    // Filter out already assigned shops
    const availableShops = allShops.filter(shop => !assignedShopIds.includes(shop.id));
    
    console.log('✅ Found', availableShops.length, 'available shops for user ID:', userId);
    
    res.json({
      availableShops
    });
  } catch (error) {
    console.error('Get available shops error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's assigned shops
router.get('/my-shops', auth, async (req, res) => {
  try {
    const assignedShops = await getUserAssignedShops(req.user.id);
    
    res.json({
      assignedShops
    });
  } catch (error) {
    console.error('Get my shops error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's accessible shop IDs
router.get('/accessible-shops', auth, async (req, res) => {
  try {
    const shopIds = await getAccessibleShopIds(req.user.id);
    
    res.json({
      shopIds
    });
  } catch (error) {
    console.error('Get accessible shops error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Assign shop to user
router.post('/', [
  auth,
  (req, res, next) => {
    console.log('🔍 Test middleware called');
    next();
  },
  (req, res, next) => {
    console.log('🔍 canManageShopAssignments replacement called');
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    console.log('🔐 Checking shop assignment permissions for user:', req.user.username, 'role:', req.user.role);
    if (req.user.role === 'super_admin' || req.user.role === 'admin') {
      console.log('✅ Permission granted for user:', req.user.username);
      return next();
    }
    console.log('❌ Permission denied for user:', req.user.username);
    return res.status(403).json({ error: 'Insufficient permissions to manage shop assignments' });
  },
  body('userId').isInt().withMessage('User ID must be an integer'),
  body('shopId').isInt().withMessage('Shop ID must be an integer'),
  body('permissions').isObject().withMessage('Permissions must be an object'),
  body('permissions.view').isBoolean().withMessage('View permission must be boolean'),
  body('permissions.edit').isBoolean().withMessage('Edit permission must be boolean'),
  body('permissions.add').isBoolean().withMessage('Add permission must be boolean'),
  body('permissions.delete').isBoolean().withMessage('Delete permission must be boolean'),
  handleValidationErrors
], async (req, res) => {
  console.log('🔍 POST /user-shops route handler reached');
  try {
    console.log('🔍 POST /user-shops - Request body:', JSON.stringify(req.body, null, 2));
    console.log('🔍 POST /user-shops - User:', req.user.username, 'role:', req.user.role);

    const { userId, shopId, permissions } = req.body;

    // Check if user exists
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if shop exists
    const shop = await Shop.findByPk(shopId);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    // Check if assignment already exists
    const existingAssignment = await UserShop.findOne({
      where: { userId, shopId }
    });

    if (existingAssignment) {
      return res.status(400).json({ error: 'User is already assigned to this shop' });
    }

    // Create assignment
    const userShop = await UserShop.create({
      userId,
      shopId,
      permissions,
      assignedBy: req.user.id
    });

    // Get the created assignment with related data
    const [assignedUser, assignedShop] = await Promise.all([
      User.findByPk(userId, { attributes: ['id', 'username', 'email', 'firstName', 'lastName', 'role'] }),
      Shop.findByPk(shopId, { attributes: ['id', 'shopName', 'platform', 'country', 'status'] })
    ]);

    console.log('✅ Shop assigned successfully:', userShop.id);
    res.status(201).json({
      message: 'Shop assigned to user successfully',
      userShop: {
        id: userShop.id,
        userId: userShop.userId,
        shopId: userShop.shopId,
        permissions: userShop.permissions,
        assignedAt: userShop.assignedAt,
        user: assignedUser,
        shop: assignedShop
      }
    });
  } catch (error) {
    console.error('Assign shop to user error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user-shop permissions
router.put('/:id', [
  auth,
  canManageShopAssignments,
  body('permissions').isObject().withMessage('Permissions must be an object'),
  body('permissions.view').isBoolean().withMessage('View permission must be boolean'),
  body('permissions.edit').isBoolean().withMessage('Edit permission must be boolean'),
  body('permissions.add').isBoolean().withMessage('Add permission must be boolean'),
  body('permissions.delete').isBoolean().withMessage('Delete permission must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { permissions } = req.body;
    const assignmentId = req.params.id;

    const userShop = await UserShop.findByPk(assignmentId, {
      include: [
        {
          model: User,
          as: 'User',
          attributes: ['id', 'username', 'email', 'firstName', 'lastName', 'role']
        },
        {
          model: Shop,
          as: 'Shop',
          attributes: ['id', 'shopName', 'platform', 'country', 'status']
        }
      ]
    });

    if (!userShop) {
      return res.status(404).json({ error: 'User-shop assignment not found' });
    }

    // Update permissions
    await userShop.update({ permissions });

    res.json({
      message: 'Permissions updated successfully',
      userShop: {
        id: userShop.id,
        userId: userShop.userId,
        shopId: userShop.shopId,
        permissions: userShop.permissions,
        assignedAt: userShop.assignedAt,
        user: userShop.User,
        shop: userShop.Shop
      }
    });
  } catch (error) {
    console.error('Update user-shop permissions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove shop assignment from user
router.delete('/:id', [auth, canManageShopAssignments], async (req, res) => {
  try {
    const assignmentId = req.params.id;

    const userShop = await UserShop.findByPk(assignmentId);
    if (!userShop) {
      return res.status(404).json({ error: 'User-shop assignment not found' });
    }

    await userShop.destroy();

    res.json({ message: 'Shop assignment removed successfully' });
  } catch (error) {
    console.error('Remove shop assignment error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Bulk assign shops to user
router.post('/bulk-assign', [
  auth,
  canManageShopAssignments,
  body('userId').isInt().withMessage('User ID must be an integer'),
  body('shopIds').isArray().withMessage('Shop IDs must be an array'),
  body('shopIds.*').isInt().withMessage('Each shop ID must be an integer'),
  body('permissions').isObject().withMessage('Permissions must be an object')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId, shopIds, permissions } = req.body;

    // Check if user exists
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if shops exist
    const shops = await Shop.findAll({
      where: { id: shopIds }
    });

    if (shops.length !== shopIds.length) {
      return res.status(400).json({ error: 'One or more shops not found' });
    }

    // Check existing assignments
    const existingAssignments = await UserShop.findAll({
      where: { userId, shopId: shopIds }
    });

    const existingShopIds = existingAssignments.map(ea => ea.shopId);
    const newShopIds = shopIds.filter(id => !existingShopIds.includes(id));

    if (newShopIds.length === 0) {
      return res.status(400).json({ error: 'User is already assigned to all specified shops' });
    }

    // Create new assignments
    const assignments = newShopIds.map(shopId => ({
      userId,
      shopId,
      permissions,
      assignedBy: req.user.id
    }));

    const createdAssignments = await UserShop.bulkCreate(assignments);

    res.status(201).json({
      message: `Assigned ${createdAssignments.length} shops to user successfully`,
      assignedCount: createdAssignments.length,
      skippedCount: existingShopIds.length
    });
  } catch (error) {
    console.error('Bulk assign shops error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
