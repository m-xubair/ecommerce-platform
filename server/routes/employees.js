const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth, requireAdmin } = require('../middleware/auth');
const { canManageUsers } = require('../middleware/permissions');
const { User } = require('../models');

const router = express.Router();

// Get all employees
router.get('/', auth, async (req, res) => {
  try {
    const { role, isActive } = req.query;
    const where = {};

    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const employees = await User.findAll({
      where,
      attributes: { exclude: ['password'] },
      order: [['firstName', 'ASC']]
    });

    res.json(employees);
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get employee by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const employee = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] }
    });

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.json(employee);
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update employee
router.put('/:id', [
  auth,
  canManageUsers,
  body('firstName').optional().notEmpty(),
  body('lastName').optional().notEmpty(),
  body('role').optional().isIn(['super_admin', 'admin', 'manager', 'employee']),
  body('isActive').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const employee = await User.findByPk(req.params.id);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    const updateData = {};
    const allowedFields = ['firstName', 'lastName', 'role', 'isActive'];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    await employee.update(updateData);

    // If role is changed to super_admin, automatically assign all shops
    if (req.body.role === 'super_admin' && employee.role !== 'super_admin') {
      try {
        const { UserShop, Shop } = require('../models');
        
        // Get all shops
        const allShops = await Shop.findAll();
        
        // Remove existing assignments
        await UserShop.destroy({ where: { userId: employee.id } });
        
        // Create assignments for all shops with full permissions
        const assignments = allShops.map(shop => ({
          userId: employee.id,
          shopId: shop.id,
          permissions: {
            view: true,
            edit: true,
            add: true,
            delete: true
          },
          assignedBy: req.user.id
        }));
        
        if (assignments.length > 0) {
          await UserShop.bulkCreate(assignments);
        }
      } catch (error) {
        console.error('Error assigning shops to super admin:', error);
        // Don't fail the request if shop assignment fails
      }
    }

    const updatedEmployee = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] }
    });

    res.json({
      message: 'Employee updated successfully',
      employee: updatedEmployee
    });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Deactivate/Activate employee
router.put('/:id/status', [
  auth,
  canManageUsers,
  body('isActive').isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const employee = await User.findByPk(req.params.id);
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    await employee.update({ isActive: req.body.isActive });

    res.json({
      message: `Employee ${req.body.isActive ? 'activated' : 'deactivated'} successfully`,
      employee: {
        id: employee.id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        isActive: employee.isActive
      }
    });
  } catch (error) {
    console.error('Update employee status error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
