import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDButton from 'components/MDButton';
import Icon from '@mui/material/Icon';

// API Base URL
const API_BASE = `${process.env.REACT_APP_API_URL || 'http://localhost:8080/admin'}/customers`;

export default function data(onEdit, onDelete) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch customers from API
  const fetchCustomers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API_BASE, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const result = await response.json();
        const data = result.success ? result.data : result;
        setCustomers(Array.isArray(data) ? data : []);
      } else {
        console.error('Failed to fetch customers');
        setCustomers([]);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Refresh function
  const refreshData = () => {
    setLoading(true);
    fetchCustomers();
  };

  // Name component
  const Customer = ({ firstName, lastName, id, email }) => (
    <MDBox display="flex" alignItems="center" lineHeight={1}>
      <MDBox display="flex" flexDirection="column">
        <MDTypography variant="button" fontWeight="medium">
          {firstName} {lastName}
        </MDTypography>
        <MDTypography variant="caption" color="text">
          ID: {id}
        </MDTypography>
        <MDTypography variant="caption" color="text">
          {email}
        </MDTypography>
      </MDBox>
    </MDBox>
  );

  Customer.propTypes = {
    firstName: PropTypes.string.isRequired,
    lastName: PropTypes.string.isRequired,
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    email: PropTypes.string.isRequired,
  };

  // Phone component
  const Phone = ({ phone }) => (
    <MDBox lineHeight={1}>
      <MDTypography variant="caption" color="text" fontWeight="medium">
        {phone}
      </MDTypography>
    </MDBox>
  );

  Phone.propTypes = {
    phone: PropTypes.string.isRequired,
  };

  // Email component
  const Email = ({ email }) => (
    <MDBox lineHeight={1}>
      <MDTypography variant="caption" color="text" fontWeight="medium">
        {email}
      </MDTypography>
    </MDBox>
  );

  Email.propTypes = {
    email: PropTypes.string.isRequired,
  };

  // Action component
  const Action = ({ id, onEdit, onDelete }) => (
    <MDBox display="flex" alignItems="center">
      <MDButton
        variant="text"
        color="info"
        size="small"
        onClick={() => onEdit(id)}
        sx={{ minWidth: 'auto', padding: '4px 8px', mr: 1 }}
      >
        <Icon fontSize="small">edit</Icon>
      </MDButton>
      <MDButton
        variant="text"
        color="error"
        size="small"
        onClick={() => onDelete(id)}
        sx={{ minWidth: 'auto', padding: '4px 8px' }}
      >
        <Icon fontSize="small">delete</Icon>
      </MDButton>
    </MDBox>
  );

  Action.propTypes = {
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    onEdit: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired,
  };

  return {
    columns: [
      { Header: 'customer', accessor: 'customer', width: '35%', align: 'left' },
      { Header: 'phone', accessor: 'phone', width: '20%', align: 'left' },
      { Header: 'email', accessor: 'email', width: '25%', align: 'left' },
      { Header: 'action', accessor: 'action', width: '20%', align: 'center' },
    ],

    rows: customers.map((customer) => ({
      customer: (
        <Customer
          firstName={customer.first_name}
          lastName={customer.last_name}
          id={customer.id}
          email={customer.email}
        />
      ),
      phone: <Phone phone={customer.phone} />,
      email: <Email email={customer.email} />,
      action: (
        <Action
          id={customer.id}
          onEdit={
            onEdit ||
            ((id) => {
              console.log('Edit customer:', id);
            })
          }
          onDelete={
            onDelete ||
            ((id) => {
              console.log('Delete customer:', id);
            })
          }
        />
      ),
    })),

    customers,
    setCustomers,
    loading,
    fetchCustomers: refreshData,
  };
}
