/**
 * 404 Not Found Page
 * Displays when user tries to access protected routes without authentication
 */

import { useNavigate } from 'react-router-dom';

// @mui material components
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import Icon from '@mui/material/Icon';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDButton from 'components/MDButton';

// Material Dashboard 2 React example components
import DashboardLayout from 'examples/LayoutContainers/DashboardLayout';
import DashboardNavbar from 'examples/Navbars/DashboardNavbar';
import Footer from 'examples/Footer';

function NotFound() {
  const navigate = useNavigate();

  const handleGoToLogin = () => {
    navigate('/login');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <MDBox
      minHeight="100vh"
      display="flex"
      alignItems="center"
      justifyContent="center"
      sx={{
        background: 'linear-gradient(195deg, #42424a, #191919)',
      }}
    >
      <Grid container justifyContent="center">
        <Grid item xs={11} sm={9} md={5} lg={4} xl={3}>
          <Card>
            <MDBox
              variant="gradient"
              bgColor="error"
              borderRadius="lg"
              coloredShadow="error"
              mx={2}
              mt={-3}
              p={2}
              mb={1}
              textAlign="center"
            >
              <Icon fontSize="large" sx={{ color: 'white', fontSize: '48px' }}>
                error_outline
              </Icon>
            </MDBox>
            <MDBox pt={4} pb={3} px={3} textAlign="center">
              <MDBox mb={2}>
                <MDTypography variant="h1" fontWeight="bold" color="error">
                  404
                </MDTypography>
                <MDTypography variant="h4" fontWeight="medium" color="text">
                  Page Not Found
                </MDTypography>
                <MDTypography variant="body2" color="text" mt={1}>
                  The page you are looking for doesn&apos;t exist or you don&apos;t have permission
                  to access it.
                </MDTypography>
              </MDBox>

              <MDBox mt={4} mb={1}>
                <MDButton
                  variant="gradient"
                  color="info"
                  size="large"
                  fullWidth
                  onClick={handleGoToLogin}
                >
                  <Icon sx={{ mr: 1 }}>login</Icon>
                  Go to Login
                </MDButton>
              </MDBox>

              <MDBox mt={2}>
                <MDButton
                  variant="outlined"
                  color="secondary"
                  size="medium"
                  fullWidth
                  onClick={handleGoHome}
                >
                  <Icon sx={{ mr: 1 }}>home</Icon>
                  Go to Home
                </MDButton>
              </MDBox>
            </MDBox>
          </Card>
        </Grid>
      </Grid>
    </MDBox>
  );
}

export default NotFound;
