const { User, UserShop, Shop } = require('../models');

// Role hierarchy - higher roles have all permissions of lower roles
const ROLE_HIERARCHY = {
  'super_admin': 4,
  'admin': 3,
  'manager': 2,
  'employee': 1
};

// Permission levels
const PERMISSIONS = {
  VIEW: 'view',
  EDIT: 'edit',
  ADD: 'add',
  DELETE: 'delete'
};

/**
 * Check if user has required role level
 */
function hasRoleLevel(userRole, requiredRole) {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

/**
 * Check if user is super admin
 */
function isSuperAdmin(user) {
  return user && user.role === 'super_admin';
}

/**
 * Check if user is admin or higher
 */
function isAdmin(user) {
  const result = user && hasRoleLevel(user.role, 'admin');
  console.log('🔐 isAdmin check for user:', user?.username, 'role:', user?.role, 'result:', result);
  return result;
}

/**
 * Check if user is manager or higher
 */
function isManager(user) {
  return user && hasRoleLevel(user.role, 'manager');
}

/**
 * Get user's assigned shops with permissions
 */
async function getUserAssignedShops(userId) {
  try {
    const userShops = await UserShop.findAll({
      where: { userId },
      include: [
        {
          model: Shop,
          as: 'Shop',
          attributes: ['id', 'shopName', 'platform', 'country', 'status']
        }
      ],
      attributes: ['shopId', 'permissions']
    });

    return userShops.map(us => ({
      shopId: us.shopId,
      shop: us.Shop,
      permissions: us.permissions
    }));
  } catch (error) {
    console.error('Error getting user assigned shops:', error);
    return [];
  }
}

/**
 * Check if user has permission for specific shop
 */
async function hasShopPermission(userId, shopId, permission) {
  try {
    const userShop = await UserShop.findOne({
      where: { userId, shopId }
    });

    if (!userShop) return false;

    return userShop.permissions[permission] === true;
  } catch (error) {
    console.error('Error checking shop permission:', error);
    return false;
  }
}

/**
 * Get user's accessible shop IDs
 */
async function getAccessibleShopIds(userId) {
  try {
    const userShops = await UserShop.findAll({
      where: { userId },
      attributes: ['shopId']
    });

    return userShops.map(us => us.shopId);
  } catch (error) {
    console.error('Error getting accessible shop IDs:', error);
    return [];
  }
}

/**
 * Middleware to require specific role
 */
function requireRole(requiredRole) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!hasRoleLevel(req.user.role, requiredRole)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
}

/**
 * Middleware to require shop access
 */
function requireShopAccess(permission = 'view') {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Super admin can access everything
    if (isSuperAdmin(req.user)) {
      return next();
    }

    const shopId = req.params.shopId || req.body.shopId || req.query.shopId;

    if (!shopId) {
      return res.status(400).json({ error: 'Shop ID required' });
    }

    const hasPermission = await hasShopPermission(req.user.id, shopId, permission);
    
    if (!hasPermission) {
      return res.status(403).json({ error: 'Access denied to this shop' });
    }

    next();
  };
}

/**
 * Middleware to filter data by accessible shops
 */
function filterByAccessibleShops() {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Super admin can see everything
    if (isSuperAdmin(req.user)) {
      return next();
    }

    // Get user's accessible shop IDs
    const accessibleShopIds = await getAccessibleShopIds(req.user.id);
    
    if (accessibleShopIds.length === 0) {
      return res.status(403).json({ error: 'No shops assigned to user' });
    }

    // Add shop filter to request
    req.accessibleShopIds = accessibleShopIds;
    next();
  };
}

/**
 * Middleware to check if user can manage other users
 */
function canManageUsers() {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Super admin and admin can manage users
    if (isAdmin(req.user)) {
      return next();
    }

    return res.status(403).json({ error: 'Insufficient permissions to manage users' });
  };
}

/**
 * Middleware to check if user can manage shop assignments
 */
function canManageShopAssignments() {
  return (req, res, next) => {
    console.log('🔐 canManageShopAssignments middleware called');
    if (!req.user) {
      console.log('❌ No user in request');
      return res.status(401).json({ error: 'Authentication required' });
    }

    console.log('🔐 Checking shop assignment permissions for user:', req.user.username, 'role:', req.user.role);

    // Super admin and admin can manage shop assignments
    if (isAdmin(req.user)) {
      console.log('✅ Permission granted for user:', req.user.username);
      return next();
    }

    console.log('❌ Permission denied for user:', req.user.username);
    return res.status(403).json({ error: 'Insufficient permissions to manage shop assignments' });
  };
}

module.exports = {
  ROLE_HIERARCHY,
  PERMISSIONS,
  hasRoleLevel,
  isSuperAdmin,
  isAdmin,
  isManager,
  getUserAssignedShops,
  hasShopPermission,
  getAccessibleShopIds,
  requireRole,
  requireShopAccess,
  filterByAccessibleShops,
  canManageUsers,
  canManageShopAssignments
};
