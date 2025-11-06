import { useState, useEffect } from 'react';

// @mui material components
import Card from '@mui/material/Card';
import Icon from '@mui/material/Icon';
import Divider from '@mui/material/Divider';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDButton from 'components/MDButton';
import MDBadge from 'components/MDBadge';

// Context
import { useData } from 'context/DataContext';

function Tables() {
  const { data, loading } = useData();
  const { tables = [], areas = [], orders = [] } = data;

  // Auto-refresh every 10 seconds for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Data automatically refreshes through DataContext
      console.log('[TABLES] Auto-refresh - Current orders:', orders.length);
    }, 10 * 1000);

    return () => clearInterval(interval);
  }, [orders]);

  const getAreaName = (areaId) => {
    const area = areas.find((a) => a.id === areaId);
    return area ? area.name : 'Unknown Area';
  };

  // Check if table is booked (has pending orders)
  const isTableBooked = (tableId) => {
    return orders.some(
      (order) =>
        order.table_id === tableId &&
        order.status &&
        order.status !== 'completed' &&
        order.status !== 'served' &&
        order.status !== 'cancelled'
    );
  };

  // Get table booking status
  const getTableStatus = (table) => {
    if (table.status !== 1) {
      return { text: 'Inactive', color: 'secondary' };
    }

    if (isTableBooked(table.id)) {
      return { text: 'Booked', color: 'warning' };
    }

    return { text: 'Available', color: 'success' };
  };

  if (loading.tables || loading.areas || loading.orders) {
    return (
      <Card sx={{ height: '100%' }}>
        <MDBox pt={3} px={3}>
          <MDTypography variant="h6" fontWeight="medium">
            Tables Overview
          </MDTypography>
          <MDBox mb={1} lineHeight={0}>
            <MDTypography variant="button" color="text">
              Loading tables...
            </MDTypography>
          </MDBox>
        </MDBox>
        <MDBox p={2}>
          <MDBox display="flex" justifyContent="center" alignItems="center" p={4}>
            <Icon sx={{ fontSize: 48, color: ({ palette: { grey } }) => grey[400] }}>
              table_restaurant
            </Icon>
          </MDBox>
        </MDBox>
      </Card>
    );
  }

  const recentTables = tables.slice(0, 8); // Show last 8 tables

  // Calculate table statistics
  const activeTablesCount = tables.filter((table) => table.status === 1).length;
  const bookedTablesCount = tables.filter(
    (table) => table.status === 1 && isTableBooked(table.id)
  ).length;
  const availableTablesCount = activeTablesCount - bookedTablesCount;

  return (
    <Card sx={{ height: '100%' }}>
      <MDBox pt={3} px={3}>
        <MDTypography variant="h6" fontWeight="medium">
          Tables Overview
        </MDTypography>
        <MDBox mb={1} lineHeight={0}>
          <MDTypography variant="button" color="text">
            <Icon
              sx={{
                color: ({ palette: { success } }) => success.main,
                fontWeight: 'bold',
                verticalAlign: 'middle',
                fontSize: '1rem',
              }}
            >
              table_restaurant
            </Icon>
            &nbsp;<strong>{availableTablesCount}</strong> available •{' '}
            <strong>{bookedTablesCount}</strong> booked •{' '}
            <strong>{tables.length - activeTablesCount}</strong> inactive
          </MDTypography>
        </MDBox>
      </MDBox>
      <MDBox p={2}>
        {recentTables.length > 0 ? (
          recentTables.map((table, index) => (
            <MDBox key={table.id} mb={index < recentTables.length - 1 ? 2 : 0}>
              <MDBox display="flex" justifyContent="space-between" alignItems="center">
                <MDBox display="flex" alignItems="center" lineHeight={1}>
                  <MDBox mr={2}>
                    <Icon
                      sx={{
                        fontSize: '1.5rem',
                        color: ({ palette: { info } }) => info.main,
                      }}
                    >
                      table_restaurant
                    </Icon>
                  </MDBox>
                  <MDBox lineHeight={1}>
                    <MDTypography display="block" variant="button" fontWeight="medium">
                      {table.label}
                    </MDTypography>
                    <MDTypography variant="caption" color="text">
                      {getAreaName(table.area_id)} • {table.seats} seats
                    </MDTypography>
                  </MDBox>
                </MDBox>
                <MDBox display="flex" alignItems="center">
                  {(() => {
                    const status = getTableStatus(table);
                    return (
                      <MDBadge
                        badgeContent={status.text}
                        color={status.color}
                        variant="gradient"
                        size="sm"
                      />
                    );
                  })()}
                </MDBox>
              </MDBox>
              {index < recentTables.length - 1 && (
                <MDBox mt={1}>
                  <Divider />
                </MDBox>
              )}
            </MDBox>
          ))
        ) : (
          <MDBox
            display="flex"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            p={3}
          >
            <Icon sx={{ fontSize: 48, color: ({ palette: { grey } }) => grey[400], mb: 2 }}>
              table_restaurant
            </Icon>
            <MDTypography variant="h6" color="text" mb={1}>
              No Tables Found
            </MDTypography>
            <MDTypography variant="body2" color="text" textAlign="center">
              Add tables to your dining areas to start managing reservations.
            </MDTypography>
          </MDBox>
        )}

        {tables.length > 8 && (
          <MDBox mt={2} textAlign="center">
            <MDButton variant="outlined" color="info" size="small">
              View All Tables ({tables.length})
            </MDButton>
          </MDBox>
        )}
      </MDBox>
    </Card>
  );
}

export default Tables;
