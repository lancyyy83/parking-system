import { Navigate, Outlet } from 'react-router-dom';

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {

  return <Outlet />;
  /*const token = sessionStorage.getItem('token');
  const userRole = sessionStorage.getItem('userRole');

  // 1. If there's no token, redirect to the login page
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // 2. If specific roles are required and the user doesn't match, redirect them
  if (allowedRoles && userRole && !allowedRoles.includes(userRole)) {
    // You can redirect to a dedicated "Unauthorized" page, or back to the dashboard
    return <Navigate to="/dashboard" replace />; 
  }

  // 3. If authenticated and authorized, render the child routes
  return <Outlet />;

  */
};

export default ProtectedRoute;