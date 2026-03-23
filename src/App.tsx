import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
// import ProtectedRoute from './components/Protectedroute'; // Commented out for now
import LoginPage from './pages/Login/Login';      

// === Page Imports ===
import Dashboard from './pages/Dashboard/Dashboard';
import CheckIn from './pages/CheckIn/CheckIn';
import CheckOut from './pages/CheckOut/CheckOut';
import ParkingMap from './pages/ParkingMap/ParkingMap';
import History from './pages/History/History';
import Reports from './pages/Reports/Reports';
import Rates from './pages/Rates/Rates';
import Settings from './pages/Settings/Settings';
import AuditTrails from './pages/Settings/AuditTrail/AuditTrail';
import Users from './pages/Settings/Users/Users';
import RoleManagement from './pages/Settings/RoleManagement/RoleManagement';
import Booking from './pages/Booking/Booking';
import Validations from './pages/Validations/Validation';
import StaffTenants from './pages/StaffTenants/StaffTenants';
import Financials from './pages/Financial/Financial';

// ==========================================
// TEMPORARY DEV BYPASS: 
// This acts as an open door, ignoring roles and tokens.
// ==========================================
const BypassAuth = () => <Outlet />;

// ==========================================
// TEMPORARILY DISABLED: GLOBAL AUTH INTERCEPTOR 
// ==========================================
/*
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  if (response.status === 401) {
    if (window.location.pathname !== '/login') {
      alert("Your session has expired (8 hours). Please log in again.");
      sessionStorage.clear(); 
      window.location.href = '/login'; 
    }
  }
  return response;
};
*/

function App() {
  // Optional: Hardcode a fake user into sessionStorage so your UI doesn't crash 
  // if a component tries to read sessionStorage.getItem('userRole')
  if (!sessionStorage.getItem('token')) {
      sessionStorage.setItem('token', 'fake-dev-token');
      sessionStorage.setItem('userRole', 'SystemAdmin'); 
  }

  return (
      <BrowserRouter>
        <Routes>
          {/* Login Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Root Redirect: Force to dashboard instead of checking tokens */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* ========================================== */}
          {/* ALL ROUTES NOW USE <BypassAuth /> INSTEAD OF <ProtectedRoute /> */}
          {/* ========================================== */}
          
          {/* TIER 1: GLOBAL ACCESS */}
          <Route element={<BypassAuth />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/parking-map" element={<ParkingMap />} />
          </Route>

          {/* TIER 2: GATE OPERATIONS */}
          <Route element={<BypassAuth />}>
            <Route path="/check-in" element={<CheckIn />} />
            <Route path="/check-out" element={<CheckOut />} />
            <Route path="/booking" element={<Booking />} />
          </Route>

          {/* TIER 3: HOSPITAL MANAGEMENT & FINANCE */}
        <Route element={<BypassAuth />}>
          <Route path="/validations" element={<Validations />} />
          <Route path="/staff-tenants" element={<StaffTenants />} />
          <Route path="/financials" element={<Financials />} />
        </Route>

          {/* TIER 4: STRICTLY ADMIN */}
          <Route element={<BypassAuth />}>
            <Route path="/reports" element={<Reports />} />
            <Route path="/rates" element={<Rates />} />
            <Route path="/history" element={<History />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/audit-trails" element={<AuditTrails />} />
            <Route path="/settings/users" element={<Users />} />
            <Route path="/settings/role-management" element={<RoleManagement />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
  );
}

export default App;