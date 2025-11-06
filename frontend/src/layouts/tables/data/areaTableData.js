/* eslint-disable react/prop-types */
/* eslint-disable react/function-component-definition */

import { useState, useEffect } from 'react';

// Material Dashboard 2 React components for area-management
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDBadge from 'components/MDBadge';
import MDButton from 'components/MDButton';
import Icon from '@mui/material/Icon';

// API Base URL
const API_BASE = 'http://localhost:8080/admin/areas';

export default function data() {
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch areas from API
  const fetchAreas = async () => {
    try {
      const response = await fetch(API_BASE);
      const data = await response.json();
      setAreas(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching areas:', error);
      setLoading(false);
    }
  };

  // Delete area - will be handled by parent component
  const handleDeleteClick = (id) => {
    // Dispatch custom event to parent component for confirmation
    window.dispatchEvent(new CustomEvent('deleteArea', { detail: { id } }));
  };

  // Load areas on component mount
  useEffect(() => {
    fetchAreas();
  }, []);

  // Area Name Component
  const AreaName = ({ name, id }) => (
    <MDBox display="flex" alignItems="center" lineHeight={1}>
      <MDBox ml={0} lineHeight={1}>
        <MDTypography display="block" variant="button" fontWeight="medium">
          {name}
        </MDTypography>
        <MDTypography variant="caption" color="text">
          ID: {id}
        </MDTypography>
      </MDBox>
    </MDBox>
  );

  // Status Component
  const Status = ({ status }) => (
    <MDBox ml={-1}>
      <MDBadge
        badgeContent={status || 'active'}
        color={status === 'active' ? 'success' : 'error'}
        variant="gradient"
        size="sm"
      />
    </MDBox>
  );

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
    areas,
    setAreas,
    fetchAreas,
    loading,
    columns: [
      { Header: 'Area Name', accessor: 'areaName', width: '30%', align: 'left' },
      { Header: 'Status', accessor: 'status', align: 'center' },
      { Header: 'Created', accessor: 'created', align: 'center' },
      { Header: 'Action', accessor: 'action', align: 'center' },
    ],

    rows: areas.map((area) => ({
      areaName: <AreaName name={area.name} id={area.id} />,
      status: <Status status={area.status} />,
      created: (
        <MDTypography component="span" variant="caption" color="text" fontWeight="medium">
          {area.created_at ? new Date(area.created_at).toLocaleDateString() : 'N/A'}
        </MDTypography>
      ),
      action: (
        <Action
          id={area.id}
          onEdit={(id) => {
            // This will be handled by the parent component
            window.dispatchEvent(new CustomEvent('editArea', { detail: { id } }));
          }}
          onDelete={handleDeleteClick}
        />
      ),
    })),
  };
}
