
import Dashboard from './Dashboard'; 
import GeneralDashboard from './GeneralDashboard'; 

const DashboardWrapper = () => {
  // 1. Grab the user's role from session storage
  const role = sessionStorage.getItem('role'); 
  
  // 2. Safely parse the permissions array
  let permissions: string[] = [];
  try {
    const storedPerms = sessionStorage.getItem('permissions');
    permissions = storedPerms ? JSON.parse(storedPerms) : [];
  } catch (error) {
    console.error("Could not parse permissions:", error);
  }

  // 3. Define what makes an "Admin"
  // If they are a SystemAdmin OR if they possess a high-level permission like 'view_reports'
  const isAdmin = role === 'SystemAdmin' || permissions.includes('view_reports');

  // 4. Route them to the correct UI
  if (isAdmin) {
    return <Dashboard />; 
  }

  // 5. Fallback to the safe, read-only view for everyone else
  return <GeneralDashboard />;
};

export default DashboardWrapper;