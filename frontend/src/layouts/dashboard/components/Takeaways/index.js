import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// @mui material components
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Icon from "@mui/material/Icon";
import Snackbar from "@mui/material/Snackbar";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import MDInput from "components/MDInput";

// Components
import TakeawayCard from "components/TakeawayCard";

// Loading components
import { SkeletonTable } from "components/SkeletonLoader";

const API_BASE = `${process.env.REACT_APP_API_URL}`;

function Takeaways() {
  const navigate = useNavigate();
  const [takeaways, setTakeaways] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Date filter state
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0]; // Format as YYYY-MM-DD
  });

  console.log("Takeaways component mounted/re-rendered");
  console.log("Current API_BASE:", API_BASE);

  // Fetch takeaways
  const fetchTakeaways = async (date = null) => {
    try {
      setLoading(true);
      const dateParam = date || selectedDate;
      const url = dateParam ? `${API_BASE}/takeaways?date=${dateParam}` : `${API_BASE}/takeaways`;

      console.log("Fetching takeaways from:", url);
      const response = await fetch(url);
      console.log("Response status:", response.status);
      console.log("Response headers:", response.headers);

      if (response.ok) {
        const result = await response.json();
        console.log("API Response:", result);
        console.log("Setting takeaways data:", result.data);
        setTakeaways(result.data || []);
      } else {
        console.error("Failed to fetch takeaways, status:", response.status);
        const errorText = await response.text();
        console.error("Error response:", errorText);
        setTakeaways([]);
      }
    } catch (error) {
      console.error("Error fetching takeaways:", error);
      setTakeaways([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTakeaways();
  }, [selectedDate]);

  // Create new takeaway - directly open POS
  const handleCreateTakeaway = async () => {
    // Navigate directly to POS for new takeaway order
    // We'll create the takeaway entity on the fly in the POS system
    navigate("/pos/takeaway/new");
  };

  // Handle takeaway completion
  const handleTakeawayComplete = (takeawayId) => {
    setSnackbar({
      open: true,
      message: "Takeaway completed successfully!",
      severity: "success",
    });
  };

  if (loading) {
    return <SkeletonTable />;
  }

  console.log("Rendering Takeaways component");
  console.log("takeaways array:", takeaways);
  console.log("takeaways.length:", takeaways.length);

  return (
    <Card sx={{ height: "100%" }}>
      <MDBox p={3}>
        {/* Header */}
        <MDBox display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <MDBox>
            <MDTypography variant="h6" fontWeight="bold">
              Takeaway Orders
            </MDTypography>
            <MDTypography variant="body2" color="text.secondary">
              {takeaways.length} takeaway{takeaways.length !== 1 ? "s" : ""} for{" "}
              {new Date(selectedDate).toLocaleDateString()}
            </MDTypography>
          </MDBox>
          <MDBox display="flex" alignItems="center" gap={2}>
            <MDInput
              label="Filter by Date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ minWidth: "140px" }}
            />
            <MDButton
              variant="gradient"
              color="success"
              onClick={handleCreateTakeaway}
              size="small"
            >
              <Icon sx={{ mr: 1 }}>add</Icon>
              New Takeaway
            </MDButton>
          </MDBox>
        </MDBox>

        {/* Takeaway Grid */}
        <MDBox>
          {takeaways.length > 0 ? (
            <Grid container spacing={2}>
              {takeaways.map((takeaway) => (
                <Grid item xs={12} sm={6} md={4} lg={3} xl={2} key={takeaway.id}>
                  <TakeawayCard
                    takeaway={takeaway}
                    onComplete={handleTakeawayComplete}
                    onRefresh={fetchTakeaways}
                  />
                </Grid>
              ))}
            </Grid>
          ) : (
            <MDBox
              display="flex"
              flexDirection="column"
              alignItems="center"
              justifyContent="center"
              py={4}
            >
              <Icon sx={{ fontSize: "3rem", color: "#ccc", mb: 2 }}>takeout_dining</Icon>
              <MDTypography variant="h6" color="text" mb={1}>
                No Takeaway Orders
              </MDTypography>
              <MDTypography variant="body2" color="text" mb={3}>
                Create a new takeaway order to get started
              </MDTypography>
              <MDButton variant="gradient" color="success" onClick={handleCreateTakeaway}>
                <Icon sx={{ mr: 1 }}>add</Icon>
                Create First Takeaway
              </MDButton>
            </MDBox>
          )}
        </MDBox>
      </MDBox>

      {/* Snackbar for notifications */}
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

export default Takeaways;
