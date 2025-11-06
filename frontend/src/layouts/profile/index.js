/**
 * Admin Profile Page
 * Complete profile management with picture upload and information editing
 */

import { useState, useEffect } from 'react';

// @mui material components
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import Icon from '@mui/material/Icon';
import Switch from '@mui/material/Switch';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';

// Material Dashboard 2 React components
import MDBox from 'components/MDBox';
import MDTypography from 'components/MDTypography';
import MDInput from 'components/MDInput';
import MDButton from 'components/MDButton';
import MDBadge from 'components/MDBadge';

// Material Dashboard 2 React example components
import DashboardLayout from 'examples/LayoutContainers/DashboardLayout';
import DashboardNavbar from 'examples/Navbars/DashboardNavbar';
import Footer from 'examples/Footer';

// Custom components
import ChangePasswordDialog from 'components/ChangePasswordDialog';

// Images
import backgroundImage from 'assets/images/bg-profile.jpeg';

function Profile() {
  // Get user info from localStorage
  const [userInfo, setUserInfo] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [profileImageUrl, setProfileImageUrl] = useState(
    localStorage.getItem('userProfileImage') || null
  );
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);

  // Form data
  const [formData, setFormData] = useState({
    username: userInfo.username || '',
    email: userInfo.email || '',
    full_name: userInfo.full_name || '',
    role: userInfo.role || 'admin',
  });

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

  // Fetch latest profile data on component mount
  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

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
              // Update both userInfo state and localStorage with latest data
              setUserInfo(profileData.user);
              localStorage.setItem('user', JSON.stringify(profileData.user));

              // Update form data with latest info
              setFormData({
                username: profileData.user.username || '',
                email: profileData.user.email || '',
                full_name: profileData.user.full_name || '',
                role: profileData.user.role || 'admin',
              });
            }
          }
        }
      } catch (error) {
        console.error('Failed to fetch profile data:', error);
      }
    };

    fetchProfileData();
  }, []); // Remove dependency to run once on mount

  // Handle input changes
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Handle profile picture upload
  const handlePictureUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        // 5MB limit
        setError('Image size should be less than 5MB');
        return;
      }

      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file');
        return;
      }

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfilePicturePreview(e.target.result);
      };
      reader.readAsDataURL(file);

      // Upload to server
      try {
        setLoading(true);
        const userId = userInfo.id;
        const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8080/admin';

        const formData = new FormData();
        formData.append('profile_picture', file);

        const response = await fetch(`${API_BASE}/profile/${userId}/upload-picture`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: formData,
        });

        const data = await response.json();

        if (response.ok && data.success) {
          // Update user info with new profile picture
          const updatedUser = { ...userInfo, profile_picture: data.profile_picture_url };
          localStorage.setItem('user', JSON.stringify(updatedUser));
          localStorage.setItem('userProfileImage', data.profile_picture_url);
          setUserInfo(updatedUser);
          setProfileImageUrl(data.profile_picture_url);
          setSuccess('Profile picture updated successfully!');
          setTimeout(() => setSuccess(''), 3000);
        } else {
          setError(data.message || 'Failed to upload profile picture');
          setProfilePicturePreview(null);
        }
      } catch (error) {
        console.error('Profile picture upload error:', error);
        setError('Failed to upload profile picture. Please try again.');
        setProfilePicturePreview(null);
      } finally {
        setLoading(false);
      }

      setProfilePicture(file);
      setError('');
    }
  };

  // Save profile changes
  const handleSaveProfile = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const userId = userInfo.id;
      const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8080/admin';

      // Make API call to update profile
      const response = await fetch(`${API_BASE}/profile/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Update localStorage with new user data
        const updatedUser = { ...userInfo, ...data.user };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUserInfo(updatedUser);

        setSuccess('Profile updated successfully!');
        setEditMode(false);

        // Clear success message after 3 seconds
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.message || 'Failed to update profile. Please try again.');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setFormData({
      username: userInfo.username || '',
      email: userInfo.email || '',
      full_name: userInfo.full_name || '',
      role: userInfo.role || 'admin',
    });
    setProfilePicture(null);
    setProfilePicturePreview(null);
    setEditMode(false);
    setError('');
  };

  // Get initials for avatar
  const getInitials = (name) => {
    if (!name) return 'AD';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <DashboardLayout>
      <DashboardNavbar />
      <MDBox mb={2} />

      {/* Header Card with Background */}
      <MDBox position="relative" mb={5}>
        <MDBox
          display="flex"
          alignItems="center"
          position="relative"
          minHeight="18.75rem"
          borderRadius="xl"
          sx={{
            backgroundImage: ({ functions: { rgba, linearGradient }, palette: { gradients } }) =>
              `${linearGradient(
                rgba(gradients.info.main, 0.6),
                rgba(gradients.info.state, 0.6)
              )}, url(${backgroundImage})`,
            backgroundSize: 'cover',
            backgroundPosition: '50%',
            overflow: 'hidden',
          }}
        />
        <Card
          sx={{
            position: 'relative',
            mt: -8,
            mx: 3,
            py: 2,
            px: 2,
          }}
        >
          <Grid container spacing={3} alignItems="center">
            <Grid item>
              <MDBox height="80px" width="80px" position="relative">
                {profilePicturePreview ? (
                  <Avatar
                    src={profilePicturePreview}
                    alt="profile picture"
                    sx={{ width: 80, height: 80 }}
                  />
                ) : profileImageUrl ? (
                  <Avatar
                    src={profileImageUrl}
                    alt="profile picture"
                    sx={{ width: 80, height: 80 }}
                  />
                ) : (
                  <Avatar
                    sx={{
                      bgcolor: 'info.main',
                      width: 80,
                      height: 80,
                      fontSize: '24px',
                      fontWeight: 'bold',
                    }}
                  >
                    {getInitials(formData.full_name)}
                  </Avatar>
                )}
                {editMode && (
                  <MDBox position="absolute" bottom={0} right={0}>
                    <input
                      accept="image/*"
                      style={{ display: 'none' }}
                      id="profile-picture-upload"
                      type="file"
                      onChange={handlePictureUpload}
                    />
                    <label htmlFor="profile-picture-upload">
                      <MDButton
                        component="span"
                        variant="gradient"
                        color="info"
                        size="small"
                        sx={{
                          minWidth: 'auto',
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                        }}
                      >
                        <Icon fontSize="small">camera_alt</Icon>
                      </MDButton>
                    </label>
                  </MDBox>
                )}
              </MDBox>
            </Grid>
            <Grid item>
              <MDBox height="100%" mt={0.5} lineHeight={1}>
                <MDTypography variant="h5" fontWeight="medium">
                  {formData.full_name || 'Restaurant Administrator'}
                </MDTypography>
                <MDTypography variant="button" color="text" fontWeight="regular">
                  {formData.role.charAt(0).toUpperCase() + formData.role.slice(1)} / Restaurant
                  Management System
                </MDTypography>
              </MDBox>
            </Grid>
            <Grid item xs={12} md={6} lg={4} sx={{ ml: 'auto' }}>
              <MDBox display="flex" justifyContent="flex-end" alignItems="center">
                <MDBadge badgeContent="Online" color="success" variant="contained" size="sm" />
                <MDBox ml={2}>
                  <MDButton
                    variant={editMode ? 'outlined' : 'gradient'}
                    color={editMode ? 'secondary' : 'info'}
                    size="small"
                    onClick={() => (editMode ? handleCancelEdit() : setEditMode(true))}
                  >
                    <Icon sx={{ mr: 1 }}>{editMode ? 'close' : 'edit'}</Icon>
                    {editMode ? 'Cancel' : 'Edit Profile'}
                  </MDButton>
                </MDBox>
              </MDBox>
            </Grid>
          </Grid>
        </Card>
      </MDBox>

      {/* Alerts */}
      {success && (
        <MDBox mb={3}>
          <Alert severity="success">{success}</Alert>
        </MDBox>
      )}
      {error && (
        <MDBox mb={3}>
          <Alert severity="error">{error}</Alert>
        </MDBox>
      )}

      {/* Profile Information */}
      <MDBox mt={5} mb={3}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6} xl={4}>
            <Card sx={{ height: '100%' }}>
              <MDBox
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                pt={2}
                px={2}
              >
                <MDTypography variant="h6" fontWeight="medium" textTransform="capitalize">
                  Profile Information
                </MDTypography>
                <MDButton
                  variant="text"
                  color="info"
                  size="small"
                  onClick={() => setPasswordDialogOpen(true)}
                >
                  <Icon>lock</Icon>&nbsp;Change Password
                </MDButton>
              </MDBox>
              <MDBox p={2}>
                <MDBox mb={2}>
                  <MDTypography
                    variant="button"
                    fontWeight="bold"
                    color="text"
                    textTransform="uppercase"
                  >
                    Full Name
                  </MDTypography>
                  {editMode ? (
                    <MDInput
                      fullWidth
                      value={formData.full_name}
                      onChange={(e) => handleInputChange('full_name', e.target.value)}
                      sx={{ mt: 1 }}
                    />
                  ) : (
                    <MDTypography variant="body2" color="text">
                      {formData.full_name || 'Not set'}
                    </MDTypography>
                  )}
                </MDBox>
                <MDBox mb={2}>
                  <MDTypography
                    variant="button"
                    fontWeight="bold"
                    color="text"
                    textTransform="uppercase"
                  >
                    Email
                  </MDTypography>
                  {editMode ? (
                    <MDInput
                      type="email"
                      fullWidth
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      sx={{ mt: 1 }}
                    />
                  ) : (
                    <MDTypography variant="body2" color="text">
                      {formData.email}
                    </MDTypography>
                  )}
                </MDBox>
                <MDBox mb={2}>
                  <MDTypography
                    variant="button"
                    fontWeight="bold"
                    color="text"
                    textTransform="uppercase"
                  >
                    Username
                  </MDTypography>
                  {editMode ? (
                    <MDInput
                      fullWidth
                      value={formData.username}
                      onChange={(e) => handleInputChange('username', e.target.value)}
                      sx={{ mt: 1 }}
                    />
                  ) : (
                    <MDTypography variant="body2" color="text">
                      {formData.username}
                    </MDTypography>
                  )}
                </MDBox>
                <MDBox mb={2}>
                  <MDTypography
                    variant="button"
                    fontWeight="bold"
                    color="text"
                    textTransform="uppercase"
                  >
                    Role
                  </MDTypography>
                  <MDTypography variant="body2" color="text">
                    {formData.role.charAt(0).toUpperCase() + formData.role.slice(1)}
                  </MDTypography>
                </MDBox>

                {editMode && (
                  <MDBox mt={3} display="flex" justifyContent="flex-end">
                    <MDButton
                      variant="gradient"
                      color="info"
                      onClick={handleSaveProfile}
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <CircularProgress size={16} color="inherit" sx={{ mr: 1 }} />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Icon sx={{ mr: 1 }}>save</Icon>
                          Save Changes
                        </>
                      )}
                    </MDButton>
                  </MDBox>
                )}
              </MDBox>
            </Card>
          </Grid>

          <Grid item xs={12} md={6} xl={4}>
            <Card sx={{ height: '100%' }}>
              <MDBox
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                pt={2}
                px={2}
              >
                <MDTypography variant="h6" fontWeight="medium" textTransform="capitalize">
                  System Information
                </MDTypography>
              </MDBox>
              <MDBox p={2}>
                <MDBox mb={2}>
                  <MDTypography
                    variant="button"
                    fontWeight="bold"
                    color="text"
                    textTransform="uppercase"
                  >
                    Account Status
                  </MDTypography>
                  <MDBox display="flex" alignItems="center" mt={1}>
                    <MDBadge badgeContent="Active" color="success" variant="contained" size="sm" />
                    <MDTypography variant="body2" color="text" sx={{ ml: 1 }}>
                      Account is active and verified
                    </MDTypography>
                  </MDBox>
                </MDBox>
                <MDBox mb={2}>
                  <MDTypography
                    variant="button"
                    fontWeight="bold"
                    color="text"
                    textTransform="uppercase"
                  >
                    Last Login
                  </MDTypography>
                  <MDTypography variant="body2" color="text">
                    {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
                  </MDTypography>
                </MDBox>
                <MDBox mb={2}>
                  <MDTypography
                    variant="button"
                    fontWeight="bold"
                    color="text"
                    textTransform="uppercase"
                  >
                    Account Created
                  </MDTypography>
                  <MDTypography variant="body2" color="text">
                    {new Date().toLocaleDateString()}
                  </MDTypography>
                </MDBox>
                <MDBox mb={2}>
                  <MDTypography
                    variant="button"
                    fontWeight="bold"
                    color="text"
                    textTransform="uppercase"
                  >
                    System Version
                  </MDTypography>
                  <MDTypography variant="body2" color="text">
                    Restaurant Management v2.0
                  </MDTypography>
                </MDBox>
              </MDBox>
            </Card>
          </Grid>

          <Grid item xs={12} md={6} xl={4}>
            <Card sx={{ height: '100%' }}>
              <MDBox
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                pt={2}
                px={2}
              >
                <MDTypography variant="h6" fontWeight="medium" textTransform="capitalize">
                  Security Settings
                </MDTypography>
              </MDBox>
              <MDBox p={2}>
                <MDBox mb={2} display="flex" justifyContent="space-between" alignItems="center">
                  <MDBox>
                    <MDTypography variant="button" fontWeight="bold" color="text">
                      Two-Factor Authentication
                    </MDTypography>
                    <MDTypography variant="caption" color="text" display="block">
                      Add extra security to your account
                    </MDTypography>
                  </MDBox>
                  <Switch disabled />
                </MDBox>

                <MDBox mb={2} display="flex" justifyContent="space-between" alignItems="center">
                  <MDBox>
                    <MDTypography variant="button" fontWeight="bold" color="text">
                      Email Notifications
                    </MDTypography>
                    <MDTypography variant="caption" color="text" display="block">
                      Receive security alerts via email
                    </MDTypography>
                  </MDBox>
                  <Switch defaultChecked />
                </MDBox>

                <Divider sx={{ my: 2 }} />

                <MDBox>
                  <MDButton
                    variant="outlined"
                    color="error"
                    size="small"
                    fullWidth
                    onClick={() => setPasswordDialogOpen(true)}
                  >
                    <Icon sx={{ mr: 1 }}>security</Icon>
                    Change Password
                  </MDButton>
                </MDBox>
              </MDBox>
            </Card>
          </Grid>
        </Grid>
      </MDBox>

      {/* Change Password Dialog */}
      <ChangePasswordDialog
        open={passwordDialogOpen}
        onClose={() => setPasswordDialogOpen(false)}
      />

      <Footer />
    </DashboardLayout>
  );
}

export default Profile;
