import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip
} from '@mui/material';
import { Add as AddIcon, Receipt, CheckCircle, Cancel, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import axios from '../utils/axios';
import { useAppSelector } from '../store/hooks';
import { formatDate } from '../utils/dateUtils';

function Expenses() {
  const { user } = useAppSelector((state) => state.auth);
  const [expenses, setExpenses] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [dateFilter, setDateFilter] = useState({ startDate: '', endDate: '' });
  const [statusFilter, setStatusFilter] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    amount: '',
    currency: 'USD', // Always USD
    category: 'other',
    country: 'US',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: '',
    receiptNumber: '',
    isReimbursable: false,
    notes: ''
  });
  const [createAllocations, setCreateAllocations] = useState([]); // [{shopId, allocationPercent, allocationAmount}]

  // Edit state
  const [editOpen, setEditOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [editFormData, setEditFormData] = useState({
    title: '',
    description: '',
    amount: '',
    currency: 'USD',
    category: 'other',
    country: 'US',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: '',
    receiptNumber: '',
    isReimbursable: false,
    notes: ''
  });
  const [editAllocations, setEditAllocations] = useState([]);

  useEffect(() => {
    fetchExpenses();
    console.log('Current user role:', user?.role);
  }, [user?.role, dateFilter, statusFilter]);

  useEffect(() => {
    const fetchShops = async () => {
      try {
        const resp = await axios.get('/shops');
        setShops(resp.data);
      } catch (e) {
        // ignore
      }
    };
    fetchShops();
  }, []);

  const fetchExpenses = async () => {
    try {
      const params = {};
      if (dateFilter.startDate && dateFilter.endDate) {
        params.startDate = dateFilter.startDate;
        params.endDate = dateFilter.endDate;
      }
      if (statusFilter) {
        params.isApproved = statusFilter;
      }
      
      const response = await axios.get('/expenses', { params });
      const expensesData = response.data.expenses || response.data;
      setExpenses(expensesData);
      console.log('Loaded expenses:', expensesData);
      console.log('Pending expenses:', expensesData.filter(e => !e.isApproved));
    } catch (error) {
      setError('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (expenseId, isApproved) => {
    try {
      console.log('Approving expense:', expenseId, 'isApproved:', isApproved);
      const response = await axios.put(`/expenses/${expenseId}/approve`, { isApproved });
      console.log('Approval response:', response.data);
      fetchExpenses(); // Refresh the list
    } catch (error) {
      console.error('Approval error:', error);
      setError(`Failed to ${isApproved ? 'approve' : 'reject'} expense: ${error.response?.data?.error || error.message}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/expenses', {
        ...formData,
        allocations: createAllocations
          .filter(a => a.shopId)
          .map(a => ({
            shopId: Number(a.shopId),
            allocationPercent: a.allocationPercent !== '' && a.allocationPercent !== undefined ? Number(a.allocationPercent) : undefined,
            allocationAmount: a.allocationAmount !== '' && a.allocationAmount !== undefined ? Number(a.allocationAmount) : undefined
          }))
      });
      setOpenDialog(false);
      setFormData({
        title: '',
        description: '',
        amount: '',
        currency: 'USD', // Always USD
        category: 'other',
        country: 'US',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: '',
        receiptNumber: '',
        isReimbursable: false,
        notes: ''
      });
      setCreateAllocations([]);
      fetchExpenses();
    } catch (error) {
      setError('Failed to create expense');
    }
  };

  const openEditDialog = (expense) => {
    setEditingExpenseId(expense.id);
    setEditFormData({
      title: expense.title || '',
      description: expense.description || '',
      amount: expense.amount ?? '',
      currency: expense.currency || 'USD',
      category: expense.category || 'other',
      country: expense.country || 'US',
      date: expense.date ? new Date(expense.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      paymentMethod: expense.paymentMethod || '',
      receiptNumber: expense.receiptNumber || '',
      isReimbursable: Boolean(expense.isReimbursable),
      notes: expense.notes || ''
    });
    setEditAllocations(
      (expense.ShopAllocations || []).map(a => ({
        shopId: a.shopId,
        allocationPercent: a.allocationPercent ?? '',
        allocationAmount: a.allocationAmount ?? ''
      }))
    );
    setEditOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/expenses/${editingExpenseId}`, {
        ...editFormData,
        allocations: editAllocations
          .filter(a => a.shopId)
          .map(a => ({
            shopId: Number(a.shopId),
            allocationPercent: a.allocationPercent !== '' && a.allocationPercent !== undefined ? Number(a.allocationPercent) : undefined,
            allocationAmount: a.allocationAmount !== '' && a.allocationAmount !== undefined ? Number(a.allocationAmount) : undefined
          }))
      });
      setEditOpen(false);
      setEditingExpenseId(null);
      fetchExpenses();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update expense');
    }
  };

  const addCreateAllocationRow = () => {
    setCreateAllocations(prev => [...prev, { shopId: '', allocationPercent: '', allocationAmount: '' }]);
  };
  const removeCreateAllocationRow = (idx) => {
    setCreateAllocations(prev => prev.filter((_, i) => i !== idx));
  };
  const updateCreateAllocation = (idx, key, value) => {
    setCreateAllocations(prev => prev.map((row, i) => i === idx ? { ...row, [key]: value } : row));
  };

  const addEditAllocationRow = () => {
    setEditAllocations(prev => [...prev, { shopId: '', allocationPercent: '', allocationAmount: '' }]);
  };
  const removeEditAllocationRow = (idx) => {
    setEditAllocations(prev => prev.filter((_, i) => i !== idx));
  };
  const updateEditAllocation = (idx, key, value) => {
    setEditAllocations(prev => prev.map((row, i) => i === idx ? { ...row, [key]: value } : row));
  };

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const getCategoryColor = (category) => {
    const colors = {
      office_rent: 'primary',
      utilities: 'secondary',
      marketing: 'success',
      advertising: 'info',
      inventory: 'warning',
      shipping: 'error',
      employee_salary: 'primary',
      travel: 'secondary',
      equipment: 'success',
      software: 'info',
      legal: 'warning',
      accounting: 'error',
      taxes: 'primary',
      insurance: 'secondary',
      other: 'default'
    };
    return colors[category] || 'default';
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
        <Typography variant="h4">Expense Management</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenDialog(true)}
        >
          Add Expense
        </Button>
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                type="date"
                label="Start Date"
                value={dateFilter.startDate}
                onChange={(e) => setDateFilter(prev => ({ ...prev, startDate: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                type="date"
                label="End Date"
                value={dateFilter.endDate}
                onChange={(e) => setDateFilter(prev => ({ ...prev, endDate: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth>
                <InputLabel>Filter by Status</InputLabel>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  label="Filter by Status"
                >
                  <MenuItem value="">All Statuses</MenuItem>
                  <MenuItem value="true">Approved</MenuItem>
                  <MenuItem value="false">Pending</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Button
                variant="outlined"
                onClick={() => {
                  setDateFilter({ startDate: '', endDate: '' });
                  setStatusFilter('');
                }}
                fullWidth
              >
                Clear Filters
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <Card>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Country</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Approved By</TableCell>
                  {(user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'manager') && (
                    <TableCell>Actions</TableCell>
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>
                    <Typography variant="body2" fontWeight="bold">
                        {expense.title}
                      </Typography>
                      {expense.description && (
                        <Typography variant="caption" color="textSecondary">
                          {expense.description}
                        </Typography>
                      )}
                    {Array.isArray(expense.ShopAllocations) && expense.ShopAllocations.length > 0 && (
                      <Box sx={{ mt: 0.5, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {expense.ShopAllocations.map((a) => (
                          <Chip key={`${expense.id}-${a.shopId}`} size="small" variant="outlined"
                            label={`${a.Shop?.shopName || 'Shop'}${a.allocationPercent ? ` • ${a.allocationPercent}%` : ''}${a.allocationAmount ? ` • $${a.allocationAmount}` : ''}`}
                          />
                        ))}
                      </Box>
                    )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={expense.category.replace('_', ' ')}
                        color={getCategoryColor(expense.category)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="bold">
                        {formatCurrency(expense.amount, expense.currency)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={expense.country}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {formatDate(expense.date)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={expense.isApproved ? 'Approved' : 'Pending'}
                        color={expense.isApproved ? 'success' : 'warning'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                                        {expense.Approver ?
                  `${expense.Approver.firstName} ${expense.Approver.lastName}` : 
                          '-'
                        }
                      </Typography>
                    </TableCell>
                    {(user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'manager') && (
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                          {!expense.isApproved ? (
                            <>
                              <Tooltip title="Approve">
                                <IconButton
                                  size="small"
                                  color="success"
                                  onClick={() => handleApprove(expense.id, true)}
                                >
                                  <CheckCircle />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Reject">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleApprove(expense.id, false)}
                                >
                                  <Cancel />
                                </IconButton>
                              </Tooltip>
                            </>
                          ) : (
                            <Chip
                              label="Approved"
                              color="success"
                              size="small"
                              icon={<CheckCircle />}
                            />
                          )}
                          <Tooltip title="Edit Expense">
                            <IconButton size="small" onClick={() => openEditDialog(expense)}>
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Add New Expense</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Expense Title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  margin="normal"
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  margin="normal"
                  multiline
                  rows={3}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Amount"
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  margin="normal"
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Currency</InputLabel>
                  <Select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    label="Currency"
                  >
                    <MenuItem value="USD">USD</MenuItem>
                    <MenuItem value="PKR">PKR</MenuItem>
                    <MenuItem value="EUR">EUR</MenuItem>
                    <MenuItem value="GBP">GBP</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="normal" required>
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    label="Category"
                  >
                    <MenuItem value="office_rent">Office Rent</MenuItem>
                    <MenuItem value="utilities">Utilities</MenuItem>
                    <MenuItem value="internet">Internet</MenuItem>
                    <MenuItem value="phone">Phone</MenuItem>
                    <MenuItem value="marketing">Marketing</MenuItem>
                    <MenuItem value="advertising">Advertising</MenuItem>
                    <MenuItem value="inventory">Inventory</MenuItem>
                    <MenuItem value="shipping">Shipping</MenuItem>
                    <MenuItem value="packaging">Packaging</MenuItem>
                    <MenuItem value="employee_salary">Employee Salary</MenuItem>
                    <MenuItem value="employee_benefits">Employee Benefits</MenuItem>
                    <MenuItem value="travel">Travel</MenuItem>
                    <MenuItem value="meals">Meals</MenuItem>
                    <MenuItem value="equipment">Equipment</MenuItem>
                    <MenuItem value="software">Software</MenuItem>
                    <MenuItem value="legal">Legal</MenuItem>
                    <MenuItem value="accounting">Accounting</MenuItem>
                    <MenuItem value="taxes">Taxes</MenuItem>
                    <MenuItem value="insurance">Insurance</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="normal" required>
                  <InputLabel>Country</InputLabel>
                  <Select
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    label="Country"
                  >
                    <MenuItem value="US">United States</MenuItem>
                    <MenuItem value="Pakistan">Pakistan</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  margin="normal"
                  required
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Payment Method"
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Receipt Number"
                  value={formData.receiptNumber}
                  onChange={(e) => setFormData({ ...formData, receiptNumber: e.target.value })}
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  margin="normal"
                  multiline
                  rows={2}
                />
              </Grid>

              {/* Allocations to Shops */}
              <Grid item xs={12}>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Typography variant="subtitle2">Allocate to Shops (optional)</Typography>
                  <Button size="small" onClick={addCreateAllocationRow}>Add Allocation</Button>
                </Box>
                {createAllocations.map((row, idx) => (
                  <Grid container spacing={1} alignItems="center" key={`alloc-${idx}`} sx={{ mt: 0.5 }}>
                    <Grid item xs={12} sm={4}>
                      <FormControl fullWidth size="small">
                        <InputLabel>Shop</InputLabel>
                        <Select value={row.shopId} label="Shop" onChange={(e) => updateCreateAllocation(idx, 'shopId', e.target.value)}>
                          {shops.map(s => (
                            <MenuItem key={s.id} value={s.id}>{s.shopName}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField fullWidth size="small" label="Percent %" type="number" value={row.allocationPercent}
                        onChange={(e) => updateCreateAllocation(idx, 'allocationPercent', e.target.value)} />
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField fullWidth size="small" label="Amount" type="number" value={row.allocationAmount}
                        onChange={(e) => updateCreateAllocation(idx, 'allocationAmount', e.target.value)} />
                    </Grid>
                    <Grid item xs={12} sm={2}>
                      <IconButton onClick={() => removeCreateAllocationRow(idx)}><DeleteIcon /></IconButton>
                    </Grid>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Add Expense</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Expense Dialog */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Edit Expense</DialogTitle>
        <form onSubmit={handleEditSubmit}>
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Expense Title"
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  margin="normal"
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  margin="normal"
                  multiline
                  rows={3}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Amount"
                  type="number"
                  value={editFormData.amount}
                  onChange={(e) => setEditFormData({ ...editFormData, amount: e.target.value })}
                  margin="normal"
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Currency</InputLabel>
                  <Select
                    value={editFormData.currency}
                    onChange={(e) => setEditFormData({ ...editFormData, currency: e.target.value })}
                    label="Currency"
                  >
                    <MenuItem value="USD">USD</MenuItem>
                    <MenuItem value="PKR">PKR</MenuItem>
                    <MenuItem value="EUR">EUR</MenuItem>
                    <MenuItem value="GBP">GBP</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="normal" required>
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={editFormData.category}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    label="Category"
                  >
                    <MenuItem value="office_rent">Office Rent</MenuItem>
                    <MenuItem value="utilities">Utilities</MenuItem>
                    <MenuItem value="internet">Internet</MenuItem>
                    <MenuItem value="phone">Phone</MenuItem>
                    <MenuItem value="marketing">Marketing</MenuItem>
                    <MenuItem value="advertising">Advertising</MenuItem>
                    <MenuItem value="inventory">Inventory</MenuItem>
                    <MenuItem value="shipping">Shipping</MenuItem>
                    <MenuItem value="packaging">Packaging</MenuItem>
                    <MenuItem value="employee_salary">Employee Salary</MenuItem>
                    <MenuItem value="employee_benefits">Employee Benefits</MenuItem>
                    <MenuItem value="travel">Travel</MenuItem>
                    <MenuItem value="meals">Meals</MenuItem>
                    <MenuItem value="equipment">Equipment</MenuItem>
                    <MenuItem value="software">Software</MenuItem>
                    <MenuItem value="legal">Legal</MenuItem>
                    <MenuItem value="accounting">Accounting</MenuItem>
                    <MenuItem value="taxes">Taxes</MenuItem>
                    <MenuItem value="insurance">Insurance</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="normal" required>
                  <InputLabel>Country</InputLabel>
                  <Select
                    value={editFormData.country}
                    onChange={(e) => setEditFormData({ ...editFormData, country: e.target.value })}
                    label="Country"
                  >
                    <MenuItem value="US">United States</MenuItem>
                    <MenuItem value="Pakistan">Pakistan</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Date"
                  type="date"
                  value={editFormData.date}
                  onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                  margin="normal"
                  required
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Payment Method"
                  value={editFormData.paymentMethod}
                  onChange={(e) => setEditFormData({ ...editFormData, paymentMethod: e.target.value })}
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Receipt Number"
                  value={editFormData.receiptNumber}
                  onChange={(e) => setEditFormData({ ...editFormData, receiptNumber: e.target.value })}
                  margin="normal"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Notes"
                  value={editFormData.notes}
                  onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                  margin="normal"
                  multiline
                  rows={2}
                />
              </Grid>

              {/* Edit allocations */}
              <Grid item xs={12}>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Typography variant="subtitle2">Allocate to Shops</Typography>
                  <Button size="small" onClick={addEditAllocationRow}>Add Allocation</Button>
                </Box>
                {editAllocations.map((row, idx) => (
                  <Grid container spacing={1} alignItems="center" key={`edit-alloc-${idx}`} sx={{ mt: 0.5 }}>
                    <Grid item xs={12} sm={4}>
                      <FormControl fullWidth size="small">
                        <InputLabel>Shop</InputLabel>
                        <Select value={row.shopId} label="Shop" onChange={(e) => updateEditAllocation(idx, 'shopId', e.target.value)}>
                          {shops.map(s => (
                            <MenuItem key={s.id} value={s.id}>{s.shopName}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField fullWidth size="small" label="Percent %" type="number" value={row.allocationPercent}
                        onChange={(e) => updateEditAllocation(idx, 'allocationPercent', e.target.value)} />
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <TextField fullWidth size="small" label="Amount" type="number" value={row.allocationAmount}
                        onChange={(e) => updateEditAllocation(idx, 'allocationAmount', e.target.value)} />
                    </Grid>
                    <Grid item xs={12} sm={2}>
                      <IconButton onClick={() => removeEditAllocationRow(idx)}><DeleteIcon /></IconButton>
                    </Grid>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Update Expense</Button>
          </DialogActions>
        </form>
      </Dialog>

      {expenses.length === 0 && !loading && (
        <Box textAlign="center" py={4}>
          <Receipt sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="textSecondary">
            No expenses found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Expenses will appear here once added
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export default Expenses;
