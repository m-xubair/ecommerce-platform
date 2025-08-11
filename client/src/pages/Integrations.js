import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  Alert,
  CircularProgress,
  Chip,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';
import { 
  PlayArrow as TestIcon, 
  Download as ImportIcon
} from '@mui/icons-material';
import axios from '../utils/axios';

function Integrations() {
  const [integrations, setIntegrations] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [testDialog, setTestDialog] = useState(false);
  const [importDialog, setImportDialog] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState('');
  const [testData, setTestData] = useState('');
  const [importData, setImportData] = useState('');

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const fetchIntegrations = async () => {
    try {
      const response = await axios.get('/integrations/status');
      setIntegrations(response.data);
    } catch (error) {
      setError('Failed to fetch integration status');
    } finally {
      setLoading(false);
    }
  };

  const handleTestWebhook = async () => {
    try {
      setError('');
      setSuccess('');
      
      const data = JSON.parse(testData);
      await axios.post(`/integrations/test/${selectedPlatform}`, data);
      
      setSuccess('Test order processed successfully!');
      setTestDialog(false);
      setTestData('');
      setSelectedPlatform('');
    } catch (error) {
      setError(error.response?.data?.error || 'Test failed');
    }
  };

  const handleImportOrders = async () => {
    try {
      setError('');
      setSuccess('');
      
      const orders = JSON.parse(importData);
      const response = await axios.post(`/integrations/import/${selectedPlatform}`, { orders });
      
      setSuccess(`Successfully imported ${response.data.processed} orders!`);
      if (response.data.errors.length > 0) {
        setError(`${response.data.errors.length} orders failed to import`);
      }
      setImportDialog(false);
      setImportData('');
      setSelectedPlatform('');
    } catch (error) {
      setError(error.response?.data?.error || 'Import failed');
    }
  };



  const getPlatformIcon = (platform) => {
    switch (platform) {
      case 'tiktok': return '🎵';
      case 'amazon': return '📦';
      case 'ebay': return '🏪';
      case 'etsy': return '🛍️';
      default: return '🔗';
    }
  };

  const getSampleData = (platform) => {
    const baseData = {
      order_id: `TEST_${platform.toUpperCase()}_${Date.now()}`,
      shop_id: "test_shop_123",
      customer_name: "Test Customer",
      customer_email: "test@example.com",
      order_date: new Date().toISOString(),
      total_amount: 99.99,
      currency: "USD",
      shipping_address: "123 Test St, Test City, TC 12345",
      tracking_number: "TRACK123456",
      items: [
        {
          sku: "TEST_SKU_001",
          product_name: "Test Product",
          quantity: 2,
          unit_price: 49.99,
          platform_product_id: "platform_prod_123"
        }
      ]
    };

    return JSON.stringify(baseData, null, 2);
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
      <Typography variant="h4" gutterBottom>Platform Integrations</Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* TikTok Integration */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <Typography variant="h5" sx={{ mr: 1 }}>
                  {getPlatformIcon('tiktok')} TikTok Shop
                </Typography>
                <Chip 
                  label={integrations.tiktok?.length > 0 ? 'Connected' : 'Not Connected'} 
                  color={integrations.tiktok?.length > 0 ? 'success' : 'default'}
                  size="small"
                />
              </Box>
              
              <Typography color="textSecondary" gutterBottom>
                Automatically sync orders from TikTok Shop
              </Typography>
              
              <Box mt={2}>
                <Typography variant="body2" gutterBottom>
                  Connected Shops: {integrations.tiktok?.length || 0}
                </Typography>
                {integrations.tiktok?.map((shop, index) => (
                  <Chip 
                    key={shop.id}
                    label={shop.shopName}
                    size="small"
                    sx={{ mr: 1, mb: 1 }}
                  />
                ))}
              </Box>
              
              <Box mt={2} display="flex" gap={1}>
                <Button
                  variant="outlined"
                  startIcon={<TestIcon />}
                  onClick={() => {
                    setSelectedPlatform('tiktok');
                    setTestData(getSampleData('tiktok'));
                    setTestDialog(true);
                  }}
                  size="small"
                >
                  Test Webhook
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<ImportIcon />}
                  onClick={() => {
                    setSelectedPlatform('tiktok');
                    setImportData(getSampleData('tiktok'));
                    setImportDialog(true);
                  }}
                  size="small"
                >
                  Import Orders
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Amazon Integration */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <Typography variant="h5" sx={{ mr: 1 }}>
                  {getPlatformIcon('amazon')} Amazon
                </Typography>
                <Chip 
                  label={integrations.amazon?.length > 0 ? 'Connected' : 'Not Connected'} 
                  color={integrations.amazon?.length > 0 ? 'success' : 'default'}
                  size="small"
                />
              </Box>
              
              <Typography color="textSecondary" gutterBottom>
                Sync orders from Amazon Seller Central
              </Typography>
              
              <Box mt={2}>
                <Typography variant="body2" gutterBottom>
                  Connected Shops: {integrations.amazon?.length || 0}
                </Typography>
                {integrations.amazon?.map((shop, index) => (
                  <Chip 
                    key={shop.id}
                    label={shop.shopName}
                    size="small"
                    sx={{ mr: 1, mb: 1 }}
                  />
                ))}
              </Box>
              
              <Box mt={2} display="flex" gap={1}>
                <Button
                  variant="outlined"
                  startIcon={<TestIcon />}
                  onClick={() => {
                    setSelectedPlatform('amazon');
                    setTestData(getSampleData('amazon'));
                    setTestDialog(true);
                  }}
                  size="small"
                >
                  Test Webhook
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<ImportIcon />}
                  onClick={() => {
                    setSelectedPlatform('amazon');
                    setImportData(getSampleData('amazon'));
                    setImportDialog(true);
                  }}
                  size="small"
                >
                  Import Orders
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* eBay Integration */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <Typography variant="h5" sx={{ mr: 1 }}>
                  {getPlatformIcon('ebay')} eBay
                </Typography>
                <Chip 
                  label={integrations.ebay?.length > 0 ? 'Connected' : 'Not Connected'} 
                  color={integrations.ebay?.length > 0 ? 'success' : 'default'}
                  size="small"
                />
              </Box>
              
              <Typography color="textSecondary" gutterBottom>
                Sync orders from eBay Seller Hub
              </Typography>
              
              <Box mt={2}>
                <Typography variant="body2" gutterBottom>
                  Connected Shops: {integrations.ebay?.length || 0}
                </Typography>
                {integrations.ebay?.map((shop, index) => (
                  <Chip 
                    key={shop.id}
                    label={shop.shopName}
                    size="small"
                    sx={{ mr: 1, mb: 1 }}
                  />
                ))}
              </Box>
              
              <Box mt={2} display="flex" gap={1}>
                <Button
                  variant="outlined"
                  startIcon={<TestIcon />}
                  onClick={() => {
                    setSelectedPlatform('ebay');
                    setTestData(getSampleData('ebay'));
                    setTestDialog(true);
                  }}
                  size="small"
                >
                  Test Webhook
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<ImportIcon />}
                  onClick={() => {
                    setSelectedPlatform('ebay');
                    setImportData(getSampleData('ebay'));
                    setImportDialog(true);
                  }}
                  size="small"
                >
                  Import Orders
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Etsy Integration */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" mb={2}>
                <Typography variant="h5" sx={{ mr: 1 }}>
                  {getPlatformIcon('etsy')} Etsy
                </Typography>
                <Chip 
                  label={integrations.etsy?.length > 0 ? 'Connected' : 'Not Connected'} 
                  color={integrations.etsy?.length > 0 ? 'success' : 'default'}
                  size="small"
                />
              </Box>
              
              <Typography color="textSecondary" gutterBottom>
                Sync orders from Etsy Shop Manager
              </Typography>
              
              <Box mt={2}>
                <Typography variant="body2" gutterBottom>
                  Connected Shops: {integrations.etsy?.length || 0}
                </Typography>
                {integrations.etsy?.map((shop, index) => (
                  <Chip 
                    key={shop.id}
                    label={shop.shopName}
                    size="small"
                    sx={{ mr: 1, mb: 1 }}
                  />
                ))}
              </Box>
              
              <Box mt={2} display="flex" gap={1}>
                <Button
                  variant="outlined"
                  startIcon={<TestIcon />}
                  onClick={() => {
                    setSelectedPlatform('etsy');
                    setTestData(getSampleData('etsy'));
                    setTestDialog(true);
                  }}
                  size="small"
                >
                  Test Webhook
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<ImportIcon />}
                  onClick={() => {
                    setSelectedPlatform('etsy');
                    setImportData(getSampleData('etsy'));
                    setImportDialog(true);
                  }}
                  size="small"
                >
                  Import Orders
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Webhook URLs Info */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Webhook URLs</Typography>
          <Typography color="textSecondary" gutterBottom>
            Configure these URLs in your platform settings to enable automatic order synchronization:
          </Typography>
          
          <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Platform</TableCell>
                  <TableCell>Webhook URL</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell>TikTok Shop</TableCell>
                  <TableCell>
                    <code>{window.location.origin}/api/integrations/tiktok/webhook</code>
                  </TableCell>
                  <TableCell>
                    <Chip label="Ready" color="success" size="small" />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Amazon</TableCell>
                  <TableCell>
                    <code>{window.location.origin}/api/integrations/amazon/webhook</code>
                  </TableCell>
                  <TableCell>
                    <Chip label="Ready" color="success" size="small" />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>eBay</TableCell>
                  <TableCell>
                    <code>{window.location.origin}/api/integrations/ebay/webhook</code>
                  </TableCell>
                  <TableCell>
                    <Chip label="Ready" color="success" size="small" />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Etsy</TableCell>
                  <TableCell>
                    <code>{window.location.origin}/api/integrations/etsy/webhook</code>
                  </TableCell>
                  <TableCell>
                    <Chip label="Ready" color="success" size="small" />
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Test Webhook Dialog */}
      <Dialog open={testDialog} onClose={() => setTestDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Test {selectedPlatform.toUpperCase()} Webhook</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            Test the webhook integration with sample order data:
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={15}
            value={testData}
            onChange={(e) => setTestData(e.target.value)}
            variant="outlined"
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTestDialog(false)}>Cancel</Button>
          <Button onClick={handleTestWebhook} variant="contained">
            Test Webhook
          </Button>
        </DialogActions>
      </Dialog>

      {/* Import Orders Dialog */}
      <Dialog open={importDialog} onClose={() => setImportDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Import {selectedPlatform.toUpperCase()} Orders</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            Import multiple orders in JSON format (array of order objects):
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={15}
            value={importData}
            onChange={(e) => setImportData(e.target.value)}
            variant="outlined"
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setImportDialog(false)}>Cancel</Button>
          <Button onClick={handleImportOrders} variant="contained">
            Import Orders
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Integrations;
