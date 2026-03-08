import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ParkingProvider } from './context/ParkingContext'; 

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
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/check-in" element={<CheckIn />} />
          <Route path="/check-out" element={<CheckOut />} />
          <Route path="/parking-map" element={<ParkingMap />} />
          <Route path="/history" element={<History />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/rates" element={<Rates />} /> {/* Add this line for Rates page */}
        </Routes>
      </BrowserRouter>
    </ParkingProvider>
  );
}

export default App;