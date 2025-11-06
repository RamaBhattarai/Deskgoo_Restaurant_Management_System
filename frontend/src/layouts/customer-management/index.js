import { useState, useEffect } from 'react';

// @mui material components
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDButton from 'components/MDButton';

// Material Dashboard 2 React example components
import DashboardLayout from 'examples/LayoutContainers/DashboardLayout';
import DashboardNavbar from 'examples/Navbars/DashboardNavbar';
import Footer from 'examples/Footer';
import DataTable from 'examples/Tables/DataTable';

// Data
import customerTableData from 'layouts/customer-management/data/customerTableData';

// API Base URL
const API_BASE = `${process.env.REACT_APP_API_URL || 'http://localhost:8080/admin'}/customers`;

function CustomerManagement() {
  const [open, setOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
  });
  const [errors, setErrors] = useState({});

  // Handle form input changes
  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    // Clear error for this field
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: '',
      });
    }
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    if (!formData.first_name.trim()) {
      newErrors.first_name = 'First name is required';
    }

    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Last name is required';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^\+?[\d\s\-()]+$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle add new customer
  const handleAddCustomer = () => {
    setEditingCustomer(null);
    setFormData({
      first_name: '',
      last_name: '',
      phone: '',
      email: '',
    });
    setErrors({});
    setOpen(true);
  };

  // Handle edit customer
  const handleEditCustomer = (id) => {
    const customer = customers.find((c) => c.id === id);
    if (customer) {
      setEditingCustomer(customer);
      setFormData({
        first_name: customer.first_name,
        last_name: customer.last_name,
        phone: customer.phone,
        email: customer.email,
      });
      setErrors({});
      setOpen(true);
    }
  };

  // Handle delete customer confirmation
  const handleDeleteCustomer = (id) => {
    const customer = customers.find((c) => c.id === id);
    if (customer) {
      setCustomerToDelete(customer);
      setDeleteDialogOpen(true);
    }
  };

  // Update customerTableData call to pass handlers
  const tableData = customerTableData(handleEditCustomer, handleDeleteCustomer);
  const { columns, rows, customers, setCustomers, fetchCustomers, loading } = tableData;

  // Confirm delete customer
  const confirmDeleteCustomer = async () => {
    if (!customerToDelete) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/${customerToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        await fetchCustomers(); // Refresh the data from backend
        setDeleteDialogOpen(false);
        setCustomerToDelete(null);
      } else {
        const errorData = await response.json();
        console.error('Failed to delete customer:', errorData.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Error deleting customer:', error);
    }
  };

  // Cancel delete
  const cancelDelete = () => {
    setDeleteDialogOpen(false);
    setCustomerToDelete(null);
  };

  // Handle form submit
  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      const token = localStorage.getItem('token');
      const method = editingCustomer ? 'PUT' : 'POST';
      const url = editingCustomer ? `${API_BASE}/${editingCustomer.id}` : API_BASE;
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        await fetchCustomers(); // Refresh the data
        handleClose();
      } else {
        // Handle validation errors from backend
        if (data.error) {
          if (data.error.includes('Email already exists')) {
            setErrors({ email: 'This email is already registered' });
          } else if (data.error.includes('Phone number already exists')) {
            setErrors({ phone: 'This phone number is already registered' });
          } else {
            console.error('Error saving customer:', data.error);
          }
        }
      }
    } catch (error) {
      console.error('Error saving customer:', error);
    }
  };

  // Handle dialog close
  const handleClose = () => {
    setOpen(false);
    setEditingCustomer(null);
    setFormData({
      first_name: '',
      last_name: '',
      phone: '',
      email: '',
    });
    setErrors({});
  };

  // Listen for edit and delete events from table actions
  useEffect(() => {
    const handleEditEvent = (event) => {
      handleEditCustomer(event.detail.id);
    };

    const handleDeleteEvent = (event) => {
      handleDeleteCustomer(event.detail.id);
    };

    window.addEventListener('editCustomer', handleEditEvent);
    window.addEventListener('deleteCustomer', handleDeleteEvent);
    return () => {
      window.removeEventListener('editCustomer', handleEditEvent);
      window.removeEventListener('deleteCustomer', handleDeleteEvent);
    };
  }, [customers]);

  return (
    <DashboardLayout>
      <DashboardNavbar />
      <MDBox pt={6} pb={3}>
        <Grid container spacing={6}>
          <Grid item xs={12}>
            <Card>
              <MDBox
                mx={2}
                mt={-3}
                py={3}
                px={2}
                variant="gradient"
                bgColor="info"
                borderRadius="lg"
                coloredShadow="info"
                display="flex"
                justifyContent="space-between"
                alignItems="center"
              >
                <MDTypography variant="h6" color="white">
                  Customer Management
                </MDTypography>
                <MDButton
                  variant="contained"
                  color="white"
                  onClick={handleAddCustomer}
                  size="small"
                >
                  Add New Customer
                </MDButton>
              </MDBox>
              <MDBox pt={3}>
                <DataTable
                  table={{ columns, rows }}
                  isSorted={false}
                  entriesPerPage={false}
                  showTotalEntries={false}
                  noEndBorder
                  canSearch
                />
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            name="first_name"
            label="First Name"
            type="text"
            fullWidth
            variant="outlined"
            value={formData.first_name}
            onChange={handleInputChange}
            error={!!errors.first_name}
            helperText={errors.first_name}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            name="last_name"
            label="Last Name"
            type="text"
            fullWidth
            variant="outlined"
            value={formData.last_name}
            onChange={handleInputChange}
            error={!!errors.last_name}
            helperText={errors.last_name}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            name="phone"
            label="Phone Number"
            type="tel"
            fullWidth
            variant="outlined"
            value={formData.phone}
            onChange={handleInputChange}
            error={!!errors.phone}
            helperText={errors.phone}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            name="email"
            label="Email Address"
            type="email"
            fullWidth
            variant="outlined"
            value={formData.email}
            onChange={handleInputChange}
            error={!!errors.email}
            helperText={errors.email}
          />
        </DialogContent>
        <DialogActions>
          <MDButton onClick={handleClose} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={handleSubmit} color="info" variant="gradient">
            {editingCustomer ? 'Update' : 'Add'}
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={cancelDelete} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <MDTypography variant="body1">
            Are you sure you want to delete customer &quot;{customerToDelete?.first_name}{' '}
            {customerToDelete?.last_name}&quot;? This action cannot be undone.
          </MDTypography>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={cancelDelete} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={confirmDeleteCustomer} color="error" variant="gradient">
            Delete
          </MDButton>
        </DialogActions>
      </Dialog>

      <Footer />
    </DashboardLayout>
  );
}

export default CustomerManagement;
