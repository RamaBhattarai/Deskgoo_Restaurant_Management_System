import { useState, useEffect } from "react";

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";

// API Base URL
const CATEGORIES_API_BASE = `${process.env.REACT_APP_API_URL}/categories`;

function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryFormData, setCategoryFormData] = useState({
    name: "",
  });
  const [categoryDeleteDialogOpen, setCategoryDeleteDialogOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [savingCategory, setSavingCategory] = useState(false);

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
        setCategories(categories.filter((cat) => cat.id !== categoryToDelete.id));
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

    setSavingCategory(true);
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
        const result = await response.json();
        if (editingCategory) {
          // Update existing
          setCategories(
            categories.map((cat) => (cat.id === editingCategory.id ? result.category : cat))
          );
        } else {
          // Add new
          setCategories([...categories, result.category]);
        }
        handleCategoryClose();
      } else {
        console.error("Failed to save category");
      }
    } catch (error) {
      console.error("Error saving category:", error);
    } finally {
      setSavingCategory(false);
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

  // Fetch categories on component mount
  useEffect(() => {
    fetchCategories();
  }, []);

  // Helper function to get category icons
  const getCategoryIcon = (categoryName) => {
    const name = categoryName.toLowerCase();
    if (name.includes("food") || name.includes("main") || name.includes("dish")) return "🍽️";
    if (name.includes("beverage") || name.includes("drink")) return "🥤";
    if (name.includes("dessert") || name.includes("sweet")) return "🍰";
    return "�️"; // default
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
                bgColor="warning"
                borderRadius="lg"
                coloredShadow="warning"
              >
                <MDTypography variant="h6" color="white">
                  Category Management
                </MDTypography>
              </MDBox>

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
                          <MDBox display="flex" justifyContent="space-between" alignItems="center">
                            <MDBox>
                              <MDTypography variant="h6" fontWeight="medium">
                                {category.name}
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
            </Card>
          </Grid>
        </Grid>
      </MDBox>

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
          <MDButton
            onClick={handleCategorySubmit}
            color="warning"
            variant="gradient"
            disabled={savingCategory}
          >
            {savingCategory ? "Saving..." : editingCategory ? "Update" : "Add"}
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

export default CategoryManagement;
