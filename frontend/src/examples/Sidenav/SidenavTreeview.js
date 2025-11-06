import { useState, useEffect } from "react";

// react-router-dom components
import { NavLink, useLocation } from "react-router-dom";

// prop-types is a library for typechecking of props.
import PropTypes from "prop-types";

// @mui material components
import ListItem from "@mui/material/ListItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Collapse from "@mui/material/Collapse";
import List from "@mui/material/List";
import Icon from "@mui/material/Icon";

// Material Dashboard 2 React components
import MDBox from "components/MDBox";

// Custom styles for the SidenavCollapse
import {
  collapseItem,
  collapseIconBox,
  collapseIcon,
  collapseText,
} from "examples/Sidenav/styles/sidenavCollapse";

// Material Dashboard 2 React context
import { useMaterialUIController } from "context";

function SidenavTreeview({ icon, name, children, ...rest }) {
  const [controller] = useMaterialUIController();
  const { miniSidenav, transparentSidenav, whiteSidenav, darkMode, sidenavColor } = controller;
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // Check if any child is active
  const isActive = children.some((child) => {
    return child.route === location.pathname;
  });

  // Auto-expand if any child is active
  useEffect(() => {
    if (isActive && !open) {
      setOpen(true);
    }
  }, [isActive, open]);

  const handleClick = () => {
    setOpen(!open);
  };

  return (
    <>
      <ListItem component="li">
        <MDBox
          {...rest}
          onClick={handleClick}
          sx={(theme) =>
            collapseItem(theme, {
              active: isActive,
              transparentSidenav,
              whiteSidenav,
              darkMode,
              sidenavColor,
            })
          }
          style={{ cursor: "pointer" }}
        >
          <ListItemIcon
            sx={(theme) =>
              collapseIconBox(theme, {
                transparentSidenav,
                whiteSidenav,
                darkMode,
                active: isActive,
              })
            }
          >
            {typeof icon === "string" ? (
              <Icon sx={(theme) => collapseIcon(theme, { active: isActive })}>{icon}</Icon>
            ) : (
              icon
            )}
          </ListItemIcon>

          <ListItemText
            primary={name}
            sx={(theme) =>
              collapseText(theme, {
                miniSidenav,
                transparentSidenav,
                whiteSidenav,
                active: isActive,
              })
            }
          />

          <Icon
            sx={{
              fontSize: "1.1rem",
              marginLeft: "auto",
              color: isActive ? "#fff" : "inherit",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.2s",
              mr: 1,
            }}
          >
            expand_more
          </Icon>
        </MDBox>
      </ListItem>

      <Collapse in={open} timeout="auto" unmountOnExit>
        <List component="div" disablePadding>
          {children.map((child) => {
            const isChildActive = child.route === location.pathname;

            return (
              <ListItem key={child.key} component="li" sx={{ pl: 6, py: 0.5 }}>
                <MDBox
                  component={NavLink}
                  to={child.route}
                  sx={(theme) =>
                    collapseItem(theme, {
                      active: isChildActive,
                      transparentSidenav,
                      whiteSidenav,
                      darkMode,
                      sidenavColor,
                    })
                  }
                  style={{ textDecoration: "none", width: "100%" }}
                >
                  <ListItemText
                    primary={child.name}
                    sx={(theme) =>
                      collapseText(theme, {
                        miniSidenav,
                        transparentSidenav,
                        whiteSidenav,
                        active: isChildActive,
                      })
                    }
                    primaryTypographyProps={{
                      variant: "button",
                      fontSize: "1rem",
                      fontWeight: 400,
                    }}
                  />
                </MDBox>
              </ListItem>
            );
          })}
        </List>
      </Collapse>
    </>
  );
}

// Typechecking props for the SidenavTreeview
SidenavTreeview.propTypes = {
  icon: PropTypes.node.isRequired,
  name: PropTypes.string.isRequired,
  children: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string.isRequired,
      key: PropTypes.string.isRequired,
      route: PropTypes.string.isRequired,
      component: PropTypes.element,
    })
  ).isRequired,
};

export default SidenavTreeview;
