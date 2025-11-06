import React from 'react';
import PropTypes from 'prop-types';
import { Skeleton, Grid, Box } from '@mui/material';
import MDBox from 'components/MDBox';

// Skeleton for statistics cards
export const SkeletonStats = () => (
  <Grid container spacing={3}>
    {[1, 2, 3, 4].map((item) => (
      <Grid item xs={12} md={6} lg={3} key={item}>
        <MDBox mb={1.5}>
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              backgroundColor: 'background.paper',
              boxShadow: 1,
            }}
          >
            <Skeleton variant="text" width="60%" height={24} />
            <Skeleton variant="text" width="40%" height={32} sx={{ mt: 1 }} />
            <Skeleton variant="text" width="80%" height={20} sx={{ mt: 1 }} />
          </Box>
        </MDBox>
      </Grid>
    ))}
  </Grid>
);

// Skeleton for table rows
export const SkeletonTable = ({ rows = 3, cols = 4 }) => (
  <Box>
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <Grid container spacing={2} key={rowIndex} sx={{ mb: 2 }}>
        {Array.from({ length: cols }).map((_, colIndex) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={colIndex}>
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                backgroundColor: 'background.paper',
                boxShadow: 1,
              }}
            >
              <Skeleton variant="rectangular" height={80} sx={{ borderRadius: 1 }} />
              <Skeleton variant="text" width="70%" sx={{ mt: 1 }} />
              <Skeleton variant="text" width="50%" />
            </Box>
          </Grid>
        ))}
      </Grid>
    ))}
  </Box>
);

SkeletonTable.propTypes = {
  rows: PropTypes.number,
  cols: PropTypes.number,
};

// Skeleton for cards
export const SkeletonCard = ({ height = 120 }) => (
  <Box
    sx={{
      p: 2,
      borderRadius: 2,
      backgroundColor: 'background.paper',
      boxShadow: 1,
    }}
  >
    <Skeleton variant="rectangular" height={height} sx={{ borderRadius: 1 }} />
    <Skeleton variant="text" width="80%" sx={{ mt: 1 }} />
    <Skeleton variant="text" width="60%" />
  </Box>
);

SkeletonCard.propTypes = {
  height: PropTypes.number,
};
