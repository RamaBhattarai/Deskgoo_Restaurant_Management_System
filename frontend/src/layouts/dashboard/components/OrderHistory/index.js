import { useState, useEffect } from 'react';

// @mui material components
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Icon from '@mui/material/Icon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDButton from 'components/MDButton';
import MDBadge from 'components/MDBadge';

// API Base URL
const API_BASE = 'http://localhost:8080/admin';

function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Fetch orders from API
  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/orders`);
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      } else {
        console.error('Failed to fetch orders');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Handle menu open
  const handleMenuOpen = (event, order) => {
    setAnchorEl(event.currentTarget);
    setSelectedOrder(order);
  };

  // Handle menu close
  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedOrder(null);
  };

  // Update order status
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await fetch(`${API_BASE}/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        fetchOrders(); // Refresh the list
        handleMenuClose();
      } else {
        console.error('Failed to update order status');
      }
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  // Reprint KOT
  const reprintKOT = async (orderId) => {
    try {
      const response = await fetch(`${API_BASE}/orders/${orderId}`);
      if (response.ok) {
        const order = await response.json();
        printKOT(order);
        handleMenuClose();
      }
    } catch (error) {
      console.error('Error fetching order for KOT:', error);
    }
  };

  // Print KOT function
  const printKOT = (order) => {
    const kotWindow = window.open('', '_blank');
    const kotContent = generateKOTContent(order);

    kotWindow.document.write(kotContent);
    kotWindow.document.close();

    setTimeout(() => {
      kotWindow.print();
      kotWindow.close();
    }, 500);
  };

  // Generate KOT content
  const generateKOTContent = (order) => {
    const orderDate = new Date(order.created_at).toLocaleString();

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>KOT - Order #${order.id}</title>
        <style>
          body { font-family: monospace; font-size: 12px; margin: 0; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
          .order-info { margin-bottom: 15px; }
          .items-table { width: 100%; border-collapse: collapse; }
          .items-table th, .items-table td { border: 1px solid #000; padding: 5px; text-align: left; }
          .items-table th { background-color: #f0f0f0; }
          .total { font-weight: bold; margin-top: 15px; }
          .footer { margin-top: 20px; text-align: center; border-top: 1px solid #000; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>KITCHEN ORDER TICKET (REPRINT)</h2>
          <h3>Order #${order.id}</h3>
        </div>

        <div class="order-info">
          <p><strong>Table:</strong> Table ${order.table_id}</p>
          <p><strong>Original Date & Time:</strong> ${orderDate}</p>
          <p><strong>Status:</strong> ${order.status}</p>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            ${
              order.items
                ? order.items
                    .map(
                      (item) => `
              <tr>
                <td>${item.menu_item_name || item.name}</td>
                <td>${item.quantity}</td>
                <td>${item.notes || '-'}</td>
              </tr>
            `
                    )
                    .join('')
                : '<tr><td colspan="3">No items found</td></tr>'
            }
          </tbody>
        </table>

        <div class="total">
          <p>Total Amount: NRS ${parseFloat(order.total_amount || 0).toFixed(2)}</p>
        </div>

        <div class="footer">
          <p>*** Kitchen Copy (REPRINT) ***</p>
        </div>
      </body>
      </html>
    `;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'placed':
        return 'info';
      case 'preparing':
        return 'warning';
      case 'ready':
        return 'success';
      case 'served':
        return 'dark';
      case 'cancelled':
        return 'error';
      default:
        return 'secondary';
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <Card>
        <MDBox display="flex" justifyContent="space-between" alignItems="center" p={3}>
          <MDBox>
            <MDTypography variant="h6" gutterBottom>
              Order History
            </MDTypography>
            <MDBox display="flex" alignItems="center" lineHeight={0}>
              <Icon
                sx={{
                  fontWeight: 'bold',
                  color: ({ palette: { info } }) => info.main,
                  mt: -0.5,
                }}
              >
                receipt_long
              </Icon>
              <MDTypography variant="button" fontWeight="regular" color="text">
                &nbsp;<strong>Loading...</strong> orders
              </MDTypography>
            </MDBox>
          </MDBox>
        </MDBox>
      </Card>
    );
  }

  return (
    <Card sx={{ height: '100%' }}>
      <MDBox display="flex" justifyContent="space-between" alignItems="center" p={3}>
        <MDBox>
          <MDTypography variant="h6" gutterBottom>
            Order History
          </MDTypography>
          <MDBox display="flex" alignItems="center" lineHeight={0}>
            <Icon
              sx={{
                fontWeight: 'bold',
                color: ({ palette: { info } }) => info.main,
                mt: -0.5,
              }}
            >
              receipt_long
            </Icon>
            <MDTypography variant="button" fontWeight="regular" color="text">
              &nbsp;<strong>{orders.length}</strong> total orders
            </MDTypography>
          </MDBox>
        </MDBox>
        <MDButton variant="outlined" color="info" size="small" onClick={fetchOrders}>
          <Icon sx={{ fontWeight: 'bold' }}>refresh</Icon>
          &nbsp;Refresh
        </MDButton>
      </MDBox>

      <MDBox p={2}>
        <Grid container spacing={2}>
          {orders.map((order) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={order.id}>
              <Card sx={{ p: 2, position: 'relative' }}>
                <MDBox display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <MDBox>
                    <MDTypography variant="button" fontWeight="medium">
                      Order #{order.id}
                    </MDTypography>
                    <MDTypography variant="caption" color="text" display="block">
                      Table {order.table_id}
                    </MDTypography>
                  </MDBox>
                  <MDBox display="flex" alignItems="center">
                    <MDBadge
                      badgeContent={order.status}
                      color={getStatusColor(order.status)}
                      variant="contained"
                      size="xs"
                    />
                    <IconButton
                      size="small"
                      onClick={(e) => handleMenuOpen(e, order)}
                      sx={{ ml: 1 }}
                    >
                      <Icon fontSize="small">more_vert</Icon>
                    </IconButton>
                  </MDBox>
                </MDBox>

                <MDBox mb={2}>
                  <MDTypography variant="caption" color="text">
                    {formatDateTime(order.created_at)}
                  </MDTypography>
                  <MDTypography variant="caption" color="text" display="block">
                    Items: {order.item_count || 0}
                  </MDTypography>
                </MDBox>

                <MDBox display="flex" justifyContent="space-between" alignItems="center">
                  <MDTypography variant="h6" color="success" fontWeight="bold">
                    NRS {parseFloat(order.total_amount || 0).toFixed(2)}
                  </MDTypography>
                </MDBox>
              </Card>
            </Grid>
          ))}

          {orders.length === 0 && (
            <Grid item xs={12}>
              <MDBox
                display="flex"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                p={4}
                sx={{
                  border: '2px dashed',
                  borderColor: ({ palette: { grey } }) => grey[300],
                  borderRadius: 'lg',
                }}
              >
                <Icon sx={{ fontSize: 48, color: ({ palette: { grey } }) => grey[400], mb: 2 }}>
                  receipt_long
                </Icon>
                <MDTypography variant="h6" color="text" mb={1}>
                  No Orders Found
                </MDTypography>
                <MDTypography variant="body2" color="text" textAlign="center">
                  Orders placed through the POS system will appear here.
                </MDTypography>
              </MDBox>
            </Grid>
          )}
        </Grid>
      </MDBox>

      {/* Action Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem onClick={() => reprintKOT(selectedOrder?.id)}>
          <Icon sx={{ mr: 1 }}>print</Icon>
          Reprint KOT
        </MenuItem>
        {selectedOrder?.status === 'placed' && (
          <MenuItem onClick={() => updateOrderStatus(selectedOrder.id, 'preparing')}>
            <Icon sx={{ mr: 1 }}>restaurant</Icon>
            Mark as Preparing
          </MenuItem>
        )}
        {selectedOrder?.status === 'preparing' && (
          <MenuItem onClick={() => updateOrderStatus(selectedOrder.id, 'ready')}>
            <Icon sx={{ mr: 1 }}>check_circle</Icon>
            Mark as Ready
          </MenuItem>
        )}
        {selectedOrder?.status === 'ready' && (
          <MenuItem onClick={() => updateOrderStatus(selectedOrder.id, 'served')}>
            <Icon sx={{ mr: 1 }}>done_all</Icon>
            Mark as Served
          </MenuItem>
        )}
        <MenuItem onClick={() => updateOrderStatus(selectedOrder?.id, 'cancelled')}>
          <Icon sx={{ mr: 1 }}>cancel</Icon>
          Cancel Order
        </MenuItem>
      </Menu>
    </Card>
  );
}

export default OrderHistory;
