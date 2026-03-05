import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SidebarProvider } from './context/SidebarContext';
import Layout from './components/Layout';
import Dashboard from './pages/FDashboard/Dashboard';
import CheckIn from './pages/FCheckIn/CheckIn';

function App() {
  return (
    <BrowserRouter>
      <SidebarProvider>
        <Routes>

          {/* Redirect root to dashboard */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* All routes inside Layout */}
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/checkin" element={<CheckIn />} />
            
          </Route>

        </Routes>
      </SidebarProvider>
    </BrowserRouter>
  );
}

export default App;