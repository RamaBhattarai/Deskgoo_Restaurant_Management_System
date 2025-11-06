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
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";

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

function MenuManagement() {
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
  });

  // Category management state
  const [activeTab, setActiveTab] = useState(0); // 0 for menu items, 1 for categories
  const [categories, setCategories] = useState([]);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryFormData, setCategoryFormData] = useState({
    name: "",
  });
  const [categoryDeleteDialogOpen, setCategoryDeleteDialogOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);

  // Helper function to get category icons
  const getCategoryIcon = (categoryName) => {
    const name = categoryName.toLowerCase();
    if (name.includes("food") || name.includes("main") || name.includes("dish")) return "🍽️";
    if (name.includes("beverage") || name.includes("drink")) return "🥤";
    if (name.includes("dessert") || name.includes("sweet")) return "🍰";
    return "�️"; // default
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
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
    });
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
      });
      // Set image preview and tab based on existing image
      if (item.image) {
        setImagePreview(item.image);
        // Determine if it's a URL or uploaded file
        setImageTab(item.image.startsWith("http") ? 0 : 1);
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
    setFormData({
      name: "",
      price: "",
      category: categories.length > 0 ? categories[0].name.toLowerCase() : "",
      is_active: 1,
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

  // Handle category form input changes
  const handleCategoryInputChange = (e) => {
    setCategoryFormData({
      ...categoryFormData,
      [e.target.name]: e.target.value,
    });
  };

  // Handle add new category
  const handleAddCategory = () => {
    setEditingCategory(null);
    setCategoryFormData({ name: "" });
    setCategoryDialogOpen(true);
  };

  // Handle edit category
  const handleEditCategory = (id) => {
    const category = categories.find((cat) => cat.id === id);
    if (category) {
      setEditingCategory(category);
      setCategoryFormData({ name: category.name });
      setCategoryDialogOpen(true);
    }
  };

  // Handle delete category confirmation
  const handleDeleteCategory = (id) => {
    const category = categories.find((cat) => cat.id === id);
    if (category) {
      setCategoryToDelete(category);
      setCategoryDeleteDialogOpen(true);
    }
  };

  // Confirm delete category
  const confirmDeleteCategory = async () => {
    if (!categoryToDelete) return;

    try {
      const response = await fetch(`${CATEGORIES_API_BASE}/${categoryToDelete.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        await fetchCategories(); // Refresh categories
        setCategoryDeleteDialogOpen(false);
        setCategoryToDelete(null);
      } else {
        console.error("Failed to delete category");
      }
    } catch (error) {
      console.error("Error deleting category:", error);
    }
  };

  // Handle category form submit
  const handleCategorySubmit = async () => {
    if (!categoryFormData.name.trim()) return;

    try {
      const method = editingCategory ? "PUT" : "POST";
      const url = editingCategory
        ? `${CATEGORIES_API_BASE}/${editingCategory.id}`
        : CATEGORIES_API_BASE;

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: categoryFormData.name,
        }),
      });

      if (response.ok) {
        await fetchCategories(); // Refresh categories
        handleCategoryClose();
      } else {
        console.error("Failed to save category");
      }
    } catch (error) {
      console.error("Error saving category:", error);
    }
  };

  // Handle category dialog close
  const handleCategoryClose = () => {
    setCategoryDialogOpen(false);
    setEditingCategory(null);
    setCategoryFormData({ name: "" });
  };

  // Cancel category delete
  const cancelCategoryDelete = () => {
    setCategoryDeleteDialogOpen(false);
    setCategoryToDelete(null);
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
                <MDTypography variant="h6" color="white" mb={2}>
                  Menu Management
                </MDTypography>
                <Tabs
                  value={activeTab}
                  onChange={(event, newValue) => setActiveTab(newValue)}
                  sx={{
                    "& .MuiTab-root": {
                      color: "white !important",
                      opacity: 0.7,
                    },
                    "& .MuiTab-root.Mui-selected": {
                      color: "white !important",
                      opacity: 1,
                    },
                    "& .MuiTabs-indicator": {
                      backgroundColor: "white",
                    },
                  }}
                >
                  <Tab label="Menu Items" />
                  <Tab label="Categories" />
                </Tabs>
              </MDBox>

              {/* Menu Items Tab */}
              {activeTab === 0 && (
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
              )}

              {/* Categories Tab */}
              {activeTab === 1 && (
                <MDBox pt={3}>
                  <MDBox display="flex" justifyContent="flex-end" px={3} pb={2}>
                    <MDButton
                      variant="contained"
                      color="warning"
                      onClick={handleAddCategory}
                      size="small"
                    >
                      Add New Category
                    </MDButton>
                  </MDBox>
                  <MDBox px={3}>
                    <Grid container spacing={3}>
                      {categories.map((category) => (
                        <Grid item xs={12} sm={6} md={4} key={category.id}>
                          <Card sx={{ p: 2 }}>
                            <MDBox
                              display="flex"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <MDBox>
                                <MDTypography variant="h6" fontWeight="medium">
                                  {getCategoryIcon(category.name)} {category.name}
                                </MDTypography>
                                <MDTypography variant="caption" color="text">
                                  Created: {new Date(category.created_at).toLocaleDateString()}
                                </MDTypography>
                              </MDBox>
                              <MDBox display="flex" gap={1}>
                                <MDButton
                                  variant="outlined"
                                  color="info"
                                  size="small"
                                  onClick={() => handleEditCategory(category.id)}
                                >
                                  Edit
                                </MDButton>
                                <MDButton
                                  variant="outlined"
                                  color="error"
                                  size="small"
                                  onClick={() => handleDeleteCategory(category.id)}
                                >
                                  Delete
                                </MDButton>
                              </MDBox>
                            </MDBox>
                          </Card>
                        </Grid>
                      ))}
                      {categories.length === 0 && (
                        <Grid item xs={12}>
                          <MDBox textAlign="center" py={4}>
                            <Typography variant="h6" color="textSecondary">
                              No categories found
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                              Add your first category to get started.
                            </Typography>
                          </MDBox>
                        </Grid>
                      )}
                    </Grid>
                  </MDBox>
                </MDBox>
              )}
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
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <span style={{ fontSize: "1.2rem" }}>{option.icon}</span>
                  {option.label}
                </Box>
              </MenuItem>
            ))}
          </TextField>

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

      {/* Category Add/Edit Dialog */}
      <Dialog open={categoryDialogOpen} onClose={handleCategoryClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editingCategory ? "Edit Category" : "Add New Category"}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            name="name"
            label="Category Name"
            type="text"
            fullWidth
            variant="outlined"
            value={categoryFormData.name}
            onChange={handleCategoryInputChange}
            sx={{ mb: 2 }}
            placeholder="e.g., Appetizers, Main Course, Beverages"
          />
        </DialogContent>
        <DialogActions>
          <MDButton onClick={handleCategoryClose} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={handleCategorySubmit} color="warning" variant="gradient">
            {editingCategory ? "Update" : "Add"}
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Category Delete Confirmation Dialog */}
      <Dialog
        open={categoryDeleteDialogOpen}
        onClose={cancelCategoryDelete}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <MDTypography variant="body1">
            Are you sure you want to delete category &quot;{categoryToDelete?.name}&quot;? This
            action cannot be undone. Menu items in this category will remain but won&apos;t be
            associated with any category.
          </MDTypography>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={cancelCategoryDelete} color="secondary">
            Cancel
          </MDButton>
          <MDButton onClick={confirmDeleteCategory} color="error" variant="gradient">
            Delete
          </MDButton>
        </DialogActions>
      </Dialog>

      <Footer />
    </DashboardLayout>
  );
}

export default MenuManagement;
