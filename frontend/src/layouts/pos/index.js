import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";

// @mui material components
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import TextField from "@mui/material/TextField";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import IconButton from "@mui/material/IconButton";
import Icon from "@mui/material/Icon";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import Chip from "@mui/material/Chip";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";
import MDButton from "components/MDButton";
import MDBadge from "components/MDBadge";

// Context
import { useData } from "context/DataContext";

// API Base URL
// const API_BASE = "http://localhost:8080/admin";

const API_BASE = `${process.env.REACT_APP_API_URL}`;

function POS() {
  const { tableId, takeawayId: initialTakeawayId } = useParams();
  const navigate = useNavigate();
  const { refreshOrderRelatedData } = useData();

  // Use local state for takeawayId to handle dynamic updates
  const [currentTakeawayId, setCurrentTakeawayId] = useState(initialTakeawayId);

  // Determine if this is a table or takeaway POS
  const isTablePOS = Boolean(tableId);
  const isTakeawayPOS = Boolean(currentTakeawayId);
  const contextId = tableId || currentTakeawayId;

  const [table, setTable] = useState(null);
  const [takeaway, setTakeaway] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [existingOrders, setExistingOrders] = useState([]);
  const [currentMode, setCurrentMode] = useState("new_order"); // "new_order", "existing_order", "checkout"
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState(null);
  const [grandTotal, setGrandTotal] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchText, setSearchText] = useState("");

  // Dialog states
  const [orderDialog, setOrderDialog] = useState({ open: false, items: [] });
  const [checkoutDialog, setCheckoutDialog] = useState({ open: false, order: null });
  const [paymentDialog, setPaymentDialog] = useState({ open: false, order: null, billData: null });
  const [kotDialog, setKotDialog] = useState({ open: false, order: null });
  const [replaceItems, setReplaceItems] = useState([]); // Array of items being replaced
  const [replacementSelections, setReplacementSelections] = useState([]); // Array of selected replacement items

  // Checkout states
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("percentage"); // "percentage" or "fixed"
  const [vat, setVat] = useState(0); // VAT percentage, default 0%
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");

  // Partial payment states for "others" option
  const [partialPaymentType, setPartialPaymentType] = useState(""); // "cash-card", "cash-online", "card-online"
  const [cashAmount, setCashAmount] = useState(0);
  const [cardAmount, setCardAmount] = useState(0);
  const [onlineAmount, setOnlineAmount] = useState(0);

  // Printing options states
  // Snackbar states
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Helper function to get correct image URL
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

  // Optimized data fetching with Promise.all for better performance
  const fetchAllData = async () => {
    try {
      setLoading(true);
      setLoadingError(null);

      // Build fetch promises based on context (table or takeaway)
      const fetchPromises = [
        fetch(`${API_BASE}/menu-items`).catch(() => ({ ok: false, error: "Menu fetch failed" })),
        fetch(`${API_BASE}/categories`).catch(() => ({
          ok: false,
          error: "Categories fetch failed",
        })),
        fetch(`${API_BASE}/orders/all`).catch(() => ({ ok: false, error: "Orders fetch failed" })),
      ];

      // Add table or takeaway specific fetch
      if (isTablePOS) {
        fetchPromises.unshift(
          fetch(`${API_BASE}/tables`).catch(() => ({ ok: false, error: "Table fetch failed" }))
        );
      } else if (isTakeawayPOS) {
        // For new takeaway, create one first
        if (currentTakeawayId === "new") {
          try {
            const createResponse = await fetch(`${API_BASE}/takeaways`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
            });

            if (createResponse.ok) {
              const createResult = await createResponse.json();
              const newTakeaway = createResult.data;

              // Update the URL to reflect the new takeaway ID
              window.history.replaceState(null, "", `/pos/takeaway/${newTakeaway.id}`);

              // Update local state
              setCurrentTakeawayId(newTakeaway.id.toString());

              // Set the takeaway state
              setTakeaway(newTakeaway);

              // Fetch all takeaways for consistency
              fetchPromises.unshift(
                fetch(`${API_BASE}/takeaways`).catch(() => ({
                  ok: false,
                  error: "Takeaway fetch failed",
                }))
              );
            } else {
              throw new Error("Failed to create takeaway");
            }
          } catch (error) {
            console.error("Error creating takeaway:", error);
            setLoadingError("Failed to create takeaway. Please try again.");
            setLoading(false);
            return;
          }
        } else {
          fetchPromises.unshift(
            fetch(`${API_BASE}/takeaways`).catch(() => ({
              ok: false,
              error: "Takeaway fetch failed",
            }))
          );
        }
      }

      const responses = await Promise.all(fetchPromises);

      let contextResponse, menuResponse, categoriesResponse, ordersResponse;

      if (isTablePOS || isTakeawayPOS) {
        [contextResponse, menuResponse, categoriesResponse, ordersResponse] = responses;
      } else {
        [menuResponse, categoriesResponse, ordersResponse] = responses;
      }

      // Process context data (table or takeaway)
      if (isTablePOS && contextResponse?.ok) {
        const tables = await contextResponse.json();
        const selectedTable = tables.find((t) => String(t.id) === String(contextId));
        setTable(selectedTable || null);
      } else if (isTakeawayPOS && contextResponse?.ok && currentTakeawayId !== "new") {
        const takeaways = await contextResponse.json();
        const selectedTakeaway = takeaways.data?.find((t) => String(t.id) === String(contextId));
        setTakeaway(selectedTakeaway || null);
      }

      // Process menu items data
      if (menuResponse?.ok) {
        const items = await menuResponse.json();
        setMenuItems(items);
      } else {
        setMenuItems([]);
        console.warn("Failed to fetch menu items");
      }

      // Process categories data
      if (categoriesResponse?.ok) {
        const categoriesData = await categoriesResponse.json();
        setCategories(categoriesData);
      } else {
        setCategories([]);
        console.warn("Failed to fetch categories");
      }

      // Process orders data and filter for current context
      if (ordersResponse?.ok) {
        const allOrders = await ordersResponse.json();

        let contextOrders;
        if (isTablePOS) {
          contextOrders = allOrders.filter(
            (order) =>
              String(order.table_id) === String(contextId) &&
              order.status !== "paid" &&
              order.status !== "completed" &&
              order.status !== "cancelled"
          );
        } else if (isTakeawayPOS) {
          contextOrders = allOrders.filter(
            (order) =>
              String(order.takeaway_id) === String(contextId) &&
              order.status !== "paid" &&
              order.status !== "completed" &&
              order.status !== "cancelled"
          );
        } else {
          contextOrders = [];
        }

        console.log("All orders from backend:", allOrders);
        console.log("Filtered context orders:", contextOrders);
        setExistingOrders(contextOrders);

        // Set mode based on existing orders
        if (contextOrders.length > 0) {
          setCurrentMode("existing_order");

          // Fetch order details with items for each order
          const allOrderItems = [];
          for (const order of contextOrders) {
            try {
              const orderResponse = await fetch(`${API_BASE}/orders/${order.id}`);
              if (orderResponse.ok) {
                const orderWithItems = await orderResponse.json();
                console.log(`Order ${order.id} with items:`, orderWithItems);

                if (orderWithItems.items && orderWithItems.items.length > 0) {
                  const processedItems = orderWithItems.items.map((item) => {
                    const processedItem = {
                      ...item,
                      orderId: order.id,
                      orderStatus: order.status,
                      order_item_id: item.id,
                      id: `existing_${item.id}`,
                      name: item.menu_item_name || item.name,
                      price: parseFloat(item.unit_price || item.price || 0),
                      total: parseFloat(item.total_price || item.total || 0),
                      quantity: parseInt(item.quantity || 1),
                      note: item.notes || item.note || "",
                    };
                    return processedItem;
                  });

                  allOrderItems.push(...processedItems);
                }
              }
            } catch (error) {
              console.error(`Failed to fetch order details for order ${order.id}:`, error);
            }
          }

          console.log("All order items loaded:", allOrderItems);
          setOrderItems(allOrderItems);
        } else {
          console.log("Setting mode to new_order");
          setCurrentMode("new_order");
          setOrderItems([]);
        }
      } else {
        setExistingOrders([]);
        setCurrentMode("new_order");
        console.warn("Failed to fetch orders");
      }
    } catch (error) {
      console.error("Error loading POS data:", error);
      setLoadingError("Failed to load POS data. Please refresh the page.");
      setMenuItems([]);
      setCategories([]);
      if (isTablePOS) {
        setTable(null);
      } else if (isTakeawayPOS) {
        setTakeaway(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [contextId, currentTakeawayId]); // Include currentTakeawayId to refetch when it changes

  // Calculate grand total whenever order items change
  useEffect(() => {
    const total = orderItems.reduce((sum, item) => sum + item.total, 0);
    setGrandTotal(total);
  }, [orderItems]);

  // Memoized filtered menu items for better performance
  const filteredMenuItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" ||
        (item.category && item.category.toLowerCase() === selectedCategory.toLowerCase());
      const matchesSearch =
        searchText === "" ||
        item.name.toLowerCase().includes(searchText.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchText.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [menuItems, selectedCategory, searchText]);

  // Snackbar helper
  const showSnackbar = (message, severity = "success") => {
    setSnackbar({ open: true, message, severity });
  };

  // Calculate bill totals
  const calculateBillTotals = (orderItems, discountAmount, discountType, vat) => {
    const subtotal = orderItems.reduce((sum, item) => sum + item.total, 0);
    let discountValue = 0;

    if (discountType === "percentage") {
      discountValue = (subtotal * discountAmount) / 100;
    } else {
      discountValue = parseFloat(discountAmount || 0);
    }

    const discountedAmount = subtotal - discountValue;
    const vatAmount = (discountedAmount * vat) / 100;
    const total = discountedAmount + vatAmount;

    return {
      subtotal,
      discount: discountValue,
      discountedAmount,
      vat: vatAmount,
      total: total > 0 ? total : 0,
    };
  };

  // Add item to order or collect replacement selections if in replace mode
  const addToOrder = (menuItem) => {
    // If in replace mode, collect replacement selections instead of adding
    if (replaceItems.length > 0) {
      // Check if this item is already selected as a replacement
      const alreadySelected = replacementSelections.some((item) => item.id === menuItem.id);
      if (alreadySelected) {
        showSnackbar("Item already selected as replacement", "warning");
        return;
      }

      // Add this menu item as a replacement selection
      setReplacementSelections((prev) => [...prev, menuItem]);

      // Show feedback
      showSnackbar(`Selected "${menuItem.name}" as replacement item`, "info");
      return;
    }

    const existingItemIndex = orderItems.findIndex((item) => item.id === menuItem.id);

    if (existingItemIndex >= 0) {
      // Item already exists, increase quantity
      const updatedItems = [...orderItems];
      updatedItems[existingItemIndex].quantity += 1;
      updatedItems[existingItemIndex].total =
        updatedItems[existingItemIndex].quantity * updatedItems[existingItemIndex].price;
      setOrderItems(updatedItems);
    } else {
      // New item, add to order
      const newOrderItem = {
        id: menuItem.id,
        name: menuItem.name,
        price: parseFloat(menuItem.price),
        quantity: 1,
        total: parseFloat(menuItem.price),
        note: "",
        image_url: menuItem.image_url,
      };
      setOrderItems([...orderItems, newOrderItem]);
    }
  };

  // Update quantity
  // Update quantity with backend sync and kitchen notifications for reductions
  const updateQuantity = async (itemId, newQuantity) => {
    console.log("updateQuantity called with itemId:", itemId, "newQuantity:", newQuantity);

    if (newQuantity <= 0) {
      removeFromOrder(itemId);
      return;
    }

    // Find the item to check if it's an existing order item
    const item = orderItems.find((item) => item.id === itemId);
    console.log("Found item for quantity update:", item);

    if (!item) {
      console.log("Item not found for quantity update");
      return;
    }

    const originalQuantity = item.quantity;
    const isReduction = newQuantity < originalQuantity;
    const isExistingOrder = item.orderId && existingOrders.length > 0;

    console.log("Quantity update details:", {
      originalQuantity,
      newQuantity,
      isReduction,
      isExistingOrder,
      orderId: item.orderId,
      orderItemId: item.order_item_id,
    });

    // Update frontend state immediately for better UX (no confirmation dialogs)
    const updatedItems = orderItems.map((orderItem) => {
      if (orderItem.id === itemId) {
        return {
          ...orderItem,
          quantity: newQuantity,
          total: newQuantity * orderItem.price,
        };
      }
      return orderItem;
    });
    setOrderItems(updatedItems);

    // If this is an existing order item (has orderId), sync with backend
    if (isExistingOrder) {
      try {
        const response = await fetch(
          `${API_BASE}/orders/${item.orderId}/items/${item.order_item_id || item.id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              quantity: newQuantity,
              notes: item.note || null,
            }),
          }
        );

        if (!response.ok) {
          // Revert changes if backend update failed
          setOrderItems(orderItems);
          showSnackbar("Failed to update item quantity", "error");
          console.error("Failed to update order item:", await response.text());
        } else {
          // Optimistic update - no data refresh needed
          showSnackbar("Item quantity updated", "success");
        }
      } catch (error) {
        // Revert changes if request failed
        setOrderItems(orderItems);
        showSnackbar("Failed to update item quantity", "error");
        console.error("Error updating item quantity:", error);
      }
    }
  };

  // Update note with backend sync for existing orders
  const updateNote = async (itemId, note) => {
    // Find the item to check if it's an existing order item
    const item = orderItems.find((item) => item.id === itemId);
    if (!item) return;

    // Update frontend state immediately
    const updatedItems = orderItems.map((orderItem) => {
      if (orderItem.id === itemId) {
        return { ...orderItem, note };
      }
      return orderItem;
    });
    setOrderItems(updatedItems);

    // If this is an existing order item (has orderId), sync with backend
    if (item.orderId && existingOrders.length > 0) {
      try {
        const response = await fetch(
          `${API_BASE}/orders/${item.orderId}/items/${item.order_item_id || item.id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              quantity: item.quantity,
              notes: note || null,
            }),
          }
        );

        if (!response.ok) {
          // Revert changes if backend update failed
          setOrderItems(orderItems);
          showSnackbar("Failed to update item note", "error");
          console.error("Failed to update order item:", await response.text());
        }
      } catch (error) {
        // Revert changes if request failed
        setOrderItems(orderItems);
        showSnackbar("Failed to update item note", "error");
        console.error("Error updating item note:", error);
      }
    }
  };

  // Remove item with backend sync for existing orders and kitchen notifications
  const removeFromOrder = async (itemId) => {
    console.log("removeFromOrder called with itemId:", itemId);

    // Find the item to check if it's an existing order item
    const item = orderItems.find((item) => item.id === itemId);
    console.log("Found item:", item);

    if (!item) {
      console.log("Item not found");
      return;
    }

    // If this is an existing order item (has orderId), confirm cancellation with enhanced dialog
    if (item.orderId && existingOrders.length > 0) {
      const confirmMessage = `CANCEL ORDER ITEM

Item: ${item.name}
Quantity: ${item.quantity}
Price: NRS ${item.total}
From Order #${item.orderId}

⚠️ This will notify the kitchen to STOP preparation.

Are you sure you want to cancel this item?`;

      const confirmed = window.confirm(confirmMessage);
      if (!confirmed) return;

      // Ask for cancellation reason
      const reason = window.prompt("Please provide a reason for cancellation:", "Customer request");
      if (!reason) return;

      try {
        const response = await fetch(
          `${API_BASE}/orders/${item.orderId}/items/${item.order_item_id || item.id}`,
          {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (response.ok) {
          const result = await response.json();

          // Determine the context label for printing
          const contextLabel = isTakeawayPOS
            ? takeaway
              ? takeaway.takeaway_number
              : `Takeaway ${takeawayId}`
            : table
            ? table.label
            : `Table ${tableId}`;

          // Print intelligent cancellation notices (KOT/BOT based on item configuration)
          handleIntelligentCancellationPrinting([item], item.orderId, contextLabel, reason);

          // Remove from frontend state
          setOrderItems(orderItems.filter((orderItem) => orderItem.id !== itemId));

          // Check if the entire order was deleted
          if (result.order_deleted) {
            showSnackbar(`"${item.name}" cancelled - Order completed, table freed!`, "success");
            // Navigate back to dashboard since there are no more orders
            setTimeout(() => {
              navigate("/dashboard");
            }, 2000);
          } else {
            // Refresh order data to update counts and status
            await fetchAllData();
            showSnackbar(`"${item.name}" cancelled - Kitchen notified`, "success");
          }
        } else {
          showSnackbar("Failed to cancel item", "error");
          console.error("Failed to remove order item:", await response.text());
        }
      } catch (error) {
        showSnackbar("Failed to cancel item", "error");
        console.error("Error removing item:", error);
      }
    } else {
      // For new items, just remove from frontend state
      setOrderItems(orderItems.filter((orderItem) => orderItem.id !== itemId));
      showSnackbar("Item removed from order", "success");
    }
  };

  // Handle new order placement - just place order and print KOT/BOT
  const handlePlaceOrder = () => {
    const newItems = orderItems.filter((item) => !item.orderId);
    if (newItems.length === 0) {
      showSnackbar("Please add items to the order first", "warning");
      return;
    }

    setOrderDialog({ open: true, items: newItems });
  };

  // Handle billing for existing orders - show discount options and payment
  const handleProceedToBilling = () => {
    if (orderItems.length === 0) {
      showSnackbar("No items found in this order", "warning");
      return;
    }

    console.log("Opening billing for order items:", orderItems);
    setCheckoutDialog({ open: true, order: { items: orderItems, total_amount: grandTotal } });
    setDiscount(0); // Reset discount
    setDiscountType("percentage");
    setVat(0); // Reset VAT to default
  };

  // Handle additional order placement - for existing tables with orders
  const handlePlaceAdditionalOrder = () => {
    const newItems = orderItems.filter((item) => !item.orderId);
    if (newItems.length === 0) {
      showSnackbar("Please add new items to place additional order", "warning");
      return;
    }

    setOrderDialog({ open: true, items: newItems, isAdditional: true });
  };

  // Place order (without payment) - for new orders and additional orders
  const confirmPlaceOrder = async () => {
    try {
      const newItems = orderDialog.items;
      const isAdditionalOrder = orderDialog.isAdditional;

      if (isAdditionalOrder && existingOrders.length > 0) {
        // Additional order - add items to existing order
        const existingOrder = existingOrders[0];

        // Transform frontend item structure to backend expected structure
        const transformedItems = newItems.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          unit_price: item.price,
          total_price: item.total,
          notes: item.note || null,
        }));

        const response = await fetch(`${API_BASE}/orders/${existingOrder.id}/items`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ items: transformedItems }),
        });

        if (response.ok) {
          // Determine the context label for printing
          const contextLabel = isTakeawayPOS
            ? takeaway
              ? takeaway.takeaway_number
              : `Takeaway ${takeawayId}`
            : table
            ? table.label
            : `Table ${tableId}`;

          // Use intelligent printing instead of manual selection
          handleIntelligentPrinting(newItems, existingOrder.id, contextLabel, true);

          showSnackbar("Additional items added successfully!", "success");

          // Refresh the order data
          await fetchAllData();

          setOrderDialog({ open: false, items: [] });
        } else {
          const errorText = await response.text();
          console.error("Failed to add additional items:", errorText);
          throw new Error("Failed to add additional items to order");
        }
      } else {
        // New order - create fresh order
        const orderData = {
          items: newItems,
          total_amount: grandTotal,
          status: "placed", // Just placed, not paid
          order_type: isTakeawayPOS ? "takeaway" : "dine_in",
        };

        // Add appropriate ID based on order type
        if (isTakeawayPOS) {
          if (currentTakeawayId === "new") {
            // This shouldn't happen after takeaway creation, but handle it just in case
            console.error('Attempting to place order with currentTakeawayId "new"');
            throw new Error("Takeaway not properly initialized");
          }
          orderData.takeaway_id = parseInt(currentTakeawayId);
        } else {
          orderData.table_id = parseInt(tableId);
        }

        console.log("Order data being sent:", orderData);

        const response = await fetch(`${API_BASE}/orders`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(orderData),
        });

        if (response.ok) {
          const result = await response.json();
          const order = result.order || result;

          // Determine the context label for printing
          const contextLabel = isTakeawayPOS
            ? takeaway
              ? takeaway.takeaway_number
              : `Takeaway ${takeawayId}`
            : table
            ? table.label
            : `Table ${tableId}`;

          // Use intelligent printing based on menu item configuration
          handleIntelligentPrinting(newItems, order.id, contextLabel);

          showSnackbar("Order placed successfully!", "success");

          // Refresh data context for other components
          await refreshOrderRelatedData();

          setOrderDialog({ open: false, items: [] });
          setOrderItems([]); // Clear the order items

          // Navigate back to dashboard after successful order placement
          setTimeout(() => {
            navigate("/dashboard");
          }, 1000); // Small delay to show success message
        } else {
          const errorData = await response.json();
          throw new Error(errorData.message || "Failed to place order");
        }
      }
    } catch (error) {
      console.error("Error placing order:", error);
      showSnackbar(`Failed to place order: ${error.message}`, "error");
    }
  };

  // Process payment for existing orders
  const processPayment = () => {
    const billData = calculateBillTotals(orderItems, discount, discountType, vat);
    setPaymentDialog({
      open: true,
      order: { items: orderItems, total_amount: grandTotal },
      billData,
    });
    setCheckoutDialog({ open: false, order: null });
  };

  // Complete payment
  const completePayment = async () => {
    try {
      // If we have existing orders, update them; otherwise create new order
      if (existingOrders.length > 0) {
        // Update existing order with new items and process payment
        const existingOrder = existingOrders[0]; // Use first existing order

        // Add new items to existing order if any
        const newItems = orderItems.filter((item) => !item.orderId);
        if (newItems.length > 0) {
          // Transform frontend item structure to backend expected structure
          const transformedItems = newItems.map((item) => ({
            menu_item_id: item.id,
            quantity: item.quantity,
            unit_price: item.price,
            total_price: item.total,
            notes: item.note || null,
          }));

          console.log("Sending new items to backend:", transformedItems);

          const updateResponse = await fetch(`${API_BASE}/orders/${existingOrder.id}/items`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ items: transformedItems }),
          });

          if (!updateResponse.ok) {
            const errorText = await updateResponse.text();
            console.error("Failed to add items:", errorText);
            throw new Error("Failed to add new items to existing order");
          }
        }

        // Process checkout for existing order
        const checkoutData = {
          payment_method: selectedPaymentMethod.toLowerCase(),
          discount: paymentDialog.billData.discount,
          discount_type: discountType,
          discount_amount: discount,
          vat: paymentDialog.billData.vat,
          vat_percentage: vat,
        };

        // Add partial payment data if "others" is selected
        if (selectedPaymentMethod.toLowerCase() === "others" && partialPaymentType) {
          checkoutData.cash_amount = partialPaymentType.includes("cash")
            ? parseFloat(cashAmount) || 0
            : 0;
          checkoutData.card_amount = partialPaymentType.includes("card")
            ? parseFloat(cardAmount) || 0
            : 0;
          checkoutData.online_amount = partialPaymentType.includes("online")
            ? parseFloat(onlineAmount) || 0
            : 0;
        }

        const checkoutResponse = await fetch(`${API_BASE}/orders/${existingOrder.id}/checkout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(checkoutData),
        });

        if (checkoutResponse.ok) {
          const updatedOrder = await checkoutResponse.json();

          // Enrich order items with names for invoice
          const enrichedOrderItems = enrichOrderItemsWithNames(orderItems);
          const contextInfo = table
            ? table.label
            : takeaway
            ? takeaway.takeaway_number
            : `Takeaway ${takeawayId}`;

          // Print invoice (always - independent of backend save)
          printInvoice(enrichedOrderItems, paymentDialog.billData, existingOrder.id, contextInfo);

          // Try to save invoice to backend (non-blocking)
          generateAndSaveInvoice(
            enrichedOrderItems,
            paymentDialog.billData,
            existingOrder.id,
            contextInfo
          ).catch((error) => {
            console.warn("Invoice save failed but printing succeeded:", error);
          });

          // Note: KOT/BOT are printed automatically during order placement

          showSnackbar("Payment completed successfully! Invoice generated and printed.", "success"); // Reset to new order mode
          setCurrentMode("new_order");
          setExistingOrders([]);
          setOrderItems([]);
          setPaymentDialog({ open: false, order: null, billData: null });
          setSelectedPaymentMethod("");
          setPartialPaymentType("");
          setCashAmount("");
          setCardAmount("");
          setOnlineAmount("");
          setDiscount(0);
          setDiscountType("percentage");
          setVat(0); // Reset VAT to default

          // Refresh all related data
          refreshOrderRelatedData();
        } else {
          const errorData = await checkoutResponse.json();
          showSnackbar(
            `Failed to complete payment: ${errorData.message || "Unknown error"}`,
            "error"
          );
        }
      } else {
        // Create new order and process payment (existing logic)
        const orderData = {
          items: orderItems,
          total_amount: paymentDialog.billData.total,
          discount: paymentDialog.billData.discount,
          discount_type: discountType,
          discount_amount: discount,
          vat: paymentDialog.billData.vat,
          vat_percentage: vat,
          order_type: isTakeawayPOS ? "takeaway" : "dine_in",
        };

        // Add appropriate ID based on order type
        if (isTakeawayPOS) {
          if (currentTakeawayId === "new") {
            // This shouldn't happen after takeaway creation, but handle it just in case
            console.error('Attempting to place order with currentTakeawayId "new"');
            throw new Error("Takeaway not properly initialized");
          }
          orderData.takeaway_id = parseInt(currentTakeawayId);
        } else {
          orderData.table_id = parseInt(tableId);
        }

        const response = await fetch(`${API_BASE}/orders`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(orderData),
        });

        if (response.ok) {
          const result = await response.json();
          const order = result.order || result;

          // Use the new checkout endpoint that properly handles table release
          const checkoutData = {
            payment_method: selectedPaymentMethod.toLowerCase(),
          };

          // Add partial payment data if "others" is selected
          if (selectedPaymentMethod.toLowerCase() === "others" && partialPaymentType) {
            checkoutData.cash_amount = partialPaymentType.includes("cash")
              ? parseFloat(cashAmount) || 0
              : 0;
            checkoutData.card_amount = partialPaymentType.includes("card")
              ? parseFloat(cardAmount) || 0
              : 0;
            checkoutData.online_amount = partialPaymentType.includes("online")
              ? parseFloat(onlineAmount) || 0
              : 0;
          }

          const checkoutResponse = await fetch(`${API_BASE}/orders/${order.id}/checkout`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(checkoutData),
          });

          if (checkoutResponse.ok) {
            // Enrich order items with names for invoice
            const enrichedOrderItems = enrichOrderItemsWithNames(orderItems);
            const contextInfo = table
              ? table.label
              : takeaway
              ? takeaway.takeaway_number
              : `Takeaway ${takeawayId}`;

            // Print invoice (always - independent of backend save)
            printInvoice(enrichedOrderItems, paymentDialog.billData, order.id, contextInfo);

            // Try to save invoice to backend (non-blocking)
            generateAndSaveInvoice(
              enrichedOrderItems,
              paymentDialog.billData,
              order.id,
              contextInfo
            ).catch((error) => {
              console.warn("Invoice save failed but printing succeeded:", error);
            });

            // Note: KOT/BOT are printed automatically during order placement

            showSnackbar(
              "Payment completed successfully! Invoice generated and printed.",
              "success"
            );
            setPaymentDialog({ open: false, order: null, billData: null });
            setSelectedPaymentMethod("");
            setPartialPaymentType("");
            setCashAmount("");
            setCardAmount("");
            setOnlineAmount("");

            // Clear the order items and reset to fresh POS state
            setOrderItems([]);
            setDiscount(0);
            setDiscountType("percentage");
            setVat(0); // Reset VAT to default
            setCurrentMode("new_order");

            // Refresh all related data (orders, tables, dashboard stats) immediately
            refreshOrderRelatedData();
          } else {
            const errorData = await checkoutResponse.json();
            showSnackbar(
              `Failed to complete checkout: ${errorData.message || "Unknown error"}`,
              "error"
            );
          }
        } else {
          const errorData = await response.json();
          showSnackbar(`Failed to place order: ${errorData.message || "Unknown error"}`, "error");
        }
      }
    } catch (error) {
      console.error("Error during checkout:", error);
      showSnackbar("Network error: Failed to complete checkout", "error");
    }
  };

  // Handle replacing multiple items with multiple replacement selections
  const handleReplaceItems = async (replacementMenuItems) => {
    if (replaceItems.length === 0 || replacementMenuItems.length === 0) return;

    // Ensure we have the right number of replacements
    if (replacementMenuItems.length !== replaceItems.length) {
      showSnackbar("Number of replacement items doesn't match items to replace", "error");
      setReplacementSelections([]);
      setReplaceItems([]);
      return;
    }

    try {
      const contextLabel = isTakeawayPOS
        ? takeaway?.takeaway_number || `Takeaway ${takeawayId}`
        : table?.label || `Table ${tableId}`;

      let successCount = 0;
      let errorMessages = [];

      // Collect all cancelled items and new items for batch processing
      const cancelledItems = [];
      const newItems = [];

      // Process each replacement pair
      console.log("Debug - Replace items:", replaceItems);
      console.log("Debug - Replacement menu items:", replacementMenuItems);

      for (let i = 0; i < replaceItems.length; i++) {
        const oldItem = replaceItems[i];
        const newMenuItem = replacementMenuItems[i];

        console.log(`Debug - Processing replacement pair ${i + 1}:`, {
          oldItem: oldItem.name,
          newItem: newMenuItem.name,
          hasOrderId: !!oldItem.orderId,
        });

        try {
          if (oldItem.orderId) {
            // For existing orders, we need to check if this is the last item
            // If it is, we should update the item instead of delete + add to avoid order deletion
            const currentOrder = existingOrders.find((order) => order.id === oldItem.orderId);
            const currentOrderItems = orderItems.filter((item) => item.orderId === oldItem.orderId);

            console.log(`Debug - Order ${oldItem.orderId} has ${currentOrderItems.length} items`);

            if (currentOrderItems.length === 1) {
              // This is the last item in the order - update it instead of delete + add
              console.log("Debug - Last item in order, using update approach");

              const updateData = {
                menu_item_id: newMenuItem.id,
                quantity: oldItem.quantity,
                unit_price: newMenuItem.price,
                total_price: newMenuItem.price * oldItem.quantity,
                notes: oldItem.note || null,
              };

              const updateResponse = await fetch(
                `${API_BASE}/orders/${oldItem.orderId}/items/${oldItem.order_item_id}`,
                {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify(updateData),
                }
              );

              if (!updateResponse.ok) {
                throw new Error(`Failed to update ${oldItem.name} to ${newMenuItem.name}`);
              }

              // For PUT method, we still need to handle printing (cancellation + new item)
              // Add to cancelled items for printing cancellation notice
              const cancelledItem = {
                ...oldItem,
                orderId: oldItem.orderId,
                contextLabel: contextLabel,
                // Keep the original item data for proper cancellation department detection
                menu_item_id: oldItem.menu_item_id || oldItem.id,
                id: oldItem.menu_item_id || oldItem.id,
                replacementItem: {
                  name: newMenuItem.name,
                  price: newMenuItem.price,
                  quantity: oldItem.quantity,
                },
              };
              cancelledItems.push(cancelledItem);

              // Add to new items for printing new item notice
              newItems.push({
                ...newMenuItem,
                quantity: oldItem.quantity,
                total: newMenuItem.price * oldItem.quantity,
                note: oldItem.note,
                orderId: oldItem.orderId,
                contextLabel: contextLabel,
                isReplacement: true,
                // Use NEW item data for proper printing department detection
                menu_item_id: newMenuItem.id,
                id: newMenuItem.id,
                replacedItem: {
                  name: oldItem.name,
                  quantity: oldItem.quantity,
                },
              });
            } else {
              // Multiple items in order - safe to use delete + add approach
              console.log("Debug - Multiple items in order, using delete + add approach");

              // First cancel the old item
              const cancelResponse = await fetch(
                `${API_BASE}/orders/${oldItem.orderId}/items/${oldItem.order_item_id}`,
                {
                  method: "DELETE",
                  headers: {
                    "Content-Type": "application/json",
                  },
                }
              );

              if (!cancelResponse.ok) {
                throw new Error(`Failed to cancel ${oldItem.name}`);
              }

              // Add the new item
              const transformedNewItem = {
                menu_item_id: newMenuItem.id,
                quantity: oldItem.quantity, // Keep the same quantity
                unit_price: newMenuItem.price,
                total_price: newMenuItem.price * oldItem.quantity,
                notes: oldItem.note || null,
              };

              const addResponse = await fetch(`${API_BASE}/orders/${oldItem.orderId}/items`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ items: [transformedNewItem] }),
              });

              if (!addResponse.ok) {
                throw new Error(`Failed to add replacement for ${oldItem.name}`);
              }
            }

            // Collect cancelled and new items for batch printing
            const cancelledItem = {
              ...oldItem,
              orderId: oldItem.orderId,
              contextLabel: contextLabel,
              // Keep the original item data for proper cancellation department detection
              menu_item_id: oldItem.menu_item_id || oldItem.id,
              id: oldItem.menu_item_id || oldItem.id,
              replacementItem: {
                name: newMenuItem.name,
                price: newMenuItem.price,
                quantity: oldItem.quantity,
              },
            };

            console.log(`Debug - Adding cancelled item to array:`, cancelledItem);
            cancelledItems.push(cancelledItem);

            newItems.push({
              ...newMenuItem,
              quantity: oldItem.quantity,
              total: newMenuItem.price * oldItem.quantity,
              note: oldItem.note,
              orderId: oldItem.orderId,
              contextLabel: contextLabel,
              isReplacement: true,
              // Use NEW item data for proper printing department detection
              menu_item_id: newMenuItem.id,
              id: newMenuItem.id,
              replacedItem: {
                name: oldItem.name,
                quantity: oldItem.quantity,
              },
            });
          } else {
            // For new items (not yet ordered), just replace in frontend state
            const updatedItems = orderItems.map((item) => {
              if (item.id === oldItem.id) {
                return {
                  ...item,
                  id: newMenuItem.id,
                  name: newMenuItem.name,
                  price: parseFloat(newMenuItem.price),
                  total: parseFloat(newMenuItem.price) * item.quantity,
                  image_url: newMenuItem.image_url,
                };
              }
              return item;
            });
            setOrderItems(updatedItems);
          }

          successCount++;
        } catch (itemError) {
          console.error(`Error replacing ${oldItem.name}:`, itemError);
          errorMessages.push(`${oldItem.name}: ${itemError.message}`);
        }
      }

      // Batch print all cancellation KOTs grouped by orderId
      const cancelledByOrder = cancelledItems.reduce((acc, item) => {
        if (!acc[item.orderId]) acc[item.orderId] = [];
        acc[item.orderId].push(item);
        return acc;
      }, {});

      console.log("Debug - Cancelled items for printing:", cancelledItems);
      console.log("Debug - Cancelled items grouped by order:", cancelledByOrder);

      Object.entries(cancelledByOrder).forEach(([orderId, items]) => {
        console.log(`Debug - Processing cancellation printing for order ${orderId}:`, items);

        // Use intelligent cancellation printing to handle both KOT and BOT cancellations
        handleIntelligentCancellationPrinting(
          items,
          orderId,
          items[0].contextLabel,
          "Item replacement"
        );
      });

      // Batch print all new item KOTs and BOTs grouped by orderId using intelligent printing
      const newItemsByOrder = newItems.reduce((acc, item) => {
        if (!acc[item.orderId]) acc[item.orderId] = [];
        acc[item.orderId].push(item);
        return acc;
      }, {});

      Object.entries(newItemsByOrder).forEach(([orderId, items]) => {
        // Use intelligent printing to automatically detect and print both KOT and BOT as needed
        // This ensures replacement items print to both kitchen and bar when required
        setTimeout(() => {
          handleIntelligentPrinting(items, orderId, items[0].contextLabel, true);
        }, 600); // Delay to avoid conflicts with cancellation printing
      });

      // Show results
      if (successCount > 0) {
        showSnackbar(
          `Successfully replaced ${successCount} item${successCount > 1 ? "s" : ""}`,
          "success"
        );

        // Refresh order data for existing orders
        const hasExistingOrders = replaceItems.some((item) => item.orderId);
        if (hasExistingOrders) {
          await fetchAllData();
        }
      }

      if (errorMessages.length > 0) {
        showSnackbar(`Some replacements failed: ${errorMessages.join(", ")}`, "error");
      }

      // Exit replace mode and clear selections
      setReplaceItems([]);
      setReplacementSelections([]);
    } catch (error) {
      console.error("Error in batch replacement:", error);
      showSnackbar(`Failed to replace items: ${error.message}`, "error");
      // Exit replace mode on error
      setReplaceItems([]);
      setReplacementSelections([]);
    }
  };

  // Cancel entire order during checkout/billing phase
  const cancelOrder = async () => {
    if (existingOrders.length === 0) return;

    const order = existingOrders[0]; // Get the current order
    const confirmed = window.confirm(
      `CANCEL ENTIRE ORDER

Order: #${order.id}
${isTakeawayPOS ? "Takeaway" : "Table"}: ${
        isTakeawayPOS
          ? takeaway?.takeaway_number || `Takeaway ${takeawayId}`
          : table?.label || `Table ${tableId}`
      }
Total Amount: NRS ${parseFloat(order.total_amount || 0).toFixed(2)}

⚠️ This will cancel the entire order and notify the kitchen.

Are you sure you want to cancel this order?`
    );

    if (!confirmed) return;

    try {
      // Update order status to cancelled
      const response = await fetch(`${API_BASE}/orders/${order.id}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "cancelled" }),
      });

      if (response.ok) {
        if (order.items && order.items.length > 0) {
          // Use intelligent cancellation printing for the entire order
          const contextLabel = isTakeawayPOS
            ? takeaway?.takeaway_number || `Takeaway ${takeawayId}`
            : table?.label || `Table ${tableId}`;

          handleIntelligentCancellationPrinting(
            order.items,
            order.id,
            contextLabel,
            "Customer request - Entire order cancelled"
          );
        }

        showSnackbar(`Order #${order.id} cancelled successfully`, "success");

        // Immediately refresh table and order data to update UI
        await refreshOrderRelatedData();
        await fetchAllData();

        // Clear the order items and reset to new order mode
        setOrderItems([]);
        setCurrentMode("new_order");
        setExistingOrders([]);

        // Navigate back to dashboard after a short delay
        setTimeout(() => {
          navigate("/dashboard");
        }, 2000);
      } else {
        const errorData = await response.json();
        showSnackbar(`Failed to cancel order: ${errorData.message || "Unknown error"}`, "error");
      }
    } catch (error) {
      console.error("Error cancelling order:", error);
      showSnackbar("Failed to cancel order", "error");
    }
  };

  // Print KOT (Kitchen Order Ticket)
  const printKOT = (items, orderId, tableInfo, isAdditional = false) => {
    try {
      const kotContent = generateKOTContent(items, orderId, tableInfo, isAdditional);

      // Create a new window for printing (this ensures proper HTML rendering)
      const printWindow = window.open("", "_blank", "width=800,height=600");

      if (!printWindow) {
        // Fallback to iframe method if popup is blocked
        const printFrame = document.createElement("iframe");
        printFrame.style.position = "absolute";
        printFrame.style.top = "-9999px";
        printFrame.style.left = "-9999px";
        printFrame.style.width = "1px";
        printFrame.style.height = "1px";
        document.body.appendChild(printFrame);

        printFrame.contentDocument.write(kotContent);
        printFrame.contentDocument.close();

        setTimeout(() => {
          printFrame.contentWindow.focus();
          printFrame.contentWindow.print();
          setTimeout(() => {
            document.body.removeChild(printFrame);
          }, 1000);
        }, 100);
      } else {
        // Use popup window for better rendering
        printWindow.document.write(kotContent);
        printWindow.document.close();

        setTimeout(() => {
          printWindow.focus();
          printWindow.print();
          printWindow.close();
        }, 100);
      }

      showSnackbar("KOT sent to kitchen printer!", "success");
      return true;
    } catch (error) {
      console.error("Error printing KOT:", error);
      showSnackbar("Error printing KOT", "error");
      return false;
    }
  };

  const printReplacementKOT = (items, orderId, tableInfo) => {
    try {
      // Create a hidden iframe for printing to avoid popup blocking
      const iframe = document.createElement("iframe");
      iframe.style.position = "absolute";
      iframe.style.top = "-9999px";
      iframe.style.left = "-9999px";
      iframe.style.width = "1px";
      iframe.style.height = "1px";
      iframe.style.border = "none";

      document.body.appendChild(iframe);

      const kotContent = generateReplacementKOTContent(items, orderId, tableInfo);

      // Write content to iframe
      iframe.contentWindow.document.open();
      iframe.contentWindow.document.write(kotContent);
      iframe.contentWindow.document.close();

      // Print after content is loaded
      setTimeout(() => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();

          // Clean up iframe after printing
          setTimeout(() => {
            document.body.removeChild(iframe);
          }, 1000);
        } catch (error) {
          console.error("Error printing replacement KOT:", error);
          showSnackbar("Error printing replacement KOT", "error");
          // Clean up iframe on error
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }
      }, 500);
    } catch (error) {
      console.error("Error creating replacement KOT:", error);
      showSnackbar("Failed to create replacement KOT", "error");
    }
  };

  // Print BOT (Bar Order Ticket)
  const printBOT = (items, orderId, tableInfo, isAdditional = false) => {
    try {
      const botContent = generateBOTContent(items, orderId, tableInfo, isAdditional);

      // Create a new window for printing (this ensures proper HTML rendering)
      const printWindow = window.open("", "_blank", "width=800,height=600");

      if (!printWindow) {
        // Fallback to iframe method if popup is blocked
        const printFrame = document.createElement("iframe");
        printFrame.style.position = "absolute";
        printFrame.style.top = "-9999px";
        printFrame.style.left = "-9999px";
        printFrame.style.width = "1px";
        printFrame.style.height = "1px";
        document.body.appendChild(printFrame);

        printFrame.contentDocument.write(botContent);
        printFrame.contentDocument.close();

        setTimeout(() => {
          printFrame.contentWindow.focus();
          printFrame.contentWindow.print();
          setTimeout(() => {
            document.body.removeChild(printFrame);
          }, 1000);
        }, 100);
      } else {
        // Use popup window for better rendering
        printWindow.document.write(botContent);
        printWindow.document.close();

        setTimeout(() => {
          printWindow.focus();
          printWindow.print();
          printWindow.close();
        }, 100);
      }

      showSnackbar("BOT sent to bar printer!", "success");
      return true;
    } catch (error) {
      console.error("Error printing BOT:", error);
      showSnackbar("Error printing BOT", "error");
      return false;
    }
  };

  // Print Customer Invoice
  const printInvoice = (orderItems, billData, orderId, tableInfo) => {
    try {
      console.log("PrintInvoice called with:", { orderItems, billData, orderId, tableInfo });

      const invoiceContent = generateInvoiceContent(orderItems, billData, orderId, tableInfo);
      console.log("Generated invoice content:", invoiceContent);

      // Create a new window for printing (this ensures proper HTML rendering)
      const printWindow = window.open("", "_blank", "width=800,height=600");

      if (!printWindow) {
        // Fallback to iframe method if popup is blocked
        const printFrame = document.createElement("iframe");
        printFrame.style.position = "absolute";
        printFrame.style.top = "-9999px";
        printFrame.style.left = "-9999px";
        printFrame.style.width = "1px";
        printFrame.style.height = "1px";
        document.body.appendChild(printFrame);

        printFrame.contentDocument.write(invoiceContent);
        printFrame.contentDocument.close();

        setTimeout(() => {
          printFrame.contentWindow.focus();
          printFrame.contentWindow.print();
          setTimeout(() => {
            document.body.removeChild(printFrame);
          }, 1000);
        }, 100);
      } else {
        // Use popup window for better rendering
        printWindow.document.write(invoiceContent);
        printWindow.document.close();

        setTimeout(() => {
          printWindow.focus();
          printWindow.print();
          setTimeout(() => {
            printWindow.close();
          }, 1000);
        }, 100);
      }
    } catch (error) {
      console.error("Error creating invoice:", error);
      showSnackbar("Failed to create invoice for printing", "error");
    }
  };

  // Print Kitchen Cancellation Ticket for entire order
  const printOrderCancellationKOT = (order, reason = "Customer request") => {
    try {
      const kotContent = generateOrderCancellationKOTContent(order, reason);

      // Create a temporary div with print styles
      const printDiv = document.createElement("div");
      printDiv.innerHTML = kotContent;
      printDiv.style.position = "absolute";
      printDiv.style.left = "-9999px";
      printDiv.style.top = "-9999px";
      printDiv.style.width = "100%";
      printDiv.style.height = "100%";

      // Add print-specific styles
      const printStyle = document.createElement("style");
      printStyle.innerHTML = `
        @media print {
          body * { visibility: hidden; }
          .print-content, .print-content * { visibility: visible; }
          .print-content { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `;

      printDiv.classList.add("print-content");
      document.head.appendChild(printStyle);
      document.body.appendChild(printDiv);

      // Print and cleanup
      setTimeout(() => {
        try {
          window.print();

          // Cleanup after printing
          setTimeout(() => {
            document.body.removeChild(printDiv);
            document.head.removeChild(printStyle);
          }, 1000);
        } catch (error) {
          console.error("Error printing order cancellation KOT:", error);
          showSnackbar("Error printing order cancellation KOT", "error");
          // Cleanup on error
          if (document.body.contains(printDiv)) {
            document.body.removeChild(printDiv);
          }
          if (document.head.contains(printStyle)) {
            document.head.removeChild(printStyle);
          }
        }
      }, 500);
    } catch (error) {
      console.error("Error creating order cancellation KOT:", error);
      showSnackbar("Failed to create order cancellation KOT for printing", "error");
    }
  };

  // Print Kitchen Quantity Reduction Ticket
  const printReductionKOT = (item, originalQty, newQty, orderId, tableInfo) => {
    try {
      const kotContent = generateReductionKOTContent(item, originalQty, newQty, orderId, tableInfo);

      // Create a temporary div with print styles
      const printDiv = document.createElement("div");
      printDiv.innerHTML = kotContent;
      printDiv.style.position = "absolute";
      printDiv.style.left = "-9999px";
      printDiv.style.top = "-9999px";
      printDiv.style.width = "100%";
      printDiv.style.height = "100%";

      // Add print-specific styles
      const printStyle = document.createElement("style");
      printStyle.innerHTML = `
        @media print {
          body * { visibility: hidden; }
          .print-content, .print-content * { visibility: visible; }
          .print-content { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `;

      printDiv.classList.add("print-content");
      document.head.appendChild(printStyle);
      document.body.appendChild(printDiv);

      // Print and cleanup
      setTimeout(() => {
        try {
          window.print();

          // Cleanup after printing
          setTimeout(() => {
            document.body.removeChild(printDiv);
            document.head.removeChild(printStyle);
          }, 1000);
        } catch (error) {
          console.error("Error printing reduction KOT:", error);
          showSnackbar("Error printing reduction KOT", "error");
          // Cleanup on error
          if (document.body.contains(printDiv)) {
            document.body.removeChild(printDiv);
          }
          if (document.head.contains(printStyle)) {
            document.head.removeChild(printStyle);
          }
        }
      }, 500);
    } catch (error) {
      console.error("Error creating reduction KOT:", error);
      showSnackbar("Failed to create reduction KOT for printing", "error");
    }
  };

  // Print Individual Item Cancellation KOT
  const printCancellationKOT = (
    item,
    orderId,
    tableInfo,
    reason = "Customer request",
    replacementItem = null
  ) => {
    try {
      const kotContent = generateCancellationKOTContent(
        item,
        orderId,
        tableInfo,
        reason,
        replacementItem
      );

      // Create a new window for printing (this ensures proper HTML rendering)
      const printWindow = window.open("", "_blank", "width=800,height=600");

      if (!printWindow) {
        // Fallback to iframe method if popup is blocked
        const printFrame = document.createElement("iframe");
        printFrame.style.position = "absolute";
        printFrame.style.top = "-9999px";
        printFrame.style.left = "-9999px";
        printFrame.style.width = "1px";
        printFrame.style.height = "1px";
        document.body.appendChild(printFrame);

        printFrame.contentDocument.write(kotContent);
        printFrame.contentDocument.close();

        setTimeout(() => {
          printFrame.contentWindow.focus();
          printFrame.contentWindow.print();
          setTimeout(() => {
            document.body.removeChild(printFrame);
          }, 1000);
        }, 100);
      } else {
        // Use popup window for better rendering
        printWindow.document.write(kotContent);
        printWindow.document.close();

        setTimeout(() => {
          printWindow.focus();
          printWindow.print();
          printWindow.close();
        }, 100);
      }

      showSnackbar("Cancellation notice sent to kitchen!", "success");
      return true;
    } catch (error) {
      console.error("Error printing cancellation KOT:", error);
      showSnackbar("Error printing cancellation notice", "error");
      return false;
    }
  };

  const printCancellationBOT = (
    item,
    orderId,
    tableInfo,
    reason = "Customer request",
    replacementItem = null
  ) => {
    try {
      const botContent = generateCancellationBOTContent(
        item,
        orderId,
        tableInfo,
        reason,
        replacementItem
      );

      // Create a new window for printing (this ensures proper HTML rendering)
      const printWindow = window.open("", "_blank", "width=800,height=600");

      if (!printWindow) {
        // Fallback to iframe method if popup is blocked
        const printFrame = document.createElement("iframe");
        printFrame.style.position = "absolute";
        printFrame.style.top = "-9999px";
        printFrame.style.left = "-9999px";
        printFrame.style.width = "1px";
        printFrame.style.height = "1px";
        document.body.appendChild(printFrame);

        printFrame.contentDocument.write(botContent);
        printFrame.contentDocument.close();

        setTimeout(() => {
          printFrame.contentWindow.focus();
          printFrame.contentWindow.print();
          setTimeout(() => {
            document.body.removeChild(printFrame);
          }, 1000);
        }, 100);
      } else {
        // Use popup window for better rendering
        printWindow.document.write(botContent);
        printWindow.document.close();

        setTimeout(() => {
          printWindow.focus();
          printWindow.print();
          printWindow.close();
        }, 100);
      }

      showSnackbar("Cancellation notice sent to bar!", "success");
      return true;
    } catch (error) {
      console.error("Error printing cancellation BOT:", error);
      showSnackbar("Error printing bar cancellation notice", "error");
      return false;
    }
  };

  const printMultipleCancellationKOT = (items, orderId, tableInfo, reason = "Customer request") => {
    try {
      // Create a hidden iframe for printing to avoid popup blocking
      const iframe = document.createElement("iframe");
      iframe.style.position = "absolute";
      iframe.style.top = "-9999px";
      iframe.style.left = "-9999px";
      iframe.style.width = "1px";
      iframe.style.height = "1px";
      iframe.style.border = "none";

      document.body.appendChild(iframe);

      const kotContent = generateMultipleCancellationKOTContent(items, orderId, tableInfo, reason);

      // Write content to iframe
      iframe.contentWindow.document.open();
      iframe.contentWindow.document.write(kotContent);
      iframe.contentWindow.document.close();

      // Print after content is loaded
      setTimeout(() => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();

          // Clean up iframe after printing
          setTimeout(() => {
            document.body.removeChild(iframe);
          }, 1000);
        } catch (error) {
          console.error("Error printing multiple cancellation KOT:", error);
          showSnackbar("Error printing multiple cancellation KOT", "error");
          // Clean up iframe on error
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }
      }, 500);
    } catch (error) {
      console.error("Error creating multiple cancellation KOT:", error);
      showSnackbar("Failed to create cancellation KOT", "error");
    }
  };

  // Helper function to determine if an item should be printed as BOT (Bar Order Ticket)
  const isBarItem = (item) => {
    const barKeywords = [
      "beer",
      "wine",
      "cocktail",
      "whiskey",
      "vodka",
      "rum",
      "gin",
      "tequila",
      "brandy",
      "liqueur",
      "champagne",
      "soda",
      "juice",
      "drink",
      "beverage",
      "mocktail",
      "smoothie",
      "coffee",
      "tea",
    ];
    const itemName = item.name.toLowerCase();
    return barKeywords.some((keyword) => itemName.includes(keyword));
  };

  // Generate and save customer invoice
  const generateAndSaveInvoice = async (orderItems, billData, orderId, tableInfo) => {
    try {
      const invoiceData = {
        order_id: orderId,
        table_info: tableInfo,
        items: orderItems,
        total_amount: billData.total,
        discount: billData.discount,
        vat: billData.vat,
        vat_percentage: vat,
        subtotal: billData.subtotal,
        generated_at: new Date().toISOString(),
        invoice_content: generateInvoiceContent(orderItems, billData, orderId, tableInfo),
      };

      const response = await fetch(`${API_BASE}/invoices`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(invoiceData),
      });

      if (response.ok) {
        const savedInvoice = await response.json();
        console.log("Invoice saved successfully:", savedInvoice);
        return savedInvoice;
      } else {
        console.warn("Failed to save invoice to backend - but invoice printing will continue");
        return null;
      }
    } catch (error) {
      console.warn(
        "Error saving invoice to backend (CORS or network issue) - but invoice printing will continue:",
        error
      );
      return null;
    }
  };

  // Generate KOT content
  const generateKOTContent = (orderItems, orderId, contextInfo, isAdditional = false) => {
    const currentDate = new Date().toLocaleString();
    const additionalText = isAdditional ? " - ADDITIONAL ORDER" : "";

    // Determine the context label (Table or Takeaway)
    const contextLabel = isTakeawayPOS ? "Takeaway" : "Table";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>KOT - Order #${orderId}${additionalText}</title>
        <style>
          @media print {
            @page {
              size: 58mm auto;
              margin: 0;
              padding: 0;
            }
          }
          body { 
            font-family: 'Courier New', monospace; 
            font-size: 14px; 
            margin: 0; 
            padding: 5px; 
            width: 58mm;
            max-width: 58mm;
            line-height: 1.3;
            font-weight: bold;
          }
          .header { 
            text-align: center; 
            border-bottom: 1px dashed #000; 
            padding-bottom: 5px; 
            margin-bottom: 5px; 
          }
          .header h2 { 
            font-size: 18px; 
            margin: 0; 
            font-weight: bold; 
          }
          .header h3 { 
            font-size: 16px; 
            margin: 2px 0; 
            font-weight: bold;
          }
          .order-info { 
            margin-bottom: 5px; 
            font-size: 13px;
            font-weight: bold;
          }
          .order-info p { 
            margin: 1px 0; 
          }
          .items-section {
            border-top: 1px dashed #000;
            border-bottom: 1px dashed #000;
            padding: 3px 0;
            margin: 5px 0;
          }
          .item-row {
            margin-bottom: 3px;
            font-size: 14px;
          }
          .item-name {
            font-weight: bold;
            word-wrap: break-word;
            font-size: 15px;
          }
          .item-details {
            font-size: 13px;
            margin-left: 2px;
            font-weight: bold;
          }
          .additional { 
            color: #000; 
            font-weight: bold; 
            font-size: 16px; 
            text-align: center;
          }
          .footer { 
            margin-top: 5px; 
            text-align: center; 
            border-top: 1px dashed #000; 
            padding-top: 3px; 
            font-size: 12px;
            font-weight: bold;
          }
          .divider {
            text-align: center;
            margin: 3px 0;
            font-weight: bold;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>*** KITCHEN ***</h2>
          <h3>Order #${orderId}</h3>
          ${isAdditional ? '<div class="additional">** ADDITIONAL **</div>' : ""}
        </div>

        <div class="order-info">
          <p><strong>${contextLabel}:</strong> ${contextInfo}</p>
          <p><strong>Time:</strong> ${currentDate}</p>
          ${isAdditional ? "<p><strong>Type:</strong> Additional Items</p>" : ""}
        </div>

        <div class="items-section">
          <div class="divider">= = = ITEMS = = =</div>
          ${orderItems
            .map(
              (item) => `
            <div class="item-row">
              <div class="item-name">${item.name || "Unknown Item"}</div>
              <div class="item-details">Qty: ${item.quantity}${
                item.note ? ` | ${item.note}` : ""
              }</div>
            </div>
          `
            )
            .join("")}
        </div>

        <div class="footer">
          <p>*** Kitchen Copy ***</p>
          <p>Prepare Above Items</p>
          <div class="divider">- - - - - - - - - - - - - - -</div>
        </div>
        
        <!-- Much more space for proper paper feed -->
        <div style="height: 30px; margin-top: 15px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="text-align: center; font-size: 8px;">*** END OF TICKET ***</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
      </body>
      </html>
    `;
  };

  // Generate Replacement KOT content
  const generateReplacementKOTContent = (orderItems, orderId, contextInfo) => {
    const currentDate = new Date().toLocaleString();

    // Determine the context label (Table or Takeaway)
    const contextLabel = isTakeawayPOS ? "Takeaway" : "Table";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Replacement KOT - Order #${orderId}</title>
        <style>
          @media print {
            @page {
              size: 58mm auto;
              margin: 0;
              padding: 0;
            }
          }
          body { 
            font-family: 'Courier New', monospace; 
            font-size: 12px; 
            margin: 0; 
            padding: 5px; 
            width: 58mm;
            max-width: 58mm;
            line-height: 1.2;
            font-weight: bold;
          }
          .header { 
            text-align: center; 
            margin-bottom: 5px; 
            font-size: 13px;
            font-weight: bold;
          }
          .order-line { 
            text-align: center; 
            font-size: 11px;
            margin: 1px 0;
          }
          .divider {
            text-align: center;
            margin: 3px 0;
            font-size: 10px;
          }
          .replacement-row {
            font-size: 10px;
            margin: 1px 0;
            line-height: 1.1;
          }
          .note-section {
            margin-top: 5px;
            font-size: 10px;
            text-align: center;
          }
          .paper-feed {
            height: 20px;
            margin-top: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">KITCHEN ORDER - UPDATE</div>
        <div class="order-line">Order #${orderId} | ${contextLabel}: ${contextInfo}</div>
        <div class="order-line">Date: ${currentDate}</div>
        <div class="order-line">Reason: ITEM REPLACEMENT</div>
        
        <div class="divider">--------------------------------</div>
        <div style="text-align: center; font-size: 9px; font-weight: bold;">CANCELLED   | QTY | REPLACED WITH     | QTY</div>
        <div class="divider">--------------------------------</div>
        
        ${orderItems
          .map(
            (item) => `
        <div class="replacement-row">
${(item.replacedItem?.name || "Unknown Item").substring(0, 12).padEnd(12)} | ${(
              item.replacedItem?.quantity || 1
            )
              .toString()
              .padStart(1)} | ${(item.name || "Unknown Item").substring(0, 17).padEnd(17)} | ${
              item.quantity
            }
        </div>`
          )
          .join("")}
        
        <div class="divider">--------------------------------</div>
        <div class="note-section">
          <div>Note: Stop preparing cancelled items.</div>
          <div>Prepare the replacements instead.</div>
        </div>
        
        <!-- Additional space for paper feed -->
        <div class="paper-feed">&nbsp;</div>
        <div class="paper-feed">&nbsp;</div>
        <div class="paper-feed">&nbsp;</div>
        <div style="text-align: center; font-size: 8px;">*** END OF TICKET ***</div>
        <div class="paper-feed">&nbsp;</div>
      </body>
      </html>
    `;
  };

  // Generate BOT content
  const generateBOTContent = (orderItems, orderId, contextInfo, isAdditional = false) => {
    const currentDate = new Date().toLocaleString();
    const additionalText = isAdditional ? " - ADDITIONAL ORDER" : "";

    // Determine the context label (Table or Takeaway)
    const contextLabel = isTakeawayPOS ? "Takeaway" : "Table";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>BOT - Order #${orderId}${additionalText}</title>
        <style>
          @media print {
            @page {
              size: 58mm auto;
              margin: 0;
              padding: 0;
            }
          }
          body { 
            font-family: 'Courier New', monospace; 
            font-size: 14px; 
            margin: 0; 
            padding: 5px; 
            width: 58mm;
            max-width: 58mm;
            line-height: 1.3;
            font-weight: bold;
          }
          .header { 
            text-align: center; 
            border-bottom: 1px dashed #000; 
            padding-bottom: 5px; 
            margin-bottom: 5px; 
          }
          .header h2 { 
            font-size: 18px; 
            margin: 0; 
            font-weight: bold; 
          }
          .header h3 { 
            font-size: 16px; 
            margin: 2px 0; 
            font-weight: bold;
          }
          .order-info { 
            margin-bottom: 5px; 
            font-size: 13px;
            font-weight: bold;
          }
          .order-info p { 
            margin: 1px 0; 
          }
          .items-section {
            border-top: 1px dashed #000;
            border-bottom: 1px dashed #000;
            padding: 3px 0;
            margin: 5px 0;
          }
          .item-row {
            margin-bottom: 3px;
            font-size: 14px;
          }
          .item-name {
            font-weight: bold;
            word-wrap: break-word;
            font-size: 15px;
          }
          .item-details {
            font-size: 13px;
            margin-left: 2px;
            font-weight: bold;
          }
          .additional { 
            color: #000; 
            font-weight: bold; 
            font-size: 16px; 
            text-align: center;
          }
          .footer { 
            margin-top: 5px; 
            text-align: center; 
            border-top: 1px dashed #000; 
            padding-top: 3px; 
            font-size: 12px;
            font-weight: bold;
          }
          .divider {
            text-align: center;
            margin: 3px 0;
            font-weight: bold;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>*** BAR ***</h2>
          <h3>Order #${orderId}</h3>
          ${isAdditional ? '<div class="additional">** ADDITIONAL **</div>' : ""}
        </div>

        <div class="order-info">
          <p><strong>${contextLabel}:</strong> ${contextInfo}</p>
          <p><strong>Time:</strong> ${currentDate}</p>
          ${isAdditional ? "<p><strong>Type:</strong> Additional Items</p>" : ""}
        </div>

        <div class="items-section">
          <div class="divider">= = = DRINKS = = =</div>
          ${orderItems
            .map(
              (item) => `
            <div class="item-row">
              <div class="item-name">${item.name || "Unknown Item"}</div>
              <div class="item-details">Qty: ${item.quantity}${
                item.note ? ` | ${item.note}` : ""
              }</div>
            </div>
          `
            )
            .join("")}
        </div>

        <div class="footer">
          <p>*** Bar Copy ***</p>
          <p>Prepare Beverages</p>
          <div class="divider">- - - - - - - - - - - - - - -</div>
        </div>
        
        <!-- Much more space for proper paper feed -->
        <div style="height: 30px; margin-top: 15px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="text-align: center; font-size: 8px;">*** END OF TICKET ***</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
      </body>
      </html>
    `;
  };

  // Intelligent Printing Functions - Auto detect which items need KOT vs BOT
  const getKOTItems = (items) => {
    return items
      .filter((item) => {
        // Find the menu item by ID to check print_kot flag
        const menuItem = menuItems.find(
          (menu) =>
            Number(menu.id) === Number(item.id) || Number(menu.id) === Number(item.menu_item_id)
        );

        // Handle both string and number values for print_kot
        return menuItem && Number(menuItem.print_kot) === 1;
      })
      .map((item) => {
        // Ensure item has name and proper data structure
        const menuItem = menuItems.find(
          (menu) =>
            Number(menu.id) === Number(item.id) || Number(menu.id) === Number(item.menu_item_id)
        );
        return {
          ...item,
          name: item.name || menuItem?.name || "Unknown Item",
        };
      });
  };

  const getBOTItems = (items) => {
    return items
      .filter((item) => {
        const menuItem = menuItems.find(
          (menu) =>
            Number(menu.id) === Number(item.id) || Number(menu.id) === Number(item.menu_item_id)
        );

        return menuItem && Number(menuItem.print_bot) === 1;
      })
      .map((item) => {
        // Ensure item has name and proper data structure
        const menuItem = menuItems.find(
          (menu) =>
            Number(menu.id) === Number(item.id) || Number(menu.id) === Number(item.menu_item_id)
        );
        return {
          ...item,
          name: item.name || menuItem?.name || "Unknown Item",
        };
      });
  };

  // Enrich order items with menu item names for invoice generation
  const enrichOrderItemsWithNames = (items) => {
    return items.map((item) => {
      const menuItem = menuItems.find(
        (menu) =>
          Number(menu.id) === Number(item.id) || Number(menu.id) === Number(item.menu_item_id)
      );
      return {
        ...item,
        name: item.name || menuItem?.name || "Unknown Item",
      };
    });
  };

  const handleIntelligentPrinting = (items, orderId, contextLabel, isAdditional = false) => {
    const kotItems = getKOTItems(items);
    const botItems = getBOTItems(items);

    // Improved printing strategy using CSS print media (no popups needed)
    const printIntelligently = () => {
      if (kotItems.length > 0 && botItems.length > 0) {
        // Both KOT and BOT items - print with proper spacing
        printKOT(kotItems, orderId, contextLabel, isAdditional);

        // Print BOT after user has time to handle KOT printing
        setTimeout(() => {
          printBOT(botItems, orderId, contextLabel, isAdditional);
          showSnackbar("Both KOT and BOT printing completed!", "success");
        }, 3000); // 3 second delay to allow KOT printing to complete
      } else if (kotItems.length > 0) {
        // Only KOT items
        printKOT(kotItems, orderId, contextLabel, isAdditional);
      } else if (botItems.length > 0) {
        // Only BOT items
        printBOT(botItems, orderId, contextLabel, isAdditional);
      } else {
        showSnackbar("No items are configured for KOT/BOT printing", "info");
      }
    };

    printIntelligently();

    // Show summary message
    const messages = [];
    if (kotItems.length > 0) messages.push(`${kotItems.length} item(s) sent to kitchen`);
    if (botItems.length > 0) messages.push(`${botItems.length} item(s) sent to bar`);

    if (messages.length > 0) {
      showSnackbar(`Auto Print: ${messages.join(" | ")}`, "info");
      if (kotItems.length > 0 && botItems.length > 0) {
        // Additional message for dual printing
        setTimeout(() => {
          showSnackbar("BOT will print in 2 seconds...", "info");
        }, 500);
      }
    } else {
      showSnackbar("No items configured for automatic printing", "warning");
    }
  };

  const handleIntelligentCancellationPrinting = (
    items,
    orderId,
    contextLabel,
    reason = "Customer request"
  ) => {
    // Enrich items with menu item data (add missing name, etc.)
    const enrichedItems = items.map((item) => {
      const menuItem = menuItems.find(
        (menu) =>
          Number(menu.id) === Number(item.id) || Number(menu.id) === Number(item.menu_item_id)
      );

      return {
        ...item,
        name: item.name || menuItem?.name || "Unknown Item",
        menu_item_id: item.menu_item_id || item.id,
        id: item.id || item.menu_item_id,
      };
    });

    const kotItems = getKOTItems(enrichedItems);
    const botItems = getBOTItems(enrichedItems);

    // Print individual cancellation notices for kitchen items
    if (kotItems.length > 0) {
      kotItems.forEach((item) => {
        printCancellationKOT(item, orderId, contextLabel, reason);
      });
    }

    // Print individual cancellation notices for bar items
    if (botItems.length > 0) {
      botItems.forEach((item) => {
        printCancellationBOT(item, orderId, contextLabel, reason);
      });
    }

    // Show summary message
    const messages = [];
    if (kotItems.length > 0) messages.push(`${kotItems.length} kitchen item(s) cancelled`);
    if (botItems.length > 0) messages.push(`${botItems.length} bar item(s) cancelled`);

    if (messages.length > 0) {
      showSnackbar(`Cancellation notices sent: ${messages.join(" | ")}`, "success");
    }
  };

  // Generate automatic print preview based on menu item configuration
  const generatePrintPreview = (items) => {
    const kotItems = getKOTItems(items);
    const botItems = getBOTItems(items);
    const unassignedItems = items.filter((item) => {
      const menuItem = menuItems.find(
        (menu) => menu.id === item.id || menu.id === item.menu_item_id
      );
      // Item is unassigned if no menu item found OR both print flags are false/0
      const hasKOT =
        menuItem &&
        (menuItem.print_kot === 1 || menuItem.print_kot === "1" || menuItem.print_kot === true);
      const hasBOT =
        menuItem &&
        (menuItem.print_bot === 1 || menuItem.print_bot === "1" || menuItem.print_bot === true);
      return !menuItem || (!hasKOT && !hasBOT);
    });

    return {
      kotItems,
      botItems,
      unassignedItems,
      kotCount: kotItems.length,
      botCount: botItems.length,
      unassignedCount: unassignedItems.length,
      hasKOT: kotItems.length > 0,
      hasBOT: botItems.length > 0,
      hasUnassigned: unassignedItems.length > 0,
    };
  };

  const generateInvoiceContent = (orderItems, billData, orderId, contextInfo) => {
    console.log("GenerateInvoiceContent called with:", {
      orderItems,
      billData,
      orderId,
      contextInfo,
    });

    const orderDate = new Date().toLocaleString();

    // Determine the context label (Table or Takeaway)
    const contextLabel = isTakeawayPOS ? "Takeaway" : "Table";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice - Order #${orderId}</title>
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
            text-align: center;
            border-bottom: 2px solid #000;
            padding-bottom: 10px;
            margin-bottom: 15px;
          }
          .company-name {
            font-size: 16px;
            font-weight: bold;
            margin-bottom: 5px;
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
          <div class="company-name">Deskgoo Consulting</div>
        </div>

        <div class="order-info">
          <p><strong>${contextLabel}:</strong> ${contextInfo}</p>
          <p><strong>Date:</strong> ${orderDate}</p>
          <p><strong>Invoice No:</strong> ${orderId}</p>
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
            ${orderItems
              .map(
                (item) => `
              <tr>
                <td>${item.name || "Unknown Item"}</td>
                <td>${item.quantity}</td>
                <td>NRS ${parseFloat(item.total || 0).toFixed(2)}</td>
              </tr>
            `
              )
              .join("")}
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
          ${
            billData.vat > 0
              ? `
          <div class="total-line">
            <span>VAT (${vat}%):</span>
            <span>+ NRS ${billData.vat.toFixed(2)}</span>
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
        
        <!-- Much more space for proper paper feed on customer invoice -->
        <div style="height: 30px; margin-top: 15px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="text-align: center; font-size: 8px;">*** END OF INVOICE ***</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
        <div style="height: 30px;">&nbsp;</div>
      </body>
      </html>
    `;
  };

  // Generate Order Cancellation KOT Content
  const generateOrderCancellationKOTContent = (order, reason) => {
    const currentDate = new Date().toLocaleString();

    // Determine the context label (Table or Takeaway)
    const contextLabel = isTakeawayPOS ? "Takeaway" : "Table";
    const contextValue = isTakeawayPOS
      ? takeaway?.takeaway_number || `Takeaway ${takeawayId}`
      : table?.label || `Table ${tableId}`;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>ORDER CANCELLED - Order #${order.id}</title>
        <style>
          body { font-family: monospace; font-size: 12px; margin: 0; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
          .cancellation { color: red; font-weight: bold; font-size: 18px; }
          .order-info { margin-bottom: 15px; }
          .items-table { width: 100%; border-collapse: collapse; }
          .items-table th, .items-table td { border: 1px solid #000; padding: 5px; text-align: left; }
          .items-table th { background-color: #ffcccc; }
          .footer { margin-top: 20px; text-align: center; border-top: 1px solid #000; padding-top: 10px; }
          .reason { background-color: #fff3cd; padding: 10px; margin: 10px 0; border: 1px solid #ffc107; }
          .total { font-weight: bold; margin-top: 15px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>KITCHEN ORDER CANCELLATION TICKET</h2>
          <h3 class="cancellation">*** ENTIRE ORDER CANCELLED ***</h3>
          <h3>Order #${order.id}</h3>
        </div>

        <div class="order-info">
          <p><strong>${contextLabel}:</strong> ${contextValue}</p>
          <p><strong>Date & Time:</strong> ${currentDate}</p>
        </div>

        <div class="reason">
          <p><strong>Reason:</strong> ${reason}</p>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>CANCELLED ITEMS</th>
              <th>Qty</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            ${
              order.items && order.items.length > 0
                ? order.items
                    .map(
                      (item) => `
              <tr style="background-color: #ffeeee;">
                <td><strong>${item.menu_item_name || item.name || "Unknown Item"}</strong></td>
                <td><strong>${item.quantity}</strong></td>
                <td>${item.notes || item.note || "-"}</td>
              </tr>
            `
                    )
                    .join("")
                : '<tr><td colspan="3">No items found</td></tr>'
            }
          </tbody>
        </table>

        <div class="total">
          <p>Total Amount: NRS ${parseFloat(order.total_amount || 0).toFixed(2)}</p>
        </div>

        <div class="footer">
          <p><strong>⚠️ DO NOT PREPARE ANY ITEMS FROM THIS ORDER ⚠️</strong></p>
          <p>If already prepared, please inform management immediately</p>
        </div>
      </body>
      </html>
    `;
  };

  // Generate Quantity Reduction KOT Content
  const generateReductionKOTContent = (item, originalQty, newQty, orderId, tableInfo) => {
    const currentDate = new Date().toLocaleString();
    const reducedQty = originalQty - newQty;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>QUANTITY REDUCTION - Order #${orderId}</title>
        <style>
          body { font-family: monospace; font-size: 12px; margin: 0; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
          .reduction { color: orange; font-weight: bold; font-size: 16px; }
          .order-info { margin-bottom: 15px; }
          .items-table { width: 100%; border-collapse: collapse; }
          .items-table th, .items-table td { border: 1px solid #000; padding: 5px; text-align: left; }
          .items-table th { background-color: #fff3cd; }
          .footer { margin-top: 20px; text-align: center; border-top: 1px solid #000; padding-top: 10px; }
          .highlight { background-color: #fff3cd; padding: 10px; margin: 10px 0; border: 1px solid #ffc107; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>KITCHEN QUANTITY REDUCTION</h2>
          <h3 class="reduction">*** REDUCE QUANTITY ***</h3>
          <h3>Order #${orderId}</h3>
        </div>

        <div class="order-info">
          <p><strong>${isTakeawayPOS ? "Takeaway" : "Table"}:</strong> ${tableInfo}</p>
          <p><strong>Date & Time:</strong> ${currentDate}</p>
        </div>

        <div class="highlight">
          <p><strong>Item:</strong> ${item.name}</p>
          <p><strong>Original Quantity:</strong> ${originalQty}</p>
          <p><strong>New Quantity:</strong> ${newQty}</p>
          <p><strong>REDUCE BY:</strong> ${reducedQty} pieces</p>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Prepare Only</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr style="background-color: #fff3cd;">
              <td><strong>${item.name}</strong></td>
              <td><strong>${newQty} pieces ONLY</strong></td>
              <td>${item.note || "No notes"}</td>
            </tr>
          </tbody>
        </table>

        <div class="footer">
          <p><strong>⚠️ PREPARE ONLY ${newQty} PIECES ⚠️</strong></p>
          <p>Do not prepare the full ${originalQty} pieces</p>
        </div>
      </body>
      </html>
    `;
  };

  // Generate Individual Item Cancellation KOT Content
  const generateCancellationKOTContent = (
    item,
    orderId,
    tableInfo,
    reason = "Customer request",
    replacementItem = null
  ) => {
    const currentDate = new Date().toLocaleString();

    // Determine the context label (Table or Takeaway)
    const contextLabel = isTakeawayPOS ? "Takeaway" : "Table";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>ITEM CANCELLED - Order #${orderId}</title>
        <style>
          body { font-family: monospace; font-size: 12px; margin: 0; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
          .cancellation { color: red; font-weight: bold; font-size: 16px; }
          .order-info { margin-bottom: 15px; }
          .items-table { width: 100%; border-collapse: collapse; }
          .items-table th, .items-table td { border: 1px solid #000; padding: 5px; text-align: left; }
          .items-table th { background-color: #ffcccc; }
          .footer { margin-top: 20px; text-align: center; border-top: 1px solid #000; padding-top: 10px; }
          .reason { background-color: #fff3cd; padding: 10px; margin: 10px 0; border: 1px solid #ffc107; }
          .highlight { background-color: #ffeeee; padding: 10px; margin: 10px 0; border: 1px solid #ff6b6b; }
          .replacement { background-color: #e8f5e8; padding: 10px; margin: 10px 0; border: 1px solid #4caf50; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>KITCHEN ITEM CANCELLATION</h2>
          <h3 class="cancellation">*** ITEM CANCELLED ***</h3>
          <h3>Order #${orderId}</h3>
        </div>

        <div class="order-info">
          <p><strong>${contextLabel}:</strong> ${tableInfo}</p>
          <p><strong>Date & Time:</strong> ${currentDate}</p>
        </div>

        <div class="reason">
          <p><strong>Reason:</strong> ${reason}</p>
        </div>

        <div class="highlight">
          <p><strong>CANCELLED ITEM:</strong> ${item.name}</p>
          <p><strong>Quantity:</strong> ${item.quantity}</p>
        </div>

        ${
          replacementItem
            ? `
        <div class="replacement">
          <p><strong>🔄 REPLACED WITH:</strong> ${replacementItem.name}</p>
          <p><strong>Quantity:</strong> ${replacementItem.quantity || item.quantity}</p>
          <p><em>Please prepare the replacement item instead</em></p>
        </div>
        `
            : ""
        }

        <table class="items-table">
          <thead>
            <tr>
              <th>CANCELLED ITEM</th>
              <th>Qty</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr style="background-color: #ffeeee;">
              <td><strong>${item.name}</strong></td>
              <td><strong>${item.quantity}</strong></td>
              <td>${item.note || item.notes || "-"}</td>
            </tr>
          </tbody>
        </table>

        <div class="footer">
          <p><strong>⚠️ DO NOT PREPARE THIS ITEM ⚠️</strong></p>
          ${
            replacementItem
              ? `<p><strong>✅ PREPARE "${replacementItem.name}" INSTEAD</strong></p>`
              : "<p>If already prepared, please inform management immediately</p>"
          }
        </div>
      </body>
      </html>
    `;
  };

  const generateCancellationBOTContent = (
    item,
    orderId,
    tableInfo,
    reason = "Customer request",
    replacementItem = null
  ) => {
    const currentDate = new Date().toLocaleString();

    // Determine the context label (Table or Takeaway)
    const contextLabel = isTakeawayPOS ? "Takeaway" : "Table";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>BAR ITEM CANCELLED - Order #${orderId}</title>
        <style>
          body { font-family: monospace; font-size: 12px; margin: 0; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
          .cancellation { color: red; font-weight: bold; font-size: 16px; }
          .order-info { margin-bottom: 15px; }
          .items-table { width: 100%; border-collapse: collapse; }
          .items-table th, .items-table td { border: 1px solid #000; padding: 5px; text-align: left; }
          .items-table th { background-color: #ffeedd; }
          .footer { margin-top: 20px; text-align: center; border-top: 1px solid #000; padding-top: 10px; }
          .reason { background-color: #fff3cd; padding: 10px; margin: 10px 0; border: 1px solid #ffc107; }
          .highlight { background-color: #ffeeee; padding: 10px; margin: 10px 0; border: 1px solid #ff6b6b; }
          .replacement { background-color: #e8f5e8; padding: 10px; margin: 10px 0; border: 1px solid #4caf50; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>BAR ITEM CANCELLATION</h2>
          <h3 class="cancellation">*** ITEM CANCELLED ***</h3>
          <h3>Order #${orderId}</h3>
        </div>

        <div class="order-info">
          <p><strong>${contextLabel}:</strong> ${tableInfo}</p>
          <p><strong>Date & Time:</strong> ${currentDate}</p>
        </div>

        <div class="reason">
          <p><strong>Reason:</strong> ${reason}</p>
        </div>

        <div class="highlight">
          <p><strong>CANCELLED ITEM:</strong> ${item.name}</p>
          <p><strong>Quantity:</strong> ${item.quantity}</p>
        </div>

        ${
          replacementItem
            ? `
          <div class="replacement">
            <h4>REPLACEMENT ITEM:</h4>
            <p><strong>New Item:</strong> ${replacementItem.name}</p>
            <p><strong>Quantity:</strong> ${replacementItem.quantity}</p>
          </div>
        `
            : ""
        }

        <div class="footer">
          <p><strong>PLEASE STOP PREPARATION OF CANCELLED ITEM</strong></p>
          ${
            replacementItem
              ? "<p>Process replacement item as indicated above</p>"
              : "<p>If already prepared, please inform management immediately</p>"
          }
        </div>
      </body>
      </html>
    `;
  };

  const generateMultipleCancellationKOTContent = (
    items,
    orderId,
    contextInfo,
    reason = "Customer request"
  ) => {
    const currentDate = new Date().toLocaleString();
    const contextLabel = isTakeawayPOS ? "Takeaway" : "Table";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Replacement KOT - Order #${orderId}</title>
        <style>
          @media print {
            @page {
              size: 58mm auto;
              margin: 0;
              padding: 0;
            }
          }
          body { 
            font-family: 'Courier New', monospace; 
            font-size: 12px; 
            margin: 0; 
            padding: 5px; 
            width: 58mm;
            max-width: 58mm;
            line-height: 1.2;
            font-weight: bold;
          }
          .header { 
            text-align: center; 
            margin-bottom: 5px; 
            font-size: 13px;
            font-weight: bold;
          }
          .order-line { 
            text-align: center; 
            font-size: 11px;
            margin: 1px 0;
          }
          .divider {
            text-align: center;
            margin: 3px 0;
            font-size: 10px;
          }
          .replacement-row {
            font-size: 10px;
            margin: 1px 0;
            line-height: 1.1;
          }
          .note-section {
            margin-top: 5px;
            font-size: 10px;
            text-align: center;
          }
          .paper-feed {
            height: 20px;
            margin-top: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">KITCHEN ORDER - UPDATE</div>
        <div class="order-line">Order #${orderId} | ${contextLabel}: ${contextInfo}</div>
        <div class="order-line">Date: ${currentDate}</div>
        <div class="order-line">Reason: ITEM REPLACEMENT</div>
        
        <div class="divider">--------------------------------</div>
        <div style="text-align: center; font-size: 9px; font-weight: bold;">CANCELLED   | QTY | REPLACED WITH     | QTY</div>
        <div class="divider">--------------------------------</div>
        
        ${items
          .map(
            (item) => `
        <div class="replacement-row">
${(item.name || "Unknown Item").substring(0, 12).padEnd(12)} | ${item.quantity
              .toString()
              .padStart(1)} | ${(item.replacementItem?.name || "No replacement")
              .substring(0, 17)
              .padEnd(17)} | ${item.replacementItem?.quantity || 0}
        </div>`
          )
          .join("")}
        
        <div class="divider">--------------------------------</div>
        <div class="note-section">
          <div>Note: Stop preparing cancelled items.</div>
          <div>Prepare the replacements instead.</div>
        </div>
        
        <!-- Additional space for paper feed -->
        <div class="paper-feed">&nbsp;</div>
        <div class="paper-feed">&nbsp;</div>
        <div class="paper-feed">&nbsp;</div>
        <div style="text-align: center; font-size: 8px;">*** END OF TICKET ***</div>
        <div class="paper-feed">&nbsp;</div>
      </body>
      </html>
    `;
  };

  if (loading) {
    return (
      <MDBox
        sx={{
          minHeight: "100vh",
          backgroundColor: ({ palette: { grey } }) => grey[100],
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <MDBox textAlign="center">
          <MDBox
            sx={{
              width: 60,
              height: 60,
              border: "4px solid #f3f3f3",
              borderTop: "4px solid #3498db",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 20px",
              "@keyframes spin": {
                "0%": { transform: "rotate(0deg)" },
                "100%": { transform: "rotate(360deg)" },
              },
            }}
          />
          <MDTypography variant="h4" mb={2}>
            Loading POS...
          </MDTypography>
          <MDTypography variant="body2" color="text">
            Please wait while we load the Point of Sale system
          </MDTypography>
        </MDBox>
      </MDBox>
    );
  }

  if (loadingError) {
    return (
      <MDBox
        sx={{
          minHeight: "100vh",
          backgroundColor: ({ palette: { grey } }) => grey[100],
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <MDBox textAlign="center">
          <Icon sx={{ fontSize: 64, color: "error.main", mb: 2 }}>error_outline</Icon>
          <MDTypography variant="h4" mb={2} color="error">
            Failed to Load POS
          </MDTypography>
          <MDTypography variant="body2" color="text" mb={3}>
            {loadingError}
          </MDTypography>
          <MDButton variant="gradient" color="info" onClick={fetchAllData} sx={{ mr: 2 }}>
            <Icon sx={{ mr: 1 }}>refresh</Icon>
            Retry
          </MDButton>
          <MDButton variant="outlined" color="secondary" onClick={() => navigate(-1)}>
            <Icon sx={{ mr: 1 }}>arrow_back</Icon>
            Back to Dashboard
          </MDButton>
        </MDBox>
      </MDBox>
    );
  }

  return (
    <MDBox
      sx={{
        minHeight: "100vh",
        backgroundColor: ({ palette: { grey } }) => grey[100],
      }}
    >
      {/* POS Header */}
      <MDBox
        sx={{
          backgroundColor: "white",
          boxShadow: 1,
          borderBottom: "1px solid #e0e0e0",
        }}
      >
        <MDBox display="flex" justifyContent="space-between" alignItems="center" px={3} py={2}>
          <MDBox>
            <MDTypography variant="h4" fontWeight="medium">
              POS System -{" "}
              {isTablePOS
                ? table
                  ? table.label
                  : `Table ${contextId}`
                : takeaway
                ? takeaway.takeaway_number
                : `Takeaway #${currentTakeawayId}`}
            </MDTypography>
            <MDTypography variant="body2" color="text">
              {isTablePOS
                ? table
                  ? `${table.seats} seats`
                  : "Table Details"
                : takeaway
                ? `Created: ${new Date(takeaway.created_at).toLocaleDateString()}`
                : "Takeaway Order"}
            </MDTypography>
          </MDBox>
          <MDButton variant="outlined" color="secondary" onClick={() => navigate(-1)}>
            <Icon>arrow_back</Icon>
            &nbsp;Back to Dashboard
          </MDButton>
        </MDBox>
      </MDBox>

      {/* POS Content */}
      <MDBox p={2}>
        <Grid container spacing={2} sx={{ height: "calc(100vh - 100px)" }}>
          {/* Left Side - Order Summary */}
          <Grid item xs={12} lg={4}>
            <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
              <MDBox p={2} sx={{ flexGrow: 1 }}>
                <MDBox display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <MDBox>
                    <MDTypography variant="h6" fontWeight="medium">
                      {currentMode === "new_order"
                        ? "New Order"
                        : currentMode === "existing_order"
                        ? "Current Order"
                        : "Order Summary"}
                    </MDTypography>
                    {currentMode === "existing_order" && existingOrders.length > 0 && (
                      <MDTypography variant="caption" color="text">
                        Order #{existingOrders[0].id}
                      </MDTypography>
                    )}
                  </MDBox>
                  <MDBox>
                    {currentMode === "existing_order" && (
                      <MDBadge
                        badgeContent="Active"
                        color="warning"
                        variant="contained"
                        size="sm"
                      />
                    )}
                  </MDBox>
                </MDBox>
                {/* Order Items */}
                <MDBox sx={{ maxHeight: "65vh", overflowY: "auto", mb: 2 }}>
                  {/* Existing Orders Section - Summary only */}
                  {currentMode === "existing_order" && existingOrders.length > 0 && (
                    <MDBox mb={3}>
                      <MDTypography variant="h6" color="info" mb={2}>
                        Order Summary
                      </MDTypography>
                      <Card sx={{ p: 2, mb: 2, backgroundColor: "#f8f9fa" }}>
                        <MDBox display="flex" justifyContent="space-between" alignItems="center">
                          <MDBox>
                            <MDTypography variant="button" fontWeight="medium">
                              {existingOrders.length} Active Order
                              {existingOrders.length > 1 ? "s" : ""}
                            </MDTypography>
                            <MDTypography variant="caption" color="text" display="block">
                              {existingOrders.map((order) => `Order #${order.id}`).join(", ")}
                            </MDTypography>
                          </MDBox>
                          <MDTypography variant="h6" color="info">
                            NRS{" "}
                            {orderItems
                              .filter((item) => item.orderId)
                              .reduce((sum, item) => sum + item.total, 0)
                              .toFixed(2)}
                          </MDTypography>
                        </MDBox>
                      </Card>
                    </MDBox>
                  )}

                  {/* New Order Items or Additional Items */}
                  {orderItems.filter((item) => !item.orderId).length === 0 &&
                  currentMode === "new_order" ? (
                    <MDBox
                      display="flex"
                      flexDirection="column"
                      alignItems="center"
                      justifyContent="center"
                      py={4}
                    >
                      <Icon sx={{ fontSize: 48, color: "text.secondary", mb: 2 }}>
                        shopping_cart
                      </Icon>
                      <MDTypography variant="h6" color="text" mb={1}>
                        No items added yet
                      </MDTypography>
                      <MDTypography variant="body2" color="text">
                        Select items from the menu to add to order
                      </MDTypography>
                    </MDBox>
                  ) : (
                    <MDBox sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                      {orderItems.map((item) => {
                        console.log("Rendering order item with controls:", item);
                        return (
                          <Card
                            key={item.id}
                            sx={{
                              p: 1,
                              border: item.orderId ? "1px solid #2196f3" : "1px solid #e0e0e0",
                              borderRadius: 1,
                              backgroundColor: item.orderId ? "#f8faff" : "white",
                              ...(replaceItems.some(
                                (selectedItem) => selectedItem.id === item.id
                              ) && {
                                border: "2px solid #fb8c00",
                                backgroundColor: "#fff3cd",
                                boxShadow: "0 0 10px rgba(251, 140, 0, 0.3)",
                              }),
                            }}
                          >
                            {/* Order Badge */}
                            {item.orderId && (
                              <MDBox mb={0.5}>
                                <MDBadge
                                  badgeContent={`#${item.orderId}`}
                                  color="info"
                                  variant="contained"
                                  size="xs"
                                />
                              </MDBox>
                            )}

                            {/* Main Item Row */}
                            <MDBox display="flex" alignItems="center" gap={1}>
                              {/* Item Image - Smaller */}
                              <MDBox
                                component="img"
                                src={getImageUrl(item.image_url)}
                                alt={item.name}
                                onError={(e) => {
                                  const baseUrl = process.env.REACT_APP_API_URL
                                    ? process.env.REACT_APP_API_URL.replace("/admin", "")
                                    : "http://localhost:8080";
                                  e.target.src = `${baseUrl}/uploads/default-logo.png`;
                                }}
                                sx={{
                                  width: 35,
                                  height: 35,
                                  objectFit: "cover",
                                  borderRadius: 0.5,
                                  flexShrink: 0,
                                }}
                              />

                              {/* Item Info - Compact */}
                              <MDBox sx={{ flexGrow: 1, minWidth: 0 }}>
                                <MDBox
                                  display="flex"
                                  justifyContent="space-between"
                                  alignItems="center"
                                >
                                  <MDTypography
                                    variant="caption"
                                    fontWeight="medium"
                                    sx={{ fontSize: "0.8rem" }}
                                    noWrap
                                  >
                                    {item.name}
                                  </MDTypography>
                                  <MDTypography
                                    variant="caption"
                                    fontWeight="bold"
                                    color="success"
                                    sx={{ fontSize: "0.8rem" }}
                                  >
                                    NRS {item.total.toFixed(2)}
                                  </MDTypography>
                                </MDBox>
                                <MDTypography
                                  variant="caption"
                                  color="text"
                                  sx={{ fontSize: "0.7rem" }}
                                >
                                  {item.quantity} × NRS {item.price.toFixed(2)}
                                </MDTypography>
                              </MDBox>

                              {/* Action Buttons */}
                              <MDBox display="flex" gap={0.5}>
                                {/* Replace Button */}
                                <IconButton
                                  size="small"
                                  color={
                                    replaceItems.some((item) => item.id === item.id)
                                      ? "warning"
                                      : "warning"
                                  }
                                  onClick={() => {
                                    const isSelected = replaceItems.some(
                                      (selectedItem) => selectedItem.id === item.id
                                    );
                                    if (isSelected) {
                                      setReplaceItems(
                                        replaceItems.filter(
                                          (selectedItem) => selectedItem.id !== item.id
                                        )
                                      );
                                    } else {
                                      setReplaceItems([...replaceItems, item]);
                                    }
                                  }}
                                  sx={{ width: 28, height: 28, flexShrink: 0 }}
                                  title={
                                    replaceItems.some((selectedItem) => selectedItem.id === item.id)
                                      ? "Deselect for replacement"
                                      : "Select for replacement"
                                  }
                                >
                                  <Icon sx={{ fontSize: 16 }}>
                                    {replaceItems.some(
                                      (selectedItem) => selectedItem.id === item.id
                                    )
                                      ? "check_circle"
                                      : "swap_horiz"}
                                  </Icon>
                                </IconButton>

                                {/* Delete Button */}
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => removeFromOrder(item.id)}
                                  sx={{ width: 28, height: 28, flexShrink: 0 }}
                                >
                                  <Icon sx={{ fontSize: 16 }}>delete</Icon>
                                </IconButton>
                              </MDBox>
                            </MDBox>

                            {/* Controls Row */}
                            <MDBox
                              display="flex"
                              alignItems="center"
                              justifyContent="space-between"
                              gap={1}
                              mt={0.5}
                            >
                              {/* Quantity Controls - More Compact */}
                              <MDBox
                                display="flex"
                                alignItems="center"
                                sx={{
                                  backgroundColor: "#f0f0f0",
                                  borderRadius: 0.5,
                                  p: 0.25,
                                }}
                              >
                                <IconButton
                                  size="small"
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                  sx={{ width: 24, height: 24, p: 0 }}
                                >
                                  <Icon sx={{ fontSize: 14 }}>remove</Icon>
                                </IconButton>
                                <MDTypography
                                  variant="caption"
                                  sx={{
                                    minWidth: 16,
                                    textAlign: "center",
                                    fontSize: "0.75rem",
                                    mx: 0.5,
                                  }}
                                >
                                  {item.quantity}
                                </MDTypography>
                                <IconButton
                                  size="small"
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                  sx={{ width: 24, height: 24, p: 0 }}
                                >
                                  <Icon sx={{ fontSize: 14 }}>add</Icon>
                                </IconButton>
                              </MDBox>

                              {/* Note Field - Smaller */}
                              <TextField
                                size="small"
                                placeholder="Note"
                                value={item.note}
                                onChange={(e) => updateNote(item.id, e.target.value)}
                                sx={{
                                  flexGrow: 1,
                                  maxWidth: 80,
                                  "& .MuiInputBase-input": {
                                    padding: "4px 6px",
                                    fontSize: "0.7rem",
                                  },
                                  "& .MuiOutlinedInput-root": {
                                    height: 28,
                                  },
                                }}
                              />
                            </MDBox>
                          </Card>
                        );
                      })}
                    </MDBox>
                  )}
                </MDBox>
                {/* Grand Total and Place Order */}
                <MDBox
                  sx={{
                    borderTop: "1px solid #e0e0e0",
                    pt: 1.5,
                    position: "sticky",
                    bottom: 0,
                    backgroundColor: "white",
                  }}
                >
                  <MDBox display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <MDTypography variant="h6" fontWeight="bold">
                      Total:
                    </MDTypography>
                    <MDTypography variant="h5" fontWeight="bold" color="success">
                      NRS {grandTotal.toFixed(2)}
                    </MDTypography>
                  </MDBox>

                  {/* Button logic based on current mode */}
                  {currentMode === "existing_order" ? (
                    <MDBox display="flex" gap={1} flexDirection="column">
                      {/* Add More Items Button - only show if there are new items */}
                      {orderItems.filter((item) => !item.orderId).length > 0 && (
                        <MDButton
                          variant="gradient"
                          color="warning"
                          fullWidth
                          size="large"
                          onClick={handlePlaceAdditionalOrder}
                        >
                          <Icon sx={{ mr: 1 }}>add_shopping_cart</Icon>
                          {`Add More Items (${
                            orderItems.filter((item) => !item.orderId).length
                          } new)`}
                        </MDButton>
                      )}

                      {/* Proceed to Billing Button */}
                      <MDButton
                        variant="gradient"
                        color="info"
                        fullWidth
                        size="large"
                        onClick={handleProceedToBilling}
                        disabled={orderItems.length === 0}
                      >
                        <Icon sx={{ mr: 1 }}>receipt</Icon>
                        {`Generate Bill & Payment (${orderItems.length} items)`}
                      </MDButton>

                      {/* Cancel Order Button - Secondary action */}
                      <MDButton
                        variant="text"
                        color="error"
                        size="small"
                        fullWidth
                        onClick={cancelOrder}
                        sx={{
                          mt: 1,
                          fontSize: "0.75rem",
                          textTransform: "none",
                        }}
                      >
                        <Icon sx={{ mr: 0.5, fontSize: "1rem" }}>cancel</Icon>
                        Cancel Order
                      </MDButton>
                    </MDBox>
                  ) : (
                    /* New Order Button */
                    <MDButton
                      variant="gradient"
                      color="success"
                      fullWidth
                      size="large"
                      onClick={handlePlaceOrder}
                      disabled={
                        orderItems.length === 0 || (isTakeawayPOS && currentTakeawayId === "new")
                      }
                    >
                      <Icon sx={{ mr: 1 }}>restaurant</Icon>
                      {isTakeawayPOS && currentTakeawayId === "new"
                        ? "Initializing takeaway..."
                        : `Place Order (${
                            orderItems.filter((item) => !item.orderId).length
                          } items)`}
                    </MDButton>
                  )}
                </MDBox>
              </MDBox>
            </Card>
          </Grid>

          {/* Right Side - Menu Items */}
          <Grid item xs={12} lg={8}>
            <Card sx={{ height: "100%" }}>
              <MDBox p={2}>
                <MDTypography variant="h6" mb={2}>
                  Menu Items
                </MDTypography>

                {/* Replace Mode Banner */}
                {replaceItems.length > 0 && (
                  <Card
                    sx={{ p: 2, mb: 2, backgroundColor: "#fff3cd", border: "2px solid #fb8c00" }}
                  >
                    <MDBox display="flex" justifyContent="space-between" alignItems="center">
                      <MDBox sx={{ flexGrow: 1 }}>
                        <MDTypography variant="h6" color="warning.main" fontWeight="bold">
                          <Icon sx={{ mr: 1, verticalAlign: "middle" }}>swap_horiz</Icon>
                          Replace Mode Active ({replaceItems.length} item
                          {replaceItems.length > 1 ? "s" : ""} selected)
                        </MDTypography>
                        <MDTypography variant="body2" color="text" mb={1}>
                          Selected items for replacement:
                        </MDTypography>
                        <MDBox display="flex" flexWrap="wrap" gap={1}>
                          {replaceItems.map((selectedItem, index) => (
                            <Chip
                              key={selectedItem.id}
                              label={`${selectedItem.name} (x${selectedItem.quantity})`}
                              onDelete={() => {
                                const updatedReplaceItems = replaceItems.filter(
                                  (item) => item.id !== selectedItem.id
                                );
                                setReplaceItems(updatedReplaceItems);
                                // If we&apos;re removing an item and have more replacement selections than needed, trim them
                                if (replacementSelections.length > updatedReplaceItems.length) {
                                  setReplacementSelections(
                                    replacementSelections.slice(0, updatedReplaceItems.length)
                                  );
                                }
                              }}
                              color="warning"
                              size="small"
                              sx={{ mb: 0.5 }}
                            />
                          ))}
                        </MDBox>
                        <MDTypography variant="body2" color="text" mt={1}>
                          Replacement selections: {replacementSelections.length} /{" "}
                          {replaceItems.length}
                        </MDTypography>

                        {/* Show selected replacement items */}
                        {replacementSelections.length > 0 && (
                          <MDBox mt={1}>
                            <MDTypography variant="body2" color="text" mb={1}>
                              Selected replacements:
                            </MDTypography>
                            <MDBox display="flex" flexWrap="wrap" gap={1}>
                              {replacementSelections.map((item, index) => (
                                <Chip
                                  key={`replacement-${item.id}-${index}`}
                                  label={`${item.name} → replaces ${
                                    replaceItems[index]?.name || "item"
                                  }`}
                                  onDelete={() => {
                                    setReplacementSelections((prev) =>
                                      prev.filter((_, i) => i !== index)
                                    );
                                  }}
                                  color="info"
                                  size="small"
                                  sx={{ mb: 0.5 }}
                                />
                              ))}
                            </MDBox>
                          </MDBox>
                        )}

                        <MDTypography variant="caption" color="text" mt={1}>
                          Click on menu items below to select replacements.
                          {replacementSelections.length >= replaceItems.length
                            ? " Ready to process!"
                            : ` Need ${replaceItems.length - replacementSelections.length} more.`}
                        </MDTypography>
                      </MDBox>

                      <MDBox display="flex" flexDirection="column" gap={1} ml={2}>
                        {/* Process Replacements Button - only show when ready */}
                        {replacementSelections.length >= replaceItems.length && (
                          <MDButton
                            variant="contained"
                            color="success"
                            size="small"
                            onClick={() => handleReplaceItems(replacementSelections)}
                            sx={{ minWidth: 100 }}
                          >
                            <Icon sx={{ mr: 1 }}>check</Icon>
                            Process All
                          </MDButton>
                        )}

                        <MDButton
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => {
                            setReplaceItems([]);
                            setReplacementSelections([]);
                          }}
                          sx={{ minWidth: 100 }}
                        >
                          <Icon sx={{ mr: 1 }}>cancel</Icon>
                          Cancel All
                        </MDButton>
                      </MDBox>
                    </MDBox>
                  </Card>
                )}

                {/* Search and Category Filter */}
                <MDBox display="flex" gap={1.5} mb={2} alignItems="center">
                  <TextField
                    placeholder="Search items..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    size="small"
                    sx={{ flexGrow: 1, maxWidth: 250 }}
                    InputProps={{
                      startAdornment: <Icon sx={{ mr: 1, color: "text.secondary" }}>search</Icon>,
                    }}
                  />
                  <FormControl size="small" sx={{ flexGrow: 1, maxWidth: 200 }}>
                    <Select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      sx={{ height: "40px" }}
                      displayEmpty
                    >
                      <MenuItem value="all">All Categories</MenuItem>
                      {categories.map((category) => (
                        <MenuItem key={category.id} value={category.name}>
                          {category.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </MDBox>

                <MDBox sx={{ height: "calc(100vh - 200px)", overflowY: "auto" }}>
                  <Grid container spacing={2}>
                    {filteredMenuItems.map((item) => (
                      <Grid item xs={12} sm={6} md={4} lg={6} xl={4} key={item.id}>
                        <Card
                          sx={{
                            cursor: "pointer",
                            transition: "all 0.2s ease",
                            height: "100%",
                            "&:hover": {
                              transform: "translateY(-1px)",
                              boxShadow: 2,
                              border:
                                replaceItems.length > 0 ? "2px solid #fb8c00" : "2px solid #1976d2",
                            },
                            ...(replaceItems.length > 0 && {
                              border: "1px solid #fb8c00",
                            }),
                          }}
                          onClick={() => addToOrder(item)}
                        >
                          <MDBox display="flex" alignItems="center" p={1.5} gap={1.5}>
                            {/* Menu Item Image */}
                            <MDBox
                              component="img"
                              src={getImageUrl(item.image_url)}
                              alt={item.name}
                              onError={(e) => {
                                const baseUrl = process.env.REACT_APP_API_URL
                                  ? process.env.REACT_APP_API_URL.replace("/admin", "")
                                  : "http://localhost:8080";
                                e.target.src = `${baseUrl}/uploads/default-logo.png`;
                              }}
                              sx={{
                                width: 70,
                                height: 70,
                                objectFit: "cover",
                                borderRadius: 1,
                                flexShrink: 0,
                              }}
                            />

                            {/* Menu Item Details */}
                            <MDBox sx={{ flexGrow: 1, minWidth: 0 }}>
                              <MDTypography variant="button" fontWeight="medium" mb={0.5} noWrap>
                                {item.name}
                              </MDTypography>
                              <MDTypography
                                variant="caption"
                                color="text"
                                display="block"
                                mb={1}
                                sx={{
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {item.description || "Delicious item"}
                              </MDTypography>
                              <MDBox
                                display="flex"
                                justifyContent="space-between"
                                alignItems="center"
                              >
                                <MDTypography variant="h6" color="success" fontWeight="bold">
                                  NRS {parseFloat(item.price).toFixed(2)}
                                </MDTypography>
                                <MDButton
                                  variant="contained"
                                  color={replaceItems.length > 0 ? "warning" : "info"}
                                  size="small"
                                  sx={{ minWidth: 60, height: 32 }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addToOrder(item);
                                  }}
                                >
                                  <Icon sx={{ fontSize: 16 }}>
                                    {replaceItems.length > 0 ? "swap_horiz" : "add"}
                                  </Icon>
                                </MDButton>
                              </MDBox>
                            </MDBox>
                          </MDBox>
                        </Card>
                      </Grid>
                    ))}

                    {filteredMenuItems.length === 0 && (
                      <Grid item xs={12}>
                        <MDBox textAlign="center" py={4}>
                          <Icon sx={{ fontSize: 48, color: "text.secondary", mb: 2 }}>
                            restaurant_menu
                          </Icon>
                          <MDTypography variant="h6" color="text">
                            {searchText || selectedCategory !== "all"
                              ? "No items match your search criteria"
                              : "No menu items available"}
                          </MDTypography>
                          <MDTypography variant="body2" color="text">
                            {searchText || selectedCategory !== "all"
                              ? "Try adjusting your search or category filter."
                              : "Add menu items to start taking orders."}
                          </MDTypography>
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

      {/* Order Placement Dialog */}
      <Dialog
        open={orderDialog.open}
        onClose={() => setOrderDialog({ open: false, items: [] })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <MDBox display="flex" alignItems="center">
            <Icon color="success" sx={{ mr: 1 }}>
              restaurant
            </Icon>
            Place Order -{" "}
            {isTablePOS
              ? table
                ? table.label
                : `Table ${tableId}`
              : takeaway
              ? takeaway.takeaway_number
              : `Takeaway ${currentTakeawayId}`}
          </MDBox>
        </DialogTitle>
        <DialogContent>
          <MDBox>
            <MDTypography variant="h6" mb={2}>
              Order Summary
            </MDTypography>

            {/* Order Items List */}
            <MDBox mb={3}>
              {orderDialog.items?.map((item) => (
                <MDBox key={item.id} display="flex" justifyContent="space-between" py={1}>
                  <MDTypography variant="body2">
                    {item.name} x {item.quantity}
                  </MDTypography>
                  <MDTypography variant="body2" fontWeight="bold">
                    NRS {(item.price * item.quantity).toFixed(2)}
                  </MDTypography>
                </MDBox>
              ))}
              <MDBox
                display="flex"
                justifyContent="space-between"
                pt={2}
                borderTop="1px solid #e0e0e0"
              >
                <MDTypography variant="h6">Total:</MDTypography>
                <MDTypography variant="h6" color="success">
                  NRS{" "}
                  {orderDialog.items
                    ?.reduce((sum, item) => sum + item.price * item.quantity, 0)
                    .toFixed(2)}
                </MDTypography>
              </MDBox>
            </MDBox>

            {/* Automatic Print Preview */}
            <MDBox mb={3} sx={{ backgroundColor: "#f8f9fa", padding: 2, borderRadius: 1 }}>
              <MDTypography variant="h6" mb={2}>
                <Icon sx={{ mr: 1 }}>print</Icon>Automatic Print Preview
              </MDTypography>
              {(() => {
                const preview = generatePrintPreview(orderDialog.items);
                return (
                  <MDBox>
                    {preview.hasKOT && (
                      <MDBox display="flex" alignItems="center" mb={1}>
                        <Icon sx={{ mr: 1, color: "warning.main" }}>restaurant</Icon>
                        <MDTypography variant="body2" color="text">
                          <strong>{preview.kotCount} item(s)</strong> will be sent to{" "}
                          <strong>Kitchen (KOT)</strong>
                        </MDTypography>
                      </MDBox>
                    )}
                    {preview.hasBOT && (
                      <MDBox display="flex" alignItems="center" mb={1}>
                        <Icon sx={{ mr: 1, color: "info.main" }}>local_bar</Icon>
                        <MDTypography variant="body2" color="text">
                          <strong>{preview.botCount} item(s)</strong> will be sent to{" "}
                          <strong>Bar (BOT)</strong>
                        </MDTypography>
                      </MDBox>
                    )}
                    {preview.hasUnassigned && (
                      <MDBox display="flex" alignItems="center" mb={1}>
                        <Icon sx={{ mr: 1, color: "text.secondary" }}>print_disabled</Icon>
                        <MDTypography variant="body2" color="text.secondary">
                          <strong>{preview.unassignedCount} item(s)</strong> have no print
                          configuration
                        </MDTypography>
                      </MDBox>
                    )}
                    {!preview.hasKOT && !preview.hasBOT && !preview.hasUnassigned && (
                      <MDBox display="flex" alignItems="center">
                        <Icon sx={{ mr: 1, color: "text.secondary" }}>info</Icon>
                        <MDTypography variant="body2" color="text.secondary">
                          No items selected for printing
                        </MDTypography>
                      </MDBox>
                    )}

                    <MDTypography variant="caption" color="text.secondary" mt={1} display="block">
                      ⚡ Printing is configured automatically in Menu Items Management
                    </MDTypography>
                  </MDBox>
                );
              })()}
            </MDBox>
          </MDBox>
        </DialogContent>
        <DialogActions>
          <MDButton
            variant="outlined"
            color="secondary"
            onClick={() => setOrderDialog({ open: false, items: [] })}
          >
            Cancel
          </MDButton>

          {/* Show immediate print option for mixed orders */}
          {(() => {
            const preview = generatePrintPreview(orderDialog.items);
            return preview.hasKOT && preview.hasBOT ? (
              <MDButton
                variant="outlined"
                color="warning"
                onClick={confirmPlaceOrder}
                sx={{ mr: 1 }}
              >
                <Icon sx={{ mr: 1 }}>print</Icon>
                Place Order + Manual Print
              </MDButton>
            ) : null;
          })()}

          <MDButton variant="gradient" color="success" onClick={confirmPlaceOrder}>
            <Icon sx={{ mr: 1 }}>restaurant</Icon>
            Confirm & Place Order
          </MDButton>
        </DialogActions>
      </Dialog>

      {/* Checkout Dialog */}
      <Dialog
        open={checkoutDialog.open}
        onClose={() => setCheckoutDialog({ open: false, order: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <MDBox display="flex" alignItems="center">
            <Icon color="info" sx={{ mr: 1 }}>
              receipt
            </Icon>
            Generate Bill & Payment -{" "}
            {isTablePOS
              ? table
                ? table.label
                : `Table ${tableId}`
              : takeaway
              ? takeaway.takeaway_number
              : `Takeaway ${currentTakeawayId}`}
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
                              {item.name || item.menu_item_name || "Unknown Item"}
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
                          fontSize: "1rem",
                          height: "2.4rem",
                          "& .MuiSelect-select": {
                            padding: "10px",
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
                        checkoutDialog.order.items,
                        discount,
                        discountType,
                        vat
                      ).discount.toFixed(2)}
                    </MDTypography>
                  </Grid>
                </Grid>
              </MDBox>

              {/* VAT Section */}
              <MDBox mb={3}>
                <MDTypography variant="h6" mb={2}>
                  VAT (Value Added Tax)
                </MDTypography>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="VAT Percentage (%)"
                      type="number"
                      value={vat}
                      onChange={(e) => setVat(parseFloat(e.target.value) || 0)}
                      inputProps={{ min: 0, max: 100 }}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <MDTypography variant="body2">
                      VAT Amount: NRS{" "}
                      {calculateBillTotals(
                        checkoutDialog.order.items,
                        discount,
                        discountType,
                        vat
                      ).vat.toFixed(2)}
                    </MDTypography>
                  </Grid>
                </Grid>
              </MDBox>

              {/* Printing Information */}
              <MDBox mb={3} sx={{ backgroundColor: "#e8f5e8", padding: 2, borderRadius: 1 }}>
                <MDTypography variant="h6" mb={1}>
                  <Icon sx={{ mr: 1, color: "success.main" }}>check_circle</Icon>
                  Print Status
                </MDTypography>
                <MDTypography variant="body2" color="text">
                  KOT/BOT tickets were automatically printed when this order was placed.
                </MDTypography>
                <MDTypography variant="caption" color="text.secondary" display="block" mt={0.5}>
                  ℹ️ Only the customer invoice will be printed during checkout
                </MDTypography>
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
                        checkoutDialog.order.items,
                        discount,
                        discountType,
                        vat
                      ).discount.toFixed(2)}
                    </MDTypography>
                  </MDBox>
                  <MDBox display="flex" justifyContent="space-between" mb={1}>
                    <MDTypography variant="body1">VAT ({vat}%):</MDTypography>
                    <MDTypography variant="body1" color="info">
                      + NRS{" "}
                      {calculateBillTotals(
                        checkoutDialog.order.items,
                        discount,
                        discountType,
                        vat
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
                        checkoutDialog.order.items,
                        discount,
                        discountType,
                        vat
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
          <MDButton onClick={processPayment} color="success" variant="gradient">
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
                  variant={selectedPaymentMethod === "cash" ? "gradient" : "outlined"}
                  color={selectedPaymentMethod === "cash" ? "success" : "secondary"}
                  onClick={() => {
                    setSelectedPaymentMethod("cash");
                    setPartialPaymentType("");
                  }}
                  sx={{ height: 60 }}
                >
                  <Icon sx={{ mr: 1 }}>money</Icon>
                  Cash
                </MDButton>
              </Grid>
              <Grid item xs={6}>
                <MDButton
                  fullWidth
                  variant={selectedPaymentMethod === "card" ? "gradient" : "outlined"}
                  color={selectedPaymentMethod === "card" ? "success" : "secondary"}
                  onClick={() => {
                    setSelectedPaymentMethod("card");
                    setPartialPaymentType("");
                  }}
                  sx={{ height: 60 }}
                >
                  <Icon sx={{ mr: 1 }}>credit_card</Icon>
                  Card
                </MDButton>
              </Grid>
              <Grid item xs={6}>
                <MDButton
                  fullWidth
                  variant={selectedPaymentMethod === "online" ? "gradient" : "outlined"}
                  color={selectedPaymentMethod === "online" ? "success" : "secondary"}
                  onClick={() => {
                    setSelectedPaymentMethod("online");
                    setPartialPaymentType("");
                  }}
                  sx={{ height: 60 }}
                >
                  <Icon sx={{ mr: 1 }}>qr_code</Icon>
                  Online
                </MDButton>
              </Grid>
              <Grid item xs={6}>
                <MDButton
                  fullWidth
                  variant={selectedPaymentMethod === "others" ? "gradient" : "outlined"}
                  color={selectedPaymentMethod === "others" ? "success" : "secondary"}
                  onClick={() => {
                    setSelectedPaymentMethod("others");
                    // Reset partial payment amounts when switching to others
                    setCashAmount(0);
                    setCardAmount(0);
                    setOnlineAmount(0);
                  }}
                  sx={{ height: 60 }}
                >
                  <Icon sx={{ mr: 1 }}>more_horiz</Icon>
                  Others (Partial)
                </MDButton>
              </Grid>
            </Grid>

            {/* Partial Payment Options - Show when "others" is selected */}
            {selectedPaymentMethod === "others" && (
              <MDBox mt={3}>
                <MDTypography variant="h6" mb={2} color="info">
                  Select Partial Payment Type
                </MDTypography>

                <Grid container spacing={2} mb={3}>
                  <Grid item xs={4}>
                    <MDButton
                      fullWidth
                      variant={partialPaymentType === "cash-card" ? "gradient" : "outlined"}
                      color={partialPaymentType === "cash-card" ? "info" : "secondary"}
                      onClick={() => {
                        setPartialPaymentType("cash-card");
                        setOnlineAmount(0);
                      }}
                      sx={{ height: 50, fontSize: "0.75rem" }}
                    >
                      Cash + Card
                    </MDButton>
                  </Grid>
                  <Grid item xs={4}>
                    <MDButton
                      fullWidth
                      variant={partialPaymentType === "cash-online" ? "gradient" : "outlined"}
                      color={partialPaymentType === "cash-online" ? "info" : "secondary"}
                      onClick={() => {
                        setPartialPaymentType("cash-online");
                        setCardAmount(0);
                      }}
                      sx={{ height: 50, fontSize: "0.75rem" }}
                    >
                      Cash + Online
                    </MDButton>
                  </Grid>
                  <Grid item xs={4}>
                    <MDButton
                      fullWidth
                      variant={partialPaymentType === "card-online" ? "gradient" : "outlined"}
                      color={partialPaymentType === "card-online" ? "info" : "secondary"}
                      onClick={() => {
                        setPartialPaymentType("card-online");
                        setCashAmount(0);
                      }}
                      sx={{ height: 50, fontSize: "0.75rem" }}
                    >
                      Card + Online
                    </MDButton>
                  </Grid>
                </Grid>

                {/* Amount Input Fields for Partial Payments */}
                {partialPaymentType && (
                  <MDBox>
                    <MDTypography variant="body1" mb={2} color="text">
                      Enter amounts for each payment method (Total: NRS{" "}
                      {paymentDialog.billData?.total.toFixed(2)})
                    </MDTypography>

                    <Grid container spacing={2}>
                      {partialPaymentType.includes("cash") && (
                        <Grid item xs={6}>
                          <TextField
                            fullWidth
                            label="Cash Amount"
                            type="number"
                            value={cashAmount}
                            onChange={(e) => setCashAmount(parseFloat(e.target.value) || 0)}
                            inputProps={{ min: 0, step: 0.01 }}
                            sx={{ mb: 1 }}
                          />
                        </Grid>
                      )}

                      {partialPaymentType.includes("card") && (
                        <Grid item xs={6}>
                          <TextField
                            fullWidth
                            label="Card Amount"
                            type="number"
                            value={cardAmount}
                            onChange={(e) => setCardAmount(parseFloat(e.target.value) || 0)}
                            inputProps={{ min: 0, step: 0.01 }}
                            sx={{ mb: 1 }}
                          />
                        </Grid>
                      )}

                      {partialPaymentType.includes("online") && (
                        <Grid item xs={6}>
                          <TextField
                            fullWidth
                            label="Online Amount"
                            type="number"
                            value={onlineAmount}
                            onChange={(e) => setOnlineAmount(parseFloat(e.target.value) || 0)}
                            inputProps={{ min: 0, step: 0.01 }}
                            sx={{ mb: 1 }}
                          />
                        </Grid>
                      )}
                    </Grid>

                    <MDBox mt={2} p={2} sx={{ backgroundColor: "grey.100", borderRadius: 1 }}>
                      <MDTypography variant="body2" color="text">
                        <strong>Payment Summary:</strong>
                        <br />
                        {partialPaymentType.includes("cash") &&
                          `Cash: NRS ${cashAmount.toFixed(2)}`}
                        <br />
                        {partialPaymentType.includes("card") &&
                          `Card: NRS ${cardAmount.toFixed(2)}`}
                        <br />
                        {partialPaymentType.includes("online") &&
                          `Online: NRS ${onlineAmount.toFixed(2)}`}
                        <br />
                        <strong>
                          Total Entered: NRS {(cashAmount + cardAmount + onlineAmount).toFixed(2)}
                        </strong>
                        <br />
                        <strong>Required: NRS {paymentDialog.billData?.total.toFixed(2)}</strong>
                      </MDTypography>

                      {Math.abs(
                        cashAmount +
                          cardAmount +
                          onlineAmount -
                          (paymentDialog.billData?.total || 0)
                      ) > 1 && (
                        <MDTypography variant="body2" color="error" mt={1}>
                          Warning: Total entered amount differs by more than NRS 1.00!
                        </MDTypography>
                      )}
                      {Math.abs(
                        cashAmount +
                          cardAmount +
                          onlineAmount -
                          (paymentDialog.billData?.total || 0)
                      ) > 0.01 &&
                        Math.abs(
                          cashAmount +
                            cardAmount +
                            onlineAmount -
                            (paymentDialog.billData?.total || 0)
                        ) <= 1 && (
                          <MDTypography variant="body2" color="warning" mt={1}>
                            Note: Small difference of NRS{" "}
                            {Math.abs(
                              cashAmount +
                                cardAmount +
                                onlineAmount -
                                (paymentDialog.billData?.total || 0)
                            ).toFixed(2)}{" "}
                            (acceptable for rounding)
                          </MDTypography>
                        )}
                    </MDBox>
                  </MDBox>
                )}
              </MDBox>
            )}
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
            disabled={
              !selectedPaymentMethod ||
              (selectedPaymentMethod === "others" &&
                (!partialPaymentType ||
                  Math.abs(
                    cashAmount + cardAmount + onlineAmount - (paymentDialog.billData?.total || 0)
                  ) > 1))
            }
          >
            <Icon sx={{ mr: 1 }}>check_circle</Icon>
            Complete Payment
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
    </MDBox>
  );
}

export default POS;
