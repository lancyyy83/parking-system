import { Navigate, Outlet } from 'react-router-dom';

interface ProtectedRouteProps {
  allowedRoles?: string[];
  requiredPermission?: string; // New: Check for specific JSONB permission
}

const ProtectedRoute = ({ allowedRoles, requiredPermission }: ProtectedRouteProps) => {
  const token = sessionStorage.getItem('token');
  const userRole = sessionStorage.getItem('userRole');
  
  // 1. Get permissions from session storage (saved during login)
  const storedPerms = sessionStorage.getItem('permissions');
  const userPermissions: string[] = storedPerms ? JSON.parse(storedPerms) : [];

  // If no token, kick to login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // 👑 ADMIN BYPASS: SystemAdmin ignores all restrictions
  if (userRole === 'SystemAdmin') {
    return <Outlet />;
  }

  // 2. Role-Based Guard (Legacy check)
  if (allowedRoles && userRole && !allowedRoles.includes(userRole)) {
    return <Navigate to="/dashboard" replace />; 
  }

  // 3. PERMISSION-BASED GUARD (The Checkbox Logic)
  // If the route requires a permission (e.g., 'manage_rates') 
  // and the user doesn't have it in their array, block them.
  if (requiredPermission && !userPermissions.includes(requiredPermission)) {
    console.warn(`Access denied: Missing permission ${requiredPermission}`);
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;