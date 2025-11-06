import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import PropTypes from "prop-types";

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import TextField from "@mui/material/TextField";
import FormControl from "@mui/material/FormControl";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import DataTable from "examples/Tables/DataTable";

// @mui icons
import { Refresh, Assessment, Print, Visibility, Close } from "@mui/icons-material";

// Cell Components with PropTypes
const DateCell = ({ value }) => {
  if (!value) return "N/A";
  const date = new Date(value);
  return isNaN(date.getTime()) ? "Invalid Date" : date.toLocaleDateString("en-GB");
};

DateCell.propTypes = {
  value: PropTypes.string,
};

const InvoiceNoCell = ({ row, onInvoiceClick }) => {
  const orderId = row?.original?.id;
  return (
    <span
      style={{
        color: "#1976d2",
        cursor: "pointer",
        textDecoration: "underline",
      }}
      onClick={() => orderId && onInvoiceClick(orderId)}
    >
      {`INV-${String(orderId || 0).padStart(4, "0")}`}
    </span>
  );
};

InvoiceNoCell.propTypes = {
  row: PropTypes.shape({
    original: PropTypes.shape({
      id: PropTypes.number,
    }),
  }),
  onInvoiceClick: PropTypes.func.isRequired,
};

const TotalAmountCell = ({ row }) => {
  const order = row?.original;
  if (!order) return "NRS 0.00";

  const total = parseFloat(order.total_amount || 0);
  const discount = parseFloat(order.discount_amount || order.discount || 0);
  const vat = parseFloat(order.vat_amount || 0);
  const finalAmount = total - discount + vat;

  return `NRS ${finalAmount.toFixed(2)}`;
};

TotalAmountCell.propTypes = {
  row: PropTypes.shape({
    original: PropTypes.shape({
      total_amount: PropTypes.number,
      discount_amount: PropTypes.number,
      discount: PropTypes.number,
      vat_amount: PropTypes.number,
    }),
  }),
};

// Invoice No Cell Component with PropTypes
const InvoiceNoTableCell = ({ row, onInvoiceClick }) => {
  const orderId = row?.original?.id;
  return (
    <span
      style={{
        color: "#1976d2",
        cursor: "pointer",
        textDecoration: "underline",
      }}
      onClick={() => orderId && onInvoiceClick(orderId)}
    >
      {`INV-${String(orderId || 0).padStart(4, "0")}`}
    </span>
  );
};

InvoiceNoTableCell.propTypes = {
  row: PropTypes.shape({
    original: PropTypes.shape({
      id: PropTypes.number,
    }),
  }),
  onInvoiceClick: PropTypes.func.isRequired,
};

// Payment Method Cell Component with PropTypes
const PaymentMethodCell = ({ value }) => value || "Cash Payment";

PaymentMethodCell.propTypes = {
  value: PropTypes.string,
};

// Total Order Cell Component with PropTypes
const TotalOrderCell = ({ value }) => `NRS ${parseFloat(value || 0).toFixed(2)}`;

TotalOrderCell.propTypes = {
  value: PropTypes.number,
};

// VAT Cell Component with PropTypes
const VatCell = ({ value }) => `NRS ${parseFloat(value || 0).toFixed(2)}`;

VatCell.propTypes = {
  value: PropTypes.number,
};

// Discount Cell Component with PropTypes
const DiscountCell = ({ value }) => `NRS ${parseFloat(value || 0).toFixed(2)}`;

DiscountCell.propTypes = {
  value: PropTypes.number,
};

const API_BASE = "http://localhost/deskgoo_restaurant/public";

