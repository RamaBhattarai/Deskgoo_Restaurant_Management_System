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
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";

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
import menuTableData from "layouts/menu-management/data/menuTableData";

// API Base URLs
const API_BASE = `${process.env.REACT_APP_API_URL}/menu-items`;
const CATEGORIES_API_BASE = `${process.env.REACT_APP_API_URL}/categories`;

function MenuItemsManagement() {
  const { columns, rows, menuItems, setMenuItems, fetchMenuItems, loading } = menuTableData();
  const [open, setOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [imageTab, setImageTab] = useState(0); // 0 for URL, 1 for upload
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    category: "food",
    is_active: 1,
    image: "", // Add image field
    print_kot: 1, // Default to KOT enabled
    print_bot: 0, // Default to BOT disabled
  });

  // Category management state
  const [categories, setCategories] = useState([]);

  // Handle form input changes
  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Handle checkbox changes for KOT/BOT with mutual exclusivity
  const handleCheckboxChange = (e) => {
    const { name, checked } = e.target;

    if (checked) {
      // If checking one, uncheck the other
      if (name === "print_kot") {
        setFormData({
          ...formData,
          print_kot: 1,
          print_bot: 0,
        });
      } else if (name === "print_bot") {
        setFormData({
          ...formData,
          print_kot: 0,
          print_bot: 1,
        });
      }
    } else {
      // If unchecking, just update that field
      setFormData({
        ...formData,
        [name]: 0,
      });
    }
  };

  // Handle image tab change
  const handleImageTabChange = (event, newValue) => {
    setImageTab(newValue);
    if (newValue === 1) {
      // Switch to upload tab, clear URL
      setFormData({ ...formData, image: "" });
    } else {
      // Switch to URL tab, clear file
      setImageFile(null);
      setImagePreview("");
    }
  };

  // Handle file upload
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle URL input for preview
  const handleImageUrlChange = (e) => {
    const url = e.target.value;
    setFormData({ ...formData, image: url });
    setImagePreview(url);
  };

  // Handle add new menu item
  const handleAddItem = () => {
    setEditingItem(null);
    setFormData({
      name: "",
      price: "",
      category: categories.length > 0 ? categories[0].name.toLowerCase() : "",
      is_active: 1,
      image: "",
      print_kot: 1, // Default to KOT enabled
      print_bot: 0, // Default to BOT disabled
    });
    setImageTab(0);
    setImageFile(null);
    setImagePreview("");
    setOpen(true);
  };

  // Handle edit menu item
  const handleEditItem = (id) => {
    const item = menuItems.find((item) => item.id === id);
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name,
        price: item.price,
        category: item.category || "food",
        is_active: item.is_active,
        image: item.image_url || "",
        print_kot: item.print_kot !== undefined ? item.print_kot : 1,
        print_bot: item.print_bot !== undefined ? item.print_bot : 0,
      });
      // Set image preview and tab based on existing image
      if (item.image_url) {
        setImagePreview(item.image_url);
        // Determine if it's a URL or uploaded file
        setImageTab(item.image_url.startsWith("http") ? 0 : 1);
      } else {
        setImageTab(0);
        setImagePreview("");
      }
      setImageFile(null);
      setOpen(true);
    }
  };

  // Handle delete menu item confirmation
  const handleDeleteItem = (id) => {
    const item = menuItems.find((item) => item.id === id);
    if (item) {
      setItemToDelete(item);
      setDeleteDialogOpen(true);
    }
  };

  // Confirm delete menu item
  const confirmDeleteItem = async () => {
    if (!itemToDelete) return;

    try {
      const response = await fetch(`${API_BASE}/${itemToDelete.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        await fetchMenuItems(); // Refresh the data from backend
        setDeleteDialogOpen(false);
        setItemToDelete(null);
      } else {
        console.error("Failed to delete menu item");
      }
    } catch (error) {
      console.error("Error deleting menu item:", error);
    }
  };

  // Cancel delete
  const cancelDelete = () => {
    setDeleteDialogOpen(false);
    setItemToDelete(null);
  };

  // Handle form submit
  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.price) return;

    try {
      let imageUrl = "";

      // Handle image upload if file is selected
      if (imageFile) {
        const formDataUpload = new FormData();
        formDataUpload.append("image", imageFile);

        const uploadResponse = await fetch(`${process.env.REACT_APP_API_URL}/upload`, {
          method: "POST",
          body: formDataUpload,
        });

        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          imageUrl = uploadData.image_url;
        } else {
          console.error("Failed to upload image");
          // Continue without image - will use default
        }
      } else if (formData.image) {
        // Use provided URL
        imageUrl = formData.image;
      }
      // If no image provided, imageUrl remains empty and will fallback to default

      const method = editingItem ? "PUT" : "POST";
      const url = editingItem ? `${API_BASE}/${editingItem.id}` : API_BASE;

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          price: parseFloat(formData.price),
          category: formData.category,
          is_active: parseInt(formData.is_active),
          image: imageUrl,
          print_kot: parseInt(formData.print_kot),
          print_bot: parseInt(formData.print_bot),
        }),
      });

      if (response.ok) {
        await fetchMenuItems(); // Refresh the data
        handleClose();
      }
    } catch (error) {
      console.error("Error saving menu item:", error);
    }
  };

  // Handle dialog close
  const handleClose = () => {
    setOpen(false);
    setEditingItem(null);
    setImageTab(0);
    setImageFile(null);
    setImagePreview("");
    setFormData({
      name: "",
      price: "",
      category: categories.length > 0 ? categories[0].name.toLowerCase() : "",
      is_active: 1,
      image: "",
      print_kot: 1,
      print_bot: 0,
    });
  };

  // Fetch categories from API
  const fetchCategories = async () => {
    try {
      const response = await fetch(CATEGORIES_API_BASE);
      if (response.ok) {
        const categoriesData = await response.json();
        setCategories(categoriesData);
      } else {
        console.error("Failed to fetch categories");
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  // Listen for edit and delete events from table actions
  useEffect(() => {
    const handleEditEvent = (event) => {
      handleEditItem(event.detail.id);
    };

    const handleDeleteEvent = (event) => {
      handleDeleteItem(event.detail.id);
    };

    window.addEventListener("editMenuItem", handleEditEvent);
    window.addEventListener("deleteMenuItem", handleDeleteEvent);
    return () => {
      window.removeEventListener("editMenuItem", handleEditEvent);
      window.removeEventListener("deleteMenuItem", handleDeleteEvent);
    };
  }, [menuItems]);

  // Fetch categories on component mount
  useEffect(() => {
    fetchCategories();
  }, []);

  // Status options
  const statusOptions = [
    { value: 1, label: "Active" },
    { value: 0, label: "Inactive" },
  ];

  // Helper function to get category icons
  const getCategoryIcon = (categoryName) => {
    const name = categoryName.toLowerCase();
    if (name.includes("food") || name.includes("main") || name.includes("dish")) return "🍽️";
    if (name.includes("beverage") || name.includes("drink")) return "🥤";
    if (name.includes("dessert") || name.includes("sweet")) return "🍰";
    return "�️"; // default
  };

  // Dynamic category options from API
  const categoryOptions = categories.map((category) => ({
    value: category.name.toLowerCase(),
    label: category.name,
    icon: getCategoryIcon(category.name),
  }));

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
                bgColor="warning"
                borderRadius="lg"
                coloredShadow="warning"
              >
                <MDTypography variant="h6" color="white">
                  Menu Items Management
                </MDTypography>
              </MDBox>

              <MDBox pt={3}>
                <MDBox display="flex" justifyContent="flex-end" px={3} pb={2}>
                  <MDButton
                    variant="contained"
                    color="warning"
                    onClick={handleAddItem}
                    size="small"
                  >
                    Add New Item
                  </MDButton>
                </MDBox>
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
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>{editingItem ? "Edit Menu Item" : "Add New Menu Item"}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            name="name"
            label="Item Name"
            type="text"
            fullWidth
            variant="outlined"
            value={formData.name}
            onChange={handleInputChange}
            sx={{ mb: 3 }}
            placeholder="e.g., Chicken Momo (10 pcs)"
          />
          <TextField
            margin="dense"
            name="price"
            label="Price"
            type="number"
            fullWidth
            variant="outlined"
            value={formData.price}
            onChange={handleInputChange}
            inputProps={{ min: 0, step: 0.01 }}
            InputProps={{
              startAdornment: <InputAdornment position="start">NRS</InputAdornment>,
            }}
            sx={{ mb: 3 }}
            placeholder="0.00"
          />

          <TextField
            select
            margin="dense"
            name="category"
            label="Category"
            fullWidth
            variant="outlined"
            value={formData.category}
            onChange={handleInputChange}
            sx={{ mb: 3, "& .MuiInputBase-root": { height: 56 } }}
          >
            {categoryOptions.map((option) => (
              <MenuItem key={option.value} value={option.value} sx={{ fontSize: "1rem", py: 1.5 }}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          {/* Image Upload Section */}
          <MDBox sx={{ mb: 3 }}>
            <MDTypography variant="h6" sx={{ mb: 2 }}>
              Item Image (Optional)
            </MDTypography>
            <Tabs value={imageTab} onChange={handleImageTabChange} sx={{ mb: 2 }}>
              <Tab label="Upload Image" />
              <Tab label="Image URL" />
            </Tabs>

            {imageTab === 0 && (
              <Box>
                <input
                  accept="image/*"
                  style={{ display: "none" }}
                  id="image-file-upload"
                  type="file"
                  onChange={handleFileUpload}
                />
                <label htmlFor="image-file-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    fullWidth
                    sx={{ height: 56, border: "2px dashed #ccc" }}
                  >
                    {imageFile ? imageFile.name : "Choose Image File"}
                  </Button>
                </label>
                {imagePreview && (
                  <MDBox mt={2} textAlign="center">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      style={{
                        maxWidth: "200px",
                        maxHeight: "200px",
                        borderRadius: "8px",
                        border: "1px solid #ddd",
                      }}
                    />
                  </MDBox>
                )}
              </Box>
            )}

            {imageTab === 1 && (
              <TextField
                margin="dense"
                name="image"
                label="Image URL"
                type="url"
                fullWidth
                variant="outlined"
                value={formData.image}
                onChange={handleImageUrlChange}
                placeholder="https://example.com/image.jpg"
                sx={{ "& .MuiInputBase-root": { height: 56 } }}
              />
            )}

            <MDTypography variant="caption" color="text" sx={{ mt: 1, display: "block" }}>
              If no image is uploaded, the default restaurant logo will be used.
            </MDTypography>
          </MDBox>

          <TextField
            select
            name="is_active"
            label="Status"
            fullWidth
            variant="outlined"
            value={formData.is_active}
            onChange={handleInputChange}
            sx={{ "& .MuiInputBase-root": { height: 36 } }}
          >
            {statusOptions.map((option) => (
              <MenuItem key={option.value} value={option.value} sx={{ fontSize: "1rem", py: 1.5 }}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>

          {/* Print Options Section */}
          <MDBox sx={{ mt: 3 }}>
            <MDTypography variant="h6" gutterBottom>
              Print Options
            </MDTypography>
            <MDTypography variant="caption" color="text" sx={{ mb: 2, display: "block" }}>
              Select where this item should be printed when ordered
            </MDTypography>

            <Grid container spacing={2}>
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Checkbox
                      name="print_kot"
                      checked={formData.print_kot === 1}
                      onChange={handleCheckboxChange}
                      color="primary"
                    />
                  }
                  label={
                    <MDBox>
                      <MDTypography variant="body2" fontWeight="medium">
                        Kitchen Order Ticket (KOT)
                      </MDTypography>
                      <MDTypography variant="caption" color="text">
                        For food items prepared in kitchen
                      </MDTypography>
                    </MDBox>
                  }
                />
              </Grid>
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Checkbox
                      name="print_bot"
                      checked={formData.print_bot === 1}
                      onChange={handleCheckboxChange}
                      color="primary"
                    />
                  }
                  label={
                    <MDBox>
                      <MDTypography variant="body2" fontWeight="medium">
                        Bar Order Ticket (BOT)
                      </MDTypography>
                      <MDTypography variant="caption" color="text">
                        For beverages prepared at bar
                      </MDTypography>
                    </MDBox>
                  }
                />
              </Grid>
            </Grid>
          </MDBox>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={handleClose} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={handleSubmit} color="warning" variant="gradient">
            {editingItem ? "Update" : "Add"}
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={cancelDelete} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <MDTypography variant="body1">
            Are you sure you want to delete menu item &quot;{itemToDelete?.name}&quot;? This action
            cannot be undone.
          </MDTypography>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={cancelDelete} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={confirmDeleteItem} color="error" variant="gradient">
            Delete
          </MDButton>
        </DialogActions>
      </Dialog>

      <Footer />
    </DashboardLayout>
  );
}

export default MenuItemsManagement;
