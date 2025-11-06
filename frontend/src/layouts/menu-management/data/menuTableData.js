/* eslint-disable react/prop-types */
/* eslint-disable react/function-component-definition */
/**
=========================================================
* Material Dashboard 2 React - v2.2.0
=========================================================

* Product Page: https://www.creative-tim.com/product/material-dashboard-react
* Copyright 2023 Creative Tim (https://www.creative-tim.com)

Coded by www.creative-tim.com

 =========================================================

* The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
*/

import { useState, useEffect } from "react";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDBadge from "components/MDBadge";
import MDButton from "components/MDButton";
import Icon from "@mui/material/Icon";
import Avatar from "@mui/material/Avatar";

// API Base URL
// const API_BASE = "http://localhost:8080/admin/menu-items";

const API_BASE = `${process.env.REACT_APP_API_URL}/menu-items`;

// Helper function to get correct image URL (same as POS)
const getImageUrl = (imageUrl) => {
  const baseUrl = process.env.REACT_APP_API_URL
    ? process.env.REACT_APP_API_URL.replace("/admin", "")
    : "http://localhost:8080";

  if (!imageUrl) {
    return `${baseUrl}/uploads/default-logo.png`;
  }

  // If it's already a full URL, use it directly
  if (imageUrl.startsWith("http")) {
    return imageUrl;
  }

  // If it's a relative path, construct the full URL
  const cleanPath = imageUrl.startsWith("/") ? imageUrl.substring(1) : imageUrl;
  const fullUrl = `${baseUrl}/${cleanPath}`;
  return fullUrl;
};

export default function data() {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch menu items from API
  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      const response = await fetch(API_BASE);
      if (response.ok) {
        const data = await response.json();
        setMenuItems(data);
      } else {
        console.error("Failed to fetch menu items");
      }
    } catch (error) {
      console.error("Error fetching menu items:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch menu items on component mount
  useEffect(() => {
    fetchMenuItems();
  }, []);

  // Edit menu item - will be handled by parent component
  const handleEditClick = (id) => {
    // Dispatch custom event to parent component
    window.dispatchEvent(new CustomEvent("editMenuItem", { detail: { id } }));
  };

  // Delete menu item - will be handled by parent component
  const handleDeleteClick = (id) => {
    // Dispatch custom event to parent component for confirmation
    window.dispatchEvent(new CustomEvent("deleteMenuItem", { detail: { id } }));
  };

  // Menu Item Info Component
  const MenuItemInfo = ({ name, id }) => (
    <MDBox lineHeight={1}>
      <MDTypography display="block" variant="button" fontWeight="medium">
        {name}
      </MDTypography>
      <MDTypography variant="caption" color="text">
        ID: {id}
      </MDTypography>
    </MDBox>
  );

  // Category Component
  const Category = ({ category }) => (
    <MDTypography variant="button" fontWeight="medium">
      {category || "No Category"}
    </MDTypography>
  );

  // Price Component
  const Price = ({ price }) => (
    <MDBox display="flex" alignItems="center">
      <MDTypography variant="button" fontWeight="medium" color="success">
        NRS {parseFloat(price).toFixed(2)}
      </MDTypography>
    </MDBox>
  );

  // Image Component - displays in small circle
  const ItemImage = ({ imageUrl }) => (
    <MDBox display="flex" justifyContent="center" alignItems="center">
      <Avatar
        src={getImageUrl(imageUrl)}
        alt="Menu Item"
        sx={{
          width: 40,
          height: 40,
          border: "2px solid #e0e0e0",
          boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        }}
      />
    </MDBox>
  );

  // Status Component
  const Status = ({ isActive }) => {
    const active = isActive === 1 || isActive === "1" || isActive === true;

    return (
      <MDBox ml={-1}>
        <MDBadge
          badgeContent={active ? "Active" : "Inactive"}
          color={active ? "success" : "error"}
          variant="gradient"
          size="sm"
        />
      </MDBox>
    );
  };

  // Print Options Component
  const PrintOptions = ({ printKot, printBot }) => {
    const kotEnabled = printKot === 1 || printKot === "1" || printKot === true;
    const botEnabled = printBot === 1 || printBot === "1" || printBot === true;

    return (
      <MDBox display="flex" flexDirection="column" alignItems="center" gap={0.5}>
        {kotEnabled && <MDBadge badgeContent="KOT" color="info" variant="gradient" size="xs" />}
        {botEnabled && <MDBadge badgeContent="BOT" color="warning" variant="gradient" size="xs" />}
        {!kotEnabled && !botEnabled && (
          <MDTypography variant="caption" color="text">
            None
          </MDTypography>
        )}
      </MDBox>
    );
  };

  // Action Component
  const Action = ({ id, onEdit, onDelete }) => (
    <MDBox display="flex" alignItems="center">
      <MDButton variant="text" color="info" onClick={() => onEdit(id)} size="small" iconOnly>
        <Icon>edit</Icon>
      </MDButton>
      <MDButton variant="text" color="error" onClick={() => onDelete(id)} size="small" iconOnly>
        <Icon>delete</Icon>
      </MDButton>
    </MDBox>
  );

  // Return table structure
  return {
    menuItems,
    setMenuItems,
    fetchMenuItems,
    loading,
    columns: [
      { Header: "Image", accessor: "image", width: "10%", align: "center" },
      { Header: "Menu Item", accessor: "menuItem", width: "25%", align: "left" },
      { Header: "Category", accessor: "category", width: "15%", align: "center" },
      { Header: "Price", accessor: "price", align: "center" },
      { Header: "Print", accessor: "printOptions", align: "center" },
      { Header: "Status", accessor: "status", align: "center" },
      { Header: "Action", accessor: "action", align: "center" },
    ],

    rows: menuItems.map((item) => ({
      image: <ItemImage imageUrl={item.image_url} />,
      menuItem: <MenuItemInfo name={item.name} id={item.id} />,
      category: <Category category={item.category} />,
      price: <Price price={item.price} />,
      printOptions: <PrintOptions printKot={item.print_kot} printBot={item.print_bot} />,
      status: <Status isActive={item.is_active} />,
      action: (
        <Action
          id={item.id}
          onEdit={(id) => {
            // This will be handled by the parent component
            window.dispatchEvent(new CustomEvent("editMenuItem", { detail: { id } }));
          }}
          onDelete={handleDeleteClick}
        />
      ),
    })),
  };
}
