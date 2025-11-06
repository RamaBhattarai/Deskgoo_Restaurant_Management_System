// Material Dashboard 2 React layouts
import Dashboard from "layouts/dashboard";
import Tables from "layouts/tables";
import TableManagement from "layouts/table-management";
import CategoryManagement from "layouts/category-management";
import MenuItemsManagement from "layouts/menu-items-management";
import MenuManagement from "layouts/menu-management";
import OrderManagement from "layouts/order-management";
import TakeawayManagement from "layouts/takeaway-management";
import CustomerManagement from "layouts/customer-management";
import TableTransfer from "layouts/table-transfer";
import DayEndReport from "layouts/day-end-report";
import Reports from "layouts/reports";
import ItemWiseSales from "layouts/item-wise-sales";
import SalesReport from "layouts/sales-report";
import Profile from "layouts/profile";
import CompanySettings from "layouts/company-settings";
import SignIn from "layouts/authentication/sign-in";

// Protected Route wrapper
import ProtectedRoute from "components/ProtectedRoute";

// @mui icons
import Icon from "@mui/material/Icon";

const routes = [
  {
    type: "route",
    name: "Sign In",
    key: "sign-in",
    route: "/login",
    component: <SignIn />,
  },
  {
    type: "collapse",
    name: "Dashboard",
    key: "dashboard",
    icon: <Icon fontSize="small">dashboard</Icon>,
    route: "/dashboard",
    component: (
      <ProtectedRoute>
        <Dashboard />
      </ProtectedRoute>
    ),
  },
  {
    type: "collapse",
    name: "Area Management",
    key: "area-management",
    icon: <Icon fontSize="small">table_view</Icon>,
    route: "/area-management",
    component: (
      <ProtectedRoute>
        <Tables />
      </ProtectedRoute>
    ),
  },
  {
    type: "collapse",
    name: "Table Management",
    key: "table-management",
    icon: <Icon fontSize="small">restaurant</Icon>,
    route: "/table-management",
    component: (
      <ProtectedRoute>
        <TableManagement />
      </ProtectedRoute>
    ),
  },
  {
    type: "title",
    title: "Menu Management",
  },
  {
    type: "collapse",
    name: "Add Category",
    key: "add-category",
    icon: <Icon fontSize="small">category</Icon>,
    route: "/add-category",
    component: (
      <ProtectedRoute>
        <CategoryManagement />
      </ProtectedRoute>
    ),
  },
  {
    type: "collapse",
    name: "Add Menu Items",
    key: "add-menu-items",
    icon: <Icon fontSize="small">restaurant_menu</Icon>,
    route: "/add-menu-items",
    component: (
      <ProtectedRoute>
        <MenuItemsManagement />
      </ProtectedRoute>
    ),
  },
  {
    type: "divider",
  },
  {
    type: "collapse",
    name: "Order Management",
    key: "order-management",
    icon: <Icon fontSize="small">receipt_long</Icon>,
    route: "/order-management",
    component: (
      <ProtectedRoute>
        <OrderManagement />
      </ProtectedRoute>
    ),
  },
  {
    type: "collapse",
    name: "Takeaway Management",
    key: "takeaway-management",
    icon: <Icon fontSize="small">takeout_dining</Icon>,
    route: "/takeaway-management",
    component: (
      <ProtectedRoute>
        <TakeawayManagement />
      </ProtectedRoute>
    ),
  },
  {
    type: "collapse",
    name: "Customer Management",
    key: "customer-management",
    icon: <Icon fontSize="small">people</Icon>,
    route: "/customer-management",
    component: (
      <ProtectedRoute>
        <CustomerManagement />
      </ProtectedRoute>
    ),
  },
  {
    type: "collapse",
    name: "Table Transfer",
    key: "table-transfer",
    icon: <Icon fontSize="small">sync_alt</Icon>,
    route: "/table-transfer",
    component: (
      <ProtectedRoute>
        <TableTransfer />
      </ProtectedRoute>
    ),
  },
  {
    type: "treeview",
    name: "Reports",
    key: "reports",
    icon: <Icon fontSize="small">assessment</Icon>,
    children: [
      {
        name: "Sales Report",
        key: "sales-report",
        route: "/sales-report",
        component: (
          <ProtectedRoute>
            <SalesReport />
          </ProtectedRoute>
        ),
      },
      {
        name: "Day-End Report",
        key: "day-end-report",
        route: "/day-end-report",
        component: (
          <ProtectedRoute>
            <DayEndReport />
          </ProtectedRoute>
        ),
      },
      {
        name: "Item Wise Sales",
        key: "item-wise-sales",
        route: "/item-wise-sales",
        component: (
          <ProtectedRoute>
            <ItemWiseSales />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    type: "collapse",
    name: "Profile",
    key: "profile",
    icon: <Icon fontSize="small">person</Icon>,
    route: "/profile",
    component: (
      <ProtectedRoute>
        <Profile />
      </ProtectedRoute>
    ),
  },
  {
    type: "collapse",
    name: "Company Settings",
    key: "company-settings",
    icon: <Icon fontSize="small">business</Icon>,
    route: "/company-settings",
    component: (
      <ProtectedRoute>
        <CompanySettings />
      </ProtectedRoute>
    ),
  },
];

export default routes;
