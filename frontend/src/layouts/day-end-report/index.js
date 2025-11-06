import { useState, useEffect } from "react";

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import TextField from "@mui/material/TextField";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import InputAdornment from "@mui/material/InputAdornment";
import Divider from "@mui/material/Divider";
import Icon from "@mui/material/Icon";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import MDBadge from "components/MDBadge";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";

// API Base URL
const API_BASE = `${process.env.REACT_APP_API_URL}`;

function DayEndReport() {
  const [reportData, setReportData] = useState({
    totalSales: 0,
    totalOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    pendingOrders: 0,
    paymentBreakdown: {
      cash: 0,
      card: 0,
      online: 0,
    },
  });

  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedOrderType, setSelectedOrderType] = useState("all"); // New filter state
  const [reportDialog, setReportDialog] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Snackbar helper
  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  // Fetch day end report data
  const fetchReportData = async (date = selectedDate, orderType = selectedOrderType) => {
    try {
      setLoading(true);

      // Build API URL with filters
      let apiUrl = `${API_BASE}/orders/day-report?date=${date}`;
      if (orderType !== "all") {
        apiUrl += `&order_type=${orderType}`;
      }

      // Fetch orders for the selected date and order type
      const response = await fetch(apiUrl);

      if (response.ok) {
        const data = await response.json();
        setReportData({
          totalSales: data.total_sales || 0,
          totalOrders: data.total_orders || 0,
          completedOrders: data.completed_orders || 0,
          cancelledOrders: data.cancelled_orders || 0,
          pendingOrders: data.pending_orders || 0,
          paymentBreakdown: data.payment_breakdown || {
            cash: 0,
            card: 0,
            online: 0,
          },
        });
      } else {
        console.error("Failed to fetch report data");
        showSnackbar("Failed to fetch report data", "error");
      }
    } catch (error) {
      console.error("Error fetching report data:", error);
      showSnackbar("Network error: Failed to fetch report data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [selectedDate, selectedOrderType]); // Also refetch when order type changes

  // Calculate total collected from payment breakdown
  const getTotalCollected = () => {
    if (!reportData.paymentBreakdown) return 0;
    return Object.values(reportData.paymentBreakdown).reduce(
      (sum, amount) => sum + (parseFloat(amount) || 0),
      0
    );
  };

  // Calculate difference between sales and collection (should be 0 for automatic tracking)
  const getDifference = () => {
    return (reportData.totalSales || 0) - getTotalCollected();
  };

  // Generate and print report
  const generateReport = () => {
    const reportWindow = window.open("", "_blank");
    const reportContent = generateReportContent();

    reportWindow.document.write(reportContent);
    reportWindow.document.close();

    // Auto print after a small delay
    setTimeout(() => {
      reportWindow.print();
      reportWindow.close();
    }, 500);

    setReportDialog(false);
    showSnackbar("Day-end report generated successfully!", "success");
  };

  // Generate report content
  const generateReportContent = () => {
    const currentDateTime = new Date().toLocaleString();
    const reportDate = new Date(selectedDate).toLocaleDateString();

    // Get order type display name
    const getOrderTypeDisplay = (type) => {
      switch (type) {
        case "all":
          return "All Orders";
        case "dine_in":
          return "Table Orders";
        case "takeaway":
          return "Takeaway Orders";
        case "home_delivery":
          return "Home Delivery";
        default:
          return "All Orders";
      }
    };

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Day-End Report - ${reportDate}</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            font-size: 14px; 
            margin: 0; 
            padding: 20px; 
            line-height: 1.6;
          }
          .header { 
            text-align: center; 
            border-bottom: 3px solid #333; 
            padding-bottom: 15px; 
            margin-bottom: 25px; 
          }
          .section { 
            margin-bottom: 25px; 
            padding: 15px;
            border: 1px solid #ddd;
            border-radius: 5px;
          }
          .section h3 {
            margin-top: 0;
            color: #333;
            border-bottom: 1px solid #eee;
            padding-bottom: 10px;
          }
          .stats-grid { 
            display: grid; 
            grid-template-columns: 1fr 1fr; 
            gap: 15px; 
            margin-bottom: 20px; 
          }
          .stat-item { 
            display: flex; 
            justify-content: space-between; 
            padding: 8px 0;
            border-bottom: 1px dotted #ccc;
          }
          .stat-label { font-weight: bold; }
          .stat-value { color: #2196F3; font-weight: bold; }
          .payment-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 10px;
          }
          .payment-table th, .payment-table td { 
            border: 1px solid #ddd; 
            padding: 10px; 
            text-align: left; 
          }
          .payment-table th { 
            background-color: #f5f5f5; 
            font-weight: bold;
          }
          .total-row { 
            background-color: #e3f2fd; 
            font-weight: bold; 
          }
          .difference { 
            font-size: 18px; 
            font-weight: bold; 
            text-align: center; 
            padding: 15px;
            margin: 20px 0;
            border: 2px solid #4CAF50;
            border-radius: 5px;
            background-color: #f1f8e9;
          }
          .footer { 
            margin-top: 30px; 
            text-align: center; 
            border-top: 1px solid #ccc; 
            padding-top: 15px;
            color: #666;
          }
          .signature-section {
            margin-top: 40px;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 50px;
          }
          .signature-box {
            text-align: center;
            border-top: 1px solid #333;
            padding-top: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>DAY-END REPORT</h1>
          <h2>Date: ${reportDate}</h2>
          <h3>Filter: ${getOrderTypeDisplay(selectedOrderType)}</h3>
          <p>Generated on: ${currentDateTime}</p>
        </div>

        <div class="section">
          <h3>📊 Sales Summary</h3>
          <div class="stats-grid">
            <div class="stat-item">
              <span class="stat-label">Total Sales:</span>
              <span class="stat-value">NRS ${(reportData.totalSales || 0).toFixed(2)}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Total Orders:</span>
              <span class="stat-value">${reportData.totalOrders}</span>
            </div>
          </div>
        </div>

        <div class="section">
          <h3>💰 Payment Collection</h3>
          <table class="payment-table">
            <thead>
              <tr>
                <th>Payment Method</th>
                <th>Amount Collected</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Cash</td>
                <td>NRS ${(reportData.paymentBreakdown.cash || 0).toFixed(2)}</td>
              </tr>
              <tr>
                <td>Online</td>
                <td>NRS ${(reportData.paymentBreakdown.online || 0).toFixed(2)}</td>
              </tr>
              <tr>
                <td>Card</td>
                <td>NRS ${(reportData.paymentBreakdown.card || 0).toFixed(2)}</td>
              </tr>
              <tr class="total-row">
                <td><strong>Total Sales</strong></td>
                <td><strong>NRS ${getTotalCollected().toFixed(2)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>*** End of Day Report ***</p>
          
        </div>
      </body>
      </html>
    `;
  };

  return (
    <DashboardLayout>
      <DashboardNavbar />
      <MDBox py={3}>
        {/* Header */}
        <MDBox mb={3}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={6}>
              <MDTypography variant="h4" fontWeight="medium">
                Day-End Report
              </MDTypography>
              <MDTypography variant="body2" color="text">
                Generate comprehensive daily sales and collection reports
              </MDTypography>
            </Grid>
            <Grid item xs={12} md={6}>
              <MDBox display="flex" justifyContent="flex-end" alignItems="center" spacing={2}>
                <FormControl sx={{ minWidth: 220, mr: 2 }}>
                  <InputLabel sx={{ fontWeight: "bold", fontSize: "0.9rem" }}>
                    Order Type
                  </InputLabel>
                  <Select
                    value={selectedOrderType}
                    onChange={(e) => setSelectedOrderType(e.target.value)}
                    label="Order Type"
                    sx={{
                      fontSize: "0.9rem",
                      fontWeight: "medium",
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderWidth: "2px",
                      },
                    }}
                  >
                    <MenuItem value="all" sx={{ fontSize: "0.9rem" }}>
                      All Orders
                    </MenuItem>
                    <MenuItem value="dine_in" sx={{ fontSize: "0.9rem" }}>
                      Table Orders
                    </MenuItem>
                    <MenuItem value="takeaway" sx={{ fontSize: "0.9rem" }}>
                      Takeaway Orders
                    </MenuItem>
                    <MenuItem value="home_delivery" sx={{ fontSize: "0.9rem" }}>
                      Home Delivery
                    </MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  type="date"
                  label="Select Date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ mr: 2 }}
                />
                <MDButton
                  variant="gradient"
                  color="info"
                  onClick={() => fetchReportData()}
                  disabled={loading}
                >
                  <Icon sx={{ mr: 1 }}>refresh</Icon>
                  Refresh
                </MDButton>
              </MDBox>
            </Grid>
          </Grid>
        </MDBox>

        {/* Payment Collection Summary */}
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Card>
              <MDBox p={3}>
                <MDBox display="flex" alignItems="center" mb={3}>
                  <Icon color="primary" sx={{ mr: 2 }}>
                    payments
                  </Icon>
                  <MDTypography variant="h6">Payment Collection Summary</MDTypography>
                  <MDBadge
                    badgeContent="Auto-Calculated"
                    color="success"
                    variant="contained"
                    size="sm"
                    sx={{ ml: 2 }}
                  />
                  <MDBadge
                    badgeContent={`Report Date: ${new Date(selectedDate).toLocaleDateString()}`}
                    color="info"
                    variant="contained"
                    size="sm"
                    sx={{ ml: 1 }}
                  />
                </MDBox>

                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Card sx={{ p: 2, bgcolor: "grey.100" }}>
                      <MDBox display="flex" alignItems="center" mb={1}>
                        <Icon color="success" sx={{ mr: 1 }}>
                          payments
                        </Icon>
                        <MDTypography variant="button" fontWeight="medium">
                          Cash Payments
                        </MDTypography>
                      </MDBox>
                      <MDTypography variant="h4" color="success" fontWeight="bold">
                        NRS {(reportData.paymentBreakdown.cash || 0).toFixed(2)}
                      </MDTypography>
                    </Card>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Card sx={{ p: 2, bgcolor: "grey.100" }}>
                      <MDBox display="flex" alignItems="center" mb={1}>
                        <Icon color="info" sx={{ mr: 1 }}>
                          smartphone
                        </Icon>
                        <MDTypography variant="button" fontWeight="medium">
                          Online Payments
                        </MDTypography>
                      </MDBox>
                      <MDTypography variant="h4" color="info" fontWeight="bold">
                        NRS {(reportData.paymentBreakdown.online || 0).toFixed(2)}
                      </MDTypography>
                    </Card>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Card sx={{ p: 2, bgcolor: "grey.100" }}>
                      <MDBox display="flex" alignItems="center" mb={1}>
                        <Icon color="warning" sx={{ mr: 1 }}>
                          credit_card
                        </Icon>
                        <MDTypography variant="button" fontWeight="medium">
                          Card Payments
                        </MDTypography>
                      </MDBox>
                      <MDTypography variant="h4" color="warning" fontWeight="bold">
                        NRS {(reportData.paymentBreakdown.card || 0).toFixed(2)}
                      </MDTypography>
                    </Card>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <MDBox display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <MDTypography variant="h6">Total Collected:</MDTypography>
                  <MDTypography variant="h5" color="success" fontWeight="bold">
                    NRS {getTotalCollected().toFixed(2)}
                  </MDTypography>
                </MDBox>

                <MDBox display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                  <MDTypography variant="h6">Expected Sales:</MDTypography>
                  <MDTypography variant="h5" color="info" fontWeight="bold">
                    NRS {(reportData.totalSales || 0).toFixed(2)}
                  </MDTypography>
                </MDBox>

                <MDBox
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  p={2}
                  bgcolor={getDifference() >= 0 ? "success.light" : "error.light"}
                  borderRadius="lg"
                  mb={3}
                >
                  <MDTypography variant="h6" color="white">
                    Difference:
                  </MDTypography>
                  <MDTypography variant="h5" color="white" fontWeight="bold">
                    NRS {getDifference().toFixed(2)} {getDifference() >= 0 ? "(Over)" : "(Short)"}
                  </MDTypography>
                </MDBox>

                <MDButton
                  variant="gradient"
                  color="success"
                  fullWidth
                  size="large"
                  onClick={() => setReportDialog(true)}
                >
                  <Icon sx={{ mr: 1 }}>print</Icon>
                  Generate Day-End Report
                </MDButton>
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>

      {/* Report Confirmation Dialog */}
      <Dialog open={reportDialog} onClose={() => setReportDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <MDBox display="flex" alignItems="center">
            <Icon color="success" sx={{ mr: 1 }}>
              print
            </Icon>
            Generate Day-End Report
          </MDBox>
        </DialogTitle>
        <DialogContent>
          <MDBox mb={2}>
            <MDTypography variant="body1" mb={2}>
              Are you sure you want to generate the day-end report for{" "}
              <strong>{new Date(selectedDate).toLocaleDateString()}</strong>?
            </MDTypography>

            <MDBox bgcolor="grey.100" p={2} borderRadius="lg">
              <MDTypography variant="body2" mb={1}>
                <strong>Report Summary:</strong>
              </MDTypography>
              <MDTypography variant="caption" component="div">
                • Total Sales: NRS {(reportData.totalSales || 0).toFixed(2)}
              </MDTypography>
              <MDTypography variant="caption" component="div">
                • Total Collected: NRS {getTotalCollected().toFixed(2)}
              </MDTypography>
              <MDTypography variant="caption" component="div">
                • Difference: NRS {getDifference().toFixed(2)}{" "}
                {getDifference() >= 0 ? "(Over)" : "(Short)"}
              </MDTypography>
            </MDBox>
          </MDBox>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={() => setReportDialog(false)} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={generateReport} color="success" variant="gradient">
            <Icon sx={{ mr: 1 }}>print</Icon>
            Generate & Print
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      <Footer />
    </DashboardLayout>
  );
}

export default DayEndReport;
