/**
 * Takeaway Management - Main Layout Component
 * Similar to Order Management but for takeaway orders
 */

/* eslint-disable react/prop-types */

import { useState, useEffect } from "react";

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import Icon from "@mui/material/Icon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import IconButton from "@mui/material/IconButton";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import MDBadge from "components/MDBadge";
import MDInput from "components/MDInput";

// Material Dashboard 2 React example components
import DashboardLayout from "examples/LayoutContainers/DashboardLayout";
import DashboardNavbar from "examples/Navbars/DashboardNavbar";
import Footer from "examples/Footer";
import DataTable from "examples/Tables/DataTable";

// Context
import { useData } from "context/DataContext";

// API Base URL
// const API_BASE = "http://localhost:8080/admin";

const API_BASE = `${process.env.REACT_APP_API_URL}`;

function TakeawayManagement() {
  const { refreshOrderRelatedData } = useData();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Company settings state
  const [companySettings, setCompanySettings] = useState({});

  // Dialog states
  const [statusDialog, setStatusDialog] = useState({ open: false, order: null });
  const [kotDialog, setKotDialog] = useState({ open: false, order: null });
  const [viewDialog, setViewDialog] = useState({ open: false, order: null });
  const [checkoutDialog, setCheckoutDialog] = useState({ open: false, order: null });
  const [paymentDialog, setPaymentDialog] = useState({ open: false, order: null, billData: null });
  const [paymentMethodDialog, setPaymentMethodDialog] = useState({ open: false, order: null });

  // Checkout states
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("percentage"); // "percentage" or "fixed"
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");

  // Snackbar states
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Menu states
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Date filter state
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0]; // Format as YYYY-MM-DD
  });

  // Fetch takeaway orders from API
  const fetchTakeawayOrders = async (date = null) => {
    try {
      setLoading(true);
      const dateParam = date || selectedDate;
      const url = dateParam
        ? `${API_BASE}/takeaway-orders?date=${dateParam}`
        : `${API_BASE}/takeaway-orders`;
      const response = await fetch(url);
      if (response.ok) {
        const result = await response.json();
        const data = result.data || [];

        // Fix orders with empty/null status and map database values to display values
        const ordersWithStatus = data.map((order) => ({
          ...order,
          status: order.status === "" ? "pending" : order.status || "pending", // Map empty to pending, null to pending
        }));

        setOrders(ordersWithStatus);
      } else {
        showSnackbar("Failed to fetch takeaway orders", "error");
      }
    } catch (error) {
      console.error("Error fetching takeaway orders:", error);
      showSnackbar("Network error: Failed to fetch takeaway orders", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTakeawayOrders();
    fetchCompanySettings();
  }, [selectedDate]);

  // Fetch company settings
  const fetchCompanySettings = async () => {
    try {
      const response = await fetch(`${API_BASE}/company-settings`);
      if (response.ok) {
        const result = await response.json();
        setCompanySettings(result.data || {});
      } else {
        console.error("Failed to fetch company settings");
        // Set default company name if API fails
        setCompanySettings({ company_name: "Deskgoo Consulting" });
      }
    } catch (error) {
      console.error("Error fetching company settings:", error);
      setCompanySettings({ company_name: "Deskgoo Consulting" });
    }
  };

  // Snackbar helper
  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  // Handle menu actions
  const handleMenuOpen = (event, order) => {
    setAnchorEl(event.currentTarget);
    setSelectedOrder(order);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedOrder(null);
  };

  // Update order status
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      setLoading(true); // Show loading state
      showSnackbar(`Updating order status to ${newStatus}...`, "info");

      const url = `${API_BASE}/orders/${orderId}/status`;

      const response = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        const responseData = await response.json();

        // Update the specific order in state immediately
        setOrders((prevOrders) =>
          prevOrders.map((order) =>
            order.id === orderId ? { ...order, status: newStatus } : order
          )
        );

        // Also refresh the full list to ensure consistency
        await fetchTakeawayOrders();

        // Refresh table status and dashboard stats immediately for ALL status changes
        refreshOrderRelatedData();

        showSnackbar(`Order #${orderId} status updated to ${newStatus.toUpperCase()}`, "success");
        setStatusDialog({ open: false, order: null });
      } else {
        const errorData = await response.json();
        showSnackbar(`Failed to update status: ${errorData.message || "Unknown error"}`, "error");
      }
    } catch (error) {
      console.error(" Network error updating order status:", error);
      showSnackbar("Network error: Failed to update status", "error");
    } finally {
      setLoading(false);
    }
  };

  // Update payment method for an order
  const updatePaymentMethod = async (orderId, paymentMethod) => {
    try {
      setLoading(true);
      showSnackbar(`Updating payment method to ${paymentMethod}...`, "info");

      const url = `${API_BASE}/orders/${orderId}/payment-method`;

      const response = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ payment_method: paymentMethod }),
      });

      if (response.ok) {
        // Update the specific order in state immediately
        setOrders((prevOrders) =>
          prevOrders.map((order) =>
            order.id === orderId ? { ...order, payment_method: paymentMethod } : order
          )
        );

        // Also refresh the full list to ensure consistency
        await fetchTakeawayOrders();

        showSnackbar(
          `Order #${orderId} payment method updated to ${paymentMethod.toUpperCase()}`,
          "success"
        );
        setPaymentMethodDialog({ open: false, order: null });
      } else {
        const errorData = await response.json();
        console.error(" Failed to update payment method:", errorData);
        showSnackbar(
          `Failed to update payment method: ${errorData.message || "Unknown error"}`,
          "error"
        );
      }
    } catch (error) {
      console.error("Network error updating payment method:", error);
      showSnackbar("Network error: Failed to update payment method", "error");
    } finally {
      setLoading(false);
    }
  };

  // Generate and print Kitchen-only orders
  const generateAndPrintKitchenOnly = (order) => {
    const kotWindow = window.open("", "_blank");
    const kotContent = generateKitchenOnlyContent(order);

    kotWindow.document.write(kotContent);
    kotWindow.document.close();

    setTimeout(() => {
      kotWindow.print();
      kotWindow.close();
    }, 500);
  };

  // Generate and print Bar-only orders
  const generateAndPrintBarOnly = (order) => {
    const botWindow = window.open("", "_blank");
    const botContent = generateBarOnlyContent(order);

    botWindow.document.write(botContent);
    botWindow.document.close();

    setTimeout(() => {
      botWindow.print();
      botWindow.close();
    }, 500);
  };

  // Generate Kitchen-only content
  const generateKitchenOnlyContent = (order) => {
    const orderDate = new Date(order.created_at).toLocaleString();

    // Filter only kitchen items (print_kot = 1)
    const kitchenItems =
      order.items?.filter((item) => item.print_kot === 1 || item.print_kot === "1") || [];

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>KOT - Takeaway Order #${order.id}</title>
        <style>
          body { font-family: monospace; font-size: 12px; margin: 0; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
          .order-info { margin-bottom: 15px; }
          .items-table { width: 100%; border-collapse: collapse; }
          .items-table th, .items-table td { border: 1px solid #000; padding: 5px; text-align: left; }
          .items-table th { background-color: #f0f0f0; }
          .footer { margin-top: 20px; text-align: center; border-top: 1px solid #000; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>KITCHEN ORDER TICKET</h2>
          <p>Takeaway Order #${order.id}</p>
        </div>

        <div class="order-info">
          <p><strong>Takeaway:</strong> ${
            order.takeaway_number || `T${order.takeaway_id.toString().padStart(3, "0")}`
          }</p>
          <p><strong>Date:</strong> ${orderDate}</p>
          <p><strong>Status:</strong> ${
            order.status === "completed"
              ? "Completed"
              : order.status === "pending"
              ? "Pending"
              : order.status === "paid"
              ? "Paid"
              : order.status
          }</p>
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
              kitchenItems.length > 0
                ? kitchenItems
                    .map(
                      (item) => `
              <tr>
                <td>${item.menu_item_name || item.name || "Unknown Item"}</td>
                <td>${item.quantity}</td>
                <td>${item.notes || item.note || "-"}</td>
              </tr>
            `
                    )
                    .join("")
                : '<tr><td colspan="3">No kitchen items found</td></tr>'
            }
          </tbody>
        </table>

        <div class="footer">
          <p>Kitchen Orders Only - Takeaway</p>
          <p>Please prepare the above items</p>
        </div>
      </body>
      </html>
    `;
  };

  // Generate Bar-only content
  const generateBarOnlyContent = (order) => {
    const orderDate = new Date(order.created_at).toLocaleString();

    // Filter only bar items (print_bot = 1)
    const barItems =
      order.items?.filter((item) => item.print_bot === 1 || item.print_bot === "1") || [];

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>BOT - Takeaway Order #${order.id}</title>
        <style>
          body { font-family: monospace; font-size: 12px; margin: 0; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
          .order-info { margin-bottom: 15px; }
          .items-table { width: 100%; border-collapse: collapse; }
          .items-table th, .items-table td { border: 1px solid #000; padding: 5px; text-align: left; }
          .items-table th { background-color: #f0f0f0; }
          .footer { margin-top: 20px; text-align: center; border-top: 1px solid #000; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>BAR ORDER TICKET</h2>
          <p>Takeaway Order #${order.id}</p>
        </div>

        <div class="order-info">
          <p><strong>Takeaway:</strong> ${
            order.takeaway_number || `T${order.takeaway_id.toString().padStart(3, "0")}`
          }</p>
          <p><strong>Date:</strong> ${orderDate}</p>
          <p><strong>Status:</strong> ${
            order.status === "completed"
              ? "Completed"
              : order.status === "pending"
              ? "Pending"
              : order.status === "paid"
              ? "Paid"
              : order.status
          }</p>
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
              barItems.length > 0
                ? barItems
                    .map(
                      (item) => `
              <tr>
                <td>${item.menu_item_name || item.name || "Unknown Item"}</td>
                <td>${item.quantity}</td>
                <td>${item.notes || item.note || "-"}</td>
              </tr>
            `
                    )
                    .join("")
                : '<tr><td colspan="3">No bar items found</td></tr>'
            }
          </tbody>
        </table>

        <div class="footer">
          <p>Bar Orders Only - Takeaway</p>
          <p>Please prepare the above beverages</p>
        </div>
      </body>
      </html>
    `;
  };

  // Handle checkout
  const handleCheckout = (order) => {
    console.log("Opening checkout for takeaway order:", order);
    setCheckoutDialog({ open: true, order });
    setDiscount(0); // Reset discount
    setDiscountType("percentage");
  };

  // Calculate bill totals
  const calculateBillTotals = (order, discountAmount, discountType) => {
    const subtotal = parseFloat(order.total_amount || 0);
    let discountValue = 0;

    if (discountType === "percentage") {
      discountValue = (subtotal * discountAmount) / 100;
    } else {
      discountValue = parseFloat(discountAmount || 0);
    }

    // Calculate VAT (13%) on the amount after discount
    const amountAfterDiscount = subtotal - discountValue;
    const vatValue = amountAfterDiscount * 0.13;

    const total = amountAfterDiscount + vatValue;

    return {
      subtotal,
      discount: discountValue,
      vat: vatValue,
      total: total > 0 ? total : 0,
    };
  };

  // Process checkout
  const processCheckout = () => {
    const billData = calculateBillTotals(checkoutDialog.order, discount, discountType);
    setPaymentDialog({
      open: true,
      order: checkoutDialog.order,
      billData,
    });
    setCheckoutDialog({ open: false, order: null });
  };

  // Complete payment
  const completePayment = async () => {
    try {
      const order = paymentDialog.order;
      const billData = paymentDialog.billData;

      // Use the new checkout endpoint that properly handles takeaway orders
      const checkoutResponse = await fetch(`${API_BASE}/orders/${order.id}/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          payment_method: selectedPaymentMethod.toLowerCase(),
          discount_amount: billData.discount,
          discount_type: discountType,
          vat_amount: billData.vat,
          vat_percentage: 13,
          final_total: billData.total,
        }),
      });

      if (checkoutResponse.ok) {
        const result = await checkoutResponse.json();

        // Generate and print customer invoice
        generateAndPrintInvoice(order, billData, selectedPaymentMethod);

        showSnackbar("Checkout completed successfully!", "success");
        setPaymentDialog({ open: false, order: null, billData: null });
        setSelectedPaymentMethod("");

        // Refresh all related data (orders, takeaways, dashboard stats) immediately
        refreshOrderRelatedData();
        // Also refresh local orders list
        fetchTakeawayOrders();
      } else {
        const errorData = await checkoutResponse.json();
        showSnackbar(
          `Failed to complete checkout: ${errorData.message || "Unknown error"}`,
          "error"
        );
      }
    } catch (error) {
      console.error("Error completing payment:", error);
      showSnackbar("Payment processing failed", "error");
    }
  };

  // Print only Kitchen items (KOT)
  const printKitchenOnly = (order) => {
    console.log("Printing Kitchen Orders only:", order);
    generateAndPrintKitchenOnly(order);
    showSnackbar("Kitchen orders printed successfully", "success");
  };

  // Print only Bar items (BOT)
  const printBarOnly = (order) => {
    console.log("Printing Bar Orders only:", order);
    generateAndPrintBarOnly(order);
    showSnackbar("Bar orders printed successfully", "success");
  };

  // Print System Invoice
  const printSystemInvoice = (order) => {
    const invoiceWindow = window.open("", "_blank");
    const invoiceContent = generateSystemInvoiceContent(order, companySettings);

    invoiceWindow.document.write(invoiceContent);
    invoiceWindow.document.close();

    setTimeout(() => {
      invoiceWindow.print();
      invoiceWindow.close();
    }, 500);

    showSnackbar("System invoice printed successfully", "success");
  };

  // Generate and print customer invoice
  const generateAndPrintInvoice = (order, billData, paymentMethod) => {
    const invoiceWindow = window.open("", "_blank");
    const invoiceContent = generateInvoiceContent(order, billData, paymentMethod, companySettings);

    invoiceWindow.document.write(invoiceContent);
    invoiceWindow.document.close();

    setTimeout(() => {
      invoiceWindow.print();
      invoiceWindow.close();
    }, 500);
  };

  // Generate invoice content
  const generateInvoiceContent = (order, billData, paymentMethod, companySettings) => {
    const orderDate = new Date(order.created_at).toLocaleString();

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice - Takeaway Order #${order.id}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            font-size: 12px;
            margin: 0;
            padding: 20px;
            max-width: 300px;
            margin: 0 auto;
          }
          .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 2px solid #000;
            padding-bottom: 10px;
            margin-bottom: 15px;
            min-height: 50px;
          }
          .company-info {
            flex: 1;
            text-align: left;
          }
          .company-name {
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .company-address {
            font-size: 9px;
            color: #666;
            margin-bottom: 2px;
          }
          .contact-info {
            font-size: 8px;
            color: #666;
            margin-bottom: 2px;
          }
          .vat-info {
            font-size: 8px;
            color: #666;
          }
          .invoice-title {
            flex: 0 0 auto;
            font-size: 14px;
            font-weight: bold;
            text-align: right;
            border: 1px solid #000;
            padding: 5px 8px;
            background-color: #f0f0f0;
          }
          .order-info { margin-bottom: 15px; }
          .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
          }
          .items-table th, .items-table td {
            padding: 5px;
            text-align: left;
            border-bottom: 1px solid #ddd;
          }
          .items-table th {
            background-color: #f0f0f0;
            font-weight: bold;
          }
          .total-section {
            border-top: 2px solid #000;
            padding-top: 10px;
            margin-top: 15px;
          }
          .total-line {
            display: flex;
            justify-content: space-between;
            margin-bottom: 5px;
          }
          .grand-total {
            font-weight: bold;
            font-size: 14px;
            border-top: 1px solid #000;
            padding-top: 5px;
            margin-top: 5px;
          }
          .footer {
            text-align: center;
            margin-top: 20px;
            border-top: 1px solid #000;
            padding-top: 10px;
          }
          .social-qr {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin-top: 10px;
          }
          .qr-code {
            width: 40px;
            height: 40px;
            border: 1px solid #ccc;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 8px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-info">
            <div class="company-name">${companySettings.company_name || "Restaurant Name"}</div>
            ${
              companySettings.address
                ? `<div class="company-address">${companySettings.address}</div>`
                : ""
            }
            <div class="contact-info">
              ${companySettings.phone ? `Tel: ${companySettings.phone}` : ""}
              ${companySettings.phone && companySettings.email ? " | " : ""}
              ${companySettings.email ? `Email: ${companySettings.email}` : ""}
            </div>
            ${
              companySettings.vat_number
                ? `<div class="vat-info">VAT: ${companySettings.vat_number}</div>`
                : ""
            }
          </div>
          <div class="invoice-title">BILL</div>
        </div>

        <div class="order-info">
          <p><strong>Takeaway:</strong> ${
            order.takeaway_number || `T${order.takeaway_id.toString().padStart(3, "0")}`
          }</p>
          <p><strong>Date:</strong> ${orderDate}</p>
          <p><strong>Invoice No:</strong> INV-${order.id.toString().padStart(4, "0")}</p>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>SubTotal</th>
            </tr>
          </thead>
          <tbody>
            ${
              order.items && order.items.length > 0
                ? order.items
                    .map(
                      (item) => `
              <tr>
                <td>${item.menu_item_name || item.name || "Unknown Item"}</td>
                <td>${item.quantity}</td>
                <td>NRS ${parseFloat(item.total_price || item.total || 0).toFixed(2)}</td>
              </tr>
            `
                    )
                    .join("")
                : '<tr><td colspan="3">No items found</td></tr>'
            }
          </tbody>
        </table>

        <div class="total-section">
          <div class="total-line">
            <span>Subtotal:</span>
            <span>NRS ${billData.subtotal.toFixed(2)}</span>
          </div>
          ${
            billData.discount > 0
              ? `
          <div class="total-line">
            <span>Discount:</span>
            <span>- NRS ${billData.discount.toFixed(2)}</span>
          </div>
          `
              : ""
          }
          <div class="total-line grand-total">
            <span>Total:</span>
            <span>NRS ${billData.total.toFixed(2)}</span>
          </div>
        </div>

        <div class="footer">
          <p><strong>Thank you! Visit Again Soon!</strong></p>
          
        </div>
      </body>
      </html>
    `;
  };

  // Print saved customer invoice
  const printSavedCustomerInvoice = async (order) => {
    try {
      console.log("Printing saved customer invoice for takeaway order:", order.id);

      const response = await fetch(`${API_BASE}/orders/${order.id}/print-invoice`);
      const result = await response.json();

      if (response.ok) {
        if (result.success && result.invoice_html) {
          // Open new window and print the saved invoice
          const invoiceWindow = window.open("", "_blank");
          invoiceWindow.document.write(result.invoice_html);
          invoiceWindow.document.close();

          setTimeout(() => {
            invoiceWindow.print();
            invoiceWindow.close();
          }, 500);

          showSnackbar("Customer invoice printed successfully", "success");
        } else {
          console.error("Failed to get invoice:", result);
          showSnackbar("Failed to print invoice: " + (result.error || "Unknown error"), "error");
        }
      } else {
        console.error("HTTP error:", response.status, result);
        showSnackbar("Failed to print invoice: Server error", "error");
      }
    } catch (error) {
      console.error("Error printing saved customer invoice:", error);
      showSnackbar("Failed to print customer invoice", "error");
    }
  };

  // Generate system invoice content
  const generateSystemInvoiceContent = (order, companySettings) => {
    const orderDate = new Date(order.created_at).toLocaleString();

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>System Invoice - Takeaway Order #${order.id}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            font-size: 12px;
            margin: 0;
            padding: 20px;
            max-width: 800px;
            margin: 0 auto;
          }
          .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 2px solid #000;
            padding-bottom: 15px;
            margin-bottom: 20px;
            min-height: 60px;
          }
          .company-info {
            flex: 1;
            text-align: left;
          }
          .company-name {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .company-address {
            font-size: 11px;
            color: #666;
            margin-bottom: 3px;
          }
          .contact-info {
            font-size: 10px;
            color: #666;
            margin-bottom: 3px;
          }
          .vat-info {
            font-size: 10px;
            color: #666;
          }
          .invoice-title {
            flex: 0 0 auto;
            font-size: 16px;
            font-weight: bold;
            text-align: right;
            border: 2px solid #000;
            padding: 10px 15px;
            background-color: #f0f0f0;
          }
          .order-info {
            margin-bottom: 15px;
            display: flex;
            justify-content: space-between;
          }
          .info-section {
            flex: 1;
          }
          .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
          }
          .items-table th, .items-table td {
            border: 1px solid #000;
            padding: 8px;
            text-align: left;
          }
          .items-table th {
            background-color: #f5f5f5;
            font-weight: bold;
          }
          .items-table .text-right {
            text-align: right;
          }
          .items-table .text-center {
            text-align: center;
          }
          .summary-section {
            border-top: 2px solid #000;
            padding-top: 15px;
            margin-top: 15px;
          }
          .summary-title {
            font-size: 14px;
            font-weight: bold;
            margin-bottom: 10px;
          }
          .summary-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 5px;
          }
          .total-row {
            border-top: 1px solid #000;
            padding-top: 5px;
            margin-top: 5px;
            font-weight: bold;
            font-size: 14px;
          }
          .payment-details {
            margin-top: 20px;
            display: flex;
            justify-content: space-between;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            border-top: 1px solid #000;
            padding-top: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="company-info">
            <div class="company-name">${companySettings.company_name || "Restaurant Name"}</div>
            ${
              companySettings.address
                ? `<div class="company-address">${companySettings.address}</div>`
                : ""
            }
            <div class="contact-info">
              ${companySettings.phone ? `Tel: ${companySettings.phone}` : ""}
              ${companySettings.phone && companySettings.email ? " | " : ""}
              ${companySettings.email ? `Email: ${companySettings.email}` : ""}
            </div>
            ${
              companySettings.vat_number || companySettings.pan_number
                ? `<div class="vat-info">
                    ${companySettings.vat_number ? `VAT: ${companySettings.vat_number}` : ""}
                    ${companySettings.vat_number && companySettings.pan_number ? " | " : ""}
                    ${companySettings.pan_number ? `PAN: ${companySettings.pan_number}` : ""}
                   </div>`
                : ""
            }
          </div>
          <div class="invoice-title">INVOICE</div>
        </div>

        <div class="order-info">
          <div class="info-section">
            <p><strong>Invoice No:</strong> INV-${order.id.toString().padStart(4, "0")}</p>
          </div>
          <div class="info-section" style="text-align: right;">
            <p><strong>Date:</strong> ${orderDate}</p>
            <p><strong>Takeaway:</strong> ${
              order.takeaway_number || `T${order.takeaway_id.toString().padStart(3, "0")}`
            }</p>
          </div>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Item Name</th>
              <th class="text-center">Qty</th>
              <th class="text-right">Unit Price</th>
              <th class="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            ${
              order.items && order.items.length > 0
                ? order.items
                    .map(
                      (item) => `
              <tr>
                <td>${item.menu_item_name || item.name || "Unknown Item"}</td>
                <td class="text-center">${item.quantity}</td>
                <td class="text-right">NRS ${parseFloat(item.unit_price || item.price || 0).toFixed(
                  2
                )}</td>
                <td class="text-right">NRS ${parseFloat(
                  item.total_price || item.total || 0
                ).toFixed(2)}</td>
              </tr>
            `
                    )
                    .join("")
                : '<tr><td colspan="4">No items found</td></tr>'
            }
          </tbody>
        </table>

        <div class="summary-section">
          <div class="summary-title">Summary:</div>

          <div style="display: flex; justify-content: flex-end;">
            <div style="width: 200px;">
              <div class="summary-row">
                <span>Subtotal:</span>
                <span>NRS ${parseFloat(order.total_amount || 0).toFixed(2)}</span>
              </div>

              <div class="summary-row">
                <span>Discount:</span>
                <span>- NRS ${parseFloat(order.discount_amount || 0).toFixed(2)}</span>
              </div>

              <div class="summary-row">
                <span>VAT (13%):</span>
                <span>NRS ${parseFloat(order.vat_amount || 0).toFixed(2)}</span>
              </div>

              <div class="summary-row total-row">
                <span>Total Amount:</span>
                <span>NRS ${(
                  parseFloat(order.total_amount || 0) -
                  parseFloat(order.discount_amount || 0) +
                  parseFloat(order.vat_amount || 0)
                ).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="payment-details">
          <div>
            <p><strong>Payment Method:</strong> ${order.payment_method || "Not Set"}</p>
            <p><strong>Payment Status:</strong> ${
              order.status === "paid" || order.status === "completed"
                ? "Paid"
                : order.status === "pending"
                ? "Pending"
                : order.status === "cancelled"
                ? "Cancelled"
                : "Unknown"
            }</p>
          </div>
          <div style="text-align: right;">
            <p><strong>Order Status:</strong> ${getStatusDisplayText(order.status)}</p>
            ${order.notes ? `<p><strong>Remarks:</strong> ${order.notes}</p>` : ""}
          </div>
        </div>

        <div class="footer">
          <p><strong>Thank you for your business!</strong></p>
         
        </div>
      </body>
      </html>
    `;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "draft":
      case "pending": // New status system
        return "warning";
      case "paid":
      case "completed": // New status system
        return "success";
      case "cancelled":
        return "error";
      default:
        return "secondary";
    }
  };

  const getStatusDisplayText = (status) => {
    switch (status) {
      case "draft":
      case "pending": // New status system
        return "Pending";
      case "paid":
      case "completed": // New status system
        return "Completed";
      case "cancelled":
        return "Cancelled";
      default:
        return status || "Unknown";
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  // Table columns for DataTable
  const columns = [
    {
      Header: "Takeaway",
      accessor: "takeaway_number",
      width: "15%",
      Cell: ({ row }) => {
        const order = row.original;
        return order.takeaway_number || `Takeaway ${order.takeaway_id}`;
      },
    },
    {
      Header: "Status",
      accessor: "status",
      width: "15%",
      Cell: ({ value }) => (
        <MDBadge
          badgeContent={getStatusDisplayText(value)}
          color={getStatusColor(value)}
          variant="contained"
          size="sm"
        />
      ),
    },
    {
      Header: "Payment Method",
      accessor: "payment_method",
      width: "15%",
      Cell: ({ value }) => (
        <MDTypography variant="caption" color={value ? "success" : "warning"}>
          {value || "Not Set"}
        </MDTypography>
      ),
    },
    {
      Header: "Total Amount",
      accessor: "total_amount",
      width: "15%",
      Cell: ({ row }) => {
        const order = row.original;
        const subtotal = parseFloat(order.total_amount || 0);
        const discount = parseFloat(order.discount_amount || 0);
        const vat = parseFloat(order.vat_amount || 0);
        const total = subtotal - discount + vat;
        return `NRS ${total.toFixed(2)}`;
      },
    },
    {
      Header: "Items",
      accessor: "items",
      width: "25%",
      Cell: ({ row }) => {
        const order = row.original;
        if (order.items && order.items.length > 0) {
          return (
            <MDBox>
              {order.items.slice(0, 2).map((item, index) => (
                <MDTypography key={index} variant="caption" display="block">
                  {item.menu_item_name || item.name || "Unknown Item"} x{item.quantity}
                </MDTypography>
              ))}
              {order.items.length > 2 && (
                <MDTypography variant="caption" color="text">
                  +{order.items.length - 2} more...
                </MDTypography>
              )}
            </MDBox>
          );
        }
        return <MDTypography variant="caption">No items</MDTypography>;
      },
    },
    {
      Header: "Actions",
      accessor: "actions",
      width: "15%",
      Cell: ({ row }) => (
        <MDBox display="flex" alignItems="center" gap={1} flexWrap="wrap">
          <MDButton
            variant="outlined"
            color="info"
            size="small"
            onClick={() => setViewDialog({ open: true, order: row.original })}
            sx={{ fontSize: "0.7rem", padding: "3px 8px", minWidth: "auto" }}
          >
            <Icon sx={{ fontSize: "20px", mr: 0.5 }}>visibility</Icon>
            View
          </MDButton>
          <MDButton
            variant="outlined"
            color="success"
            size="small"
            onClick={() => printKitchenOnly(row.original)}
            sx={{ fontSize: "0.7rem", padding: "3px 8px", minWidth: "auto" }}
          >
            <Icon sx={{ mr: 0.5 }}>restaurant</Icon>
            Kitchen
          </MDButton>
          <MDButton
            variant="outlined"
            color="secondary"
            size="small"
            onClick={() => printBarOnly(row.original)}
            sx={{ fontSize: "0.7rem", padding: "3px 8px", minWidth: "auto" }}
          >
            <Icon sx={{ mr: 0.5 }}>local_bar</Icon>
            Bar
          </MDButton>
          <MDButton
            variant="outlined"
            color="info"
            size="small"
            sx={{ fontSize: "0.7rem", padding: "3px 8px", minWidth: "auto" }}
            onClick={() => {
              console.log("Print Customer Invoice clicked for takeaway order:", row.original);
              printSavedCustomerInvoice(row.original);
            }}
            disabled={row.original.status === "pending" || row.original.status === "cancelled"}
            title={
              row.original.status === "pending"
                ? "Invoice not available for pending orders. Complete checkout first."
                : row.original.status === "cancelled"
                ? "Invoice not available for cancelled orders."
                : "Print customer invoice"
            }
          >
            <Icon sx={{ mr: 0.5 }}>receipt</Icon>
            Print Invoice
          </MDButton>
          <MDButton
            variant="outlined"
            color="secondary"
            size="small"
            onClick={() => setStatusDialog({ open: true, order: row.original })}
            sx={{ fontSize: "0.7rem", padding: "3px 8px", minWidth: "auto" }}
          >
            <Icon sx={{ mr: 0.5 }}>edit</Icon>
            Status
          </MDButton>
        </MDBox>
      ),
    },
  ];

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
                <MDBox display="flex" justifyContent="space-between" alignItems="center">
                  <MDTypography variant="h6" color="white">
                    Takeaway Management
                  </MDTypography>
                  <MDBox display="flex" alignItems="center" gap={2}>
                    <MDInput
                      label="Filter by Date"
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      InputLabelProps={{ shrink: true }}
                      sx={{ minWidth: "150px" }}
                    />
                    <MDButton variant="contained" color="dark" onClick={fetchTakeawayOrders}>
                      <Icon sx={{ fontWeight: "bold" }}>refresh</Icon>
                      &nbsp;Refresh
                    </MDButton>
                  </MDBox>
                </MDBox>
              </MDBox>
              <MDBox pt={3}>
                <DataTable
                  key={orders.map((o) => `${o.id}-${o.status}`).join(",")}
                  table={{ columns, rows: orders }}
                  isSorted={false}
                  entriesPerPage={false}
                  showTotalEntries={false}
                  noEndBorder
                />
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>
      {/* Status Update Dialog */}
      <Dialog
        open={statusDialog.open}
        onClose={() => setStatusDialog({ open: false, order: null })}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Update Order Status</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Select the new status for Takeaway Order #{statusDialog.order?.id}
          </DialogContentText>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value=""
              label="Status"
              onChange={(e) => {
                updateOrderStatus(statusDialog.order.id, e.target.value);
              }}
            >
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={() => setStatusDialog({ open: false, order: null })}>Cancel</MDButton>
        </DialogActions>
      </Dialog>
      {/* View Order Dialog */}
      <Dialog
        open={viewDialog.open}
        onClose={() => setViewDialog({ open: false, order: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <MDBox display="flex" justifyContent="space-between" alignItems="center">
            <MDTypography variant="h5" fontWeight="bold">
              {companySettings.company_name || "Deskgoo Consulting"}
            </MDTypography>
            <MDTypography variant="h6" color="info">
              SYSTEM INVOICE
            </MDTypography>
          </MDBox>
        </DialogTitle>
        <DialogContent>
          {viewDialog.order && (
            <MDBox>
              {/* Invoice Header */}
              <MDBox
                sx={{
                  borderBottom: 2,
                  borderColor: "grey.300",
                  pb: 2,
                  mb: 3,
                  bgcolor: "grey.50",
                  p: 2,
                  borderRadius: 1,
                }}
              >
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <MDTypography variant="body2" fontWeight="bold">
                      Invoice No: INV-{viewDialog.order.id.toString().padStart(4, "0")}
                    </MDTypography>
                    <MDTypography variant="body2" fontWeight="bold">
                      Order No: {viewDialog.order.id}
                    </MDTypography>
                  </Grid>
                  <Grid item xs={6}>
                    <MDTypography variant="body2" fontWeight="bold">
                      Date:{" "}
                      {new Date(viewDialog.order.created_at).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </MDTypography>
                    <MDTypography variant="body2" fontWeight="bold">
                      Takeaway:{" "}
                      {viewDialog.order.takeaway_number ||
                        `Takeaway ${viewDialog.order.takeaway_id}`}
                    </MDTypography>
                  </Grid>
                </Grid>
              </MDBox>

              {/* Items Section */}
              <MDBox mb={3}>
                <MDTypography variant="h6" fontWeight="bold" mb={2}>
                  Items:
                </MDTypography>

                {/* Items Table Header */}
                <Grid
                  container
                  spacing={1}
                  sx={{ bgcolor: "grey.100", p: 1, borderRadius: 1, mb: 1 }}
                >
                  <Grid item xs={5}>
                    <MDTypography variant="button" fontWeight="bold">
                      Item Name
                    </MDTypography>
                  </Grid>
                  <Grid item xs={2}>
                    <MDTypography variant="button" fontWeight="bold" textAlign="center">
                      Qty
                    </MDTypography>
                  </Grid>
                  <Grid item xs={2.5}>
                    <MDTypography variant="button" fontWeight="bold" textAlign="right">
                      Unit Price
                    </MDTypography>
                  </Grid>
                  <Grid item xs={2.5}>
                    <MDTypography variant="button" fontWeight="bold" textAlign="right">
                      Total
                    </MDTypography>
                  </Grid>
                </Grid>

                {/* Items Rows */}
                {viewDialog.order.items && viewDialog.order.items.length > 0 ? (
                  viewDialog.order.items.map((item, index) => (
                    <Grid
                      container
                      spacing={1}
                      key={index}
                      sx={{
                        p: 1,
                        borderBottom: 1,
                        borderColor: "grey.200",
                        "&:hover": { bgcolor: "grey.50" },
                      }}
                    >
                      <Grid item xs={5}>
                        <MDTypography variant="body2">
                          {item.menu_item_name || item.name || "Unknown Item"}
                        </MDTypography>
                      </Grid>
                      <Grid item xs={2}>
                        <MDTypography variant="body2" textAlign="center">
                          {item.quantity}
                        </MDTypography>
                      </Grid>
                      <Grid item xs={2.5}>
                        <MDTypography variant="body2" textAlign="right">
                          {parseFloat(item.unit_price || item.price || 0).toFixed(2)}
                        </MDTypography>
                      </Grid>
                      <Grid item xs={2.5}>
                        <MDTypography variant="body2" textAlign="right" fontWeight="medium">
                          {parseFloat(item.total_price || item.total || 0).toFixed(2)}
                        </MDTypography>
                      </Grid>
                    </Grid>
                  ))
                ) : (
                  <MDTypography variant="body2" textAlign="center" sx={{ py: 2 }}>
                    No items found
                  </MDTypography>
                )}
              </MDBox>

              {/* Summary Section */}
              <MDBox
                sx={{
                  borderTop: 2,
                  borderColor: "grey.300",
                  pt: 2,
                  bgcolor: "grey.50",
                  p: 2,
                  borderRadius: 1,
                }}
              >
                <MDTypography variant="h6" fontWeight="bold" mb={2}>
                  Summary:
                </MDTypography>

                <Grid container spacing={1}>
                  <Grid item xs={8}></Grid>
                  <Grid item xs={4}>
                    <MDBox display="flex" justifyContent="space-between" mb={1}>
                      <MDTypography variant="body2">Subtotal:</MDTypography>
                      <MDTypography variant="body2" fontWeight="medium">
                        {parseFloat(viewDialog.order.total_amount || 0).toFixed(2)}
                      </MDTypography>
                    </MDBox>

                    <MDBox display="flex" justifyContent="space-between" mb={1}>
                      <MDTypography variant="body2">Discount:</MDTypography>
                      <MDTypography variant="body2" color="error" fontWeight="medium">
                        {parseFloat(viewDialog.order.discount_amount || 0).toFixed(2)}
                      </MDTypography>
                    </MDBox>

                    <MDBox display="flex" justifyContent="space-between" mb={1}>
                      <MDTypography variant="body2">VAT (13%):</MDTypography>
                      <MDTypography variant="body2" fontWeight="medium">
                        {parseFloat(viewDialog.order.vat_amount || 0).toFixed(2)}
                      </MDTypography>
                    </MDBox>

                    <MDBox
                      display="flex"
                      justifyContent="space-between"
                      sx={{
                        borderTop: 1,
                        borderColor: "grey.400",
                        pt: 1,
                        mt: 1,
                      }}
                    >
                      <MDTypography variant="h6" fontWeight="bold">
                        Total Amount:
                      </MDTypography>
                      <MDTypography variant="h6" fontWeight="bold" color="success">
                        {(
                          parseFloat(viewDialog.order.total_amount || 0) -
                          parseFloat(viewDialog.order.discount_amount || 0) +
                          parseFloat(viewDialog.order.vat_amount || 0)
                        ).toFixed(2)}
                      </MDTypography>
                    </MDBox>
                  </Grid>
                </Grid>

                {/* Payment Details */}
                <MDBox mt={3}>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <MDTypography variant="body2">
                        <strong>Payment Method:</strong>{" "}
                        {viewDialog.order.payment_method || "Not Set"}
                      </MDTypography>
                      <MDTypography variant="body2">
                        <strong>Payment Status:</strong>{" "}
                        <MDBox
                          component="span"
                          px={1}
                          py={0.3}
                          borderRadius={1}
                          bgcolor={getStatusColor(viewDialog.order.status) + ".light"}
                          color={getStatusColor(viewDialog.order.status) + ".main"}
                          fontWeight="bold"
                          fontSize="0.75rem"
                        >
                          {viewDialog.order.status === "paid" ||
                          viewDialog.order.status === "completed"
                            ? "Paid"
                            : viewDialog.order.status === "pending"
                            ? "Pending"
                            : viewDialog.order.status === "cancelled"
                            ? "Cancelled"
                            : "Unknown"}
                        </MDBox>
                      </MDTypography>
                    </Grid>
                    <Grid item xs={6}>
                      <MDTypography variant="body2">
                        <strong>Order Status:</strong>{" "}
                        <MDBox
                          component="span"
                          px={1}
                          py={0.3}
                          borderRadius={1}
                          bgcolor={getStatusColor(viewDialog.order.status) + ".light"}
                          color={getStatusColor(viewDialog.order.status) + ".main"}
                          fontWeight="bold"
                          fontSize="0.75rem"
                        >
                          {getStatusDisplayText(viewDialog.order.status)}
                        </MDBox>
                      </MDTypography>
                      {viewDialog.order.notes && (
                        <MDTypography variant="body2">
                          <strong>Remarks:</strong> {viewDialog.order.notes}
                        </MDTypography>
                      )}
                    </Grid>
                  </Grid>
                </MDBox>
              </MDBox>
            </MDBox>
          )}
        </DialogContent>
        <DialogActions>
          <MDButton onClick={() => setViewDialog({ open: false, order: null })}>Close</MDButton>

          <MDButton color="info" onClick={() => printSystemInvoice(viewDialog.order)}>
            <Icon sx={{ mr: 1 }}>print</Icon>
            Print Invoice
          </MDButton>
        </DialogActions>
      </Dialog>
      {/* Action Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      >
        <MenuItem
          onClick={() => {
            setStatusDialog({ open: true, order: selectedOrder });
            handleMenuClose();
          }}
        >
          <Icon sx={{ mr: 1 }}>edit</Icon>
          Update Status
        </MenuItem>
        <MenuItem
          onClick={() => {
            printKOT(selectedOrder?.id);
            handleMenuClose();
          }}
        >
          <Icon sx={{ mr: 1 }}>print</Icon>
          Print KOT
        </MenuItem>
        <MenuItem
          onClick={() => {
            setViewDialog({ open: true, order: selectedOrder });
            handleMenuClose();
          }}
        >
          <Icon sx={{ mr: 1 }}>visibility</Icon>
          View Details
        </MenuItem>
      </Menu>
      {/* Checkout Dialog */}
      <Dialog
        open={checkoutDialog.open}
        onClose={() => setCheckoutDialog({ open: false, order: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <MDBox display="flex" alignItems="center">
            <Icon color="success" sx={{ mr: 1 }}>
              point_of_sale
            </Icon>
            Checkout -{" "}
            {checkoutDialog.order?.takeaway_number ||
              `Takeaway ${checkoutDialog.order?.takeaway_id}`}
          </MDBox>
        </DialogTitle>
        <DialogContent>
          {checkoutDialog.order && (
            <MDBox>
              {/* Order Items */}
              <MDBox mb={3}>
                <MDTypography variant="h6" mb={2}>
                  Order Items
                </MDTypography>
                <Grid container spacing={2}>
                  {checkoutDialog.order.items?.map((item, index) => (
                    <Grid item xs={12} key={index}>
                      <Card sx={{ p: 2 }}>
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={6}>
                            <MDTypography variant="button" fontWeight="medium">
                              {item.menu_item_name || item.name || "Unknown Item"}
                            </MDTypography>
                          </Grid>
                          <Grid item xs={2}>
                            <MDTypography variant="body2">Qty: {item.quantity}</MDTypography>
                          </Grid>
                          <Grid item xs={2}>
                            <MDTypography variant="body2">
                              @{parseFloat(item.unit_price || item.price || 0).toFixed(2)}
                            </MDTypography>
                          </Grid>
                          <Grid item xs={2}>
                            <MDTypography variant="button" fontWeight="bold" color="success">
                              NRS {parseFloat(item.total_price || item.total || 0).toFixed(2)}
                            </MDTypography>
                          </Grid>
                        </Grid>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </MDBox>

              {/* Discount Section */}
              <MDBox mb={3}>
                <MDTypography variant="h6" mb={2}>
                  Discount
                </MDTypography>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={4}>
                    <FormControl fullWidth>
                      <InputLabel>Discount Type</InputLabel>
                      <Select
                        value={discountType}
                        onChange={(e) => setDiscountType(e.target.value)}
                        label="Discount Type"
                        sx={{
                          fontSize: "1rem", // text size inside select
                          height: "2.4rem", // height of the select
                          "& .MuiSelect-select": {
                            padding: "10px", // control inner padding
                          },
                        }}
                      >
                        <MenuItem value="percentage">Percentage (%)</MenuItem>
                        <MenuItem value="fixed">Fixed Amount (NRS)</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={4}>
                    <TextField
                      fullWidth
                      label={`Discount ${discountType === "percentage" ? "%" : "Amount"}`}
                      type="number"
                      value={discount}
                      onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                      inputProps={{ min: 0, max: discountType === "percentage" ? 100 : undefined }}
                    />
                  </Grid>
                  <Grid item xs={4}>
                    <MDTypography variant="body2">
                      Discount: NRS{" "}
                      {calculateBillTotals(
                        checkoutDialog.order,
                        discount,
                        discountType
                      ).discount.toFixed(2)}
                    </MDTypography>
                  </Grid>
                </Grid>
              </MDBox>

              {/* Bill Summary */}
              <MDBox>
                <MDTypography variant="h6" mb={2}>
                  Bill Summary
                </MDTypography>
                <Card sx={{ p: 2, backgroundColor: "grey.100" }}>
                  <MDBox display="flex" justifyContent="space-between" mb={1}>
                    <MDTypography variant="body1">Subtotal:</MDTypography>
                    <MDTypography variant="body1">
                      NRS {parseFloat(checkoutDialog.order.total_amount || 0).toFixed(2)}
                    </MDTypography>
                  </MDBox>
                  <MDBox display="flex" justifyContent="space-between" mb={1}>
                    <MDTypography variant="body1">Discount:</MDTypography>
                    <MDTypography variant="body1" color="error">
                      - NRS{" "}
                      {calculateBillTotals(
                        checkoutDialog.order,
                        discount,
                        discountType
                      ).discount.toFixed(2)}
                    </MDTypography>
                  </MDBox>
                  <MDBox display="flex" justifyContent="space-between" mb={1}>
                    <MDTypography variant="body1">VAT (13%):</MDTypography>
                    <MDTypography variant="body1">
                      NRS{" "}
                      {calculateBillTotals(
                        checkoutDialog.order,
                        discount,
                        discountType
                      ).vat.toFixed(2)}
                    </MDTypography>
                  </MDBox>
                  <MDBox
                    display="flex"
                    justifyContent="space-between"
                    sx={{ borderTop: 1, borderColor: "grey.300", pt: 1 }}
                  >
                    <MDTypography variant="h6" fontWeight="bold">
                      Grand Total:
                    </MDTypography>
                    <MDTypography variant="h6" fontWeight="bold" color="success">
                      NRS{" "}
                      {calculateBillTotals(
                        checkoutDialog.order,
                        discount,
                        discountType
                      ).total.toFixed(2)}
                    </MDTypography>
                  </MDBox>
                </Card>
              </MDBox>
            </MDBox>
          )}
        </DialogContent>
        <DialogActions>
          <MDButton
            onClick={() => setCheckoutDialog({ open: false, order: null })}
            color="secondary"
          >
            Cancel
          </MDButton>
          <MDButton onClick={processCheckout} color="success" variant="gradient">
            <Icon sx={{ mr: 1 }}>payment</Icon>
            Proceed to Payment
          </MDButton>
        </DialogActions>
      </Dialog>
      {/* Payment Method Dialog */}
      <Dialog
        open={paymentDialog.open}
        onClose={() => setPaymentDialog({ open: false, order: null, billData: null })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <MDBox display="flex" alignItems="center">
            <Icon color="success" sx={{ mr: 1 }}>
              payment
            </Icon>
            Select Payment Method
          </MDBox>
        </DialogTitle>
        <DialogContent>
          <MDBox>
            <MDTypography variant="h6" mb={2} textAlign="center" color="success">
              Total Amount: NRS {paymentDialog.billData?.total.toFixed(2)}
            </MDTypography>

            <Grid container spacing={2}>
              <Grid item xs={6}>
                <MDButton
                  fullWidth
                  variant={selectedPaymentMethod === "Cash" ? "gradient" : "outlined"}
                  color={selectedPaymentMethod === "Cash" ? "success" : "secondary"}
                  onClick={() => setSelectedPaymentMethod("Cash")}
                  sx={{ height: 60 }}
                >
                  <Icon sx={{ mr: 1 }}>money</Icon>
                  Cash
                </MDButton>
              </Grid>
              <Grid item xs={6}>
                <MDButton
                  fullWidth
                  variant={selectedPaymentMethod === "Fonepay" ? "gradient" : "outlined"}
                  color={selectedPaymentMethod === "Fonepay" ? "success" : "secondary"}
                  onClick={() => setSelectedPaymentMethod("Fonepay")}
                  sx={{ height: 60 }}
                >
                  <Icon sx={{ mr: 1 }}>phone_android</Icon>
                  Fonepay
                </MDButton>
              </Grid>
              <Grid item xs={6}>
                <MDButton
                  fullWidth
                  variant={selectedPaymentMethod === "Card" ? "gradient" : "outlined"}
                  color={selectedPaymentMethod === "Card" ? "success" : "secondary"}
                  onClick={() => setSelectedPaymentMethod("Card")}
                  sx={{ height: 60 }}
                >
                  <Icon sx={{ mr: 1 }}>credit_card</Icon>
                  Card
                </MDButton>
              </Grid>
              <Grid item xs={6}>
                <MDButton
                  fullWidth
                  variant={selectedPaymentMethod === "Others" ? "gradient" : "outlined"}
                  color={selectedPaymentMethod === "Others" ? "success" : "secondary"}
                  onClick={() => setSelectedPaymentMethod("Others")}
                  sx={{ height: 60 }}
                >
                  <Icon sx={{ mr: 1 }}>more_horiz</Icon>
                  Others
                </MDButton>
              </Grid>
            </Grid>
          </MDBox>
        </DialogContent>
        <DialogActions>
          <MDButton
            onClick={() => setPaymentDialog({ open: false, order: null, billData: null })}
            color="secondary"
          >
            Back
          </MDButton>
          <MDButton
            onClick={completePayment}
            color="success"
            variant="gradient"
            disabled={!selectedPaymentMethod}
          >
            <Icon sx={{ mr: 1 }}>check_circle</Icon>
            Complete Payment
          </MDButton>
        </DialogActions>
      </Dialog>
      {/* Status Update Dialog */}
      <Dialog
        open={statusDialog.open}
        onClose={() => setStatusDialog({ open: false, order: null })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Update Order Status</DialogTitle>
        <DialogContent>
          <MDBox p={2}>
            <MDTypography variant="h6" mb={2}>
              Takeaway Order #{statusDialog.order?.id}
            </MDTypography>
            <MDTypography variant="body2" mb={3} color="text">
              Current Status:{" "}
              <MDBox
                component="span"
                px={1}
                py={0.5}
                borderRadius={1}
                bgcolor={getStatusColor(statusDialog.order?.status) + ".light"}
                color={getStatusColor(statusDialog.order?.status) + ".main"}
                fontWeight="bold"
                textTransform="uppercase"
                fontSize="0.75rem"
              >
                {getStatusDisplayText(statusDialog.order?.status)}
              </MDBox>
            </MDTypography>

            <MDTypography variant="body2" mb={2} color="text.secondary">
              Select new status:
            </MDTypography>

            <Grid container spacing={1}>
              {["pending", "completed", "cancelled"].map((status) => (
                <Grid item xs={6} sm={4} key={status}>
                  <MDButton
                    fullWidth
                    variant={
                      (status === "cancelled" && statusDialog.order?.status === "cancelled") ||
                      (status !== "cancelled" && statusDialog.order?.status === status)
                        ? "contained"
                        : "outlined"
                    }
                    color={getStatusColor(status)}
                    size="small"
                    onClick={() => {
                      // Send the actual status to database (no mapping needed)
                      updateOrderStatus(statusDialog.order?.id, status);
                    }}
                    disabled={
                      (status === "cancelled" && statusDialog.order?.status === "cancelled") ||
                      (status !== "cancelled" && statusDialog.order?.status === status) ||
                      loading
                    }
                    sx={{
                      height: 48,
                      textTransform: "capitalize",
                      fontSize: "0.875rem",
                    }}
                  >
                    <Icon sx={{ mr: 0.5, fontSize: "1rem" }}>
                      {status === "pending" && "hourglass_empty"}
                      {status === "completed" && "check_circle"}
                      {status === "cancelled" && "cancel"}
                    </Icon>
                    {status === "pending"
                      ? "Pending"
                      : status === "completed"
                      ? "Completed"
                      : "Cancelled"}
                  </MDButton>
                </Grid>
              ))}
            </Grid>
          </MDBox>
        </DialogContent>
        <DialogActions>
          <MDButton onClick={() => setStatusDialog({ open: false, order: null })} color="secondary">
            Cancel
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

export default TakeawayManagement;
