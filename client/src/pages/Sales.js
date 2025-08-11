import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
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
  Chip,
  IconButton,
  Grid,
  Alert,
  CircularProgress,
  Divider
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import axios from '../utils/axios';
import { formatDate } from '../utils/dateUtils';

function Sales() {
  const [sales, setSales] = useState([]);
  const [shops, setShops] = useState([]);
  const [products, setProducts] = useState([]);
  const [shopFilter, setShopFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editDialog, setEditDialog] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  
  // Order form state
  const [orderData, setOrderData] = useState({
    orderId: '',
    shopId: '',
    customerName: '',
    customerEmail: '',
    orderDate: new Date().toISOString().split('T')[0],
    status: 'pending',
    subtotal: 0,
    tax: 0,
    shipping: 0,
    discount: 0,
    total: 0,
    currency: 'USD',
    paymentMethod: 'online',
    paymentStatus: 'pending',
    shippingAddress: '',
    trackingNumber: '',
    notes: '',
    platformOrderId: ''
  });

  // Order items state
  const [orderItems, setOrderItems] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [itemQuantity, setItemQuantity] = useState(1);

  useEffect(() => {
    fetchSales();
    fetchShops();
    fetchProducts();
  }, [shopFilter, statusFilter]);

  const fetchSales = async () => {
    try {
      const params = {};
      if (shopFilter) params.shopId = shopFilter;
      if (statusFilter) params.status = statusFilter;
      
      const response = await axios.get('/sales', { params });
      setSales(response.data.sales || []);
    } catch (error) {
      setError('Failed to fetch sales');
    } finally {
      setLoading(false);
    }
  };

  const fetchShops = async () => {
    try {
      const response = await axios.get('/shops');
      setShops(response.data.shops || []);
    } catch (error) {
      console.error('Failed to fetch shops:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get('/inventory');
      setProducts(response.data || []);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const handleStatusUpdate = async (saleId, newStatus) => {
    try {
      await axios.put(`/sales/${saleId}/status`, { status: newStatus });
      fetchSales();
    } catch (error) {
      setError('Failed to update status');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const orderPayload = {
        ...orderData,
        items: orderItems
      };
      
      await axios.post('/sales', orderPayload);
      setOpenDialog(false);
      resetOrderForm();
      fetchSales();
    } catch (error) {
      setError('Failed to create order');
    }
  };

  const handleEdit = (sale) => {
    setEditingSale(sale);
    setOrderData({
      orderId: sale.orderId,
      shopId: sale.shopId,
      customerName: sale.customerName,
      customerEmail: sale.customerEmail,
      orderDate: sale.orderDate.split('T')[0],
      status: sale.status,
      subtotal: sale.subtotal,
      tax: sale.tax,
      shipping: sale.shipping,
      discount: sale.discount,
      total: sale.total,
      currency: sale.currency,
      paymentMethod: sale.paymentMethod,
      paymentStatus: sale.paymentStatus,
      shippingAddress: sale.shippingAddress,
      trackingNumber: sale.trackingNumber,
      notes: sale.notes,
      platformOrderId: sale.platformOrderId
    });
    setOrderItems(sale.SaleItems || []);
    setEditDialog(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const orderPayload = {
        ...orderData,
        items: orderItems
      };
      
      await axios.put(`/sales/${editingSale.id}`, orderPayload);
      setEditDialog(false);
      setEditingSale(null);
      resetOrderForm();
      fetchSales();
    } catch (error) {
      setError('Failed to update order');
    }
  };

  const resetOrderForm = () => {
    setOrderData({
      orderId: '',
      shopId: '',
      customerName: '',
      customerEmail: '',
      orderDate: new Date().toISOString().split('T')[0],
      status: 'pending',
      subtotal: 0,
      tax: 0,
      shipping: 0,
      discount: 0,
      total: 0,
      currency: 'USD',
      paymentMethod: 'online',
      paymentStatus: 'pending',
      shippingAddress: '',
      trackingNumber: '',
      notes: '',
      platformOrderId: ''
    });
    setOrderItems([]);
    setSelectedProduct('');
    setItemQuantity(1);
  };

  const addOrderItem = () => {
    if (!selectedProduct || itemQuantity <= 0) return;
    
    const product = products.find(p => p.id == selectedProduct);
    if (!product) return;

    const unitPrice = parseFloat(product.sellingPrice);
    const totalPrice = unitPrice * itemQuantity;
    const costPrice = parseFloat(product.costPrice);
    const profit = totalPrice - (costPrice * itemQuantity);

    const newItem = {
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      quantity: itemQuantity,
      unitPrice: unitPrice,
      costPrice: costPrice,
      totalPrice: totalPrice,
      profit: profit,
      currency: orderData.currency,
      platformProductId: ''
    };

    setOrderItems([...orderItems, newItem]);
    setSelectedProduct('');
    setItemQuantity(1);
    updateOrderTotals([...orderItems, newItem]);
  };

  const removeOrderItem = (index) => {
    const newItems = orderItems.filter((_, i) => i !== index);
    setOrderItems(newItems);
    updateOrderTotals(newItems);
  };

  const updateOrderTotals = (items) => {
    const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
    const tax = subtotal * 0.1; // 10% tax
    const shipping = 0; // Can be made dynamic
    const discount = 0; // Can be made dynamic
    const total = subtotal + tax + shipping - discount;

    setOrderData(prev => ({
      ...prev,
      subtotal,
      tax,
      shipping,
      discount,
      total
    }));
  };

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'success';
      case 'pending': return 'warning';
      case 'cancelled': return 'error';
      case 'shipped': return 'info';
      default: return 'default';
    }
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
        <Typography variant="h4">Sales Management</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenDialog(true)}
        >
          Add Order
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Filter Section */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Filter by Shop</InputLabel>
                <Select
                  value={shopFilter}
                  onChange={(e) => setShopFilter(e.target.value)}
                  label="Filter by Shop"
                >
                  <MenuItem value="">All Shops</MenuItem>
                  {(shops || []).map((shop) => (
                    <MenuItem key={shop.id} value={shop.id}>
                      {shop.shopName} ({shop.platform})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth>
                <InputLabel>Filter by Status</InputLabel>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  label="Filter by Status"
                >
                  <MenuItem value="">All Statuses</MenuItem>
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="processing">Processing</MenuItem>
                  <MenuItem value="shipped">Shipped</MenuItem>
                  <MenuItem value="delivered">Delivered</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                  <MenuItem value="refunded">Refunded</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Button
                variant="outlined"
                onClick={() => {
                  setShopFilter('');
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

      {/* Sales Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Order ID</TableCell>
              <TableCell>Shop</TableCell>
              <TableCell>Customer</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Payment</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(sales || []).map((sale) => (
              <TableRow key={sale.id}>
                <TableCell>{sale.orderId}</TableCell>
                <TableCell>
                  {sale.Shop?.shopName} ({sale.Shop?.platform})
                </TableCell>
                <TableCell>{sale.customerName}</TableCell>
                                    <TableCell>{formatDate(sale.orderDate)}</TableCell>
                <TableCell>{formatCurrency(sale.total, sale.currency)}</TableCell>
                <TableCell>
                  <FormControl size="small" fullWidth>
                    <Select
                      value={sale.status}
                      onChange={(e) => handleStatusUpdate(sale.id, e.target.value)}
                      sx={{ minWidth: 120 }}
                    >
                      <MenuItem value="pending">Pending</MenuItem>
                      <MenuItem value="processing">Processing</MenuItem>
                      <MenuItem value="shipped">Shipped</MenuItem>
                      <MenuItem value="delivered">Delivered</MenuItem>
                      <MenuItem value="cancelled">Cancelled</MenuItem>
                      <MenuItem value="refunded">Refunded</MenuItem>
                    </Select>
                  </FormControl>
                </TableCell>
                <TableCell>
                  <Chip
                    label={sale.paymentStatus}
                    color={sale.paymentStatus === 'paid' ? 'success' : 'warning'}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <IconButton
                    size="small"
                    onClick={() => handleEdit(sale)}
                  >
                    <EditIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Order Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="lg" fullWidth>
        <DialogTitle>Add New Order</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={3}>
              {/* Order Details */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Order Details</Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Order ID"
                  value={orderData.orderId}
                  onChange={(e) => setOrderData({ ...orderData, orderId: e.target.value })}
                  required
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Shop</InputLabel>
                  <Select
                    value={orderData.shopId}
                    onChange={(e) => setOrderData({ ...orderData, shopId: e.target.value })}
                    label="Shop"
                  >
                    {(shops || []).map((shop) => (
                      <MenuItem key={shop.id} value={shop.id}>
                        {shop.shopName} ({shop.platform})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Customer Name"
                  value={orderData.customerName}
                  onChange={(e) => setOrderData({ ...orderData, customerName: e.target.value })}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Customer Email"
                  type="email"
                  value={orderData.customerEmail}
                  onChange={(e) => setOrderData({ ...orderData, customerEmail: e.target.value })}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Order Date"
                  type="date"
                  value={orderData.orderDate}
                  onChange={(e) => setOrderData({ ...orderData, orderDate: e.target.value })}
                  required
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={orderData.status}
                    onChange={(e) => setOrderData({ ...orderData, status: e.target.value })}
                    label="Status"
                  >
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="processing">Processing</MenuItem>
                    <MenuItem value="shipped">Shipped</MenuItem>
                    <MenuItem value="completed">Completed</MenuItem>
                    <MenuItem value="cancelled">Cancelled</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Shipping Address"
                  value={orderData.shippingAddress}
                  onChange={(e) => setOrderData({ ...orderData, shippingAddress: e.target.value })}
                  multiline
                  rows={2}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Tracking Number"
                  value={orderData.trackingNumber}
                  onChange={(e) => setOrderData({ ...orderData, trackingNumber: e.target.value })}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Platform Order ID"
                  value={orderData.platformOrderId}
                  onChange={(e) => setOrderData({ ...orderData, platformOrderId: e.target.value })}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Notes"
                  value={orderData.notes}
                  onChange={(e) => setOrderData({ ...orderData, notes: e.target.value })}
                  multiline
                  rows={2}
                />
              </Grid>

              {/* Order Items */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>Order Items</Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Product</InputLabel>
                  <Select
                    value={selectedProduct}
                    onChange={(e) => setSelectedProduct(e.target.value)}
                    label="Product"
                  >
                    {(products || []).map((product) => (
                      <MenuItem key={product.id} value={product.id}>
                        {product.name} - {product.sku}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  label="Quantity"
                  type="number"
                  value={itemQuantity}
                  onChange={(e) => setItemQuantity(parseInt(e.target.value) || 1)}
                  inputProps={{ min: 1 }}
                />
              </Grid>

              <Grid item xs={12} sm={3}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={addOrderItem}
                  disabled={!selectedProduct || itemQuantity <= 0}
                  sx={{ height: '56px' }}
                >
                  Add Item
                </Button>
              </Grid>

              {/* Order Items Table */}
              {orderItems.length > 0 && (
                <Grid item xs={12}>
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Product</TableCell>
                          <TableCell>SKU</TableCell>
                          <TableCell align="right">Quantity</TableCell>
                          <TableCell align="right">Unit Price</TableCell>
                          <TableCell align="right">Total</TableCell>
                          <TableCell align="right">Profit</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {orderItems.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell>{item.productName}</TableCell>
                            <TableCell>{item.sku}</TableCell>
                            <TableCell align="right">{item.quantity}</TableCell>
                            <TableCell align="right">{formatCurrency(item.unitPrice, item.currency)}</TableCell>
                            <TableCell align="right">{formatCurrency(item.totalPrice, item.currency)}</TableCell>
                            <TableCell align="right">{formatCurrency(item.profit, item.currency)}</TableCell>
                            <TableCell align="right">
                              <IconButton
                                size="small"
                                onClick={() => removeOrderItem(index)}
                                color="error"
                              >
                                <DeleteIcon />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
              )}

              {/* Order Summary */}
              {orderItems.length > 0 && (
                <Grid item xs={12}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Order Summary</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <Typography>Subtotal:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography align="right">{formatCurrency(orderData.subtotal, orderData.currency)}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography>Tax:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography align="right">{formatCurrency(orderData.tax, orderData.currency)}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography>Shipping:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography align="right">{formatCurrency(orderData.shipping, orderData.currency)}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography>Discount:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography align="right">{formatCurrency(orderData.discount, orderData.currency)}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="h6">Total:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="h6" align="right">{formatCurrency(orderData.total, orderData.currency)}</Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={orderItems.length === 0}>
              Create Order
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Order Dialog */}
      <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="lg" fullWidth>
        <DialogTitle>Edit Order</DialogTitle>
        <form onSubmit={handleUpdate}>
          <DialogContent>
            <Grid container spacing={3}>
              {/* Order Details */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Order Details</Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Order ID"
                  value={orderData.orderId}
                  onChange={(e) => setOrderData({ ...orderData, orderId: e.target.value })}
                  required
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Shop</InputLabel>
                  <Select
                    value={orderData.shopId}
                    onChange={(e) => setOrderData({ ...orderData, shopId: e.target.value })}
                    label="Shop"
                  >
                    {(shops || []).map((shop) => (
                      <MenuItem key={shop.id} value={shop.id}>
                        {shop.shopName} ({shop.platform})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Customer Name"
                  value={orderData.customerName}
                  onChange={(e) => setOrderData({ ...orderData, customerName: e.target.value })}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Customer Email"
                  type="email"
                  value={orderData.customerEmail}
                  onChange={(e) => setOrderData({ ...orderData, customerEmail: e.target.value })}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Order Date"
                  type="date"
                  value={orderData.orderDate}
                  onChange={(e) => setOrderData({ ...orderData, orderDate: e.target.value })}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={orderData.status}
                    onChange={(e) => setOrderData({ ...orderData, status: e.target.value })}
                    label="Status"
                  >
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="processing">Processing</MenuItem>
                    <MenuItem value="shipped">Shipped</MenuItem>
                    <MenuItem value="delivered">Delivered</MenuItem>
                    <MenuItem value="cancelled">Cancelled</MenuItem>
                    <MenuItem value="refunded">Refunded</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Payment Status</InputLabel>
                  <Select
                    value={orderData.paymentStatus}
                    onChange={(e) => setOrderData({ ...orderData, paymentStatus: e.target.value })}
                    label="Payment Status"
                  >
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="paid">Paid</MenuItem>
                    <MenuItem value="failed">Failed</MenuItem>
                    <MenuItem value="refunded">Refunded</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Payment Method</InputLabel>
                  <Select
                    value={orderData.paymentMethod}
                    onChange={(e) => setOrderData({ ...orderData, paymentMethod: e.target.value })}
                    label="Payment Method"
                  >
                    <MenuItem value="online">Online</MenuItem>
                    <MenuItem value="cash">Cash</MenuItem>
                    <MenuItem value="bank_transfer">Bank Transfer</MenuItem>
                    <MenuItem value="check">Check</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Tracking Number"
                  value={orderData.trackingNumber}
                  onChange={(e) => setOrderData({ ...orderData, trackingNumber: e.target.value })}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Platform Order ID"
                  value={orderData.platformOrderId}
                  onChange={(e) => setOrderData({ ...orderData, platformOrderId: e.target.value })}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Shipping Address"
                  multiline
                  rows={3}
                  value={orderData.shippingAddress}
                  onChange={(e) => setOrderData({ ...orderData, shippingAddress: e.target.value })}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Notes"
                  multiline
                  rows={2}
                  value={orderData.notes}
                  onChange={(e) => setOrderData({ ...orderData, notes: e.target.value })}
                />
              </Grid>

              {/* Financial Details */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Financial Details</Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Subtotal"
                  type="number"
                  value={orderData.subtotal}
                  onChange={(e) => setOrderData({ ...orderData, subtotal: parseFloat(e.target.value) || 0 })}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Tax"
                  type="number"
                  value={orderData.tax}
                  onChange={(e) => setOrderData({ ...orderData, tax: parseFloat(e.target.value) || 0 })}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Shipping"
                  type="number"
                  value={orderData.shipping}
                  onChange={(e) => setOrderData({ ...orderData, shipping: parseFloat(e.target.value) || 0 })}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Discount"
                  type="number"
                  value={orderData.discount}
                  onChange={(e) => setOrderData({ ...orderData, discount: parseFloat(e.target.value) || 0 })}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Total"
                  type="number"
                  value={orderData.total}
                  onChange={(e) => setOrderData({ ...orderData, total: parseFloat(e.target.value) || 0 })}
                  required
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Currency</InputLabel>
                  <Select
                    value={orderData.currency}
                    onChange={(e) => setOrderData({ ...orderData, currency: e.target.value })}
                    label="Currency"
                  >
                    <MenuItem value="USD">USD</MenuItem>
                    <MenuItem value="PKR">PKR</MenuItem>
                    <MenuItem value="EUR">EUR</MenuItem>
                    <MenuItem value="GBP">GBP</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Order Items */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Order Items</Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>

              {orderItems.length > 0 && (
                <Grid item xs={12}>
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Product</TableCell>
                          <TableCell>SKU</TableCell>
                          <TableCell align="right">Quantity</TableCell>
                          <TableCell align="right">Unit Price</TableCell>
                          <TableCell align="right">Total Price</TableCell>
                          <TableCell align="right">Profit</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {orderItems.map((item, index) => (
                          <TableRow key={index}>
                            <TableCell>{item.productName}</TableCell>
                            <TableCell>{item.sku}</TableCell>
                            <TableCell align="right">{item.quantity}</TableCell>
                            <TableCell align="right">{formatCurrency(item.unitPrice, item.currency)}</TableCell>
                            <TableCell align="right">{formatCurrency(item.totalPrice, item.currency)}</TableCell>
                            <TableCell align="right">{formatCurrency(item.profit, item.currency)}</TableCell>
                            <TableCell align="right">
                              <IconButton
                                size="small"
                                onClick={() => removeOrderItem(index)}
                                color="error"
                              >
                                <DeleteIcon />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
              )}

              {/* Order Summary */}
              {orderItems.length > 0 && (
                <Grid item xs={12}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>Order Summary</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <Typography>Subtotal:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography align="right">{formatCurrency(orderData.subtotal, orderData.currency)}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography>Tax:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography align="right">{formatCurrency(orderData.tax, orderData.currency)}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography>Shipping:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography align="right">{formatCurrency(orderData.shipping, orderData.currency)}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography>Discount:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography align="right">{formatCurrency(orderData.discount, orderData.currency)}</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="h6">Total:</Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="h6" align="right">{formatCurrency(orderData.total, orderData.currency)}</Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Update Order</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}

export default Sales;
