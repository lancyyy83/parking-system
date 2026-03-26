import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/Protectedroute';
import LoginPage from './pages/Login/Login';      

// === Page Imports ===
// 👉 Use the wrapper instead of the direct dashboard component
import DashboardWrapper from './pages/Dashboard/DashboardWrapper'; 
import CheckIn from './pages/CheckIn/CheckIn';
import CheckOut from './pages/CheckOut/CheckOut';
import ParkingMap from './pages/ParkingMap/ParkingMap';
import History from './pages/History/History';
import Reports from './pages/Reports/Reports';
import Rates from './pages/Rates/Rates';
import Settings from './pages/Settings/Settings';
import Help from './pages/Help/Help';
import AuditTrails from './pages/Settings/AuditTrail/AuditTrail';
import Users from './pages/Settings/Users/Users';
import RoleManagement from './pages/Settings/RoleManagement/RoleManagement';
import Booking from './pages/Booking/Booking';
import Validations from './pages/Validations/Validation';
import StaffTenants from './pages/StaffTenants/StaffTenants';
import Financials from './pages/Financial/Financial';
import NotificationsPage from './pages/Notifications/Notifications';
import SRates from './pages/Settings/sRates/Rates';
import FacilitySettings from './pages/Settings/ParkingZone/FacilitySettings';
import AddVehicleType from './pages/Settings/Vehicle/AddVehicleType';

// Global Fetch Interceptor for Session Expiry
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);
  if (response.status === 401) {
    if (window.location.pathname !== '/login') {
      alert("Your session has expired. Please log in again.");
      sessionStorage.clear(); 
      window.location.href = '/login'; 
    }
  }
  return response;
};

function App() {
  return (
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Root Redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* ========================================== */}
          {/* PROTECTED ROUTES - PERMISSION BASED ACCESS */}
          {/* ========================================== */}
          
          {/* 1. DASHBOARD & MAP (Requires view_dashboard) */}
          <Route element={<ProtectedRoute requiredPermission="view_dashboard" />}>
            
            {/* 👉 Point this to your new Wrapper! */}
            <Route path="/dashboard" element={<DashboardWrapper />} />
            
            <Route path="/parking-map" element={<ParkingMap />} />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>

          {/* 2. GATE OPERATIONS (Requires specific gate perms) */}
          <Route element={<ProtectedRoute requiredPermission="process_checkin" />}>
            <Route path="/check-in" element={<CheckIn />} />
            <Route path="/booking" element={<Booking />} />
          </Route>

          <Route element={<ProtectedRoute requiredPermission="process_checkout" />}>
            <Route path="/check-out" element={<CheckOut />} />
          </Route>

          {/* 3. CLINICAL VALIDATIONS */}
          <Route element={<ProtectedRoute requiredPermission="show_nav_validations" />}>
            <Route path="/validations" element={<Validations />} />
          </Route>

          {/* 4. HOSPITAL MANAGEMENT (Staff & Tenants) */}
          <Route element={<ProtectedRoute requiredPermission="view_users" />}>
            <Route path="/staff-tenants" element={<StaffTenants />} />
          </Route>

          {/* 5. FINANCIALS & REPORTS */}
          <Route element={<ProtectedRoute requiredPermission="view_reports" />}>
            <Route path="/financials" element={<Financials />} />
            <Route path="/reports" element={<Reports />} />
          </Route>

          {/* 6. HISTORY & AUDIT (Requires view_checkin_history or view_stats) */}
          <Route element={<ProtectedRoute requiredPermission="view_checkin_history" />}>
            <Route path="/history" element={<History />} />
            <Route path="/help" element={<Help />} />
          </Route>

          <Route element={<ProtectedRoute requiredPermission="view_stats" />}>
            <Route path="/settings/audit-trails" element={<AuditTrails />} />
          </Route>

          {/* 7. SYSTEM CONFIGURATION (Rates) */}
          <Route element={<ProtectedRoute requiredPermission="manage_rates" />}>
            <Route path="/rates" element={<Rates />} />
          </Route>

          {/* 8. USER & ROLE MANAGEMENT (The "Admin Only" stuff) */}
          <Route element={<ProtectedRoute requiredPermission="manage_permissions" />}>
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/users" element={<Users />} />
            <Route path="/settings/role-management" element={<RoleManagement />} />
            <Route path="/settings/rates" element={<SRates />} />
            <Route path="/settings/zones" element={<FacilitySettings />} />
            <Route path="/settings/vehicle-types/add" element={<AddVehicleType />} />
          </Route>

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
  );
}

export default App;