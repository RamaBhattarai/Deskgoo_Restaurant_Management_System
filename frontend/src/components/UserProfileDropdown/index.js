/**
 * User Profile Dropdown Component
 * Shows basic admin information in a dropdown menu
 */

import { useState, useEffect } from 'react';

// prop-types for validation
import PropTypes from 'prop-types';

// @mui material components
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import Icon from '@mui/material/Icon';
import Avatar from '@mui/material/Avatar';
import ListItemIcon from '@mui/material/ListItemIcon';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDButton from 'components/MDButton';

// Custom components
import ChangePasswordDialog from 'components/ChangePasswordDialog';

// React Router
import { useNavigate } from 'react-router-dom';

function UserProfileDropdown({ iconStyle }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [userInfo, setUserInfo] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const [isLoading, setIsLoading] = useState(false);
  const [profileImageUrl, setProfileImageUrl] = useState(
    localStorage.getItem('userProfileImage') || null
  );
  const navigate = useNavigate();

  const userName = userInfo.full_name || userInfo.username || 'Admin';
  const userEmail = userInfo.email || 'admin@restaurant.com';
  const userRole = userInfo.role || 'admin';

  // Preload and cache the profile image
  useEffect(() => {
    if (userInfo.profile_picture && userInfo.profile_picture !== profileImageUrl) {
      const img = new Image();
      img.onload = () => {
        setProfileImageUrl(userInfo.profile_picture);
        localStorage.setItem('userProfileImage', userInfo.profile_picture);
      };
      img.onerror = () => {
        setProfileImageUrl(null);
        localStorage.removeItem('userProfileImage');
      };
      img.src = userInfo.profile_picture;
    }
  }, [userInfo.profile_picture, profileImageUrl]);

  // Fetch latest user data to keep profile picture updated
  useEffect(() => {
    const fetchLatestUserData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        setIsLoading(true);

        // Fetch complete profile data
        const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8080/admin';
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');

        if (storedUser.id) {
          const profileResponse = await fetch(`${API_BASE}/profile/${storedUser.id}`, {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (profileResponse.ok) {
            const profileData = await profileResponse.json();
            if (profileData.success && profileData.user) {
              setUserInfo(profileData.user);
              localStorage.setItem('user', JSON.stringify(profileData.user));
            }
          }
        }
      } catch (error) {
        console.error('Failed to fetch latest user data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    // Only fetch if we don't have complete user data
    if (!userInfo.id || !userInfo.full_name) {
      fetchLatestUserData();
    }
  }, []); // Remove dependency to run once on mount

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    // Clear user data
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    // Navigate to login
    navigate('/login');
    handleClose();
  };

  const handleChangePassword = () => {
    setPasswordDialogOpen(true);
    handleClose();
  };

  // Get initials for avatar
  const getInitials = (name) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <>
      <MDButton
        variant="text"
        color="inherit"
        onClick={handleClick}
        sx={{
          minWidth: 'auto',
          padding: '4px',
          borderRadius: '50%',
          '&:hover': {
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
          },
        }}
      >
        {profileImageUrl ? (
          <Avatar
            src={profileImageUrl}
            alt={userName}
            sx={{
              width: 42,
              height: 42,
              border: '2px solid rgba(255, 255, 255, 0.5)',
            }}
          />
        ) : (
          <Avatar
            sx={{
              width: 32,
              height: 32,
              bgcolor: 'info.main',
              fontSize: '14px',
              fontWeight: 'bold',
              border: '2px solid rgba(255, 255, 255, 0.5)',
            }}
          >
            {getInitials(userName)}
          </Avatar>
        )}
      </MDButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        PaperProps={{
          elevation: 3,
          sx: {
            minWidth: 280,
            mt: 1,
            borderRadius: 2,
            '& .MuiMenuItem-root': {
              px: 2,
              py: 1,
            },
          },
        }}
      >
        {/* User Info Header */}
        <MDBox p={2} pb={1}>
          <MDBox display="flex" alignItems="center" mb={1}>
            {profileImageUrl ? (
              <Avatar
                src={profileImageUrl}
                alt={userName}
                sx={{
                  width: 50,
                  height: 50,
                  mr: 2,
                  border: '2px solid',
                  borderColor: 'info.main',
                }}
              />
            ) : (
              <Avatar
                sx={{
                  bgcolor: 'info.main',
                  width: 50,
                  height: 50,
                  mr: 2,
                  fontSize: '16px',
                  fontWeight: 'bold',
                  border: '2px solid',
                  borderColor: 'info.main',
                }}
              >
                {getInitials(userName)}
              </Avatar>
            )}
            <MDBox>
              <MDTypography variant="button" fontWeight="medium" color="text">
                {userName}
              </MDTypography>
              <MDTypography variant="caption" color="text" display="block">
                {userEmail}
              </MDTypography>
            </MDBox>
          </MDBox>
          <MDTypography variant="caption" color="success" fontWeight="medium">
            ● {userRole.charAt(0).toUpperCase() + userRole.slice(1)} Access
          </MDTypography>
        </MDBox>

        <Divider sx={{ my: 1 }} />

        {/* Profile Actions */}
        <MenuItem
          onClick={() => {
            navigate('/profile');
            handleClose();
          }}
        >
          <ListItemIcon>
            <Icon fontSize="small">person</Icon>
          </ListItemIcon>
          <MDTypography variant="button" color="text">
            View Profile
          </MDTypography>
        </MenuItem>

        <MenuItem onClick={handleChangePassword}>
          <ListItemIcon>
            <Icon fontSize="small">lock</Icon>
          </ListItemIcon>
          <MDTypography variant="button" color="text">
            Change Password
          </MDTypography>
        </MenuItem>

        <MenuItem
          onClick={() => {
            window.location.reload();
            handleClose();
          }}
        >
          <ListItemIcon>
            <Icon fontSize="small">refresh</Icon>
          </ListItemIcon>
          <MDTypography variant="button" color="text">
            Refresh Dashboard
          </MDTypography>
        </MenuItem>

        <Divider sx={{ my: 1 }} />

        {/* System Info - Simplified */}
        <MDBox px={2} py={1}>
          <MDTypography variant="caption" color="text" fontWeight="medium">
            Restaurant Management v2.0
          </MDTypography>
          <MDTypography variant="caption" color="text" display="block">
            Last Login: {new Date().toLocaleDateString()}
          </MDTypography>
        </MDBox>

        <Divider sx={{ my: 1 }} />

        {/* Logout */}
        <MenuItem
          onClick={handleLogout}
          sx={{
            color: 'error.main',
            '&:hover': {
              backgroundColor: 'error.light',
              color: 'white',
            },
          }}
        >
          <ListItemIcon>
            <Icon fontSize="small" sx={{ color: 'inherit' }}>
              logout
            </Icon>
          </ListItemIcon>
          <MDTypography variant="button" color="inherit" fontWeight="medium">
            Sign Out
          </MDTypography>
        </MenuItem>
      </Menu>

      {/* Change Password Dialog */}
      <ChangePasswordDialog
        open={passwordDialogOpen}
        onClose={() => setPasswordDialogOpen(false)}
      />
    </>
  );
}

// PropTypes validation
UserProfileDropdown.propTypes = {
  iconStyle: PropTypes.object.isRequired,
};

export default UserProfileDropdown;
