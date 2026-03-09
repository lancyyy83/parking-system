import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ParkingProvider } from './context/ParkingContext'; 
import ProtectedRoute from './components/Protectedroute'; 
import LoginPage from './pages/Login/Login';      

//pages
import Dashboard from './pages/Dashboard/Dashboard';
import CheckIn from './pages/CheckIn/CheckIn';
import CheckOut from './pages/CheckOut/CheckOut';
import ParkingMap from './pages/ParkingMap/ParkingMap';
import History from './pages/History/History';
import Reports from './pages/Reports/Reports';
import Rates from './pages/Rates/Rates';

function App() {
  return (
    // Wrap the entire app in the ParkingProvider
    <ParkingProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Root Redirect: Send them to login if no token, otherwise dashboard */}
          <Route path="/" element={
            localStorage.getItem('token') ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          } />

          {/* ========================================== */}
          {/* PROTECTED ROUTES                           */}
          {/* ========================================== */}
          
          {/* Accessible by BOTH Admin and Cashier */}
          <Route element={<ProtectedRoute allowedRoles={['Admin', 'Cashier']} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/parking-map" element={<ParkingMap />} />
            <Route path="/history" element={<History />} />
          </Route>

          {/* Accessible ONLY by Cashier */}
          <Route element={<ProtectedRoute allowedRoles={['Cashier']} />}>
            <Route path="/check-in" element={<CheckIn />} />
            <Route path="/check-out" element={<CheckOut />} />
          </Route>

          {/* Accessible ONLY by Admin */}
          <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
            <Route path="/check-in" element={<CheckIn />} />
            <Route path="/check-out" element={<CheckOut />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/rates" element={<Rates />} />
          </Route>

          {/* Catch-all route for unknown URLs */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
          
        </Routes>
      </BrowserRouter>
    </ParkingProvider>
  );
}

export default App;