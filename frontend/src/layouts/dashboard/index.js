import { useState, useEffect } from "react";

// @mui material components
import Grid from "@mui/material/Grid";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";
import ReportsBarChart from "examples/Charts/BarCharts/ReportsBarChart";
import ReportsLineChart from "examples/Charts/LineCharts/ReportsLineChart";
import ComplexStatisticsCard from "examples/Cards/StatisticsCards/ComplexStatisticsCard";

// Data
import reportsBarChartData from "layouts/dashboard/data/reportsBarChartData";
import reportsLineChartData from "layouts/dashboard/data/reportsLineChartData";

// Dashboard components
import Areas from "layouts/dashboard/components/Areas";
import Takeaways from "layouts/dashboard/components/Takeaways";

// Data Context
import { useData } from "context/DataContext";

// Loading components
import { SkeletonStats } from "components/SkeletonLoader";

function Dashboard() {
  // Use shared data from context
  const { data, loading } = useData();

  // Debug log for entire data object and loading state
  console.log("[DASHBOARD] Full data from context:", data);
  console.log("[DASHBOARD] Loading state:", loading);

  // Force fetch data on component mount to ensure fresh data
  useEffect(() => {
    // This ensures data is fetched when dashboard loads
    console.log("[DASHBOARD] Component mounted, data:", data);
  }, [data]);

  return (
    <DashboardLayout>
      <DashboardNavbar />
      <MDBox py={3}>
        {/* Statistics section commented out as per client request - can be reused later */}
        {/*
        {loading.todayStats || !data.todayStats ? (
          <SkeletonStats />
        ) : (
          <Grid container spacing={3}>
            <Grid item xs={12} md={6} lg={3}>
              <MDBox mb={1.5}>
                <ComplexStatisticsCard
                  color="success"
                  icon="attach_money"
                  title="Today's Sales"
                  count={`NRS ${data.todayStats.totalSales.toFixed(2)}`}
                  percentage={{
                    color: 'success',
                    amount: `${data.todayStats.completedOrders}`,
                    label: 'completed orders',
                  }}
                />
              </MDBox>
            </Grid>
            <Grid item xs={12} md={6} lg={3}>
              <MDBox mb={1.5}>
                <ComplexStatisticsCard
                  color="info"
                  icon="receipt_long"
                  title="Today's Orders"
                  count={data.todayStats.totalOrders}
                  percentage={{
                    color: data.todayStats.pendingOrders > 0 ? 'warning' : 'success',
                    amount: `${data.todayStats.pendingOrders}`,
                    label: 'pending orders',
                  }}
                />
              </MDBox>
            </Grid>
            <Grid item xs={12} md={6} lg={3}>
              <MDBox mb={1.5}>
                <ComplexStatisticsCard
                  color="primary"
                  icon="check_circle"
                  title="Success Rate"
                  count={`${data.todayStats.successRate}%`}
                  percentage={{
                    color: 'success',
                    amount: `${data.todayStats.completedOrders}`,
                    label: 'completed',
                  }}
                />
              </MDBox>
            </Grid>
            <Grid item xs={12} md={6} lg={3}>
              <MDBox mb={1.5}>
                <ComplexStatisticsCard
                  color="dark"
                  icon="cancel"
                  title="Cancelled Orders"
                  count={data.todayStats.cancelledOrders}
                  percentage={{
                    color: data.todayStats.cancelledOrders > 0 ? 'error' : 'success',
                    amount: `${
                      data.todayStats.totalOrders + data.todayStats.cancelledOrders > 0
                        ? Math.round(
                            (data.todayStats.cancelledOrders /
                              (data.todayStats.totalOrders + data.todayStats.cancelledOrders)) *
                              100
                          )
                        : 0
                    }%`,
                    label: 'of all orders',
                  }}
                />
              </MDBox>
            </Grid>
          </Grid>
        )}
        */}

        {/* Areas Section - Right after statistics cards */}
        <MDBox mt={4.5}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Areas />
            </Grid>
          </Grid>
        </MDBox>

        {/* Takeaways Section - After Areas */}
        <MDBox mt={3}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Takeaways />
            </Grid>
          </Grid>
        </MDBox>
      </MDBox>
      <Footer />
    </DashboardLayout>
  );
}

export default Dashboard;
