/**
 * Protected Route Component
 * Handles authentication verification for protected routes
 */

import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";

// prop-types for validation
import PropTypes from "prop-types";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";
import MDTypography from "components/MDTypography";

// @mui material components
import CircularProgress from "@mui/material/CircularProgress";

function ProtectedRoute({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const verifyAuthentication = async () => {
      try {
        const token = localStorage.getItem("token");
        const lastVerified = localStorage.getItem("lastAuthVerified");
        const now = Date.now();

        if (!token) {
          setIsAuthenticated(false);
          setIsLoading(false);
          return;
        }

        // Cache authentication for 15 minutes (900000 ms)
        if (lastVerified && now - parseInt(lastVerified) < 900000) {
          setIsAuthenticated(true);
          setIsLoading(false);
          return;
        }

        // Verify token with backend
        const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8080/admin";
        const response = await fetch(`${API_BASE}/auth/verify`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user) {
            setIsAuthenticated(true);
            localStorage.setItem("lastAuthVerified", now.toString());
            localStorage.setItem("user", JSON.stringify(data.user));
          } else {
            setIsAuthenticated(false);
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            localStorage.removeItem("userProfileImage");
            localStorage.removeItem("lastAuthVerified");
          }
        } else {
          setIsAuthenticated(false);
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          localStorage.removeItem("userProfileImage");
          localStorage.removeItem("lastAuthVerified");
        }
      } catch (error) {
        console.error("Authentication verification error:", error);
        setIsAuthenticated(false);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("userProfileImage");
        localStorage.removeItem("lastAuthVerified");
      } finally {
        setIsLoading(false);
      }
    };

    verifyAuthentication();
  }, []);

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <MDBox
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        flexDirection="column"
      >
        <CircularProgress size={40} />
        <MDTypography variant="body2" color="text" mt={2}>
          Verifying authentication...
        </MDTypography>
      </MDBox>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Render protected content if authenticated
  return children;
}

// PropTypes validation
ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
};

export default ProtectedRoute;
