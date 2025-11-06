import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import PropTypes from "prop-types";

const DataContext = createContext();

const API_BASE = `${process.env.REACT_APP_API_URL}`;

export const DataProvider = ({ children }) => {
  const [data, setData] = useState({
    areas: [],
    tables: [],
    orders: [],
    todayStats: {
      totalSales: 0,
      totalOrders: 0,
      completedOrders: 0,
      pendingOrders: 0,
      cancelledOrders: 0,
      successRate: 0,
    },
  });

  const [loading, setLoading] = useState({
    areas: true,
    tables: true,
    orders: true,
    todayStats: true,
  });

  const [lastFetch, setLastFetch] = useState({
    areas: 0,
    tables: 0,
    orders: 0,
    todayStats: 0,
  });

  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

  const fetchData = async (dataType = null, force = false) => {
    const now = Date.now();
    const typesToFetch = dataType ? [dataType] : ["areas", "tables", "orders", "todayStats"];

    for (const type of typesToFetch) {
      // Skip if recently fetched and not forced
      if (!force && now - lastFetch[type] < CACHE_DURATION) {
        continue;
      }

      try {
        setLoading((prev) => ({ ...prev, [type]: true }));

        let response;
        let processedData;

        switch (type) {
          case "areas":
            response = await fetch(`${API_BASE}/areas`);
            if (response.ok) {
              processedData = await response.json();
              setData((prev) => ({ ...prev, areas: processedData }));
            } else {
              console.error(`Failed to fetch areas: ${response.status}`);
              // Set empty array on error to stop loading
              setData((prev) => ({ ...prev, areas: [] }));
            }
            break;

          case "tables":
            response = await fetch(`${API_BASE}/tables`);
            if (response.ok) {
              processedData = await response.json();
              setData((prev) => ({ ...prev, tables: processedData }));
            } else {
              console.error(`Failed to fetch tables: ${response.status}`);
              setData((prev) => ({ ...prev, tables: [] }));
            }
            break;

          case "orders":
            response = await fetch(`${API_BASE}/orders`);
            if (response.ok) {
              const responseData = await response.json();

              // Handle different response structures
              let ordersArray = [];
              if (responseData.orders && Array.isArray(responseData.orders)) {
                // New API structure with summary
                ordersArray = responseData.orders;
              } else if (Array.isArray(responseData)) {
                // Old API structure (just array of orders)
                ordersArray = responseData;
              }

              processedData = ordersArray;

              // Calculate today's stats from processedData
              const today = new Date().toISOString().split("T")[0];
              const todaysOrders = processedData.filter((order) => {
                const orderDate = order.created_at ? order.created_at.split(" ")[0] : "";
                return orderDate === today;
              });
              const completedOrders = todaysOrders.filter(
                (order) => order.status === "completed" || order.status === "served"
              ).length;
              const pendingOrders = todaysOrders.filter(
                (order) =>
                  order.status === "pending" ||
                  order.status === "confirmed" ||
                  order.status === "preparing"
              ).length;
              const cancelledOrders = todaysOrders.filter(
                (order) => order.status === "cancelled"
              ).length;
              const totalOrders = completedOrders + pendingOrders;
              const totalSales = todaysOrders
                .filter((order) => order.status === "completed" || order.status === "served")
                .reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0);
              const successRate =
                totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;
              // Debug log for calculated todayStats
              console.log("[DEBUG] Calculated todayStats:", {
                totalSales,
                totalOrders,
                completedOrders,
                pendingOrders,
                cancelledOrders,
                successRate,
              });
              setData((prev) => ({
                ...prev,
                orders: processedData,
                todayStats: {
                  totalSales,
                  totalOrders,
                  completedOrders,
                  pendingOrders,
                  cancelledOrders,
                  successRate,
                },
              }));
              setLoading((prev) => ({ ...prev, orders: false, todayStats: false }));
            } else {
              console.error(`Failed to fetch orders: ${response.status}`);
              setData((prev) => ({
                ...prev,
                orders: [],
                todayStats: {
                  totalSales: 0,
                  totalOrders: 0,
                  completedOrders: 0,
                  pendingOrders: 0,
                  cancelledOrders: 0,
                  successRate: 0,
                },
              }));
              setLoading((prev) => ({ ...prev, orders: false, todayStats: false }));
            }
            break;

          case "todayStats":
            // Today's stats are now calculated automatically when orders are fetched
            // This case is kept for compatibility but does nothing
            console.log("[DEBUG] todayStats case called - stats are calculated with orders");
            break;

          default:
            break;
        }

        setLastFetch((prev) => ({ ...prev, [type]: now }));
      } catch (error) {
        console.error(`Error fetching ${type}:`, error);
        // Set empty/default data on network error to stop loading
        switch (type) {
          case "areas":
            setData((prev) => ({ ...prev, areas: [] }));
            break;
          case "tables":
            setData((prev) => ({ ...prev, tables: [] }));
            break;
          case "orders":
            setData((prev) => ({ ...prev, orders: [] }));
            break;
          case "todayStats":
            setData((prev) => ({
              ...prev,
              todayStats: {
                totalSales: 0,
                totalOrders: 0,
                completedOrders: 0,
                pendingOrders: 0,
                cancelledOrders: 0,
                successRate: 0,
              },
            }));
            break;
          default:
            break;
        }
      } finally {
        setLoading((prev) => ({ ...prev, [type]: false }));
      }
    }
  };

  const refreshData = (dataType = null) => {
    fetchData(dataType, true);
  };

  // Function to refresh related data when orders are placed
  const refreshOrderRelatedData = () => {
    refreshData("orders");
    refreshData("tables");
    refreshData("todayStats");
  };

  // Initial data fetch
  useEffect(() => {
    fetchData();
  }, []);

  // Auto-refresh every 2 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData(null, false); // Don't force, use cache logic
    }, 2 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({
      data,
      loading,
      refreshData,
      fetchData,
      refreshOrderRelatedData,
    }),
    [data, loading]
  );

  return <DataContext.Provider value={contextValue}>{children}</DataContext.Provider>;
};

DataProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
};
