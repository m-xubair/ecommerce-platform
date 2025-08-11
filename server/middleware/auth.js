const jwt = require('jsonwebtoken');
const { User } = require('../models');

const auth = async (req, res, next) => {
  try {
    console.log('🔐 Auth middleware - URL:', req.url, 'Method:', req.method);
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    console.log('🔑 Token received:', token.substring(0, 20) + '...');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('🔓 Token decoded for user ID:', decoded.userId);
    
    const user = await User.findByPk(decoded.userId);

    if (!user || !user.isActive) {
      console.log('❌ User not found or inactive:', decoded.userId);
      return res.status(401).json({ error: 'Invalid token or user inactive.' });
    }

    console.log('✅ Auth successful for user:', user.username, 'role:', user.role);
    req.user = user;
    next();
  } catch (error) {
    console.log('❌ Auth error:', error.message);
    res.status(401).json({ error: 'Invalid token.' });
  }
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }

    next();
  };
};

const requireAdmin = requireRole(['super_admin', 'admin']);
const requireManager = requireRole(['super_admin', 'admin', 'manager']);

module.exports = {
  auth,
  requireRole,
  requireAdmin,
  requireManager
};
