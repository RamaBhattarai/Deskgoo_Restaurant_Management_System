/* eslint-disable react/prop-types */
/* eslint-disable react/function-component-definition */

import { useState, useEffect } from 'react';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDBadge from 'components/MDBadge';
import MDButton from 'components/MDButton';
import Icon from '@mui/material/Icon';

// API Base URLs
const API_BASE = `${process.env.REACT_APP_API_URL}/tables`;
const AREAS_API = `${process.env.REACT_APP_API_URL}/areas`;

export default function data() {
  const [tables, setTables] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch tables from API
  const fetchTables = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_BASE, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setTables(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching tables:', error);
      setLoading(false);
    }
  };

  // Fetch areas for dropdown
  const fetchAreas = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(AREAS_API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setAreas(data);
    } catch (error) {
      console.error('Error fetching areas:', error);
    }
  };

  // Delete table - will be handled by parent component
  const handleDeleteClick = (id) => {
    // Dispatch custom event to parent component for confirmation
    window.dispatchEvent(new CustomEvent('deleteTable', { detail: { id } }));
  };

  // Load tables and areas on component mount
  useEffect(() => {
    fetchTables();
    fetchAreas();
  }, []);

  // Table Info Component
  const TableInfo = ({ label, id, areaName }) => (
    <MDBox display="flex" alignItems="center" lineHeight={1}>
      <MDBox ml={0} lineHeight={1}>
        <MDTypography display="block" variant="button" fontWeight="medium">
          {label}
        </MDTypography>
        <MDTypography variant="caption" color="text">
          ID: {id} | Area: {areaName}
        </MDTypography>
      </MDBox>
    </MDBox>
  );

  // Seats Component
  const Seats = ({ seats }) => (
    <MDBox display="flex" alignItems="center">
      <Icon fontSize="small" color="info" sx={{ mr: 1 }}>
        event_seat
      </Icon>
      <MDTypography variant="button" fontWeight="medium">
        {seats} seats
      </MDTypography>
    </MDBox>
  );

  // Status Component
  const Status = ({ status }) => {
    const getStatusColor = (status) => {
      switch (status?.toLowerCase()) {
        case 'available':
          return 'success';
        case 'occupied':
          return 'error';
        case 'reserved':
          return 'warning';
        case 'maintenance':
          return 'dark';
        default:
          return 'info';
      }
    };

    return (
      <MDBox ml={-1}>
        <MDBadge
          badgeContent={status || 'available'}
          color={getStatusColor(status)}
          variant="gradient"
          size="sm"
        />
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

  // Get area name by ID
  const getAreaName = (areaId) => {
    const area = areas.find((a) => a.id === areaId.toString());
    return area ? area.name : 'Unknown';
  };

  // Return table structure
  return {
    tables,
    setTables,
    areas,
    fetchTables,
    fetchAreas,
    loading,
    columns: [
      { Header: 'Table', accessor: 'tableInfo', width: '30%', align: 'left' },
      { Header: 'Seats', accessor: 'seats', align: 'center' },
      { Header: 'Status', accessor: 'status', align: 'center' },
      { Header: 'Created', accessor: 'created', align: 'center' },
      { Header: 'Action', accessor: 'action', align: 'center' },
    ],

    rows: tables.map((table) => ({
      tableInfo: (
        <TableInfo label={table.label} id={table.id} areaName={getAreaName(table.area_id)} />
      ),
      seats: <Seats seats={table.seats} />,
      status: <Status status={table.status} />,
      created: (
        <MDTypography component="span" variant="caption" color="text" fontWeight="medium">
          {table.created_at ? new Date(table.created_at).toLocaleDateString() : 'N/A'}
        </MDTypography>
      ),
      action: (
        <Action
          id={table.id}
          onEdit={(id) => {
            // This will be handled by the parent component
            window.dispatchEvent(new CustomEvent('editTable', { detail: { id } }));
          }}
          onDelete={handleDeleteClick}
        />
      ),
    })),
  };
}
