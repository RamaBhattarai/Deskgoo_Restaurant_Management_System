import { useState, useEffect } from "react";

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Avatar from "@mui/material/Avatar";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import MDInput from "components/MDInput";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";

// @mui icons
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import DeleteIcon from "@mui/icons-material/Delete";
import SaveIcon from "@mui/icons-material/Save";

// API Base URL
const API_BASE = `${process.env.REACT_APP_API_URL}`;

function CompanySettings() {
  const [settings, setSettings] = useState({
    company_name: "",
    company_logo: "",
    vat_number: "",
    pan_number: "",
    phone: "",
    email: "",
    address: "",
    website: "",
    facebook_url: "",
    instagram_url: "",
    tiktok_url: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Fetch company settings
  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/company-settings`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setSettings(data.data);
        }
      } else {
        showSnackbar("Failed to fetch company settings", "error");
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
      showSnackbar("Network error: Failed to fetch settings", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // Show snackbar
  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  // Handle input changes
  const handleInputChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Save settings
  const saveSettings = async () => {
    try {
      setSaving(true);
      const response = await fetch(`${API_BASE}/company-settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSettings(data.data);
          showSnackbar("Company settings updated successfully!", "success");
        } else {
          showSnackbar("Failed to update settings", "error");
        }
      } else {
        const errorData = await response.json();
        showSnackbar(`Failed to update: ${errorData.message || "Unknown error"}`, "error");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      showSnackbar("Network error: Failed to save settings", "error");
    } finally {
      setSaving(false);
    }
  };

  // Handle logo upload
  const handleLogoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      showSnackbar("Please select an image file", "error");
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      showSnackbar("File size must be less than 5MB", "error");
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("logo", file);

      const response = await fetch(`${API_BASE}/company-settings/upload-logo`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSettings((prev) => ({
            ...prev,
            company_logo: data.logo_path,
          }));
          showSnackbar("Logo uploaded successfully!", "success");
        } else {
          showSnackbar("Failed to upload logo", "error");
        }
      } else {
        const errorData = await response.json();
        showSnackbar(`Failed to upload: ${errorData.message || "Unknown error"}`, "error");
      }
    } catch (error) {
      console.error("Error uploading logo:", error);
      showSnackbar("Network error: Failed to upload logo", "error");
    } finally {
      setUploading(false);
    }
  };

  // Delete logo
  const deleteLogo = async () => {
    try {
      const response = await fetch(`${API_BASE}/company-settings/delete-logo`, {
        method: "DELETE",
      });

      if (response.ok) {
        setSettings((prev) => ({
          ...prev,
          company_logo: "",
        }));
        showSnackbar("Logo deleted successfully!", "success");
      } else {
        showSnackbar("Failed to delete logo", "error");
      }
    } catch (error) {
      console.error("Error deleting logo:", error);
      showSnackbar("Network error: Failed to delete logo", "error");
    }
  };

  // Get logo URL
  const getLogoUrl = () => {
    if (settings.company_logo) {
      return `${process.env.REACT_APP_API_URL?.replace("/admin", "")}/${settings.company_logo}`;
    }
    return null;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <DashboardNavbar />
        <MDBox pt={6} pb={3}>
          <MDBox display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
            <MDTypography variant="h6">Loading company settings...</MDTypography>
          </MDBox>
        </MDBox>
        <Footer />
      </DashboardLayout>
    );
  }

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
                  Company Settings
                </MDTypography>
              </MDBox>

              <MDBox p={3}>
                <Grid container spacing={3}>
                  {/* Company Logo Section */}
                  <Grid item xs={12} md={4}>
                    <Card sx={{ p: 3, textAlign: "center" }}>
                      <MDTypography variant="h6" mb={2}>
                        Company Logo
                      </MDTypography>

                      <Box sx={{ position: "relative", display: "inline-block", mb: 2 }}>
                        <Avatar
                          src={getLogoUrl()}
                          sx={{
                            width: 120,
                            height: 120,
                            border: "3px solid #e0e0e0",
                            margin: "0 auto",
                          }}
                        />
                        {settings.company_logo && (
                          <IconButton
                            size="small"
                            sx={{
                              position: "absolute",
                              top: 0,
                              right: 0,
                              backgroundColor: "error.main",
                              color: "white",
                              "&:hover": { backgroundColor: "error.dark" },
                            }}
                            onClick={deleteLogo}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Box>

                      <Box>
                        <input
                          accept="image/*"
                          style={{ display: "none" }}
                          id="logo-upload"
                          type="file"
                          onChange={handleLogoUpload}
                        />
                        <label htmlFor="logo-upload">
                          <MDButton
                            variant="outlined"
                            color="info"
                            component="span"
                            disabled={uploading}
                            startIcon={<PhotoCameraIcon />}
                          >
                            {uploading ? "Uploading..." : "Upload Logo"}
                          </MDButton>
                        </label>
                      </Box>
                      <MDTypography variant="caption" color="text" mt={1} display="block">
                        Recommended: 200x200px, max 5MB
                      </MDTypography>
                    </Card>
                  </Grid>

                  {/* Company Information */}
                  <Grid item xs={12} md={8}>
                    <Card sx={{ p: 3 }}>
                      <MDTypography variant="h6" mb={3}>
                        Company Information
                      </MDTypography>

                      <Grid container spacing={3}>
                        <Grid item xs={12} md={6}>
                          <MDInput
                            label="Company Name"
                            value={settings.company_name}
                            onChange={(e) => handleInputChange("company_name", e.target.value)}
                            fullWidth
                            required
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <MDInput
                            label="VAT Number"
                            value={settings.vat_number}
                            onChange={(e) => handleInputChange("vat_number", e.target.value)}
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <MDInput
                            label="PAN Number"
                            value={settings.pan_number}
                            onChange={(e) => handleInputChange("pan_number", e.target.value)}
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <MDInput
                            label="Phone"
                            value={settings.phone}
                            onChange={(e) => handleInputChange("phone", e.target.value)}
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <MDInput
                            label="Email"
                            type="email"
                            value={settings.email}
                            onChange={(e) => handleInputChange("email", e.target.value)}
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <MDInput
                            label="Address"
                            value={settings.address}
                            onChange={(e) => handleInputChange("address", e.target.value)}
                            fullWidth
                            multiline
                            rows={3}
                          />
                        </Grid>
                        {/* <Grid item xs={12} md={6}>
                          <MDInput
                            label="Website"
                            value={settings.website}
                            onChange={(e) => handleInputChange('website', e.target.value)}
                            fullWidth
                          />
                        </Grid> */}
                      </Grid>
                    </Card>
                  </Grid>

                  {/* Social Media Links */}
                  {/* <Grid item xs={12}>
                    <Card sx={{ p: 3 }}>
                      <MDTypography variant="h6" mb={3}>
                        Social Media Links
                      </MDTypography>

                      <Grid container spacing={3}>
                        <Grid item xs={12} md={4}>
                          <MDInput
                            label="Facebook URL"
                            value={settings.facebook_url}
                            onChange={(e) => handleInputChange("facebook_url", e.target.value)}
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <MDInput
                            label="Instagram URL"
                            value={settings.instagram_url}
                            onChange={(e) => handleInputChange("instagram_url", e.target.value)}
                            fullWidth
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <MDInput
                            label="TikTok URL"
                            value={settings.tiktok_url}
                            onChange={(e) => handleInputChange("tiktok_url", e.target.value)}
                            fullWidth
                          />
                        </Grid>
                      </Grid>
                    </Card>
                  </Grid> */}

                  {/* Save Button */}
                  <Grid item xs={12}>
                    <MDBox display="flex" justifyContent="flex-end">
                      <MDButton
                        variant="gradient"
                        color="success"
                        onClick={saveSettings}
                        disabled={saving}
                        startIcon={<SaveIcon />}
                      >
                        {saving ? "Saving..." : "Save Settings"}
                      </MDButton>
                    </MDBox>
                  </Grid>
                </Grid>
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>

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

export default CompanySettings;
