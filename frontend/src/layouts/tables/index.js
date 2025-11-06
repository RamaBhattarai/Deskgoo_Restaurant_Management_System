//the Area Management screen with the table + dialogs for Add/Edit/Delete

import { useState, useEffect } from 'react';

// @mui material components
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';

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
import areaTableData from 'layouts/tables/data/areaTableData';

// API Base URL
const API_BASE = 'http://localhost:8080/admin/areas';

function Tables() {
  const { columns, rows, areas, setAreas, fetchAreas, loading } = areaTableData();
  const [open, setOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [areaToDelete, setAreaToDelete] = useState(null);
  const [editingArea, setEditingArea] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    status: 'active',
  });

  // Handle form input changes
  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Handle add new area
  const handleAddArea = () => {
    setEditingArea(null);
    setFormData({ name: '', status: 'active' });
    setOpen(true);
  };

  // Handle edit area
  const handleEditArea = (id) => {
    const area = areas.find((a) => a.id === id);
    if (area) {
      setEditingArea(area);
      setFormData({ name: area.name, status: area.status || 'active' });
      setOpen(true);
    }
  };

  // Handle delete area confirmation
  const handleDeleteArea = (id) => {
    const area = areas.find((a) => a.id === id);
    if (area) {
      setAreaToDelete(area);
      setDeleteDialogOpen(true);
    }
  };

  // Confirm delete area
  const confirmDeleteArea = async () => {
    if (!areaToDelete) return;

    try {
      const response = await fetch(`${API_BASE}/${areaToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        await fetchAreas(); // Refresh the data from backend
        setDeleteDialogOpen(false);
        setAreaToDelete(null);
      } else {
        console.error('Failed to delete area');
      }
    } catch (error) {
      console.error('Error deleting area:', error);
    }
  };

  // Cancel delete
  const cancelDelete = () => {
    setDeleteDialogOpen(false);
    setAreaToDelete(null);
  };

  // Handle form submit
  const handleSubmit = async () => {
    if (!formData.name.trim()) return;

    try {
      const method = editingArea ? 'PUT' : 'POST';
      const url = editingArea ? `${API_BASE}/${editingArea.id}` : API_BASE;
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchAreas(); // Refresh the data
        handleClose();
      }
    } catch (error) {
      console.error('Error saving area:', error);
    }
  };

  // Handle dialog close
  const handleClose = () => {
    setOpen(false);
    setEditingArea(null);
    setFormData({ name: '', status: 'active' });
  };

  // Listen for edit and delete events from table actions
  useEffect(() => {
    const handleEditEvent = (event) => {
      handleEditArea(event.detail.id);
    };

    const handleDeleteEvent = (event) => {
      handleDeleteArea(event.detail.id);
    };

    window.addEventListener('editArea', handleEditEvent);
    window.addEventListener('deleteArea', handleDeleteEvent);
    return () => {
      window.removeEventListener('editArea', handleEditEvent);
      window.removeEventListener('deleteArea', handleDeleteEvent);
    };
  }, [areas]);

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
                  Area Management
                </MDTypography>
                <MDButton variant="contained" color="white" onClick={handleAddArea} size="small">
                  Add New Area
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
        <DialogTitle>{editingArea ? 'Edit Area' : 'Add New Area'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            name="name"
            label="Area Name"
            type="text"
            fullWidth
            variant="outlined"
            value={formData.name}
            onChange={handleInputChange}
            sx={{ mb: 2 }}
          />
          <TextField
            select
            margin="dense"
            name="status"
            label="Status"
            fullWidth
            variant="outlined"
            value={formData.status}
            onChange={handleInputChange}
          >
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={handleClose} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={handleSubmit} color="info" variant="gradient">
            {editingArea ? 'Update' : 'Add'}
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={cancelDelete} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <MDTypography variant="body1">
            Are you sure you want to delete the area &quot;{areaToDelete?.name}&quot;? This action
            cannot be undone.
          </MDTypography>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={cancelDelete} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={confirmDeleteArea} color="error" variant="gradient">
            Delete
          </MDButton>
        </DialogActions>
      </Dialog>

      <Footer />
    </DashboardLayout>
  );
}

export default Tables;
