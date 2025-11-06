import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import Avatar from "@mui/material/Avatar";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import TextField from "@mui/material/TextField";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import InputAdornment from "@mui/material/InputAdornment";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";

// @mui icons
import {
  BarChart,
  TrendingUp,
  CalendarToday,
  Refresh,
  Search,
  Category,
  ShoppingCart,
  Assessment,
  Star,
  EmojiEvents,
  LocalOffer,
} from "@mui/icons-material";

// Chart.js
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function ItemSalesReport() {
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dateRange, setDateRange] = useState("today");
  const [customDateOpen, setCustomDateOpen] = useState(false);
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 5;

  // Get date range based on selection
  const getDateRange = (range) => {
    const today = new Date();
    let startDate, endDate;

    switch (range) {
      case "today":
        startDate = endDate = today.toISOString().split("T")[0];
        break;
      case "last7days":
        // Last 7 days including today
        const last7Days = new Date(today);
        last7Days.setDate(today.getDate() - 6);
        startDate = last7Days.toISOString().split("T")[0];
        endDate = today.toISOString().split("T")[0];
        break;
      case "month":
        // Start from first day of current month
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        startDate = firstDay.toISOString().split("T")[0];

        // End should be last day of month or today if we're still in the month
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        endDate =
          lastDay > today ? today.toISOString().split("T")[0] : lastDay.toISOString().split("T")[0];
        break;
      case "custom":
        startDate = customStartDate;
        endDate = customEndDate;
        break;
      default:
        startDate = endDate = today.toISOString().split("T")[0];
    }

    return { start_date: startDate, end_date: endDate };
  };

  const fetchReport = async (range = dateRange) => {
    setLoading(true);
    setError("");
    try {
      const dates = getDateRange(range);

      const response = await axios.get(`${process.env.REACT_APP_API_URL}/reports/item-sales`, {
        params: dates,
      });

      if (response.data.success) {
        setReportData(response.data);
      } else {
        setError("Failed to fetch report data");
      }
    } catch (err) {
      setError("Error fetching report: " + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  // Filtered and paginated items for search
  const filteredItems = useMemo(() => {
    if (!reportData?.items) return [];
    return reportData.items.filter((item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [reportData, searchTerm]);

  const paginatedItems = useMemo(() => {
    const startIndex = currentPage * itemsPerPage;
    return filteredItems.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredItems, currentPage]);

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  const handleDateRangeChange = (range) => {
    setDateRange(range);
    if (range === "custom") {
      setCustomDateOpen(true);
    } else {
      fetchReport(range);
    }
  };

  const handleCustomDateSubmit = () => {
    if (!customStartDate || !customEndDate) {
      setError("Please select both start and end dates");
      return;
    }
    if (new Date(customStartDate) > new Date(customEndDate)) {
      setError("Start date cannot be after end date");
      return;
    }
    setCustomDateOpen(false);
    fetchReport("custom");
  };

  const getDateRangeLabel = () => {
    if (!reportData?.date_range) return "";
    const { start, end } = reportData.date_range;
    if (start === end) {
      return `Date: ${new Date(start).toLocaleDateString()}`;
    }
    return `Period: ${new Date(start).toLocaleDateString()} - ${new Date(
      end
    ).toLocaleDateString()}`;
  };

  const formatCurrency = (amount) => {
    return `NRS ${parseFloat(amount).toLocaleString("en-US", {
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
                  Sales Report
                </MDTypography>
              </MDBox>

              <MDBox pt={3} pb={2} px={2}>
                {/* Date Range Filters */}
                <Box sx={{ mb: 3, p: 2, border: "1px solid #e0e0e0", borderRadius: 1 }}>
                  <Typography variant="h6" gutterBottom>
                    Date Range
                  </Typography>
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
                    {[
                      { value: "today", label: "Today" },
                      { value: "last7days", label: "Last 7 Days" },
                      { value: "month", label: "This Month" },
                      { value: "custom", label: "Custom Range" },
                    ].map((option) => (
                      <Button
                        key={option.value}
                        variant={dateRange === option.value ? "contained" : "outlined"}
                        onClick={() => handleDateRangeChange(option.value)}
                        size="small"
                        sx={{ textTransform: "none" }}
                      >
                        {option.label}
                      </Button>
                    ))}
                    <Button
                      variant="outlined"
                      startIcon={loading ? <CircularProgress size={16} /> : <Refresh />}
                      onClick={() => fetchReport()}
                      disabled={loading}
                      size="small"
                      sx={{ ml: 1, textTransform: "none" }}
                    >
                      {loading ? "Loading..." : "Refresh"}
                    </Button>
                  </Box>
                  {reportData && (
                    <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                      {getDateRangeLabel()}
                    </Typography>
                  )}
                </Box>

                {error && (
                  <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                  </Alert>
                )}

                {reportData && (
                  <>
                    {/* Summary Cards */}
                    <Grid container spacing={2} sx={{ mb: 3 }}>
                      <Grid item xs={12} sm={6} md={3}>
                        <Card sx={{ border: "1px solid #e0e0e0", bgcolor: "#f0f8ff" }}>
                          <CardContent sx={{ textAlign: "center" }}>
                            <Typography variant="body2" color="textSecondary">
                              Total Revenue
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: "bold", color: "#2c3e50" }}>
                              {formatCurrency(reportData.summary.total_revenue)}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <Card sx={{ border: "1px solid #e0e0e0", bgcolor: "#f0fff0" }}>
                          <CardContent sx={{ textAlign: "center" }}>
                            <Typography variant="body2" color="textSecondary">
                              Items Sold
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: "bold", color: "#2c3e50" }}>
                              {reportData.summary.items_sold}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <Card sx={{ border: "1px solid #e0e0e0", bgcolor: "#f0f8ff" }}>
                          <CardContent sx={{ textAlign: "center" }}>
                            <Typography variant="body2" color="textSecondary">
                              Total Menu Items
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: "bold", color: "#2c3e50" }}>
                              {reportData.summary.total_items}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                      <Grid item xs={12} sm={6} md={3}>
                        <Card sx={{ border: "1px solid #e0e0e0", bgcolor: "#fff8f0" }}>
                          <CardContent sx={{ textAlign: "center" }}>
                            <Typography variant="body2" color="textSecondary">
                              Categories
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: "bold", color: "#2c3e50" }}>
                              {reportData.summary.total_categories}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    </Grid>

                    {/* Top 5 Selling Items Section */}
                    <Card sx={{ mb: 3, border: "1px solid #e0e0e0", bgcolor: "#fafafa" }}>
                      <CardContent>
                        <Typography
                          variant="h6"
                          sx={{ mb: 2, color: "#495057", fontWeight: "bold" }}
                        >
                          Top 5 Selling Items
                        </Typography>
                        {reportData.top_items.length > 0 ? (
                          <Grid container spacing={2}>
                            {reportData.top_items.map((item, index) => (
                              <Grid item xs={12} sm={6} md={4} lg={2.4} key={item.id}>
                                <Card
                                  sx={{
                                    p: 2,
                                    textAlign: "center",
                                    border: "1px solid #e0e0e0",
                                    bgcolor: index === 0 ? "#fff3cd" : "background.paper",
                                    "&:hover": {
                                      bgcolor: index === 0 ? "#ffeaa7" : "#f8f9fa",
                                      transition: "0.2s",
                                    },
                                  }}
                                >
                                  <Avatar
                                    src={item.image}
                                    sx={{
                                      width: 50,
                                      height: 50,
                                      mx: "auto",
                                      mb: 1,
                                      bgcolor: "#6c757d",
                                    }}
                                  >
                                    {item.name.charAt(0)}
                                  </Avatar>
                                  <Typography
                                    variant="subtitle1"
                                    sx={{ mb: 1, fontWeight: "bold", color: "#495057" }}
                                  >
                                    {item.name}
                                  </Typography>
                                  <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                                    {item.quantity_sold} sold
                                  </Typography>
                                  <Typography
                                    variant="h6"
                                    sx={{ color: "#007bff", fontWeight: "bold" }}
                                  >
                                    {formatCurrency(item.total_revenue)}
                                  </Typography>
                                </Card>
                              </Grid>
                            ))}
                          </Grid>
                        ) : (
                          <Typography color="textSecondary" sx={{ textAlign: "center", py: 4 }}>
                            No sales data available
                          </Typography>
                        )}
                      </CardContent>
                    </Card>

                    {/* Category-wise Total Sales Section */}
                    <Card sx={{ mb: 3, border: "1px solid #e0e0e0", bgcolor: "#fafafa" }}>
                      <CardContent>
                        <Typography
                          variant="h6"
                          sx={{ mb: 2, color: "#495057", fontWeight: "bold" }}
                        >
                          Category-wise Total Sales
                        </Typography>
                        <Grid container spacing={2}>
                          {reportData.categories?.map((category) => (
                            <Grid item xs={12} sm={6} md={4} lg={3} key={category.id}>
                              <Card
                                sx={{
                                  p: 2,
                                  textAlign: "center",
                                  border: "1px solid #e0e0e0",
                                  bgcolor: "background.paper",
                                  "&:hover": { bgcolor: "#f8f9fa", transition: "0.2s" },
                                }}
                              >
                                <Typography
                                  variant="subtitle1"
                                  sx={{ mb: 1, fontWeight: "bold", color: "#495057" }}
                                >
                                  {category.name}
                                </Typography>
                                <Typography variant="body2" color="textSecondary" sx={{ mb: 0.5 }}>
                                  {category.items_with_sales} items sold
                                </Typography>
                                <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                                  {category.total_quantity} total quantity
                                </Typography>
                                <Typography
                                  variant="h6"
                                  sx={{ color: "#28a745", fontWeight: "bold" }}
                                >
                                  {formatCurrency(category.total_revenue)}
                                </Typography>
                              </Card>
                            </Grid>
                          ))}
                        </Grid>
                      </CardContent>
                    </Card>

                    {/* Item-wise Sales with Search */}
                    <Card sx={{ border: "1px solid #e0e0e0", bgcolor: "#fafafa" }}>
                      <CardContent>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            mb: 2,
                          }}
                        >
                          <Typography variant="h6" sx={{ color: "#495057", fontWeight: "bold" }}>
                            Item-wise Sales
                          </Typography>
                          <TextField
                            placeholder="Search items..."
                            value={searchTerm}
                            onChange={(e) => {
                              setSearchTerm(e.target.value);
                              setCurrentPage(0);
                            }}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <Search />
                                </InputAdornment>
                              ),
                            }}
                            size="small"
                            sx={{ width: 300 }}
                          />
                        </Box>

                        <TableContainer component={Paper} sx={{ border: "1px solid #e0e0e0" }}>
                          <Table>
                            <TableHead>
                              <TableRow sx={{ bgcolor: "#e9ecef" }}>
                                <TableCell sx={{ color: "#495057", fontWeight: "bold" }}>
                                  <strong>Item</strong>
                                </TableCell>
                                <TableCell
                                  align="right"
                                  sx={{ color: "#495057", fontWeight: "bold" }}
                                >
                                  <strong>Quantity Sold</strong>
                                </TableCell>
                                <TableCell
                                  align="right"
                                  sx={{ color: "#495057", fontWeight: "bold" }}
                                >
                                  <strong>Total Revenue</strong>
                                </TableCell>
                                <TableCell
                                  align="right"
                                  sx={{ color: "#495057", fontWeight: "bold" }}
                                >
                                  <strong>Avg Price</strong>
                                </TableCell>
                                <TableCell
                                  align="center"
                                  sx={{ color: "#495057", fontWeight: "bold" }}
                                >
                                  <strong>Status</strong>
                                </TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {paginatedItems.map((item) => (
                                <TableRow
                                  key={item.id}
                                  hover
                                  sx={{ "&:hover": { bgcolor: "#f8f9fa" } }}
                                >
                                  <TableCell>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                      <Avatar src={item.image} sx={{ width: 35, height: 35 }}>
                                        {item.name.charAt(0)}
                                      </Avatar>
                                      <Typography sx={{ fontWeight: "medium", color: "#495057" }}>
                                        {item.name}
                                      </Typography>
                                    </Box>
                                  </TableCell>
                                  <TableCell align="right">
                                    <Typography
                                      variant="body1"
                                      sx={{ fontWeight: "medium", color: "#28a745" }}
                                    >
                                      {item.quantity_sold}
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="right">
                                    <Typography
                                      variant="body1"
                                      sx={{ fontWeight: "medium", color: "#007bff" }}
                                    >
                                      {formatCurrency(item.total_revenue)}
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="right">
                                    <Typography variant="body1" sx={{ color: "#6c757d" }}>
                                      {formatCurrency(item.avg_price)}
                                    </Typography>
                                  </TableCell>
                                  <TableCell align="center">
                                    <Chip
                                      label={item.has_sales ? "Active" : "No Sales"}
                                      color={item.has_sales ? "success" : "default"}
                                      size="small"
                                      variant="outlined"
                                    />
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>

                        {/* Pagination */}
                        {totalPages > 1 && (
                          <Box sx={{ display: "flex", justifyContent: "center", gap: 1, mt: 2 }}>
                            <Button
                              variant="outlined"
                              disabled={currentPage === 0}
                              onClick={() => setCurrentPage((prev) => prev - 1)}
                              size="small"
                            >
                              Previous
                            </Button>
                            <Typography sx={{ alignSelf: "center", mx: 2 }}>
                              Page {currentPage + 1} of {totalPages} ({filteredItems.length} items)
                            </Typography>
                            <Button
                              variant="outlined"
                              disabled={currentPage >= totalPages - 1}
                              onClick={() => setCurrentPage((prev) => prev + 1)}
                              size="small"
                            >
                              Next
                            </Button>
                          </Box>
                        )}

                        {filteredItems.length === 0 && searchTerm && (
                          <Typography color="textSecondary" sx={{ textAlign: "center", py: 4 }}>
                            No items found matching &quot;{searchTerm}&quot;
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  </>
                )}
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>

      {/* Custom Date Range Dialog */}
      <Dialog open={customDateOpen} onClose={() => setCustomDateOpen(false)}>
        <DialogTitle>Select Custom Date Range</DialogTitle>
        <DialogContent>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              mt: 1,
            }}
          >
            <TextField
              label="Start Date"
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            <TextField
              label="End Date"
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCustomDateOpen(false)}>Cancel</Button>
          <Button onClick={handleCustomDateSubmit} variant="contained">
            Apply
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default ItemSalesReport;
