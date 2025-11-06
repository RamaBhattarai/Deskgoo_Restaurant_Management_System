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
import Chip from "@mui/material/Chip";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Checkbox from "@mui/material/Checkbox";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";

// Context
import { useData } from "context/DataContext";

// API Base URL
const API_BASE = `${process.env.REACT_APP_API_URL || "http://localhost:8080/admin"}/table-transfer`;

function TableTransfer() {
  // Get global refresh function from context
  const { refreshOrderRelatedData } = useData();

  const [activeOrders, setActiveOrders] = useState([]);
  const [availableTables, setAvailableTables] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [selectedDestination, setSelectedDestination] = useState("");
  const [transferType, setTransferType] = useState("full");
  const [selectedItems, setSelectedItems] = useState([]);
  const [transferNotes, setTransferNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ show: false, message: "", severity: "info" });
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [mergeMode, setMergeMode] = useState(false);
  const [selectedOrdersForMerge, setSelectedOrdersForMerge] = useState([]);
  const [mergeDestination, setMergeDestination] = useState("");
  const [mergeNotes, setMergeNotes] = useState("");
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false);
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [transferredOrderId, setTransferredOrderId] = useState(null);
  const [transferredOrderDetails, setTransferredOrderDetails] = useState(null);
  const [transferredDestinationTable, setTransferredDestinationTable] = useState(null);

  // Show alert function
  const showAlert = (message, severity = "info") => {
    setAlert({ show: true, message, severity });
    // Auto-hide alert after 5 seconds
    setTimeout(() => {
      setAlert({ show: false, message: "", severity: "info" });
    }, 5000);
  };

  // Fetch active orders on component mount
  useEffect(() => {
    fetchActiveOrders();
    fetchAvailableTables();
  }, []);

  // Fetch active orders
  const fetchActiveOrders = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/active-orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const result = await response.json();
        setActiveOrders(result.data || []);
      } else {
        showAlert("Failed to fetch active orders", "error");
      }
    } catch (error) {
      console.error("Error fetching active orders:", error);
      showAlert("Error fetching active orders", "error");
    }
  };

  // Fetch available tables
  const fetchAvailableTables = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/available-tables`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const result = await response.json();
        setAvailableTables(result.data || []);
      } else {
        showAlert("Failed to fetch available tables", "error");
      }
    } catch (error) {
      console.error("Error fetching available tables:", error);
      showAlert("Error fetching available tables", "error");
    }
  };

  // Fetch order details for selected table
  const fetchOrderDetails = async (tableId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE}/order/${tableId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const result = await response.json();
        setOrderDetails(result.data);
      } else {
        showAlert("Failed to fetch order details", "error");
        setOrderDetails(null);
      }
    } catch (error) {
      console.error("Error fetching order details:", error);
      showAlert("Error fetching order details", "error");
      setOrderDetails(null);
    } finally {
      setLoading(false);
    }
  };

  // Handle source table selection
  const handleSourceTableSelect = (orderId, tableId) => {
    setSelectedOrder(orderId);
    setSelectedDestination("");
    setTransferNotes("");
    setTransferType("full");
    setSelectedItems([]);
    fetchOrderDetails(tableId);
  };

  // Handle transfer confirmation
  const handleTransferConfirm = () => {
    setConfirmDialogOpen(true);
  };

  // Execute transfer
  const executeTransfer = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_BASE}/transfer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          order_id: selectedOrder,
          new_table_id: selectedDestination,
          transfer_type: transferType,
          selected_items: transferType === "partial" ? selectedItems : null,
          notes: transferNotes,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        showAlert("Order transferred successfully!", "success");
        // Store the transferred order details for printing
        setTransferredOrderId(selectedOrder);
        setTransferredOrderDetails(orderDetails);
        setTransferredDestinationTable(availableTables.find((t) => t.id == selectedDestination));
        // Show print dialog
        setPrintDialogOpen(true);
        // Reset form
        setSelectedOrder(null);
        setOrderDetails(null);
        setSelectedDestination("");
        setTransferNotes("");
        setTransferType("full");
        setSelectedItems([]);
        // Refresh local data
        fetchActiveOrders();
        fetchAvailableTables();
        // Trigger global refresh for real-time updates across all components
        refreshOrderRelatedData();
      } else {
        showAlert(result.error || "Failed to transfer order", "error");
      }
    } catch (error) {
      console.error("Error transferring order:", error);
      showAlert("Error transferring order", "error");
    } finally {
      setLoading(false);
      setConfirmDialogOpen(false);
    }
  };

  // Handle merge confirmation
  const handleMergeConfirm = () => {
    setMergeDialogOpen(true);
  };

  // Handle kitchen ticket reprint
  const handleReprintTicket = async (orderId, ticketType = "KOT") => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_BASE}/reprint-ticket/${orderId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: "manual_reprint",
          ticket_type: ticketType,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        showAlert(`${ticketType} ticket reprinted successfully!`, "success");
      } else {
        showAlert(result.error || `Failed to reprint ${ticketType} ticket`, "error");
      }
    } catch (error) {
      console.error(`Error reprinting ${ticketType} ticket:`, error);
      showAlert(`Error reprinting ${ticketType} ticket`, "error");
    } finally {
      setLoading(false);
    }
  };

  // Handle print KOT
  const handlePrintKOT = async () => {
    if (transferredOrderId) {
      // Generate ticket data and print directly without preview
      const ticketData = generateTicketData(transferredOrderId, "KOT");
      await printTicketDirectly(ticketData);
      setPrintDialogOpen(false);
      setTransferredOrderId(null);
      setTransferredOrderDetails(null);
      setTransferredDestinationTable(null);
    }
  };

  // Handle print BOT
  const handlePrintBOT = async () => {
    if (transferredOrderId) {
      // Generate ticket data and print directly without preview
      const ticketData = generateTicketData(transferredOrderId, "BOT");
      await printTicketDirectly(ticketData);
      setPrintDialogOpen(false);
      setTransferredOrderId(null);
      setTransferredOrderDetails(null);
      setTransferredDestinationTable(null);
    }
  };

  // Generate ticket data (returns data instead of setting state)
  const generateTicketData = (orderId, type) => {
    // Use the stored transferred order details if available, otherwise use current orderDetails or find from activeOrders
    let orderData;
    if (transferredOrderDetails && transferredOrderDetails.id === orderId) {
      orderData = transferredOrderDetails;
    } else if (orderDetails && orderDetails.id === orderId) {
      orderData = orderDetails;
    } else {
      orderData = activeOrders.find((o) => o.id === orderId);
    }

    if (!orderData) return null;

    return {
      type: type,
      orderId: orderData.id,
      sourceTableLabel: orderData.table_label,
      destinationTableLabel: transferredDestinationTable ? transferredDestinationTable.label : "",
      items: orderData.items || [],
      total: orderData.total_amount,
      timestamp: new Date().toLocaleString(),
      typeLabel:
        type === "KOT" ? "Kitchen Order Ticket (TRANSFERRED)" : "Bill Order Ticket (TRANSFERRED)",
    };
  };

  // Print ticket directly without preview dialog
  const printTicketDirectly = async (ticketData) => {
    if (!ticketData) return;

    try {
      // Print the ticket content
      const printWindow = window.open("", "_blank");
      printWindow.document.write(`
        <html>
          <head>
            <title>${ticketData.typeLabel}</title>
            <style>
              body {
                font-family: 'Courier New', monospace;
                font-size: 12px;
                margin: 20px;
                text-align: center;
              }
              .header {
                font-weight: bold;
                font-size: 14px;
                margin-bottom: 10px;
                border-top: 2px solid #000;
                border-bottom: 2px solid #000;
                padding: 5px 0;
              }
              .transfer-notice {
                font-weight: bold;
                font-size: 13px;
                margin-bottom: 15px;
                text-decoration: underline;
              }
              .divider {
                border-top: 1px dashed #000;
                margin: 10px 0;
              }
              .item {
                display: flex;
                justify-content: space-between;
                margin: 5px 0;
                text-align: left;
              }
              .total {
                font-weight: bold;
                margin-top: 10px;
                border-top: 1px solid #000;
                padding-top: 5px;
              }
              .footer {
                text-align: center;
                margin-top: 10px;
                font-size: 10px;
              }
            </style>
          </head>
          <body>
            <div class="header">${ticketData.typeLabel}</div>
            <div class="transfer-notice">--- ORDER TRANSFERRED ---</div>
            <div>Order ID: #${ticketData.orderId}</div>
            <div>From Table: ${ticketData.sourceTableLabel}</div>
            <div>To Table: ${ticketData.destinationTableLabel}</div>
            <div>Time: ${ticketData.timestamp}</div>
            <div class="divider"></div>
            ${ticketData.items
              .map(
                (item) => `
              <div class="item">
                <span>${item.quantity}x ${item.item_name}</span>
                <span>NRS ${(item.quantity * item.item_price).toFixed(2)}</span>
              </div>
            `
              )
              .join("")}
            <div class="divider"></div>
            <div class="item total">
              <span>TOTAL</span>
              <span>NRS ${ticketData.total}</span>
            </div>
            <div class="footer">Thank you for your order!</div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();

      // After printing, make API call to log the reprint
      const token = localStorage.getItem("token");
      await fetch(`${API_BASE}/reprint-ticket/${ticketData.orderId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: "transfer_print",
          ticket_type: ticketData.type,
        }),
      });

      showAlert(`${ticketData.type} ticket printed successfully!`, "success");
    } catch (error) {
      console.error("Error printing ticket:", error);
      showAlert("Error printing ticket", "error");
    }
  };

  // Handle actual printing
  const handlePrintTicket = async () => {
    if (!ticketPreview) return;

    try {
      // Print the ticket content
      const printWindow = window.open("", "_blank");
      printWindow.document.write(`
        <html>
          <head>
            <title>${ticketPreview.typeLabel}</title>
            <style>
              body {
                font-family: 'Courier New', monospace;
                font-size: 12px;
                margin: 20px;
                text-align: center;
              }
              .header {
                font-weight: bold;
                font-size: 14px;
                margin-bottom: 10px;
                border-top: 2px solid #000;
                border-bottom: 2px solid #000;
                padding: 5px 0;
              }
              .transfer-notice {
                font-weight: bold;
                font-size: 13px;
                margin-bottom: 15px;
                text-decoration: underline;
              }
              .divider {
                border-top: 1px dashed #000;
                margin: 10px 0;
              }
              .item {
                display: flex;
                justify-content: space-between;
                margin: 5px 0;
                text-align: left;
              }
              .total {
                font-weight: bold;
                margin-top: 10px;
                border-top: 1px solid #000;
                padding-top: 5px;
              }
              .footer {
                text-align: center;
                margin-top: 10px;
                font-size: 10px;
              }
            </style>
          </head>
          <body>
            <div class="header">${ticketPreview.typeLabel}</div>
            <div class="transfer-notice">--- ORDER TRANSFERRED ---</div>
            <div>Order ID: #${ticketPreview.orderId}</div>
            <div>Table: ${ticketPreview.tableLabel}</div>
            <div>Time: ${ticketPreview.timestamp}</div>
            <div class="divider"></div>
            ${ticketPreview.items
              .map(
                (item) => `
              <div class="item">
                <span>${item.quantity}x ${item.item_name}</span>
                <span>NRS ${(item.quantity * item.item_price).toFixed(2)}</span>
              </div>
            `
              )
              .join("")}
            <div class="divider"></div>
            <div class="item total">
              <span>TOTAL</span>
              <span>NRS ${ticketPreview.total}</span>
            </div>
            <div class="footer">Thank you for your order!</div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();

      // After printing, make API call to log the reprint
      const token = localStorage.getItem("token");
      await fetch(`${API_BASE}/reprint-ticket/${ticketPreview.orderId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: "transfer_print",
          ticket_type: ticketPreview.type,
        }),
      });

      showAlert(`${ticketPreview.type} ticket printed successfully!`, "success");
      setTicketPreview(null);
    } catch (error) {
      console.error("Error printing ticket:", error);
      showAlert("Error printing ticket", "error");
    }
  };

  // Execute merge
  const executeMerge = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_BASE}/merge-orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          order_ids: selectedOrdersForMerge,
          destination_table_id: mergeDestination,
          notes: mergeNotes,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        showAlert("Orders merged successfully!", "success");
        // Reset merge form
        setSelectedOrdersForMerge([]);
        setMergeDestination("");
        setMergeNotes("");
        // Refresh local data
        fetchActiveOrders();
        fetchAvailableTables();
        // Trigger global refresh for real-time updates across all components
        refreshOrderRelatedData();
      } else {
        showAlert(result.error || "Failed to merge orders", "error");
      }
    } catch (error) {
      console.error("Error merging orders:", error);
      showAlert("Error merging orders", "error");
    } finally {
      setLoading(false);
      setMergeDialogOpen(false);
    }
  };

  // Check if a table has an active order
  const hasActiveOrder = (tableId) => {
    return activeOrders.some((order) => order.table_id === tableId);
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "warning";
      case "placed":
        return "primary";
      case "preparing":
        return "info";
      case "ready":
        return "success";
      default:
        return "default";
    }
  };

  // Get table display text with status
  const getTableDisplayText = (table) => {
    const hasOrder = hasActiveOrder(table.id);
    const statusText = hasOrder ? " (Occupied)" : ` (${table.status})`;
    return `${table.label} - ${table.area_name} (${table.seats} seats)${statusText}`;
  };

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
                <MDTypography variant="h6" color="white">
                  {mergeMode ? "Merge Orders" : "Table Transfer"}
                </MDTypography>
                <MDButton
                  variant="outlined"
                  color="white"
                  onClick={() => {
                    setMergeMode(!mergeMode);
                    // Reset all states when switching modes
                    setSelectedOrder(null);
                    setOrderDetails(null);
                    setSelectedDestination("");
                    setTransferNotes("");
                    setTransferType("full");
                    setSelectedItems([]);
                    setSelectedOrdersForMerge([]);
                    setMergeDestination("");
                    setMergeNotes("");
                    setConfirmDialogOpen(false);
                    setMergeDialogOpen(false);
                    setPrintDialogOpen(false);
                    setTransferredOrderId(null);
                    setTransferredOrderDetails(null);
                    setTransferredDestinationTable(null);
                  }}
                  size="small"
                >
                  {mergeMode ? "Switch to Transfer" : "Switch to Merge"}
                </MDButton>
              </MDBox>
              <MDBox pt={3} px={2}>
                {alert.show && (
                  <Alert severity={alert.severity} sx={{ mb: 2 }}>
                    {alert.message}
                  </Alert>
                )}

                <Grid container spacing={3}>
                  {mergeMode ? (
                    // Merge Orders Mode
                    <>
                      {/* Source Orders Selection for Merge */}
                      <Grid item xs={12} md={8}>
                        <MDTypography variant="h6" gutterBottom>
                          Select Orders to Merge (2 or more)
                        </MDTypography>
                        <MDBox mb={2}>
                          {activeOrders.length === 0 ? (
                            <Alert severity="info">No active orders found</Alert>
                          ) : (
                            <Grid container spacing={2}>
                              {activeOrders.map((order) => {
                                const isSelected = selectedOrdersForMerge.includes(order.id);
                                return (
                                  <Grid item xs={6} sm={4} key={order.id}>
                                    <Card
                                      variant={isSelected ? "outlined" : "elevation"}
                                      sx={{
                                        cursor: "pointer",
                                        border: isSelected ? "2px solid #1976d2" : "",
                                        "&:hover": { boxShadow: 3 },
                                      }}
                                      onClick={() => {
                                        setSelectedOrdersForMerge((prev) => {
                                          if (prev.includes(order.id)) {
                                            return prev.filter((id) => id !== order.id);
                                          } else {
                                            return [...prev, order.id];
                                          }
                                        });
                                      }}
                                    >
                                      <MDBox p={2} textAlign="center">
                                        <MDTypography variant="h6">
                                          {order.table_label}
                                        </MDTypography>
                                        <Chip
                                          label={order.status.toUpperCase()}
                                          color={getStatusColor(order.status)}
                                          size="small"
                                          sx={{ mt: 1 }}
                                        />
                                        <MDTypography variant="body2" color="text" sx={{ mt: 1 }}>
                                          NRS {order.total_amount}
                                        </MDTypography>
                                        {isSelected && (
                                          <Chip
                                            label="SELECTED"
                                            color="primary"
                                            size="small"
                                            sx={{ mt: 1 }}
                                          />
                                        )}
                                      </MDBox>
                                    </Card>
                                  </Grid>
                                );
                              })}
                            </Grid>
                          )}
                        </MDBox>
                      </Grid>

                      {/* Merge Summary */}
                      <Grid item xs={12} md={4}>
                        <MDTypography variant="h6" gutterBottom>
                          Merge Summary
                        </MDTypography>
                        {selectedOrdersForMerge.length > 0 ? (
                          <Card variant="outlined">
                            <MDBox p={2}>
                              <MDTypography variant="body1" gutterBottom>
                                <strong>Orders to Merge:</strong> {selectedOrdersForMerge.length}
                              </MDTypography>
                              <MDTypography variant="body2" color="text" gutterBottom>
                                <strong>Combined Total:</strong> NRS{" "}
                                {activeOrders
                                  .filter((order) => selectedOrdersForMerge.includes(order.id))
                                  .reduce(
                                    (total, order) => total + parseFloat(order.total_amount),
                                    0
                                  )
                                  .toFixed(2)}
                              </MDTypography>
                              {selectedOrdersForMerge.length < 2 && (
                                <Alert severity="warning" sx={{ mt: 1 }}>
                                  Select at least 2 orders to merge
                                </Alert>
                              )}
                            </MDBox>
                          </Card>
                        ) : (
                          <Alert severity="info">Select orders to see merge summary</Alert>
                        )}
                      </Grid>

                      {/* Merge Destination */}
                      {selectedOrdersForMerge.length >= 2 && (
                        <Grid item xs={12}>
                          <Divider sx={{ my: 2 }} />
                          <MDTypography variant="h6" gutterBottom>
                            Select Merge Destination
                          </MDTypography>

                          <Grid container spacing={3}>
                            <Grid item xs={12} md={6}>
                              <TextField
                                select
                                fullWidth
                                label="Destination Table"
                                value={mergeDestination}
                                onChange={(e) => setMergeDestination(e.target.value)}
                                variant="outlined"
                                sx={{ minHeight: 50 }}
                                InputProps={{
                                  sx: { height: 50, fontSize: "1.1rem" },
                                }}
                              >
                                {availableTables
                                  .filter((table) => !hasActiveOrder(table.id)) // Only show empty tables for merge destination
                                  .map((table) => (
                                    <MenuItem key={table.id} value={table.id}>
                                      {table.label} - {table.area_name} ({table.seats} seats)
                                    </MenuItem>
                                  ))}
                              </TextField>
                            </Grid>

                            <Grid item xs={12} md={6}>
                              <TextField
                                fullWidth
                                label="Merge Notes (Optional)"
                                value={mergeNotes}
                                onChange={(e) => setMergeNotes(e.target.value)}
                                variant="outlined"
                                multiline
                                rows={2}
                                placeholder="Add notes about the merge..."
                              />
                            </Grid>
                          </Grid>

                          <MDBox mt={3} display="flex" justifyContent="center">
                            <MDButton
                              variant="gradient"
                              color="success"
                              disabled={!mergeDestination || loading}
                              onClick={handleMergeConfirm}
                            >
                              Merge Orders
                            </MDButton>
                          </MDBox>
                        </Grid>
                      )}
                    </>
                  ) : (
                    // Transfer Mode (existing code)
                    <>
                      {/* Source Table Selection */}
                      <Grid item xs={12} md={6}>
                        <MDTypography variant="h6" gutterBottom>
                          Select Source Table (with active order)
                        </MDTypography>
                        <MDBox mb={2}>
                          {activeOrders.length === 0 ? (
                            <Alert severity="info">No active orders found</Alert>
                          ) : (
                            <Grid container spacing={2}>
                              {activeOrders.map((order) => (
                                <Grid item xs={6} sm={4} key={order.id}>
                                  <Card
                                    variant={selectedOrder === order.id ? "outlined" : "elevation"}
                                    sx={{
                                      cursor: "pointer",
                                      border: selectedOrder === order.id ? "2px solid #1976d2" : "",
                                      "&:hover": { boxShadow: 3 },
                                      position: "relative",
                                    }}
                                    onClick={() =>
                                      handleSourceTableSelect(order.id, order.table_id)
                                    }
                                  >
                                    <MDBox p={2} textAlign="center">
                                      <MDTypography variant="h6">{order.table_label}</MDTypography>
                                      <Chip
                                        label={order.status.toUpperCase()}
                                        color={getStatusColor(order.status)}
                                        size="small"
                                        sx={{ mt: 1 }}
                                      />
                                      <MDTypography variant="body2" color="text" sx={{ mt: 1 }}>
                                        NRS {order.total_amount}
                                      </MDTypography>
                                    </MDBox>
                                  </Card>
                                </Grid>
                              ))}
                            </Grid>
                          )}
                        </MDBox>
                      </Grid>

                      {/* Order Details */}
                      <Grid item xs={12} md={6}>
                        <MDTypography variant="h6" gutterBottom>
                          Order Details
                        </MDTypography>
                        {loading ? (
                          <Alert severity="info">Loading order details...</Alert>
                        ) : orderDetails ? (
                          <Card variant="outlined">
                            <MDBox p={2}>
                              <MDTypography variant="h6" gutterBottom>
                                Table: {orderDetails.table_label}
                              </MDTypography>
                              <MDTypography variant="body2" color="text" gutterBottom>
                                Order ID: #{orderDetails.id}
                              </MDTypography>
                              <MDTypography variant="body2" color="text" gutterBottom>
                                Status:{" "}
                                <Chip
                                  label={orderDetails.status.toUpperCase()}
                                  color={getStatusColor(orderDetails.status)}
                                  size="small"
                                />
                              </MDTypography>
                              <MDTypography variant="body2" color="text" gutterBottom>
                                Total: NRS {orderDetails.total_amount}
                              </MDTypography>

                              <Divider sx={{ my: 2 }} />

                              <MDBox
                                display="flex"
                                justifyContent="space-between"
                                alignItems="center"
                                mb={2}
                              >
                                <MDTypography variant="h6" gutterBottom>
                                  Order Items:
                                </MDTypography>
                                <MDButton
                                  variant="outlined"
                                  color="info"
                                  size="small"
                                  onClick={() => handleReprintTicket(orderDetails.id)}
                                  disabled={loading}
                                >
                                  Reprint Kitchen Ticket
                                </MDButton>
                              </MDBox>
                              {orderDetails.items &&
                                orderDetails.items.map((item, index) => (
                                  <MDBox
                                    key={index}
                                    display="flex"
                                    justifyContent="space-between"
                                    alignItems="center"
                                    mb={1}
                                  >
                                    <MDTypography variant="body2">
                                      {item.quantity}x {item.item_name}
                                    </MDTypography>
                                    <MDTypography variant="body2">
                                      NRS {(item.quantity * item.item_price).toFixed(2)}
                                    </MDTypography>
                                  </MDBox>
                                ))}
                            </MDBox>
                          </Card>
                        ) : (
                          <Alert severity="info">Select a table to view order details</Alert>
                        )}
                      </Grid>

                      {/* Destination Table Selection */}
                      {selectedOrder && (
                        <Grid item xs={12}>
                          <Divider sx={{ my: 2 }} />
                          <MDTypography variant="h6" gutterBottom>
                            Transfer Type & Destination
                          </MDTypography>

                          <Grid container spacing={3}>
                            <Grid item xs={12} md={6}>
                              <TextField
                                select
                                fullWidth
                                label="Transfer Type"
                                value={transferType}
                                onChange={(e) => {
                                  setTransferType(e.target.value);
                                  setSelectedItems([]); // Reset selected items when changing type
                                }}
                                variant="outlined"
                                sx={{ minHeight: 50 }}
                                InputProps={{
                                  sx: { height: 50, fontSize: "1.1rem" },
                                }}
                              >
                                <MenuItem value="full">Full Order Transfer</MenuItem>
                                <MenuItem value="partial">Partial Transfer (Select Items)</MenuItem>
                              </TextField>
                            </Grid>

                            <Grid item xs={12} md={6}>
                              <TextField
                                select
                                fullWidth
                                label="Destination Table"
                                value={selectedDestination}
                                onChange={(e) => setSelectedDestination(e.target.value)}
                                variant="outlined"
                                sx={{ minHeight: 50 }}
                                InputProps={{
                                  sx: { height: 50, fontSize: "1.1rem" },
                                }}
                              >
                                {availableTables.map((table) => {
                                  const hasOrder = hasActiveOrder(table.id);
                                  return (
                                    <MenuItem
                                      key={table.id}
                                      value={table.id}
                                      sx={{
                                        opacity: hasOrder ? 0.7 : 1,
                                        fontStyle: hasOrder ? "italic" : "normal",
                                        fontWeight: hasOrder ? "bold" : "normal",
                                      }}
                                    >
                                      {getTableDisplayText(table)}
                                    </MenuItem>
                                  );
                                })}
                              </TextField>
                            </Grid>
                          </Grid>

                          {/* Item Selection for Partial Transfer */}
                          {transferType === "partial" && orderDetails && orderDetails.items && (
                            <MDBox mt={3}>
                              <MDTypography variant="h6" gutterBottom>
                                Select Items to Transfer
                              </MDTypography>
                              <Alert severity="info" sx={{ mb: 2 }}>
                                Select items and specify quantities to transfer to the destination
                                table.
                              </Alert>

                              {orderDetails.items.map((item, index) => {
                                const selectedItem = selectedItems.find(
                                  (si) => si.item_id === item.id
                                );
                                const isSelected = !!selectedItem;
                                const transferQuantity = selectedItem ? selectedItem.quantity : 0;

                                return (
                                  <Card key={item.id} variant="outlined" sx={{ mb: 2 }}>
                                    <MDBox p={2}>
                                      <Grid container spacing={2} alignItems="center">
                                        <Grid item xs={12} sm={6}>
                                          <MDBox display="flex" alignItems="center">
                                            <Checkbox
                                              checked={isSelected}
                                              onChange={(e) => {
                                                if (e.target.checked) {
                                                  setSelectedItems((prev) => [
                                                    ...prev,
                                                    {
                                                      item_id: item.id,
                                                      quantity: 1,
                                                    },
                                                  ]);
                                                } else {
                                                  setSelectedItems((prev) =>
                                                    prev.filter((si) => si.item_id !== item.id)
                                                  );
                                                }
                                              }}
                                            />
                                            <MDBox ml={1}>
                                              <MDTypography variant="body1" fontWeight="medium">
                                                {item.item_name}
                                              </MDTypography>
                                              <MDTypography variant="body2" color="text">
                                                Available: {item.quantity} x NRS {item.item_price}
                                              </MDTypography>
                                            </MDBox>
                                          </MDBox>
                                        </Grid>

                                        {isSelected && (
                                          <Grid item xs={12} sm={6}>
                                            <TextField
                                              type="number"
                                              label="Quantity to Transfer"
                                              value={transferQuantity}
                                              onChange={(e) => {
                                                const qty = Math.min(
                                                  parseInt(e.target.value) || 0,
                                                  item.quantity
                                                );
                                                setSelectedItems((prev) =>
                                                  prev.map((si) =>
                                                    si.item_id === item.id
                                                      ? { ...si, quantity: qty }
                                                      : si
                                                  )
                                                );
                                              }}
                                              inputProps={{ min: 1, max: item.quantity }}
                                              size="small"
                                              fullWidth
                                            />
                                          </Grid>
                                        )}
                                      </Grid>
                                    </MDBox>
                                  </Card>
                                );
                              })}
                            </MDBox>
                          )}

                          <Grid container spacing={3} sx={{ mt: 1, mb: 3 }}>
                            <Grid item xs={12} md={6}>
                              <TextField
                                fullWidth
                                label="Transfer Notes (Optional)"
                                value={transferNotes}
                                onChange={(e) => setTransferNotes(e.target.value)}
                                variant="outlined"
                                multiline
                                rows={1}
                                placeholder="Add notes about the transfer..."
                                size="small"
                              />
                            </Grid>

                            <Grid item xs={12} md={6}>
                              <MDBox display="flex" alignItems="flex-end" height="100%">
                                <MDButton
                                  variant="gradient"
                                  color="success"
                                  disabled={
                                    !selectedDestination ||
                                    loading ||
                                    (transferType === "partial" && selectedItems.length === 0)
                                  }
                                  onClick={handleTransferConfirm}
                                  fullWidth
                                  size="small"
                                  sx={{ height: 40 }}
                                >
                                  {transferType === "partial"
                                    ? "Transfer Selected Items"
                                    : "Transfer Order"}
                                </MDButton>
                              </MDBox>
                            </Grid>
                          </Grid>
                        </Grid>
                      )}
                    </>
                  )}
                </Grid>
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialogOpen} onClose={() => setConfirmDialogOpen(false)}>
        <DialogTitle>Confirm Table Transfer</DialogTitle>
        <DialogContent>
          <MDTypography variant="body1" gutterBottom>
            Are you sure you want to transfer this order?
          </MDTypography>
          {orderDetails && selectedDestination && (
            <MDBox mt={2}>
              <MDTypography variant="body2">
                <strong>From:</strong> {orderDetails.table_label}
              </MDTypography>
              <MDTypography variant="body2">
                <strong>To:</strong>{" "}
                {availableTables.find((t) => t.id == selectedDestination) &&
                  getTableDisplayText(availableTables.find((t) => t.id == selectedDestination))}
              </MDTypography>
              {hasActiveOrder(selectedDestination) && (
                <Alert severity="info" sx={{ mt: 1 }}>
                  Note: Destination table already has an active order.
                </Alert>
              )}
              <MDTypography variant="body2">
                <strong>Order Total:</strong> NRS {orderDetails.total_amount}
              </MDTypography>
              {transferNotes && (
                <MDTypography variant="body2">
                  <strong>Notes:</strong> {transferNotes}
                </MDTypography>
              )}
            </MDBox>
          )}
        </DialogContent>
        <DialogActions>
          <MDButton onClick={() => setConfirmDialogOpen(false)}>Cancel</MDButton>
          <MDButton variant="gradient" color="success" onClick={executeTransfer} disabled={loading}>
            Confirm Transfer
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Merge Confirmation Dialog */}
      <Dialog open={mergeDialogOpen} onClose={() => setMergeDialogOpen(false)}>
        <DialogTitle>Confirm Order Merge</DialogTitle>
        <DialogContent>
          <MDTypography variant="body1" gutterBottom>
            Are you sure you want to merge these orders?
          </MDTypography>
          {selectedOrdersForMerge.length >= 2 && mergeDestination && (
            <MDBox mt={2}>
              <MDTypography variant="body2" gutterBottom>
                <strong>Orders to Merge:</strong>
              </MDTypography>
              {activeOrders
                .filter((order) => selectedOrdersForMerge.includes(order.id))
                .map((order) => (
                  <MDTypography key={order.id} variant="body2" sx={{ ml: 2 }}>
                    • {order.table_label} - NRS {order.total_amount}
                  </MDTypography>
                ))}
              <MDTypography variant="body2" sx={{ mt: 1 }}>
                <strong>Destination Table:</strong>{" "}
                {availableTables.find((t) => t.id == mergeDestination)?.label}
              </MDTypography>
              <MDTypography variant="body2">
                <strong>Combined Total:</strong> NRS{" "}
                {activeOrders
                  .filter((order) => selectedOrdersForMerge.includes(order.id))
                  .reduce((total, order) => total + parseFloat(order.total_amount), 0)
                  .toFixed(2)}
              </MDTypography>
              {mergeNotes && (
                <MDTypography variant="body2">
                  <strong>Notes:</strong> {mergeNotes}
                </MDTypography>
              )}
              <Alert severity="warning" sx={{ mt: 2 }}>
                This action will combine all selected orders into one and cannot be undone.
              </Alert>
            </MDBox>
          )}
        </DialogContent>
        <DialogActions>
          <MDButton onClick={() => setMergeDialogOpen(false)}>Cancel</MDButton>
          <MDButton variant="gradient" color="success" onClick={executeMerge} disabled={loading}>
            Confirm Merge
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Print KOT/BOT Dialog */}
      <Dialog
        open={printDialogOpen}
        onClose={() => {
          setPrintDialogOpen(false);
          setTransferredOrderId(null);
          setTransferredOrderDetails(null);
          setTransferredDestinationTable(null);
        }}
      >
        <DialogTitle>Print Kitchen Ticket</DialogTitle>
        <DialogContent>
          <MDTypography variant="body1" gutterBottom>
            Order transferred successfully! Would you like to print a kitchen ticket?
          </MDTypography>
          <MDBox mt={2}>
            <MDTypography variant="body2" color="text.secondary">
              Choose the type of ticket to print:
            </MDTypography>
          </MDBox>
        </DialogContent>
        <DialogActions>
          <MDButton
            onClick={() => {
              setPrintDialogOpen(false);
              setTransferredOrderId(null);
              setTransferredOrderDetails(null);
            }}
          >
            Skip
          </MDButton>
          <MDButton
            variant="outlined"
            color="primary"
            onClick={handlePrintKOT}
            disabled={loading}
            startIcon={<MDTypography variant="body2">🍳</MDTypography>}
          >
            Print KOT
          </MDButton>
          <MDButton
            variant="gradient"
            color="success"
            onClick={handlePrintBOT}
            disabled={loading}
            startIcon={<MDTypography variant="body2">🧾</MDTypography>}
          >
            Print BOT
          </MDButton>
        </DialogActions>
      </Dialog>

      <Footer />
    </DashboardLayout>
  );
}

export default TableTransfer;
