import { useState, useEffect } from "react";

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Alert from "@mui/material/Alert";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Snackbar from "@mui/material/Snackbar";
import Button from "@mui/material/Button";
import Icon from "@mui/material/Icon";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";
import DataTable from "examples/Tables/DataTable";

// Data
import tableTableData from "layouts/table-management/data/tableTableData";

// Context
import { useData } from "context/DataContext";

// API Base URL
// const API_BASE = "http://localhost:8080/admin/tables";

const API_BASE = `${process.env.REACT_APP_API_URL}/tables`;

function TableManagement() {
  const { columns, rows, tables, setTables, areas, fetchTables, fetchAreas, loading } =
    tableTableData();
  const { data, refreshData } = useData();
  const { orders } = data;

  const [open, setOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [tableToDelete, setTableToDelete] = useState(null);
  const [editingTable, setEditingTable] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [formData, setFormData] = useState({
    label: "",
    area_id: "",
    seats: "",
    status: "available",
  });

  // Handle form input changes
  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Handle add new table
  const handleAddTable = () => {
    setEditingTable(null);
    setFormData({ label: "", area_id: "", seats: "", status: "available" });
    setOpen(true);
  };

  // Handle edit table
  const handleEditTable = (id) => {
    const table = tables.find((t) => t.id === id);
    if (table) {
      setEditingTable(table);
      setFormData({
        label: table.label,
        area_id: table.area_id,
        seats: table.seats,
        status: table.status || "available",
      });
      setOpen(true);
    }
  };

  // Handle delete table confirmation
  const handleDeleteTable = (id) => {
    const table = tables.find((t) => t.id === id);
    if (table) {
      setTableToDelete(table);
      setDeleteDialogOpen(true);
    }
  };

  // Check if table can be safely deleted
  const canDeleteTable = (tableId) => {
    const activeOrders = orders.filter((order) => {
      if (order.table_id === tableId) {
        const status = order.status || "pending";
        return status !== "completed" && status !== "cancelled";
      }
      return false;
    });

    return {
      canDelete: activeOrders.length === 0,
      activeOrderCount: activeOrders.length,
      orderDetails: activeOrders,
    };
  };

  // Confirm delete table with proper error handling
  const confirmDeleteTable = async () => {
    if (!tableToDelete) return;

    try {
      setDeleteLoading(true);

      const deletionInfo = canDeleteTable(tableToDelete.id);

      if (!deletionInfo.canDelete) {
        setSnackbar({
          open: true,
          message: `Cannot delete table "${tableToDelete.label}". Complete or cancel all orders first.`,
          severity: "error",
        });
        setDeleteDialogOpen(false);
        setTableToDelete(null);
        return;
      }

      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/${tableToDelete.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setSnackbar({
          open: true,
          message: `Table "${tableToDelete.label}" deleted successfully!`,
          severity: "success",
        });
        await fetchTables(); // Refresh local data
        await refreshData("tables"); // Refresh context data for dashboard
        setDeleteDialogOpen(false);
        setTableToDelete(null);
      } else {
        const errorData = await response.json();
        setSnackbar({
          open: true,
          message: errorData.message || "Failed to delete table. It may have active orders.",
          severity: "error",
        });
      }
    } catch (error) {
      console.error("Error deleting table:", error);
      setSnackbar({
        open: true,
        message: `Error deleting table: ${error.message}`,
        severity: "error",
      });
    } finally {
      setDeleteLoading(false);
      setDeleteDialogOpen(false);
      setTableToDelete(null);
    }
  };

  // Cancel delete
  const cancelDelete = () => {
    setDeleteDialogOpen(false);
    setTableToDelete(null);
  };

  // Handle form submit
  const handleSubmit = async () => {
    if (!formData.label.trim() || !formData.area_id || !formData.seats) return;

    try {
      const token = localStorage.getItem("token");
      const method = editingTable ? "PUT" : "POST";
      const url = editingTable ? `${API_BASE}/${editingTable.id}` : API_BASE;
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchTables(); // Refresh local data
        await refreshData("tables"); // Refresh context data for dashboard
        handleClose();
      }
    } catch (error) {
      console.error("Error saving table:", error);
    }
  };

  // Handle dialog close
  const handleClose = () => {
    setOpen(false);
    setEditingTable(null);
    setFormData({ label: "", area_id: "", seats: "", status: "available" });
  };

  // Listen for edit and delete events from table actions
  useEffect(() => {
    const handleEditEvent = (event) => {
      handleEditTable(event.detail.id);
    };

    const handleDeleteEvent = (event) => {
      handleDeleteTable(event.detail.id);
    };

    window.addEventListener("editTable", handleEditEvent);
    window.addEventListener("deleteTable", handleDeleteEvent);
    return () => {
      window.removeEventListener("editTable", handleEditEvent);
      window.removeEventListener("deleteTable", handleDeleteEvent);
    };
  }, [tables]);

  // Status options
  const statusOptions = [
    { value: "available", label: "Available" },
    { value: "occupied", label: "Occupied" },
    { value: "reserved", label: "Reserved" },
    { value: "maintenance", label: "Maintenance" },
  ];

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
                bgColor="success"
                borderRadius="lg"
                coloredShadow="success"
                display="flex"
                justifyContent="space-between"
                alignItems="center"
              >
                <MDTypography variant="h6" color="white">
                  Table Management
                </MDTypography>
                <MDButton variant="contained" color="white" onClick={handleAddTable} size="small">
                  Add New Table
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
        <DialogTitle>{editingTable ? "Edit Table" : "Add New Table"}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            name="label"
            label="Table Label (e.g., T1, G1, R1)"
            type="text"
            fullWidth
            variant="outlined"
            value={formData.label}
            onChange={handleInputChange}
            sx={{ mb: 2 }}
          />
          <TextField
            select
            margin="dense"
            name="area_id"
            label="Area"
            fullWidth
            variant="outlined"
            value={formData.area_id}
            onChange={handleInputChange}
            sx={{
              mb: 2,
              "& .MuiInputBase-root": { height: 36 },
            }}
          >
            {areas.map((area) => (
              <MenuItem key={area.id} value={area.id} sx={{ fontSize: "1rem", py: 1.5 }}>
                {area.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            margin="dense"
            name="seats"
            label="Number of Seats"
            type="number"
            fullWidth
            variant="outlined"
            value={formData.seats}
            onChange={handleInputChange}
            inputProps={{ min: 1, max: 20 }}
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
            sx={{
              "& .MuiInputBase-root": { height: 36 },
            }}
          >
            {statusOptions.map((option) => (
              <MenuItem key={option.value} value={option.value} sx={{ fontSize: "1rem", py: 1.5 }}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={handleClose} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={handleSubmit} color="success" variant="gradient">
            {editingTable ? "Update" : "Add"}
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={cancelDelete} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <MDTypography variant="body1">
            Are you sure you want to delete table &quot;{tableToDelete?.label}&quot;? This action
            cannot be undone.
          </MDTypography>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={cancelDelete} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={confirmDeleteTable} color="error" variant="gradient">
            Delete
          </MDButton>
        </DialogActions>
      </Dialog>

      <Footer />
    </DashboardLayout>
  );
}

export default TableManagement;
