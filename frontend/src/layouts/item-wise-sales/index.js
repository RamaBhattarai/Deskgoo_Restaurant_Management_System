import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";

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
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import DataTable from "examples/Tables/DataTable";

// @mui icons
import { Refresh, Assessment, Print } from "@mui/icons-material";

function ItemWiseSalesReport() {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [orderType, setOrderType] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Initialize dates to today
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setStartDate(today);
    setEndDate(today);
  }, []);

  // Fetch report data
  const fetchReportData = async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);
      if (orderType) params.append("order_type", orderType);
      if (categoryId) params.append("category_id", categoryId);

      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/reports/item-wise-sales?${params}`
      );

      if (response.data.success) {
        setReportData(response.data);
      } else {
        setError("Failed to fetch report data");
      }
    } catch (err) {
      setError("Failed to fetch report data");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount and when filters change
  useEffect(() => {
    if (startDate && endDate) {
      fetchReportData();
    }
  }, [startDate, endDate, orderType, categoryId]);

  // Items are now filtered on the backend for category, but we do client-side search
  const filteredItems = useMemo(() => {
    if (!reportData?.items) return [];

    let filtered = reportData.items;

    if (searchTerm) {
      filtered = filtered.filter((item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered;
  }, [reportData, searchTerm]);

  // Quick date filters
  const setDateRange = (range) => {
    const today = new Date();
    let start, end;

    switch (range) {
      case "today":
        start = end = today.toISOString().split("T")[0];
        break;
      case "week":
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        start = weekStart.toISOString().split("T")[0];
        end = today.toISOString().split("T")[0];
        break;
      case "month":
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        start = monthStart.toISOString().split("T")[0];
        end = today.toISOString().split("T")[0];
        break;
      default:
        return;
    }

    setStartDate(start);
    setEndDate(end);
  };

  // Print invoice function (same as order management)
  const printInvoice = async (order) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/orders/${order.id}/print-invoice`
      );

      if (response.ok) {
        const result = await response.json();

        if (result.success && result.invoice_html) {
          const invoiceWindow = window.open("", "_blank");
          invoiceWindow.document.write(result.invoice_html);
          invoiceWindow.document.close();

          setTimeout(() => {
            invoiceWindow.print();
            invoiceWindow.close();
          }, 500);
        } else {
          alert("No saved invoice found for this order");
        }
      } else {
        alert("Failed to retrieve invoice");
      }
    } catch (error) {
      console.error("Error printing invoice:", error);
      alert("Failed to print invoice");
    }
  };

  // Print functionality for the report
  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (amount) => {
    return `Rs. ${parseFloat(amount).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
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
                sx={{ bgcolor: "#f8f9fa", border: "1px solid #e9ecef" }}
                borderRadius="lg"
              >
                <MDTypography
                  variant="h6"
                  color="dark"
                  sx={{ display: "flex", alignItems: "center", gap: 1 }}
                >
                  <Assessment />
                  Item Wise Sales Report
                </MDTypography>
              </MDBox>{" "}
              <MDBox pt={3} pb={2} px={2}>
                {/* Date Range Filters */}
                <Box
                  sx={{
                    mb: 3,
                    p: 2,
                    border: "1px solid #e0e0e0",
                    borderRadius: 1,
                    bgcolor: "#fafafa",
                  }}
                >
                  <Typography
                    variant="h6"
                    gutterBottom
                    sx={{ color: "#171a1dff", fontWeight: "bold" }}
                  >
                    Quick Filters
                  </Typography>
                  <Box
                    sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center", mb: 2 }}
                  >
                    {[
                      { value: "today", label: "Today" },
                      { value: "week", label: "This Week" },
                      { value: "month", label: "This Month" },
                    ].map((option) => (
                      <Button
                        key={option.value}
                        variant={
                          (option.value === "today" &&
                            startDate === new Date().toISOString().split("T")[0] &&
                            endDate === new Date().toISOString().split("T")[0]) ||
                          (option.value === "week" &&
                            startDate ===
                              new Date(
                                new Date().setDate(new Date().getDate() - new Date().getDay())
                              )
                                .toISOString()
                                .split("T")[0]) ||
                          (option.value === "month" &&
                            startDate ===
                              new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                                .toISOString()
                                .split("T")[0])
                            ? "contained"
                            : "outlined"
                        }
                        onClick={() => setDateRange(option.value)}
                        size="small"
                        sx={{ textTransform: "none", color: "#101112ff" }}
                      >
                        {option.label}
                      </Button>
                    ))}
                    <Button
                      variant="outlined"
                      startIcon={loading ? <CircularProgress size={16} /> : <Refresh />}
                      onClick={fetchReportData}
                      disabled={loading}
                      size="small"
                      sx={{ ml: 1, textTransform: "none", color: "#101112ff" }}
                    >
                      {loading ? "Loading..." : "Refresh"}
                    </Button>
                  </Box>

                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} sm={6} md={2.4}>
                      <TextField
                        fullWidth
                        type="date"
                        label="Start Date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        size="small"
                        sx={{ ml: 1, textTransform: "none", color: "#101112ff" }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={2.4}>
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
                    <Grid item xs={12} sm={6} md={2.4}>
                      <FormControl fullWidth sx={{ "& .MuiInputBase-root": { height: 38 } }}>
                        <InputLabel>Order Type</InputLabel>
                        <Select
                          value={orderType}
                          label="Order Type"
                          onChange={(e) => setOrderType(e.target.value)}
                        >
                          <MenuItem value="">All Types</MenuItem>
                          <MenuItem value="dine_in">Dine-in</MenuItem>
                          <MenuItem value="takeaway">Takeaway</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2.4}>
                      <FormControl fullWidth sx={{ "& .MuiInputBase-root": { height: 38 } }}>
                        <InputLabel>Category</InputLabel>
                        <Select
                          value={categoryId}
                          label="Category"
                          onChange={(e) => setCategoryId(e.target.value)}
                        >
                          <MenuItem value="">All Categories</MenuItem>
                          {reportData?.categories?.map((category) => (
                            <MenuItem key={category.id} value={category.id}>
                              {category.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2.4}>
                      <TextField
                        fullWidth
                        label="Search Items"
                        placeholder="Search by item name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        size="small"
                        sx={{ "& .MuiInputBase-root": { height: 38 } }}
                      />
                    </Grid>
                  </Grid>
                </Box>

                {error && (
                  <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                  </Alert>
                )}

                {reportData && (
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
                      <Box>
                        <Button
                          variant="contained"
                          color="primary"
                          startIcon={<Print />}
                          onClick={handlePrint}
                          size="small"
                          sx={{ textTransform: "none", color: "#101112ff" }}
                        >
                          Print Report
                        </Button>
                      </Box>
                    </Box>

                    {/* Use DataTable like Menu Items */}
                    <DataTable
                      table={{
                        columns: [
                          {
                            Header: "Items Name",
                            accessor: "itemName",
                            width: "35%",
                            align: "left",
                          },
                          {
                            Header: "Category",
                            accessor: "category",
                            width: "20%",
                            align: "center",
                          },
                          {
                            Header: "Quantity",
                            accessor: "quantity",
                            width: "15%",
                            align: "center",
                          },
                          {
                            Header: "Total Amount",
                            accessor: "totalAmount",
                            width: "20%",
                            align: "center",
                          },
                        ],
                        rows: filteredItems.map((item) => ({
                          itemName: (
                            <MDBox lineHeight={1}>
                              <MDTypography display="block" variant="button" fontWeight="medium">
                                {item.name}
                              </MDTypography>
                              {/* <MDTypography variant="caption" color="text">
                                ID: {item.id}
                              </MDTypography> */}
                            </MDBox>
                          ),
                          category: (
                            <MDTypography variant="button" fontWeight="medium">
                              {item.category}
                            </MDTypography>
                          ),
                          quantity: (
                            <MDBox display="flex" justifyContent="center" alignItems="center">
                              <MDTypography variant="button" fontWeight="medium" color="info">
                                {item.qty_sold}
                              </MDTypography>
                            </MDBox>
                          ),
                          totalAmount: (
                            <MDBox display="flex" justifyContent="center" alignItems="center">
                              <MDTypography variant="button" fontWeight="medium" color="success">
                                {formatCurrency(item.total_sales)}
                              </MDTypography>
                            </MDBox>
                          ),
                        })),
                      }}
                      isSorted={false}
                      entriesPerPage={false}
                      showTotalEntries={false}
                      noEndBorder
                      canSearch={false}
                    />

                    {/* Total Row */}
                    {filteredItems.length > 0 && (
                      <MDBox mt={2} p={2} bgcolor="grey.100" borderRadius="lg">
                        <MDBox display="flex" justifyContent="space-between" alignItems="center">
                          <MDTypography variant="h6" fontWeight="bold">
                            Total Sale
                          </MDTypography>
                          <MDTypography variant="h5" fontWeight="bold" color="success">
                            {formatCurrency(
                              filteredItems.reduce((sum, item) => sum + item.total_sales, 0)
                            )}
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
    </DashboardLayout>
  );
}

export default ItemWiseSalesReport;
