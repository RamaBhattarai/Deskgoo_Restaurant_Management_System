import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PropTypes from "prop-types";

// @mui material components
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import Icon from "@mui/material/Icon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDBadge from "components/MDBadge";
import MDButton from "components/MDButton";

const API_BASE = `${process.env.REACT_APP_API_URL}`;

function TakeawayCard({ takeaway, onComplete, onRefresh }) {
  const navigate = useNavigate();
  const [menuAnchor, setMenuAnchor] = useState(null);

  const handleMenuOpen = (event) => {
    setMenuAnchor(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  const handlePOSOpen = () => {
    navigate(`/pos/takeaway/${takeaway.id}`);
    handleMenuClose();
  };

  const handleComplete = async () => {
    try {
      const response = await fetch(`${API_BASE}/takeaways/${takeaway.id}/complete`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        onComplete && onComplete(takeaway.id);
        onRefresh && onRefresh();
      } else {
        console.error("Failed to complete takeaway");
      }
    } catch (error) {
      console.error("Error completing takeaway:", error);
    }
    handleMenuClose();
  };

  const handleDelete = async () => {
    if (takeaway.order_count > 0) {
      alert("Cannot delete takeaway with existing orders");
      return;
    }

    if (window.confirm(`Delete ${takeaway.takeaway_number}?`)) {
      try {
        const response = await fetch(`${API_BASE}/takeaways/${takeaway.id}`, {
          method: "DELETE",
        });

        if (response.ok) {
          onRefresh && onRefresh();
        } else {
          console.error("Failed to delete takeaway");
        }
      } catch (error) {
        console.error("Error deleting takeaway:", error);
      }
    }
    handleMenuClose();
  };

  const getStatusColor = () => {
    const orderCount = takeaway.order_count || 0;
    const activeOrderCount = takeaway.active_order_count || 0;
    const completedOrderCount = takeaway.completed_order_count || 0;

    if (orderCount === 0) return "secondary";
    if (activeOrderCount > 0) return "warning"; // Has active orders
    if (completedOrderCount > 0) return "success"; // Has completed orders only
    return "secondary";
  };

  const getStatusText = () => {
    const orderCount = takeaway.order_count || 0;
    const activeOrderCount = takeaway.active_order_count || 0;
    const completedOrderCount = takeaway.completed_order_count || 0;

    if (orderCount === 0) return "No Orders";
    if (activeOrderCount > 0) {
      return `${activeOrderCount} Active Order${activeOrderCount > 1 ? "s" : ""}`;
    }
    if (completedOrderCount > 0) {
      return `${completedOrderCount} Completed`;
    }
    return `${orderCount} Order${orderCount > 1 ? "s" : ""}`;
  };

  const getActionButtonProps = () => {
    const orderCount = takeaway.order_count || 0;
    const activeOrderCount = takeaway.active_order_count || 0;
    const completedOrderCount = takeaway.completed_order_count || 0;

    if (orderCount === 0) {
      return {
        color: "success",
        icon: "add_shopping_cart",
        text: "Start Order",
        disabled: false,
      };
    }
    if (activeOrderCount > 0) {
      return {
        color: "warning",
        icon: "receipt_long",
        text: "Manage Order",
        disabled: false,
      };
    }
    if (completedOrderCount > 0) {
      return {
        color: "success",
        icon: "check_circle",
        text: "Completed",
        disabled: true,
      };
    }
    // Fallback for edge cases - treat as "Start Order" if no specific counts available
    return {
      color: "success",
      icon: "add_shopping_cart",
      text: "Start Order",
      disabled: false,
    };
  };

  return (
    <Card
      sx={{
        height: "100%",
        minHeight: "120px",
        display: "flex",
        flexDirection: "column",
        cursor:
          takeaway.active_order_count > 0 || takeaway.order_count === 0 ? "pointer" : "default",
        transition: "all 0.3s ease",
        "&:hover": {
          transform:
            takeaway.active_order_count > 0 || takeaway.order_count === 0
              ? "translateY(-2px)"
              : "none",
          boxShadow: takeaway.active_order_count > 0 || takeaway.order_count === 0 ? 3 : 1,
        },
        border:
          takeaway.active_order_count > 0
            ? "2px solid #ff9800"
            : takeaway.completed_order_count > 0
            ? "2px solid #4caf50"
            : "1px solid #e0e0e0",
        opacity: takeaway.completed_order_count > 0 && takeaway.active_order_count === 0 ? 0.7 : 1,
        borderRadius: "8px",
      }}
      onClick={() => {
        if (takeaway.active_order_count > 0 || takeaway.order_count === 0) {
          handlePOSOpen();
        }
      }}
    >
      <MDBox p={1.5} sx={{ flexGrow: 1 }}>
        {/* Header with number and menu */}
        <MDBox display="flex" justifyContent="space-between" alignItems="flex-start" mb={0.5}>
          <MDBox>
            <MDTypography
              variant="h6"
              fontWeight="bold"
              color="dark"
              fontSize="1rem"
              lineHeight={1.2}
            >
              {takeaway.takeaway_number}
            </MDTypography>
            <MDTypography variant="caption" color="text.secondary" fontSize="0.7rem">
              {new Date(takeaway.created_at).toLocaleDateString()}
            </MDTypography>
          </MDBox>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleMenuOpen(e);
            }}
            sx={{ mt: -0.5, mr: -0.5, p: 0.5 }}
          >
            <Icon fontSize="small">more_vert</Icon>
          </IconButton>
        </MDBox>

        {/* Status Badge */}
        <MDBox mb={1}>
          <MDBadge
            badgeContent={getStatusText()}
            color={getStatusColor()}
            variant="contained"
            size="xs"
            sx={{
              fontSize: "0.65rem",
              px: 1,
              py: 0.2,
              fontWeight: "medium",
              height: "20px",
              minWidth: "auto",
            }}
          />
        </MDBox>

        {/* Amount Display - Only show if there are orders */}
        {takeaway.order_count > 0 && (
          <MDBox mb={1}>
            <MDTypography variant="body2" fontWeight="bold" color="success.main" fontSize="0.85rem">
              NRS {parseFloat(takeaway.total_amount || 0).toFixed(2)}
            </MDTypography>
          </MDBox>
        )}

        {/* Action Button */}
        <MDBox mt="auto">
          {(() => {
            const buttonProps = getActionButtonProps();
            return (
              <MDButton
                variant={buttonProps.disabled ? "outlined" : "gradient"}
                color={buttonProps.color}
                fullWidth
                size="small"
                disabled={buttonProps.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!buttonProps.disabled) {
                    handlePOSOpen();
                  }
                }}
                sx={{
                  fontSize: "0.75rem",
                  py: 0.5,
                  minHeight: "28px",
                  borderRadius: "4px",
                  fontWeight: "medium",
                }}
              >
                <Icon sx={{ mr: 0.5, fontSize: "14px" }}>{buttonProps.icon}</Icon>
                {buttonProps.text}
              </MDButton>
            );
          })()}
        </MDBox>
      </MDBox>

      {/* Context Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      >
        <MenuItem onClick={handlePOSOpen}>
          <Icon sx={{ mr: 1 }}>point_of_sale</Icon>
          Open POS
        </MenuItem>
        {takeaway.order_count > 0 && (
          <MenuItem onClick={handleComplete}>
            <Icon sx={{ mr: 1 }}>check_circle</Icon>
            Mark Complete
          </MenuItem>
        )}
        {takeaway.order_count === 0 && (
          <MenuItem onClick={handleDelete} sx={{ color: "error.main" }}>
            <Icon sx={{ mr: 1 }}>delete</Icon>
            Delete
          </MenuItem>
        )}
      </Menu>
    </Card>
  );
}

TakeawayCard.propTypes = {
  takeaway: PropTypes.shape({
    id: PropTypes.number.isRequired,
    takeaway_number: PropTypes.string.isRequired,
    order_count: PropTypes.number.isRequired,
    active_order_count: PropTypes.number,
    completed_order_count: PropTypes.number,
    total_amount: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    created_at: PropTypes.string.isRequired,
  }).isRequired,
  onComplete: PropTypes.func.isRequired,
  onRefresh: PropTypes.func.isRequired,
};

export default TakeawayCard;
