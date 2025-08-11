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
  CircularProgress
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import axios from '../utils/axios';
import { formatDate } from '../utils/dateUtils';

function Shops() {
  const [shops, setShops] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({
    shopName: '',
    companyId: '',
    platform: 'tiktok',
    shopId: '',
    country: '',
    currency: 'USD',
    notes: ''
  });

  useEffect(() => {
    fetchShops();
    fetchCompanies();
  }, []);

  const fetchShops = async () => {
    try {
      const response = await axios.get('/shops');
      setShops(response.data.shops || response.data);
    } catch (error) {
      setError('Failed to load shops');
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const response = await axios.get('/companies');
      setCompanies(response.data.companies || response.data);
    } catch (error) {
      console.error('Failed to load companies:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/shops', formData);
      setOpenDialog(false);
      setFormData({
        shopName: '',
        companyId: '',
        platform: 'tiktok',
        shopId: '',
        country: '',
        currency: 'USD',
        notes: ''
      });
      fetchShops();
    } catch (error) {
      setError('Failed to create shop');
    }
  };

  const getPlatformColor = (platform) => {
    return platform === 'tiktok' ? 'primary' : 'secondary';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'default';
      case 'suspended': return 'error';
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
        <Typography variant="h4">Shops Management</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenDialog(true)}
        >
          Add Shop
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {(shops || []).map((shop) => (
          <Grid item xs={12} md={6} lg={4} key={shop.id}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Typography variant="h6" component="h2">
                    {shop.shopName}
                  </Typography>
                  <Chip
                    label={shop.platform}
                    color={getPlatformColor(shop.platform)}
                    size="small"
                  />
                </Box>
                
                <Typography color="textSecondary" gutterBottom>
                  Shop ID: {shop.shopId}
                </Typography>
                
                <Typography variant="body2" gutterBottom>
                  Company: {shop.Company?.name || 'N/A'}
                </Typography>
                
                <Typography variant="body2" gutterBottom>
                  Country: {shop.country}
                </Typography>
                
                <Typography variant="body2" gutterBottom>
                  Currency: {shop.currency}
                </Typography>
                
                <Box display="flex" justifyContent="space-between" alignItems="center" mt={2}>
                  <Chip
                    label={shop.status}
                    color={getStatusColor(shop.status)}
                    size="small"
                  />
                  <Typography variant="caption" color="textSecondary">
                    {formatDate(shop.created_at)}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Shop</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <FormControl fullWidth margin="normal" required>
              <InputLabel>Company</InputLabel>
              <Select
                value={formData.companyId}
                onChange={(e) => setFormData({ ...formData, companyId: e.target.value })}
                label="Company"
              >
                {(companies || []).map((company) => (
                  <MenuItem key={company.id} value={company.id}>
                    {company.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            <TextField
              fullWidth
              label="Shop Name"
              value={formData.shopName}
              onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
              margin="normal"
              required
            />
            
            <FormControl fullWidth margin="normal" required>
              <InputLabel>Platform</InputLabel>
              <Select
                value={formData.platform}
                onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                label="Platform"
              >
                <MenuItem value="tiktok">TikTok</MenuItem>
                <MenuItem value="amazon">Amazon</MenuItem>
                <MenuItem value="ebay">eBay</MenuItem>
                <MenuItem value="etsy">Etsy</MenuItem>
              </Select>
            </FormControl>
            
            <TextField
              fullWidth
              label="Shop ID"
              value={formData.shopId}
              onChange={(e) => setFormData({ ...formData, shopId: e.target.value })}
              margin="normal"
              required
            />
            
            <TextField
              fullWidth
              label="Country"
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              margin="normal"
              required
            />
            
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
            
            <TextField
              fullWidth
              label="Notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              margin="normal"
              multiline
              rows={3}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Add Shop</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}

export default Shops;
