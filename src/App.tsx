import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ParkingProvider } from './context/ParkingContext'; 
import ProtectedRoute from './components/Protectedroute'; 
import LoginPage from './pages/Login/Login';      

// Page Imports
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

// ==========================================
// GLOBAL AUTH INTERCEPTOR (8-Hour Kick-out)
// ==========================================
const originalFetch = window.fetch;

window.fetch = async (...args) => {
  const response = await originalFetch(...args);

  // If backend returns 401 (Unauthorized / Expired Token)
  if (response.status === 401) {
    if (window.location.pathname !== '/login') {
      alert("Your session has expired (8 hours). Please log in again.");
      sessionStorage.clear(); 
      window.location.href = '/login'; 
    }
  }

  return response;
};

function App() {
  return (
    <ParkingProvider>
      <BrowserRouter>
        <Routes>
          {/* Login Route */}
          {/*<Route path="/login" element={<LoginPage />} />*/}

          {/* Root Redirect */}
          <Route path="/" element={
            sessionStorage.getItem('token') ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          } />

          {/* ========================================== */}
          {/* SHARED PROTECTED ROUTES (Admin & Cashier)  */}
          {/* ========================================== */}
          <Route element={<ProtectedRoute allowedRoles={['Admin', 'Cashier']} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/check-in" element={<CheckIn />} />
            <Route path="/check-out" element={<CheckOut />} />
            <Route path="/parking-map" element={<ParkingMap />} />
          </Route>

          {/* ========================================== */}
          {/* ADMIN ONLY ROUTES (Strictly Admin)         */}
          {/* ========================================== */}
          <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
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
    </ParkingProvider>
  );
}

export default App;