function SalesReport() {
  const [salesData, setSalesData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [orderType, setOrderType] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  // Summary data state
  const [summaryData, setSummaryData] = useState({
    totalRevenue: 0,
    itemsSold: 0,
    totalMenuItems: 0,
    categories: 0,
  });
  const [companySettings, setCompanySettings] = useState({ company_name: "Deskgoo Consulting" });
  const [viewDialog, setViewDialog] = useState({ open: false, order: null });

  // Fetch company settings
  const fetchCompanySettings = async () => {
    try {
      const response = await fetch(`${API_BASE}/company-settings`);
      if (response.ok) {
        const data = await response.json();
        setCompanySettings(data);
      }
    } catch (error) {
      console.error("Error fetching company settings:", error);
    }
  };

  // Initialize dates to today
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setStartDate(today);
    setEndDate(today);
    fetchCompanySettings();
  }, []);

  // Fetch sales data (orders)
  const fetchSalesData = async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);
      if (orderType) params.append("order_type", orderType);

      const response = await axios.get(`${process.env.REACT_APP_API_URL}/orders?${params}`);

      // Handle different response structures
      let orders = [];
      let summary = null;

      if (response.data.orders && Array.isArray(response.data.orders)) {
        // New API structure with summary
        orders = response.data.orders;
        summary = response.data.summary;
      } else if (Array.isArray(response.data)) {
        // Old API structure (just array of orders)
        orders = response.data;
      }

      // Filter only completed orders for sales report
      const completedOrders = orders.filter(
        (order) => order.status === "completed" || order.status === "paid"
      );

      setSalesData(completedOrders);
      calculateSummaryData(completedOrders, summary);
    } catch (err) {
      setError("Failed to fetch sales data");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate summary data from sales data
  const calculateSummaryData = (orders, apiSummary) => {
    let totalRevenue = 0;
    let itemsSold = 0;
    const uniqueMenuItems = new Set();
    const uniqueCategories = new Set();

    orders.forEach((order) => {
      // Calculate total revenue (total_amount - discount + vat_amount)
      const total = parseFloat(order.total_amount || 0);
      const discount = parseFloat(order.discount_amount || order.discount || 0);
      const vat = parseFloat(order.vat_amount || 0);
      totalRevenue += total - discount + vat;

      // Count items sold and track unique menu items/categories from sold items
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach((item) => {
          itemsSold += parseInt(item.quantity || 1);
          if (item.menu_item_id) {
            uniqueMenuItems.add(item.menu_item_id);
          }
          if (item.category_id) {
            uniqueCategories.add(item.category_id);
          }
        });
      }
    });

    setSummaryData({
      totalRevenue: totalRevenue,
      itemsSold: itemsSold,
      totalMenuItems: apiSummary?.total_menu_items || uniqueMenuItems.size,
      categories: apiSummary?.total_categories || uniqueCategories.size,
    });
  };

  // Load data on component mount and when filters change
  useEffect(() => {
    if (startDate && endDate) {
      fetchSalesData();
    }
  }, [startDate, endDate, orderType]);

  // Filter sales data based on search term
  const filteredSales = useMemo(() => {
    if (!salesData) return [];

    return salesData.filter((order) => {
      const invoiceNo = `INV-${order.id.toString().padStart(4, "0")}`;
      const paymentMethod = order.payment_method || "";

      return (
        invoiceNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        paymentMethod.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [salesData, searchTerm]);

  // Calculate displayed sales for current page
  const displayedSales = useMemo(() => {
    const startIndex = (currentPage - 1) * entriesPerPage;
    const endIndex = startIndex + entriesPerPage;
    return filteredSales.slice(startIndex, endIndex);
  }, [filteredSales, currentPage, entriesPerPage]);

  // Reset current page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, entriesPerPage]);

  // Quick date filters
  const setDateRange = (range) => {
    const today = new Date();
    let start, end;

    switch (range) {
      case "today":
        start = end = today.toISOString().split("T")[0];
        break;
      case "yesterday":
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        start = end = yesterday.toISOString().split("T")[0];
        break;
      case "last7days":
        const last7Days = new Date(today);
        last7Days.setDate(today.getDate() - 6);
        start = last7Days.toISOString().split("T")[0];
        end = today.toISOString().split("T")[0];
        break;
      case "thisMonth":
        start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split("T")[0];
        end = today.toISOString().split("T")[0];
        break;
      default:
        return;
    }

    setStartDate(start);
    setEndDate(end);
  };

  // Display invoice function (updated to show dialog first)
  const printInvoice = async (orderId) => {
    try {
      // Find the order data from salesData
      const order = salesData?.find((order) => order.id === orderId);
      if (order) {
        setViewDialog({ open: true, order: order });
      } else {
        setError("Order not found");
        console.error("Order not found for ID:", orderId);
      }
    } catch (error) {
      console.error("Error displaying invoice:", error);
      setError("Failed to display invoice");
    }
  };

  // Inline Cell wrapper for DataTable - defined inside component to access printInvoice
  const InvoiceNoCellWrapper = ({ row }) => (
    <InvoiceNoTableCell row={row} onInvoiceClick={printInvoice} />
  );

  InvoiceNoCellWrapper.propTypes = {
    row: PropTypes.shape({
      original: PropTypes.shape({
        id: PropTypes.number,
      }),
    }),
  };

  // Print system invoice (for internal records)
  const printSystemInvoice = (order) => {
    const invoiceWindow = window.open("", "_blank");
    const invoiceContent = generateSystemInvoiceContent(order, companySettings);

    invoiceWindow.document.write(invoiceContent);
    invoiceWindow.document.close();

    setTimeout(() => {
      invoiceWindow.print();
      invoiceWindow.close();
    }, 500);
  };

  // Generate system invoice content (for internal records)
  const generateSystemInvoiceContent = (order, companySettings) => {
    const orderDate = new Date(order.created_at).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const orderTime = new Date(order.created_at).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const items = order.items || [];

    // Calculate totals
    const subtotal = items.reduce((sum, item) => {
      return sum + parseFloat(item.price || 0) * parseInt(item.quantity || 1);
    }, 0);

    const vatAmount = parseFloat(order.vat_amount || 0);
    const discountAmount = parseFloat(order.discount_amount || order.discount || 0);
    const totalAmount = parseFloat(order.total_amount || 0);

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>System Invoice - INV-${order.id.toString().padStart(4, "0")}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; font-size: 14px; line-height: 1.4; color: #333; }
          .invoice-container { width: 210mm; margin: 20px auto; padding: 20px; background: white; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
          .company-name { font-size: 24px; font-weight: bold; color: #333; margin-bottom: 5px; }
          .company-details { font-size: 12px; color: #666; }
          .invoice-title { font-size: 20px; font-weight: bold; margin: 20px 0; text-align: center; }
          .order-details { display: flex; justify-content: space-between; margin-bottom: 30px; }
          .order-info, .customer-info { flex: 1; }
          .order-info { margin-right: 20px; }
          .detail-label { font-weight: bold; margin-top: 10px; }
          .detail-value { margin-left: 10px; }
          .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .items-table th, .items-table td { border: 1px solid #333; padding: 8px; text-align: left; }
          .items-table th { background-color: #f5f5f5; font-weight: bold; }
          .items-table .qty-col { text-align: center; width: 60px; }
          .items-table .price-col { text-align: right; width: 80px; }
          .items-table .total-col { text-align: right; width: 100px; }
          .summary { margin-top: 20px; }
          .summary-table { width: 50%; margin-left: auto; border-collapse: collapse; }
          .summary-table td { padding: 5px 10px; border-bottom: 1px solid #ddd; }
          .summary-table .label { text-align: right; font-weight: bold; }
          .summary-table .amount { text-align: right; width: 100px; }
          .total-row { border-top: 2px solid #333; font-weight: bold; font-size: 16px; }
          .payment-info { margin-top: 30px; padding: 15px; background-color: #f9f9f9; border-radius: 5px; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #666; border-top: 1px solid #ddd; padding-top: 20px; }
          @media print { 
            body { margin: 0; }
            .invoice-container { margin: 0; padding: 10mm; width: auto; }
          }
        </style>
      </head>
      <body>
        <div class="invoice-container">
          <div class="header">
            <div class="company-name">${companySettings.company_name || "Restaurant Name"}</div>
            <div class="company-details">
              ${companySettings.address || "Restaurant Address"}<br>
              ${companySettings.phone || "Phone Number"} | ${
      companySettings.email || "Email Address"
    }
            </div>
          </div>

          <div class="invoice-title">SYSTEM INVOICE</div>

          <div class="order-details">
            <div class="order-info">
              <div class="detail-label">Invoice No: INV-${order.id
                .toString()
                .padStart(4, "0")}</div>
              <div class="detail-label">Order No: ${order.id}</div>
              <div class="detail-label">Date: ${orderDate}</div>
              <div class="detail-label">Time: ${orderTime}</div>
              <div class="detail-label">
                ${order?.order_type === "takeaway" ? "Takeaway" : "Table"}: 
                ${
                  order?.order_type === "takeaway"
                    ? order?.takeaway_number || `Takeaway ${order?.takeaway_id}`
                    : order?.table_label || `Table ${order?.table_id}`
                }
              </div>
            </div>
            <div class="customer-info">
              <div class="detail-label">Customer:</div>
              <div class="detail-value">${order.customer_name || "Walk-in Customer"}</div>
              ${
                order.customer_phone
                  ? `<div class="detail-value">Phone: ${order.customer_phone}</div>`
                  : ""
              }
              <div class="detail-label">Status:</div>
              <div class="detail-value">${order.status || "Unknown"}</div>
              <div class="detail-label">Payment Method:</div>
              <div class="detail-value">${order.payment_method || "Cash"}</div>
            </div>
          </div>

          <table class="items-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th class="qty-col">Qty</th>
                <th class="price-col">Price</th>
                <th class="total-col">Total</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map(
                  (item, index) => `
                <tr>
                  <td>${item.menu_item_name || "Unknown Item"}</td>
                  <td>${item.category_name || "Unknown Category"}</td>
                  <td class="qty-col">${item.quantity || 1}</td>
                  <td class="price-col">NRS ${parseFloat(item.price || 0).toFixed(2)}</td>
                  <td class="total-col">NRS ${(
                    parseFloat(item.price || 0) * parseInt(item.quantity || 1)
                  ).toFixed(2)}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>

          <div class="summary">
            <table class="summary-table">
              <tr>
                <td class="label">Subtotal:</td>
                <td class="amount">NRS ${subtotal.toFixed(2)}</td>
              </tr>
              ${
                discountAmount > 0
                  ? `
                <tr>
                  <td class="label">Discount:</td>
                  <td class="amount">-NRS ${discountAmount.toFixed(2)}</td>
                </tr>
              `
                  : ""
              }
              ${
                vatAmount > 0
                  ? `
                <tr>
                  <td class="label">VAT:</td>
                  <td class="amount">NRS ${vatAmount.toFixed(2)}</td>
                </tr>
              `
                  : ""
              }
              <tr class="total-row">
                <td class="label">Total Amount:</td>
                <td class="amount">NRS ${totalAmount.toFixed(2)}</td>
              </tr>
            </table>
          </div>

          <div class="payment-info">
            <strong>Payment Information:</strong><br>
            Method: ${order.payment_method || "Cash"}<br>
            Status: ${order.status || "Unknown"}<br>
            ${
              order.created_at
                ? `Processed: ${new Date(order.created_at).toLocaleString("en-GB")}`
                : ""
            }
          </div>

          <div class="footer">
            <p>This is a system-generated invoice for internal records.</p>
            <p>Generated on: ${new Date().toLocaleString("en-GB")}</p>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  return (
    <DashboardLayout>
      <DashboardNavbar />
      <MDBox pt={6} pb={3}>
        <Grid container spacing={3}>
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
                  Sales Report
                </MDTypography>
              </MDBox>

              <MDBox pt={3} pb={2} px={2}>
                {/* Filters Container */}
                <Box sx={{ mb: 3, display: "flex", gap: 2, alignItems: "flex-start" }}>
                  {/* Date Range Filter - Takes more space */}
                  <Box sx={{ flex: 3, p: 2, border: "1px solid #e0e0e0", borderRadius: 1 }}>
                    <Typography variant="h6" gutterBottom>
                      Filter by Date Range
                    </Typography>

                    {/* Quick Date Buttons */}
                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
                      {[
                        { value: "today", label: "Today" },
                        { value: "yesterday", label: "Yesterday" },
                        { value: "last7days", label: "Last 7 Days" },
                        { value: "thisMonth", label: "This Month" },
                      ].map((option) => (
                        <Button
                          key={option.value}
                          variant="outlined"
                          onClick={() => setDateRange(option.value)}
                          size="small"
                          sx={{ textTransform: "none", color: "#22446eff" }}
                        >
                          {option.label}
                        </Button>
                      ))}
                      <Button
                        variant="outlined"
                        startIcon={loading ? <CircularProgress size={16} /> : <Refresh />}
                        onClick={fetchSalesData}
                        disabled={loading}
                        size="small"
                        sx={{ ml: 1, textTransform: "none", color: "#22446eff" }}
                      >
                        {loading ? "Loading..." : "Refresh"}
                      </Button>
                    </Box>

                    {/* Custom Date Range */}
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6} md={4}>
                        <TextField
                          fullWidth
                          type="date"
                          label="Start Date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          InputLabelProps={{ shrink: true }}
                          size="small"
                        />
                      </Grid>
                      <Grid item xs={12} sm={6} md={4}>
                        <TextField
                          fullWidth
                          type="date"
                          label="End Date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          InputLabelProps={{ shrink: true }}
                          size="small"
                        />
                      </Grid>
                    </Grid>
                  </Box>

                  {/* Order Type Filter - Smaller and on the right */}
                  <Box
                    sx={{
                      flex: 1,
                      p: 2,
                      border: "1px solid #e0e0e0",
                      borderRadius: 1,
                      minWidth: 200,
                    }}
                  >
                    <Typography variant="h6" gutterBottom sx={{ fontSize: "1rem" }}>
                      Order Type
                    </Typography>
                    <FormControl fullWidth size="small">
                      <Select
                        value={orderType}
                        onChange={(e) => setOrderType(e.target.value)}
                        displayEmpty
                      >
                        <MenuItem value="">
                          <em>All</em>
                        </MenuItem>
                        <MenuItem value="dine_in">Dine-in</MenuItem>
                        <MenuItem value="takeaway">Takeaway</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                </Box>

                {/* Summary Cards */}
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={6} sm={3} md={3}>
                    <Card sx={{ borderRadius: 1, boxShadow: 1 }}>
                      <MDBox p={1.5}>
                        <Typography variant="caption" color="textSecondary" display="block">
                          Total Revenue
                        </Typography>
                        <Typography variant="h6" fontWeight="bold" color="success.main">
                          NRS{" "}
                          {summaryData.totalRevenue.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </Typography>
                      </MDBox>
                    </Card>
                  </Grid>

                  <Grid item xs={6} sm={3} md={3}>
                    <Card sx={{ borderRadius: 1, boxShadow: 1 }}>
                      <MDBox p={1.5}>
                        <Typography variant="caption" color="textSecondary" display="block">
                          Items Sold
                        </Typography>
                        <Typography variant="h6" fontWeight="bold" color="info.main">
                          {summaryData.itemsSold.toLocaleString()}
                        </Typography>
                      </MDBox>
                    </Card>
                  </Grid>

                  <Grid item xs={6} sm={3} md={3}>
                    <Card sx={{ borderRadius: 1, boxShadow: 1 }}>
                      <MDBox p={1.5}>
                        <Typography variant="caption" color="textSecondary" display="block">
                          Total Menu Items
                        </Typography>
                        <Typography variant="h6" fontWeight="bold" color="warning.main">
                          {summaryData.totalMenuItems.toLocaleString()}
                        </Typography>
                      </MDBox>
                    </Card>
                  </Grid>

                  <Grid item xs={6} sm={3} md={3}>
                    <Card sx={{ borderRadius: 1, boxShadow: 1 }}>
                      <MDBox p={1.5}>
                        <Typography variant="caption" color="textSecondary" display="block">
                          Categories
                        </Typography>
                        <Typography variant="h6" fontWeight="bold" color="error.main">
                          {summaryData.categories.toLocaleString()}
                        </Typography>
                      </MDBox>
                    </Card>
                  </Grid>
                </Grid>

                {error && (
                  <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                  </Alert>
                )}

                {salesData && (
                  <>
                    {/* Simple Header - Left Aligned */}
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        mb: 2,
                        p: 1,
                      }}
                    >
                      {/* <Box>
                        <Typography
                          variant="h6"
                          sx={{ fontWeight: "bold", color: "#2c3e50", mb: 0.5 }}
                        >
                          Deskgoo Restaurant
                        </Typography>
                        <Typography variant="body2" sx={{ color: "#6c757d" }}>
                          Print Date: {new Date().toLocaleDateString("en-GB")}{" "}
                          {new Date().toLocaleTimeString("en-GB", {
                            hour12: false,
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </Typography>
                      </Box> */}
                    </Box>

                    {/* Search and Pagination Controls */}
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        mb: 2,
                        p: 2,
                        border: "1px solid #e0e0e0",
                        borderRadius: 1,
                        bgcolor: "#fafafa",
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Typography variant="body2">Display</Typography>
                        <FormControl size="small" sx={{ minWidth: 80 }}>
                          <Select
                            value={entriesPerPage}
                            onChange={(e) => setEntriesPerPage(e.target.value)}
                          >
                            <MenuItem value={10}>10</MenuItem>
                            <MenuItem value={25}>25</MenuItem>
                            <MenuItem value={50}>50</MenuItem>
                            <MenuItem value={100}>100</MenuItem>
                          </Select>
                        </FormControl>
                        <Typography variant="body2">records per page</Typography>
                      </Box>

                      <TextField
                        placeholder="Search by Invoice No or Payment Method..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        size="small"
                        sx={{ width: 300 }}
                      />
                    </Box>

                    {/* Sales Data Table */}
                    <DataTable
                      table={{
                        columns: [
                          {
                            Header: "Sale Date",
                            accessor: "created_at",
                            align: "left",
                            Cell: DateCell,
                          },
                          {
                            Header: "Invoice No",
                            accessor: "invoice_no",
                            align: "center",
                            Cell: InvoiceNoCellWrapper,
                          },
                          {
                            Header: "Payment Method",
                            accessor: "payment_method",
                            align: "center",
                            Cell: PaymentMethodCell,
                          },
                          {
                            Header: "Total Order",
                            accessor: "total_amount",
                            align: "center",
                            Cell: TotalOrderCell,
                          },
                          {
                            Header: "VAT/Tax",
                            accessor: "vat_amount",
                            align: "center",
                            Cell: VatCell,
                          },
                          {
                            Header: "Discount",
                            accessor: "discount",
                            align: "center",
                            Cell: DiscountCell,
                          },
                          {
                            Header: "Total Amount",
                            accessor: "final_amount",
                            align: "center",
                            Cell: TotalAmountCell,
                          },
                        ],
                        rows: displayedSales,
                      }}
                      isSorted={false}
                      showTotalEntries={false}
                      canSearch={false}
                      entriesPerPage={false}
                      pagination={{
                        variant: "gradient",
                        color: "info",
                        totalPages: Math.ceil(filteredSales.length / entriesPerPage),
                        currentPage: currentPage,
                        onPageChange: (page) => setCurrentPage(page),
                      }}
                      sx={{
                        "& .MuiTableRow-root": {
                          "&:hover": { backgroundColor: "#f5f5f5" },
                        },
                        "& .MuiTableCell-head": {
                          fontWeight: "bold",
                          backgroundColor: "#e0e0e0",
                          color: "#333",
                        },
                      }}
                    />

                    {/* Total Summary */}
                    {filteredSales.length > 0 && (
                      <MDBox mt={2} p={2} bgcolor="grey.100" borderRadius="lg">
                        <MDBox display="flex" justifyContent="space-between" alignItems="center">
                          <MDTypography variant="h6" fontWeight="bold">
                            Total Sales ({filteredSales.length} orders)
                          </MDTypography>
                          <MDTypography variant="h5" fontWeight="bold" color="success">
                            NRS{" "}
                            {filteredSales
                              .reduce((sum, order) => {
                                const total = parseFloat(order.total_amount || 0);
                                const discount = parseFloat(
                                  order.discount_amount || order.discount || 0
                                );
                                const vat = parseFloat(order.vat_amount || 0);
                                const finalAmount = total - discount + vat;
                                return sum + finalAmount;
                              }, 0)
                              .toFixed(2)}
                          </MDTypography>
                        </MDBox>
                      </MDBox>
                    )}
                  </>
                )}
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>

      {/* Invoice View Dialog */}
      <Dialog
        open={viewDialog.open}
        onClose={() => setViewDialog({ open: false, order: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <MDBox display="flex" justifyContent="space-between" alignItems="center">
            <MDTypography variant="h5" fontWeight="bold">
              {companySettings.company_name || "Deskgoo Consulting"}
            </MDTypography>
            <MDTypography variant="h6" color="info">
              SYSTEM INVOICE
            </MDTypography>
          </MDBox>
        </DialogTitle>
        <DialogContent>
          {viewDialog.order && (
            <MDBox>
              {/* Invoice Header */}
              <MDBox
                sx={{
                  borderBottom: 2,
                  borderColor: "grey.300",
                  pb: 2,
                  mb: 3,
                  bgcolor: "grey.50",
                  p: 2,
                  borderRadius: 1,
                }}
              >
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <MDTypography variant="body2" fontWeight="bold">
                      Invoice No: INV-{viewDialog.order.id.toString().padStart(4, "0")}
                    </MDTypography>
                    <MDTypography variant="body2" fontWeight="bold">
                      Order No: {viewDialog.order.id}
                    </MDTypography>
                  </Grid>
                  <Grid item xs={6}>
                    <MDTypography variant="body2" fontWeight="bold">
                      Date:{" "}
                      {new Date(viewDialog.order.created_at).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </MDTypography>
                    <MDTypography variant="body2" fontWeight="bold">
                      {viewDialog.order?.order_type === "takeaway" ? "Takeaway" : "Table"}:{" "}
                      {viewDialog.order?.order_type === "takeaway"
                        ? viewDialog.order?.takeaway_number ||
                          `Takeaway ${viewDialog.order?.takeaway_id}`
                        : viewDialog.order?.table_label || `Table ${viewDialog.order?.table_id}`}
                    </MDTypography>
                  </Grid>
                </Grid>
              </MDBox>

              {/* Items Section */}
              <MDBox mb={3}>
                <MDTypography variant="h6" fontWeight="bold" mb={2}>
                  Items:
                </MDTypography>

                {/* Items Table Header */}
                <Grid
                  container
                  spacing={1}
                  sx={{ bgcolor: "grey.100", p: 1, borderRadius: 1, mb: 1 }}
                >
                  <Grid item xs={5}>
                    <MDTypography variant="button" fontWeight="bold">
                      Item Name
                    </MDTypography>
                  </Grid>
                  <Grid item xs={2}>
                    <MDTypography variant="button" fontWeight="bold" textAlign="center">
                      Qty
                    </MDTypography>
                  </Grid>
                  <Grid item xs={2.5}>
                    <MDTypography variant="button" fontWeight="bold" textAlign="right">
                      Unit Price
                    </MDTypography>
                  </Grid>
                  <Grid item xs={2.5}>
                    <MDTypography variant="button" fontWeight="bold" textAlign="right">
                      Total
                    </MDTypography>
                  </Grid>
                </Grid>

                {/* Items Rows */}
                {viewDialog.order.items && viewDialog.order.items.length > 0 ? (
                  viewDialog.order.items.map((item, index) => (
                    <Grid
                      container
                      spacing={1}
                      key={index}
                      sx={{
                        p: 1,
                        borderBottom: 1,
                        borderColor: "grey.200",
                        "&:hover": { bgcolor: "grey.50" },
                      }}
                    >
                      <Grid item xs={5}>
                        <MDTypography variant="body2">
                          {item.menu_item_name || item.name || "Unknown Item"}
                        </MDTypography>
                      </Grid>
                      <Grid item xs={2}>
                        <MDTypography variant="body2" textAlign="center">
                          {item.quantity}
                        </MDTypography>
                      </Grid>
                      <Grid item xs={2.5}>
                        <MDTypography variant="body2" textAlign="right">
                          {parseFloat(item.unit_price || item.price || 0).toFixed(2)}
                        </MDTypography>
                      </Grid>
                      <Grid item xs={2.5}>
                        <MDTypography variant="body2" textAlign="right" fontWeight="medium">
                          {parseFloat(item.total_price || item.total || 0).toFixed(2)}
                        </MDTypography>
                      </Grid>
                    </Grid>
                  ))
                ) : (
                  <MDTypography variant="body2" textAlign="center" sx={{ py: 2 }}>
                    No items found
                  </MDTypography>
                )}
              </MDBox>

              {/* Summary Section */}
              <MDBox
                sx={{
                  borderTop: 2,
                  borderColor: "grey.300",
                  pt: 2,
                  bgcolor: "grey.50",
                  p: 2,
                  borderRadius: 1,
                }}
              >
                <MDTypography variant="h6" fontWeight="bold" mb={2}>
                  Summary:
                </MDTypography>

                <Grid container spacing={1}>
                  <Grid item xs={8}></Grid>
                  <Grid item xs={4}>
                    <MDBox display="flex" justifyContent="space-between" mb={1}>
                      <MDTypography variant="body2">Subtotal:</MDTypography>
                      <MDTypography variant="body2" fontWeight="medium">
                        {parseFloat(viewDialog.order.total_amount || 0).toFixed(2)}
                      </MDTypography>
                    </MDBox>

                    <MDBox display="flex" justifyContent="space-between" mb={1}>
                      <MDTypography variant="body2">Discount:</MDTypography>
                      <MDTypography variant="body2" color="error" fontWeight="medium">
                        {parseFloat(viewDialog.order.discount_amount || 0).toFixed(2)}
                      </MDTypography>
                    </MDBox>

                    <MDBox display="flex" justifyContent="space-between" mb={1}>
                      <MDTypography variant="body2">VAT (13%):</MDTypography>
                      <MDTypography variant="body2" fontWeight="medium">
                        {parseFloat(viewDialog.order.vat_amount || 0).toFixed(2)}
                      </MDTypography>
                    </MDBox>

                    <MDBox
                      display="flex"
                      justifyContent="space-between"
                      sx={{
                        borderTop: 1,
                        borderColor: "grey.400",
                        pt: 1,
                        mt: 1,
                      }}
                    >
                      <MDTypography variant="h6" fontWeight="bold">
                        Total Amount:
                      </MDTypography>
                      <MDTypography variant="h6" fontWeight="bold" color="success">
                        {(
                          parseFloat(viewDialog.order.total_amount || 0) -
                          parseFloat(viewDialog.order.discount_amount || 0) +
                          parseFloat(viewDialog.order.vat_amount || 0)
                        ).toFixed(2)}
                      </MDTypography>
                    </MDBox>
                  </Grid>
                </Grid>

                {/* Payment Details */}
                <MDBox mt={3}>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <MDTypography variant="body2">
                        <strong>Payment Method:</strong>{" "}
                        {viewDialog.order.payment_method || "Not Set"}
                      </MDTypography>
                      <MDTypography variant="body2">
                        <strong>Payment Status:</strong>{" "}
                        <MDBox
                          component="span"
                          px={1}
                          py={0.3}
                          borderRadius={1}
                          bgcolor={
                            (viewDialog.order.status === "paid" ||
                            viewDialog.order.status === "completed"
                              ? "success"
                              : viewDialog.order.status === "pending"
                              ? "warning"
                              : viewDialog.order.status === "cancelled"
                              ? "error"
                              : "grey") + ".light"
                          }
                          color={
                            (viewDialog.order.status === "paid" ||
                            viewDialog.order.status === "completed"
                              ? "success"
                              : viewDialog.order.status === "pending"
                              ? "warning"
                              : viewDialog.order.status === "cancelled"
                              ? "error"
                              : "grey") + ".main"
                          }
                          fontWeight="bold"
                          fontSize="0.75rem"
                        >
                          {viewDialog.order.status === "paid" ||
                          viewDialog.order.status === "completed"
                            ? "Paid"
                            : viewDialog.order.status === "pending"
                            ? "Pending"
                            : viewDialog.order.status === "cancelled"
                            ? "Cancelled"
                            : "Unknown"}
                        </MDBox>
                      </MDTypography>
                    </Grid>
                    <Grid item xs={6}>
                      <MDTypography variant="body2">
                        <strong>Order Status:</strong>{" "}
                        <MDBox
                          component="span"
                          px={1}
                          py={0.3}
                          borderRadius={1}
                          bgcolor={
                            (viewDialog.order.status === "paid" ||
                            viewDialog.order.status === "completed"
                              ? "success"
                              : viewDialog.order.status === "pending"
                              ? "warning"
                              : viewDialog.order.status === "cancelled"
                              ? "error"
                              : "grey") + ".light"
                          }
                          color={
                            (viewDialog.order.status === "paid" ||
                            viewDialog.order.status === "completed"
                              ? "success"
                              : viewDialog.order.status === "pending"
                              ? "warning"
                              : viewDialog.order.status === "cancelled"
                              ? "error"
                              : "grey") + ".main"
                          }
                          fontWeight="bold"
                          fontSize="0.75rem"
                        >
                          {viewDialog.order.status === "paid" ||
                          viewDialog.order.status === "completed"
                            ? "Completed"
                            : viewDialog.order.status === "pending"
                            ? "Pending"
                            : viewDialog.order.status === "cancelled"
                            ? "Cancelled"
                            : "Unknown"}
                        </MDBox>
                      </MDTypography>
                      {viewDialog.order.notes && (
                        <MDTypography variant="body2">
                          <strong>Remarks:</strong> {viewDialog.order.notes}
                        </MDTypography>
                      )}
                    </Grid>
                  </Grid>
                </MDBox>
              </MDBox>
            </MDBox>
          )}
        </DialogContent>
        <DialogActions>
          <MDButton onClick={() => setViewDialog({ open: false, order: null })}>Close</MDButton>
          <MDButton color="info" onClick={() => printSystemInvoice(viewDialog.order)}>
            <Print sx={{ mr: 1 }} />
            Print Invoice
          </MDButton>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

// PropTypes validation
SalesReport.propTypes = {};

export default SalesReport;
