import { createContext, useContext, useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// API Base URL
const API_BASE = `${process.env.REACT_APP_API_URL}`;

// Create Company Context
const CompanyContext = createContext();

// Company Provider component
export function CompanyProvider({ children }) {
  const [companySettings, setCompanySettings] = useState({
    company_name: '',
    company_logo: '',
    vat_number: '',
    phone: '',
    email: '',
    address: '',
    website: '',
    facebook_url: '',
    instagram_url: '',
    tiktok_url: '',
  });
  const [loading, setLoading] = useState(true);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);

  // Fetch company settings
  const fetchCompanySettings = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/company-settings`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setCompanySettings(data.data);
        }
      }
    } catch (error) {
      console.error('Error fetching company settings:', error);
    } finally {
      setLoading(false);
      setInitialLoadComplete(true);
    }
  };

  // Update company settings
  const updateCompanySettings = (newSettings) => {
    setCompanySettings((prev) => ({
      ...prev,
      ...newSettings,
    }));
  };

  // Get company logo URL
  const getCompanyLogoUrl = () => {
    if (companySettings.company_logo) {
      return `${process.env.REACT_APP_API_URL?.replace('/admin', '')}/${
        companySettings.company_logo
      }`;
    }
    return null;
  };

  // Get company name
  const getCompanyName = () => {
    return companySettings.company_name || 'Deskgoo Restaurant';
  };

  useEffect(() => {
    fetchCompanySettings();
  }, []);

  const value = {
    companySettings,
    updateCompanySettings,
    fetchCompanySettings,
    getCompanyLogoUrl,
    getCompanyName,
    loading,
    initialLoadComplete,
  };

  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
}

// PropTypes
CompanyProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

// Custom hook to use company context
export function useCompany() {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error('useCompany must be used within a CompanyProvider');
  }
  return context;
}

export default CompanyContext;
