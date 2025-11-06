import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

// @mui material components
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Button from "@mui/material/Button";
import Icon from "@mui/material/Icon";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Snackbar from "@mui/material/Snackbar";
import Chip from "@mui/material/Chip";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import MDBadge from "components/MDBadge";

// Context
import { useData } from "context/DataContext";

// Loading components
import { SkeletonTable } from "components/SkeletonLoader";

const API_BASE = `${process.env.REACT_APP_API_URL}`;

function Areas() {
  const navigate = useNavigate();

  // Use shared data from context - updated for performance optimization
  const { data, loading, refreshData, refreshOrderRelatedData } = useData();
  const { areas, tables: allTables, orders } = data;

  const [tables, setTables] = useState([]);
  const [selectedArea, setSelectedArea] = useState(null);
  const [loadingTables, setLoadingTables] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newAreaName, setNewAreaName] = useState("");
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [localAreas, setLocalAreas] = useState([]);
  const [localTables, setLocalTables] = useState([]);

  // Sync with context data
  useEffect(() => {
    setLocalAreas(areas);
  }, [areas]);

  useEffect(() => {
    setLocalTables(allTables);
  }, [allTables]);

  // Check if table is booked (has pending orders)
  const isTableBooked = (tableId) => {
    return orders.some((order) => {
      if (order.table_id === tableId) {
        // If status is empty or null, treat as pending (booked)
        const status = order.status || "pending";
        // Table is booked if order is placed but not paid/completed
        return (
          status === "placed" ||
          status === "pending" ||
          (status !== "completed" && status !== "cancelled" && status !== "paid")
        );
      }
      return false;
    });
  };

  // Memoize expensive booking calculations
  const tableBookingMap = useMemo(() => {
    const bookingMap = new Map();
    allTables.forEach((table) => {
      bookingMap.set(table.id, isTableBooked(table.id));
    });
    return bookingMap;
  }, [allTables, orders]);

  // Check if table is booked (memoized version)
  const isTableBookedMemo = (tableId) => {
    return tableBookingMap.get(tableId) || false;
  };

  // Get tables for selected area
  const getTablesForArea = (areaId) => {
    return allTables.filter((table) => table.area_id === areaId);
  };

  // Get table status color
  const getTableStatusColor = (table) => {
    if (table.status === "inactive") return "#9e9e9e"; // grey
    if (isTableBookedMemo(table.id)) return "#f44336"; // red
    return "#4caf50"; // green
  };

  // Handle add area
  const handleAddArea = async (e) => {
    e.preventDefault();
    if (!newAreaName.trim()) return;
    try {
      const response = await fetch(`${API_BASE}/areas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newAreaName.trim() }),
      });
      if (response.ok) {
        const newArea = await response.json();
        setSnackbar({ open: true, message: "Area added successfully!", severity: "success" });
        setAddDialogOpen(false);
        setNewAreaName("");
        // Immediately update local state for instant UI feedback
        setLocalAreas((prev) => [...prev, newArea]);
        setSelectedArea(newArea);
        // Refresh context data in background
        refreshData("areas");
      } else {
        setSnackbar({ open: true, message: "Failed to add area.", severity: "error" });
      }
    } catch (err) {
      setSnackbar({ open: true, message: "Error adding area.", severity: "error" });
    }
  };

  // Show loading skeleton for areas
  if (loading.areas) {
    return (
      <Card sx={{ height: "100%" }}>
        <MDBox display="flex" justifyContent="space-between" alignItems="center" p={3}>
          <MDBox>
            <MDTypography variant="h6" gutterBottom>
              Restaurant Areas
            </MDTypography>
          </MDBox>
        </MDBox>
        <MDBox p={2}>
          <SkeletonTable rows={4} />
        </MDBox>
      </Card>
    );
  }

  return (
    <Card sx={{ height: "100%" }}>
      <MDBox display="flex" justifyContent="space-between" alignItems="center" p={3}>
        <MDBox>
          <MDTypography variant="h6" gutterBottom>
            Restaurant Areas
          </MDTypography>
          <MDBox display="flex" alignItems="center" lineHeight={0}>
            <Icon
              sx={{
                fontWeight: "bold",
                color: ({ palette: { info } }) => info.main,
                mt: -0.5,
              }}
            >
              restaurant
            </Icon>
            <MDTypography variant="button" fontWeight="regular" color="text">
              &nbsp;<strong>{localAreas.length}</strong> dining areas available
            </MDTypography>
          </MDBox>
        </MDBox>
        <MDButton
          variant="outlined"
          color="info"
          size="small"
          sx={{ color: "white", borderColor: "white" }}
          onClick={() => setAddDialogOpen(true)}
        >
          <Icon sx={{ fontWeight: "bold", color: "white" }}>add</Icon>
          &nbsp;Add Area
        </MDButton>
      </MDBox>

      {/* Area Selection Header */}
      <MDBox p={3} borderBottom="1px solid #e0e0e0">
        <MDTypography variant="h6" mb={2}>
          Areas
        </MDTypography>
        <MDBox display="flex" gap={1} flexWrap="wrap">
          {localAreas.map((area) => (
            <Chip
              key={area.id}
              label={area.name}
              onClick={() => setSelectedArea(area)}
              color={selectedArea?.id === area.id ? "success" : "default"}
              variant={selectedArea?.id === area.id ? "filled" : "outlined"}
              sx={{
                cursor: "pointer",
                "&:hover": {
                  backgroundColor: selectedArea?.id === area.id ? "#4caf50" : "#f5f5f5",
                },
              }}
            />
          ))}
        </MDBox>
      </MDBox>

      {/* Table Grid Display */}
      <MDBox p={3}>
        {selectedArea && (
          <>
            <MDTypography variant="h6" mb={3}>
              {selectedArea.name} - Tables
            </MDTypography>
            <MDBox
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(70px, 1fr))",
                gap: 2,
                maxWidth: "100%",
                justifyItems: "center",
              }}
            >
              {getTablesForArea(selectedArea.id).map((table) => (
                <MDBox
                  key={table.id}
                  sx={{
                    width: "65px",
                    height: "65px",
                    border: "2px solid",
                    borderColor: getTableStatusColor(table),
                    borderRadius: "6px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    backgroundColor: `${getTableStatusColor(table)}15`,
                    "&:hover": {
                      transform: "scale(1.1)",
                      boxShadow: "0 3px 6px rgba(0,0,0,0.15)",
                    },
                  }}
                  onClick={() => navigate(`/pos/${table.id}`)}
                >
                  <Icon
                    sx={{
                      fontSize: "1.2rem",
                      color: getTableStatusColor(table),
                      mb: 0.2,
                    }}
                  >
                    table_restaurant
                  </Icon>
                  <MDTypography
                    variant="caption"
                    fontWeight="bold"
                    fontSize="0.65rem"
                    color={getTableStatusColor(table)}
                    sx={{ lineHeight: 1 }}
                  >
                    {table.label}
                  </MDTypography>
                </MDBox>
              ))}
            </MDBox>

            {getTablesForArea(selectedArea.id).length === 0 && (
              <MDBox
                display="flex"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                py={4}
              >
                <Icon sx={{ fontSize: "2.5rem", color: "#ccc", mb: 1.5 }}>table_restaurant</Icon>
                <MDTypography variant="body2" color="text">
                  No tables in this area
                </MDTypography>
              </MDBox>
            )}
          </>
        )}

        {!selectedArea && localAreas.length > 0 && (
          <MDBox
            display="flex"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            py={4}
          >
            <Icon sx={{ fontSize: "2.5rem", color: "#ccc", mb: 1.5 }}>restaurant</Icon>
            <MDTypography variant="body2" color="text">
              Select an area to view tables
            </MDTypography>
          </MDBox>
        )}

        {localAreas.length === 0 && (
          <MDBox
            display="flex"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            py={4}
          >
            <MDTypography variant="body2" color="text">
              No areas available
            </MDTypography>
          </MDBox>
        )}
      </MDBox>

      {/* Add Area Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)}>
        <form onSubmit={handleAddArea}>
          <DialogTitle>Add New Area</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Area Name"
              type="text"
              fullWidth
              value={newAreaName}
              onChange={(e) => setNewAreaName(e.target.value)}
              required
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAddDialogOpen(false)} color="secondary">
              Cancel
            </Button>
            <Button type="submit" color="info" variant="contained">
              Add
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      />
    </Card>
  );
}

export default Areas;
