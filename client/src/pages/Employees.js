import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Avatar,
  Switch,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormGroup,
  FormLabel,
  Divider,
  IconButton,
  Tooltip,
  Badge
} from '@mui/material';
import {
  Person,
  AdminPanelSettings,
  SupervisorAccount,
  Business,
  Edit,
  Assignment,
  Security,
  Visibility,
  Edit as EditIcon,
  Add as AddIcon,
  Delete as DeleteIcon
} from '@mui/icons-material';
import axios from '../utils/axios';
import { formatDate } from '../utils/dateUtils';

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [shops, setShops] = useState([]);
  const [userShops, setUserShops] = useState([]);
  const [availableShops, setAvailableShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingShops, setLoadingShops] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Dialog states
  const [roleDialog, setRoleDialog] = useState(false);
  const [shopDialog, setShopDialog] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  
  // Form states
  const [roleForm, setRoleForm] = useState({
    role: 'employee'
  });
  
  const [shopForm, setShopForm] = useState({
    shopId: '',
    permissions: {
      view: true,
      edit: false,
      add: false,
      delete: false
    }
  });

  useEffect(() => {
    fetchEmployees();
    fetchShops();
    fetchUserShops();
  }, []);

  // Debug effect to monitor userShops state changes
  useEffect(() => {
    console.log('🔄 userShops state changed:', userShops.length, 'assignments');
  }, [userShops]);

  const fetchEmployees = async () => {
    try {
      const response = await axios.get('/employees');
      setEmployees(response.data);
    } catch (error) {
      setError('Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  const fetchShops = async () => {
    try {
      const response = await axios.get('/shops');
      setShops(response.data.shops || response.data);
    } catch (error) {
      console.error('Failed to load shops:', error);
    }
  };

  const fetchAvailableShops = async (userId) => {
    setLoadingShops(true);
    try {
      // First try to get available shops from the API
      const response = await axios.get(`/user-shops/available-shops/${userId}`);
      console.log('Available shops response:', response.data);
      setAvailableShops(response.data.availableShops || []);
    } catch (error) {
      console.error('Failed to load available shops:', error);
      // Fallback: get all shops and filter on client side
      try {
        const shopsResponse = await axios.get('/shops');
        const allShops = shopsResponse.data.shops || shopsResponse.data;
        
        // Get user's assigned shops to filter them out
        const userShopsResponse = await axios.get('/user-shops');
        const userShops = userShopsResponse.data.userShops || [];
        const userAssignedShops = userShops.filter(us => us.userId === userId);
        const assignedShopIds = userAssignedShops.map(us => us.shopId);
        
        // Filter out already assigned shops
        const availableShops = allShops.filter(shop => !assignedShopIds.includes(shop.id));
        setAvailableShops(availableShops);
      } catch (fallbackError) {
        console.error('Failed to load shops as fallback:', fallbackError);
        setAvailableShops([]);
      }
    } finally {
      setLoadingShops(false);
    }
  };

  const fetchUserShops = async () => {
    try {
      console.log('🔄 Fetching user shops...');
      const response = await axios.get('/user-shops');
      const userShopsData = response.data.userShops || [];
      console.log('🔍 Fetched user shops:', userShopsData);
      setUserShops(userShopsData);
      console.log('✅ User shops state updated with', userShopsData.length, 'assignments');
    } catch (error) {
      console.error('❌ Error fetching user shops:', error);
      // Don't show error for this as it might be a permission issue
      setUserShops([]);
    }
  };

  const handleStatusChange = async (employeeId, isActive) => {
    try {
      await axios.put(`/employees/${employeeId}/status`, { isActive });
      setSuccess('Employee status updated successfully');
      fetchEmployees();
    } catch (error) {
      setError('Failed to update employee status');
    }
  };

  const handleRoleUpdate = async () => {
    try {
      await axios.put(`/employees/${selectedEmployee.id}`, {
        role: roleForm.role
      });
      
      let successMessage = 'Employee role updated successfully';
      if (roleForm.role === 'super_admin') {
        successMessage += ' - All shops have been automatically assigned with full permissions';
      }
      
      setSuccess(successMessage);
      setRoleDialog(false);
      setSelectedEmployee(null);
      fetchEmployees();
      fetchUserShops(); // Refresh user-shop assignments
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to update employee role');
    }
  };

  const handleShopAssignment = async () => {
    try {
      const employeeId = selectedEmployee.id;
      const response = await axios.post('/user-shops', {
        userId: employeeId,
        shopId: parseInt(shopForm.shopId),
        permissions: shopForm.permissions
      });
      console.log('✅ Shop assignment response:', response.data);

      // Optimistically update local state so it reflects immediately
      if (response?.data?.userShop) {
        setUserShops((prev) => [...prev, response.data.userShop]);
      }

      setSuccess('Shop assigned to employee successfully');
      setShopDialog(false);
      setSelectedEmployee(null);
      
      // Refresh all data in background to stay in sync
      Promise.all([
        fetchUserShops(),
        fetchShops(),
        fetchAvailableShops(employeeId)
      ]).catch(() => {});
    } catch (error) {
      console.error('❌ Shop assignment error:', error);
      setError(error.response?.data?.error || 'Failed to assign shop to employee');
    }
  };

  const handleRemoveShopAssignment = async (assignmentId) => {
    try {
      const assignment = userShops.find(us => us.id === assignmentId);
      const employeeId = assignment?.userId;
      
      await axios.delete(`/user-shops/${assignmentId}`);
      setSuccess('Shop assignment removed successfully');
      
      // Refresh all data
      await Promise.all([
        fetchUserShops(),
        fetchShops(),
        ...(employeeId ? [fetchAvailableShops(employeeId)] : [])
      ]);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to remove shop assignment');
    }
  };

  const openRoleDialog = (employee) => {
    setSelectedEmployee(employee);
    setRoleForm({ role: employee.role });
    setRoleDialog(true);
  };

  const openShopDialog = async (employee) => {
    setSelectedEmployee(employee);
    setShopForm({
      shopId: '',
      permissions: {
        view: true,
        edit: false,
        add: false,
        delete: false
      }
    });
    setShopDialog(true);
    // Fetch available shops for this user
    await fetchAvailableShops(employee.id);
    // Also refresh user shops to get latest assignments
    await fetchUserShops();
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'super_admin':
        return <AdminPanelSettings />;
      case 'admin':
        return <AdminPanelSettings />;
      case 'manager':
        return <SupervisorAccount />;
      default:
        return <Person />;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'super_admin':
        return 'error';
      case 'admin':
        return 'error';
      case 'manager':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getEmployeeShops = (employeeId) => {
    const normalizedEmployeeId = Number(employeeId);
    const employeeShops = userShops.filter(us => Number(us.userId) === normalizedEmployeeId);
    console.log('🔍 Employee shops for ID', normalizedEmployeeId, ':', employeeShops);
    return employeeShops;
  };

  const getShopName = (shopId) => {
    const shop = shops.find(s => s.id === shopId);
    return shop ? shop.shopName : 'Unknown Shop';
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Employee Management</Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Card>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Employee</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Assigned Shops</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last Login</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {employees.map((employee) => {
                  const employeeShops = getEmployeeShops(employee.id);
                  return (
                    <TableRow key={employee.id}>
                      <TableCell>
                        <Box display="flex" alignItems="center">
                          <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                            {employee.firstName?.charAt(0)}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight="bold">
                              {employee.firstName} {employee.lastName}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              @{employee.username}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {employee.email}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          icon={getRoleIcon(employee.role)}
                          label={employee.role.replace('_', ' ')}
                          color={getRoleColor(employee.role)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Box>
                          {employeeShops.length > 0 ? (
                            employeeShops.map((assignment) => (
                              <Chip
                                key={assignment.id}
                                label={getShopName(assignment.shopId)}
                                size="small"
                                sx={{ mr: 0.5, mb: 0.5 }}
                                onDelete={() => handleRemoveShopAssignment(assignment.id)}
                              />
                            ))
                          ) : (
                            <Typography variant="caption" color="textSecondary">
                              No shops assigned
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={employee.isActive ? 'Active' : 'Inactive'}
                          color={employee.isActive ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {employee.lastLogin ? formatDate(employee.lastLogin) : 'Never'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box display="flex" gap={1}>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={employee.isActive}
                                onChange={(e) => handleStatusChange(employee.id, e.target.checked)}
                                size="small"
                              />
                            }
                            label=""
                          />
                          <Tooltip title="Edit Role">
                            <IconButton
                              size="small"
                              onClick={() => openRoleDialog(employee)}
                              color="primary"
                            >
                              <Security />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Assign Shops">
                            <IconButton
                              size="small"
                              onClick={() => openShopDialog(employee)}
                              color="secondary"
                            >
                              <Assignment />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Role Management Dialog */}
      <Dialog open={roleDialog} onClose={() => setRoleDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center">
            <Security sx={{ mr: 1 }} />
            Edit Employee Role
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedEmployee && (
            <Box>
              <Typography variant="body1" sx={{ mb: 2 }}>
                Update role for <strong>{selectedEmployee.firstName} {selectedEmployee.lastName}</strong>
              </Typography>
              
              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  value={roleForm.role}
                  onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value })}
                  label="Role"
                >
                  <MenuItem value="employee">Employee</MenuItem>
                  <MenuItem value="manager">Manager</MenuItem>
                  <MenuItem value="admin">Admin</MenuItem>
                  <MenuItem value="super_admin">Super Admin</MenuItem>
                </Select>
              </FormControl>

              <Box sx={{ mt: 2 }}>
                <Typography variant="caption" color="textSecondary">
                  <strong>Role Permissions:</strong>
                </Typography>
                <Box sx={{ mt: 1 }}>
                  {roleForm.role === 'super_admin' && (
                    <Typography variant="caption" color="success.main">
                      • Full access to all features and data
                    </Typography>
                  )}
                  {roleForm.role === 'admin' && (
                    <Typography variant="caption" color="info.main">
                      • Manage users and shop assignments
                    </Typography>
                  )}
                  {roleForm.role === 'manager' && (
                    <Typography variant="caption" color="warning.main">
                      • Edit data, limited delete permissions
                    </Typography>
                  )}
                  {roleForm.role === 'employee' && (
                    <Typography variant="caption" color="textSecondary">
                      • View data only, no edit permissions
                    </Typography>
                  )}
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialog(false)}>Cancel</Button>
          <Button onClick={handleRoleUpdate} variant="contained" color="primary">
            Update Role
          </Button>
        </DialogActions>
      </Dialog>

      {/* Shop Assignment Dialog */}
      <Dialog open={shopDialog} onClose={() => setShopDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center">
            <Assignment sx={{ mr: 1 }} />
            Assign Shops to Employee
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedEmployee && (
            <Box>
              <Typography variant="body1" sx={{ mb: 2 }}>
                Assign shops and permissions for <strong>{selectedEmployee.firstName} {selectedEmployee.lastName}</strong>
              </Typography>
              
                             <Grid container spacing={2}>
                 <Grid item xs={12} md={6}>
                   <FormControl fullWidth>
                     <InputLabel>Select Shop</InputLabel>
                     <Select
                       value={shopForm.shopId}
                       onChange={(e) => setShopForm({ ...shopForm, shopId: e.target.value })}
                       label="Select Shop"
                       disabled={loadingShops || availableShops.length === 0}
                     >
                       {loadingShops ? (
                         <MenuItem disabled>Loading shops...</MenuItem>
                       ) : availableShops.length > 0 ? (
                         availableShops.map((shop) => (
                           <MenuItem key={shop.id} value={shop.id}>
                             {shop.shopName} ({shop.platform})
                           </MenuItem>
                         ))
                       ) : (
                         <MenuItem disabled>No available shops</MenuItem>
                       )}
                     </Select>
                   </FormControl>
                   {!loadingShops && availableShops.length === 0 && (
                     <Typography variant="caption" color="textSecondary" sx={{ mt: 1, display: 'block' }}>
                       All shops are already assigned to this employee
                     </Typography>
                   )}
                 </Grid>
                
                <Grid item xs={12} md={6}>
                  <FormControl component="fieldset">
                    <FormLabel component="legend">Permissions</FormLabel>
                    <FormGroup>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={shopForm.permissions.view}
                            onChange={(e) => setShopForm({
                              ...shopForm,
                              permissions: { ...shopForm.permissions, view: e.target.checked }
                            })}
                          />
                        }
                        label="View"
                      />
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={shopForm.permissions.edit}
                            onChange={(e) => setShopForm({
                              ...shopForm,
                              permissions: { ...shopForm.permissions, edit: e.target.checked }
                            })}
                          />
                        }
                        label="Edit"
                      />
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={shopForm.permissions.add}
                            onChange={(e) => setShopForm({
                              ...shopForm,
                              permissions: { ...shopForm.permissions, add: e.target.checked }
                            })}
                          />
                        }
                        label="Add"
                      />
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={shopForm.permissions.delete}
                            onChange={(e) => setShopForm({
                              ...shopForm,
                              permissions: { ...shopForm.permissions, delete: e.target.checked }
                            })}
                          />
                        }
                        label="Delete"
                      />
                    </FormGroup>
                  </FormControl>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />
              
              <Typography variant="h6" sx={{ mb: 1 }}>
                Current Shop Assignments
              </Typography>
              {getEmployeeShops(selectedEmployee.id).length > 0 ? (
                <Box>
                  {getEmployeeShops(selectedEmployee.id).map((assignment) => (
                    <Card key={assignment.id} sx={{ mb: 1, p: 1 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Box>
                          <Typography variant="body2" fontWeight="bold">
                            {getShopName(assignment.shopId)}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            Permissions: {Object.entries(assignment.permissions)
                              .filter(([_, value]) => value)
                              .map(([key, _]) => key)
                              .join(', ')}
                          </Typography>
                        </Box>
                        <IconButton
                          size="small"
                          onClick={() => handleRemoveShopAssignment(assignment.id)}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </Card>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="textSecondary">
                  No shops currently assigned
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShopDialog(false)}>Cancel</Button>
          <Button 
            onClick={handleShopAssignment} 
            variant="contained" 
            color="primary"
            disabled={!shopForm.shopId || availableShops.length === 0 || loadingShops}
          >
            Assign Shop
          </Button>
        </DialogActions>
      </Dialog>

      {employees.length === 0 && !loading && (
        <Box textAlign="center" py={4}>
          <Person sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="textSecondary">
            No employees found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Employee accounts will appear here once created
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export default Employees;
