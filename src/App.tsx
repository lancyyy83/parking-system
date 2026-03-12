import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios'; // 1. Import axios
import { ParkingProvider } from './context/ParkingContext'; 
import ProtectedRoute from './components/Protectedroute'; 
import LoginPage from './pages/Login/Login';      

// pages imports...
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

// ==========================================
// 2. GLOBAL AUTH INTERCEPTOR
// This catches the 8-hour expiration from the backend
// ==========================================
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    // If backend returns 401 (Unauthorized), the 8 hours are up!
    if (error.response && error.response.status === 401) {
      // Don't alert if we are already on the login page
      if (window.location.pathname !== '/login') {
        alert("Your session has expired (8 hours). Please log in again.");
        localStorage.clear(); // Wipe token and user info
        window.location.href = '/login'; // Force redirect
      }
    }
    return Promise.reject(error);
  }
);

function App() {
  return (
    <ParkingProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Root Redirect */}
          <Route path="/" element={
            localStorage.getItem('token') ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          } />

          {/* PROTECTED ROUTES */}
          <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/check-in" element={<CheckIn />} />
            <Route path="/check-out" element={<CheckOut />} />
            <Route path="/parking-map" element={<ParkingMap />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/rates" element={<Rates />} />
            <Route path="/history" element={<History />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/audit-trails" element={<AuditTrails />} />
            <Route path="/settings/users" element={<Users />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </ParkingProvider>
  );
}

export default App;