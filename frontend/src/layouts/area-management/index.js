import { useState, useEffect } from 'react';

// @mui material components
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Snackbar from '@mui/material/Snackbar';
import Button from '@mui/material/Button';
import Icon from '@mui/material/Icon';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDButton from 'components/MDButton';

// Material Dashboard 2 React example components
import DashboardLayout from 'examples/LayoutContainers/DashboardLayout';
import DashboardNavbar from 'examples/Navbars/DashboardNavbar';
import Footer from 'examples/Footer';
import DataTable from 'examples/Tables/DataTable';

// Context
import { useData } from 'context/DataContext';

const API_BASE = `${process.env.REACT_APP_API_URL}`;

function AreaManagement() {
  const { data, loading, refreshData, refreshOrderRelatedData } = useData();
  const { areas, tables, orders } = data;

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [areaToDelete, setAreaToDelete] = useState(null);
  const [editingArea, setEditingArea] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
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

  // Open add dialog
  const handleAddArea = () => {
    setFormData({ name: '', status: 'active' });
    setEditingArea(null);
    setAddDialogOpen(true);
  };

  // Open edit dialog
  const handleEditArea = (area) => {
    setFormData({
      name: area.name,
      status: area.status,
    });
    setEditingArea(area);
    setEditDialogOpen(true);
  };

  // Submit form (add or edit)
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const isEditing = editingArea !== null;
      const url = isEditing ? `${API_BASE}/areas/${editingArea.id}` : `${API_BASE}/areas`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setSnackbar({
          open: true,
          message: `Area ${isEditing ? 'updated' : 'added'} successfully!`,
          severity: 'success',
        });
        refreshData('areas');
        setAddDialogOpen(false);
        setEditDialogOpen(false);
        setEditingArea(null);
        setFormData({ name: '', status: 'active' });
      } else {
        const errorData = await response.json();
        setSnackbar({
          open: true,
          message: errorData.message || `Failed to ${isEditing ? 'update' : 'add'} area`,
          severity: 'error',
        });
      }
    } catch (error) {
      console.error('Error saving area:', error);
      setSnackbar({
        open: true,
        message: `Error ${editingArea ? 'updating' : 'adding'} area`,
        severity: 'error',
      });
    }
  };

  // Handle delete area request
  const handleDeleteArea = (area) => {
    setAreaToDelete(area);
    setDeleteDialogOpen(true);
  };

  // Get area deletion information
  const getAreaDeletionInfo = (areaId) => {
    const areaTables = tables.filter((table) => table.area_id === areaId);
    const tablesWithOrders = areaTables.filter((table) => {
      return orders.some((order) => {
        if (order.table_id === table.id) {
          const status = order.status || 'pending';
          return status !== 'completed' && status !== 'cancelled';
        }
        return false;
      });
    });

    const ordersInArea = orders.filter((order) => {
      if (areaTables.some((table) => table.id === order.table_id)) {
        const status = order.status || 'pending';
        return status !== 'completed' && status !== 'cancelled';
      }
      return false;
    });

    return {
      canDelete:
        areaTables.length === 0 || (tablesWithOrders.length === 0 && ordersInArea.length === 0),
      tableCount: areaTables.length,
      activeOrderCount: ordersInArea.length,
      tablesWithOrders: tablesWithOrders.length,
      orderDetails: ordersInArea,
      tableDetails: areaTables,
    };
  };

  // Execute area deletion with proper cascade handling
  const executeDeleteArea = async () => {
    if (!areaToDelete) return;

    try {
      setDeleteLoading(true);

      const deletionInfo = getAreaDeletionInfo(areaToDelete.id);

      if (!deletionInfo.canDelete) {
        setSnackbar({
          open: true,
          message: `Cannot delete "${areaToDelete.name}". Complete or cancel all orders first.`,
          severity: 'error',
        });
        setDeleteDialogOpen(false);
        setAreaToDelete(null);
        return;
      }

      // Step 1: Delete all tables in the area first (if they have no orders)
      const areaTables = tables.filter((table) => table.area_id === areaToDelete.id);

      for (const table of areaTables) {
        const tableDeleteResponse = await fetch(`${API_BASE}/tables/${table.id}`, {
          method: 'DELETE',
        });

        if (!tableDeleteResponse.ok) {
          const errorData = await tableDeleteResponse.json();
          throw new Error(
            `Failed to delete table ${table.label}: ${errorData.message || 'Unknown error'}`
          );
        }
      }

      // Step 2: Delete the area
      const areaDeleteResponse = await fetch(`${API_BASE}/areas/${areaToDelete.id}`, {
        method: 'DELETE',
      });

      if (areaDeleteResponse.ok) {
        setSnackbar({
          open: true,
          message: `Area "${areaToDelete.name}" and ${areaTables.length} table(s) deleted successfully!`,
          severity: 'success',
        });
        refreshOrderRelatedData(); // Refresh all related data
      } else {
        const errorData = await areaDeleteResponse.json();
        throw new Error(errorData.message || 'Failed to delete area');
      }
    } catch (error) {
      console.error('Error deleting area:', error);
      setSnackbar({
        open: true,
        message: `Error deleting area: ${error.message}`,
        severity: 'error',
      });
    } finally {
      setDeleteLoading(false);
      setDeleteDialogOpen(false);
      setAreaToDelete(null);
    }
  };

  // Create table data for DataTable
  const createTableData = () => {
    const columns = [
      { Header: 'ID', accessor: 'id', width: '10%' },
      { Header: 'Area Name', accessor: 'name', width: '30%' },
      { Header: 'Status', accessor: 'status', width: '15%' },
      { Header: 'Tables', accessor: 'tableCount', width: '15%' },
      { Header: 'Active Orders', accessor: 'activeOrders', width: '15%' },
      { Header: 'Actions', accessor: 'actions', width: '15%' },
    ];

    const rows = areas.map((area) => {
      const areaTables = tables.filter((table) => table.area_id === area.id);
      const activeOrders = orders.filter((order) => {
        if (areaTables.some((table) => table.id === order.table_id)) {
          const status = order.status || 'pending';
          return status !== 'completed' && status !== 'cancelled';
        }
        return false;
      });

      return {
        id: area.id,
        name: area.name,
        status: area.status === 1 || area.status === 'active' ? 'Active' : 'Inactive',
        tableCount: areaTables.length,
        activeOrders: activeOrders.length,
        actions: (
          <MDBox display="flex" gap={1}>
            <MDButton variant="text" color="info" size="small" onClick={() => handleEditArea(area)}>
              <Icon fontSize="small">edit</Icon>
            </MDButton>
            <MDButton
              variant="text"
              color="error"
              size="small"
              onClick={() => handleDeleteArea(area)}
            >
              <Icon fontSize="small">delete</Icon>
            </MDButton>
          </MDBox>
        ),
      };
    });

    return { columns, rows };
  };

  const { columns, rows } = createTableData();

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
              >
                <MDBox display="flex" justifyContent="space-between" alignItems="center">
                  <MDTypography variant="h6" color="white">
                    Area Management
                  </MDTypography>
                  <MDButton variant="contained" color="white" onClick={handleAddArea}>
                    <Icon sx={{ mr: 1 }}>add</Icon>
                    Add Area
                  </MDButton>
                </MDBox>
              </MDBox>
              <MDBox pt={3}>
                <DataTable
                  table={{ columns, rows }}
                  isSorted={false}
                  entriesPerPage={false}
                  showTotalEntries={false}
                  noEndBorder
                />
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>

      {/* Add/Edit Area Dialog */}
      <Dialog
        open={addDialogOpen || editDialogOpen}
        onClose={() => {
          setAddDialogOpen(false);
          setEditDialogOpen(false);
          setEditingArea(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmit}>
          <DialogTitle>{editingArea ? 'Edit Area' : 'Add New Area'}</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              name="name"
              label="Area Name"
              type="text"
              fullWidth
              value={formData.name}
              onChange={handleInputChange}
              required
              sx={{ mb: 2 }}
            />
            <TextField
              select
              margin="dense"
              name="status"
              label="Status"
              fullWidth
              value={formData.status}
              onChange={handleInputChange}
            >
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setAddDialogOpen(false);
                setEditDialogOpen(false);
                setEditingArea(null);
              }}
              color="secondary"
            >
              Cancel
            </Button>
            <Button type="submit" color="info" variant="contained">
              {editingArea ? 'Update' : 'Add'} Area
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Area Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ color: 'error.main' }}>
          <Icon sx={{ mr: 1, verticalAlign: 'middle' }}>warning</Icon>
          Delete Area: {areaToDelete?.name}
        </DialogTitle>
        <DialogContent>
          {areaToDelete && (
            <>
              {(() => {
                const deletionInfo = getAreaDeletionInfo(areaToDelete.id);

                if (deletionInfo.canDelete) {
                  return (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                      Are you sure you want to delete this area?
                      {deletionInfo.tableCount > 0 && (
                        <MDTypography variant="body2" sx={{ mt: 1 }}>
                          This will also delete {deletionInfo.tableCount} table(s) in this area.
                        </MDTypography>
                      )}
                    </Alert>
                  );
                } else {
                  return (
                    <>
                      <Alert severity="error" sx={{ mb: 2 }}>
                        Cannot delete this area! It has {deletionInfo.activeOrderCount} active
                        order(s).
                      </Alert>

                      <MDTypography variant="h6" gutterBottom>
                        Active Orders:
                      </MDTypography>
                      <List dense>
                        {deletionInfo.orderDetails.map((order) => (
                          <ListItem key={order.id}>
                            <ListItemText
                              primary={`Order #${order.id}`}
                              secondary={`Table: ${order.table_id} | Status: ${order.status} | Amount: NRS ${order.total_amount}`}
                            />
                          </ListItem>
                        ))}
                      </List>

                      <Alert severity="info" sx={{ mt: 2 }}>
                        Complete or cancel all orders first, then try deleting the area again.
                      </Alert>
                    </>
                  );
                }
              })()}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} color="secondary">
            Cancel
          </Button>
          {areaToDelete && getAreaDeletionInfo(areaToDelete.id).canDelete && (
            <Button
              onClick={executeDeleteArea}
              color="error"
              variant="contained"
              disabled={deleteLoading}
            >
              {deleteLoading ? 'Deleting...' : 'Delete Area'}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      <Footer />
    </DashboardLayout>
  );
}

export default AreaManagement;
